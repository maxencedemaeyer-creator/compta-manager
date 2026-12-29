// Banc d'essai OCR : analyse de la page (sans navigateur) sur les résultats gardés par cache.mjs
// node scripts/lecture/banc-ocr/analyser.mjs [filtre] [--texte]
import { readFileSync, readdirSync } from 'node:fs'
import { SORTIE } from './outils.mjs'
import { mesurer } from './mesures.mjs'
import { analyserPage } from '../../../src/utils/analysePage.js'
import { ajouterBlancs } from '../../../src/utils/blancs.js'
import { existsSync } from 'node:fs'
import { corrigerLecture } from '../../../src/utils/corrigerLecture.js'
// --sansblancs : sans la recherche des lignes à compléter (pour comparer)
const avecBlancs = !process.argv.includes('--sansblancs')
const lireGris = (f) => {
  const b = readFileSync(f)
  return { largeur: b.readUInt32LE(0), hauteur: b.readUInt32LE(4), gris: new Uint8Array(b.buffer, b.byteOffset + 8, b.length - 8) }
}
const filtre = new RegExp(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.')
const montrer = process.argv.includes('--texte')
// dictionnaire français de l'appli (mots des « sons en couleur »)
const dico = new Set(readFileSync(new URL('../../../public/lecture/sons.txt', import.meta.url), 'utf8').split('\n').map((l) => l.split('\t')[0].toLowerCase()).filter(Boolean))
const fichiers = readdirSync(SORTIE).filter((f) => f.endsWith('.paddle.json') && filtre.test(f)).sort()
const tous = []
for (const f of fichiers) {
  const photo = f.replace('.paddle.json', '')
  const [id, cond] = photo.replace('.jpg', '').split('__')
  const verite = JSON.parse(readFileSync(`${SORTIE}${id}.json`, 'utf8'))
  let ocr = JSON.parse(readFileSync(SORTIE + f, 'utf8'))
  ocr = corrigerLecture(ocr, dico)
  const fGris = SORTIE + photo + '.gris'
  if (avecBlancs && existsSync(fGris)) ocr = ajouterBlancs(lireGris(fGris), ocr)
  const r = analyserPage(ocr, { dico })
  const texte = r.texte.replace(/\u2028/g, '\n')
  const m = mesurer(verite, texte)
  // découpage en blocs : deux lignes voisines de la vérité sont-elles (ou non) dans le même bloc ?
  const nb = (t) => t.replace(/^\s*(?:#+|\^\^|>>|•)\s+/, '').replace(/\u00A0/g, ' ').replace(/[’]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim()
  const blocDe = new Map()
  // (paragraphe = morceau entre deux vrais retours à la ligne ; « \u2028 » = simple ligne de la feuille)
  r.texte.split('\n').forEach((b, i) => b.split('\u2028').forEach((l) => blocDe.set(nb(l), i)))
  let paires = 0
  let bonnes = 0
  const fautes = []
  verite.blocs.forEach((b, ib) => b.lignes.forEach((l, il) => {
    const suiv = il + 1 < b.lignes.length ? b.lignes[il + 1] : verite.blocs[ib + 1]?.lignes[0]
    if (!suiv) return
    const a = blocDe.get(nb(l.texte))
    const c = blocDe.get(nb(suiv.texte))
    if (a === undefined || c === undefined) return
    paires++
    const attendu = il + 1 < b.lignes.length
    if ((a === c) === attendu) bonnes++
    else fautes.push((attendu ? 'coupé  ' : 'collé  ') + l.texte.slice(0, 30) + ' | ' + suiv.texte.slice(0, 30))
  }))
  m.blocs = paires ? bonnes / paires : 1
  m.fautesBlocs = fautes
  tous.push({ cond, ...m })
  console.log(photo.padEnd(26), `err ${(m.cer * 100).toFixed(1).padStart(5)}% · mots ${(m.mots * 100).toFixed(1).padStart(5)}% · lignes ${(m.identiques * 100).toFixed(0).padStart(3)}% · blocs ${(m.blocs * 100).toFixed(0).padStart(3)}% · parasites ${m.parasitesRestants}/${m.parasitesTotal} · retirés: ${r.retires.map((x) => x.raison + ' «' + x.texte.slice(0, 25) + '»').join(', ')}`)
  if (m.fautesBlocs.length && process.argv.includes('--blocs')) console.log(m.fautesBlocs.map((f) => '      ⊘ ' + f).join('\n'))
  if (montrer) {
    console.log(texte.replace(/^/gm, '    │ '))
    const norm = (t) => t.replace(/^\s*(?:#+|\^\^|>>|•)\s+/, '').replace(/\u00A0/g, ' ').replace(/[’]/g, "'").replace(/[–—]/g, '-').replace(/_{3,}/g, '___').replace(/(?:[.…]\s?){4,}|…{2,}/g, '…… ').replace(/\s+/g, ' ').trim()
    const sortieL = new Set(texte.split('\n').map(norm))
    const manquent = verite.blocs.flatMap((b) => b.lignes.map((l) => norm(l.texte))).filter((l) => !sortieL.has(l))
    if (manquent.length) console.log('    lignes attendues absentes :\n' + manquent.map((l) => '      ✗ ' + l).join('\n'))
    console.log()
  }
}
const moy = (k, l = tous) => l.reduce((s, x) => s + x[k], 0) / l.length
console.log(`\nMOYENNE  err ${(moy('cer') * 100).toFixed(1)}% · mots ${(moy('mots') * 100).toFixed(1)}% · lignes ${(moy('identiques') * 100).toFixed(0)}% · blocs ${(moy('blocs') * 100).toFixed(1)}% · parasites ${tous.reduce((s, x) => s + x.parasitesRestants, 0)}/${tous.reduce((s, x) => s + x.parasitesTotal, 0)}`)
const conds = [...new Set(tous.map((x) => x.cond))]
console.log(conds.map((c) => `${c} ${(moy('cer', tous.filter((x) => x.cond === c)) * 100).toFixed(1)}%`).join(' · '))
