// =============================================================
//  Appli « Lis-moi » : fichiers du moteur de lecture des photos (PaddleOCR)
//  Les modèles PP-OCRv6 (open source, Apache-2.0, gratuits) viennent de npm
//  (@deepailab/ocr-detector et @deepailab/ocr-recognizer : copies exactes
//  de ceux de RapidOCR). Ils sont servis par le site lui-même sous /lecture/ocr/ (aucun appel ailleurs).
//  Appelé par vite.config.js (développement et construction).
// =============================================================
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const RACINE = fileURLToPath(new URL('../../', import.meta.url))
const dossier = (paquet) => join(RACINE, 'node_modules', paquet)

// « v2 » : à changer si les modèles changent (les tablettes les gardent en mémoire)
export const DOSSIER_OCR = 'lecture/ocr/v2'

// ---------- Liste des caractères, rangée dans le modèle de RapidOCR ----------
// (métadonnée ONNX « character » : un caractère par ligne)
function lireVarint(buf, pos) {
  let valeur = 0
  let decalage = 0
  for (;;) {
    const o = buf[pos++]
    valeur += (o & 0x7f) * 2 ** decalage
    if (!(o & 0x80)) return [valeur, pos]
    decalage += 7
  }
}
export function caracteresDuModele(onnx) {
  const cle = Buffer.concat([Buffer.from([0x0a, 9]), Buffer.from('character')])
  const i = onnx.lastIndexOf(cle)
  if (i < 0 || onnx[i + cle.length] !== 0x12) throw new Error('Liste des caractères introuvable dans le modèle.')
  const [long, debut] = lireVarint(onnx, i + cle.length + 1)
  return onnx.subarray(debut, debut + long).toString('utf8').split('\n')
}

// ---------- Modèle de lecture allégé : seulement nos caractères ----------
// Le modèle connaît 18 708 caractères (chinois, japonais…). On ne garde que l'alphabet latin,
// les chiffres et les signes utiles : 9 Mo de moins à télécharger, lecture plus rapide, et plus
// de lettre pâle prise pour un idéogramme. (Dernière couche : une colonne de poids par caractère.)
const SIGNES = '–—‘’“”„†‡•…‰′″‹›€™←↑→↓↔⇒√∞≈≠≤≥−πΩμαβΔ①②③④⑤⑥⑦⑧⑨⑩■□▪▲△▶▷▼◆◇○●☐☑☒★☆✓✔✗✘➔➢。'
export const garderCaractere = (c) => {
  if ([...c].length !== 1) return false
  const n = c.codePointAt(0)
  return (n >= 0x21 && n <= 0x7e) || (n >= 0xa1 && n <= 0x17f) || SIGNES.includes(c)
}
const ecrireVarint = (n) => {
  const o = []
  while (n > 127) {
    o.push((n % 128) | 0x80)
    n = Math.floor(n / 128)
  }
  return Buffer.from([...o, n])
}
// Réécrit un message protobuf : modifier(n° du champ, contenu) → nouveau contenu, ou undefined (inchangé)
function reecrire(buf, modifier) {
  const morceaux = []
  let pos = 0
  while (pos < buf.length) {
    const debut = pos
    let cle
    ;[cle, pos] = lireVarint(buf, pos)
    const champ = Math.floor(cle / 8)
    const type = cle % 8
    let contenu
    if (type === 0) [contenu, pos] = lireVarint(buf, pos)
    else if (type === 2) {
      let long
      ;[long, pos] = lireVarint(buf, pos)
      contenu = buf.subarray(pos, pos + long)
      pos += long
    } else pos += type === 5 ? 4 : 8
    const neuf = contenu === undefined ? undefined : modifier(champ, contenu)
    if (neuf === undefined) morceaux.push(buf.subarray(debut, pos))
    else if (typeof neuf === 'number') morceaux.push(ecrireVarint(cle), ecrireVarint(neuf))
    else morceaux.push(ecrireVarint(cle), ecrireVarint(neuf.length), neuf)
  }
  return Buffer.concat(morceaux)
}
const chercher = (buf, voulu) => {
  let r
  reecrire(buf, (champ, c) => void (champ === voulu && (r = c)))
  return r
}
export function modeleAllege(onnx) {
  const tous = caracteresDuModele(onnx)
  const n = tous.length + 2 // + blanc (au début) et espace (à la fin)
  const gardes = [0, ...tous.flatMap((c, i) => (garderCaractere(c) ? [i + 1] : [])), n - 1]
  let modifies = 0
  const tenseur = (t) => {
    const nom = chercher(t, 8)?.toString()
    if (nom !== 'linear_8.w_0' && nom !== 'linear_8.b_0') return undefined
    modifies++
    return reecrire(t, (champ, c) => {
      if (champ === 1) return typeof c === 'number' ? (c === n ? gardes.length : undefined) : Buffer.concat(lireListe(c).map((d) => ecrireVarint(d === n ? gardes.length : d)))
      if (champ !== 9) return undefined
      const lignes = c.length / 4 / n
      const neuf = Buffer.alloc(lignes * gardes.length * 4)
      for (let l = 0; l < lignes; l++) gardes.forEach((g, k) => c.copy(neuf, (l * gardes.length + k) * 4, (l * n + g) * 4, (l * n + g + 1) * 4))
      return neuf
    })
  }
  // forme annoncée des résultats : … × 18710 → … × nombre de caractères gardés
  const forme = (v) => reecrire(v, (a, x) => (a !== 2 ? undefined : reecrire(x, (b, y) => (b !== 1 ? undefined : reecrire(y, (c, z) => (c !== 2 ? undefined : reecrire(z, (d, w) => (d !== 1 ? undefined : reecrire(w, (e, val) => (e === 1 && val === n ? gardes.length : undefined))))))))))
  const modele = reecrire(onnx, (champ, c) => {
    if (champ === 14) return Buffer.alloc(0) // (liste des caractères : donnée à part)
    if (champ !== 7) return undefined
    return reecrire(c, (f, x) => (f === 5 ? tenseur(x) : f === 12 || f === 13 ? forme(x) : undefined))
  })
  if (modifies !== 2) throw new Error('Modèle de lecture : dernière couche introuvable (paquet changé ?).')
  return { modele, caracteres: tous.filter(garderCaractere) }
}
function lireListe(buf) {
  const r = []
  let pos = 0
  while (pos < buf.length) {
    let v
    ;[v, pos] = lireVarint(buf, pos)
    r.push(v)
  }
  return r
}

// ---------- Les fichiers à servir ----------
// Dictionnaire français complet (≈ 335 000 formes, une par ligne, dans l'ordre des codes de caractères :
// src/utils/motsFrancais.js y cherche par dichotomie). Liste « an-array-of-french-words » (licence MIT),
// avec les « œ » remis (« oeuvre » → « œuvre »), plus les mots des sons en couleur.
export function motsFrancais() {
  const liste = JSON.parse(readFileSync(join(dossier('an-array-of-french-words'), 'index.json'), 'utf8'))
  const sons = readFileSync(join(RACINE, 'public/lecture/sons.txt'), 'utf8').split('\n').map((l) => l.split('\t')[0])
  const mots = new Set()
  for (const m of [...liste, ...sons, 'œ'])
    if (/^[a-zà-öø-ÿœ]+(?:-[a-zà-öø-ÿœ]+)*$/.test(m)) mots.add(m.replace(/oe(?=u)|oe(?=il)|(?<=^|x)oe(?=[cdnsk])|(?<=^f)oe(?=t)|(?<=^c)oe(?=l)/g, 'œ'))
  return [...mots].sort().join('\n')
}

export function fichiersOcr() {
  const det = () => readFileSync(join(dossier('@deepailab/ocr-detector'), 'PP-OCRv6_det_small.onnx'))
  let garde = null
  const rec = () => (garde ??= modeleAllege(readFileSync(join(dossier('@deepailab/ocr-recognizer'), 'PP-OCRv6_rec_small.onnx'))))
  // moteur de calcul (ONNX Runtime web, version WASM simple : deux fois plus légère)
  return {
    [`${DOSSIER_OCR}/det.onnx`]: det,
    [`${DOSSIER_OCR}/rec.onnx`]: () => rec().modele,
    [`${DOSSIER_OCR}/caracteres.json`]: () => Buffer.from(JSON.stringify(rec().caracteres)),
    [`${DOSSIER_OCR}/mots.txt`]: () => Buffer.from(motsFrancais()),
    [`${DOSSIER_OCR}/ort.wasm`]: () => readFileSync(join(dossier('ort-paddle'), 'dist/ort-wasm-simd-threaded.wasm')),
  }
}
