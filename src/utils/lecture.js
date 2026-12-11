// =============================================================
//  Appli « Lis-moi » : traitement du texte (sans React ni Firebase)
//  - nettoyer le texte reconnu sur la photo
//  - le découper en mots (pour toucher / surligner)
//  - le découper en morceaux à envoyer à la voix
// =============================================================
import { sansMarques, stylesLigne, typeLigne } from './miseEnPage.js'

// Nettoie le texte brut de la reconnaissance (Tesseract) :
// recolle les mots coupés en fin de ligne, refait des paragraphes,
// enlève les caractères parasites.
export function nettoyerTexte(brut) {
  let t = (brut || '').replace(/\r/g, '')
  t = t.replace(/[|¦_~^`]+/g, ' ') // parasites fréquents
  t = t.replace(/[ \t ]+/g, ' ')
  t = t.replace(/(\p{L})[-‐‑]\s*\n\s*(\p{Ll})/gu, '$1$2') // « mai-\nson » → « maison »
  const paragraphes = t
    .split(/\n\s*\n+/)
    .map((p) =>
      p
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join(' ')
        .replace(/ +/g, ' ')
        .replace(/ ([,.])/g, '$1')
        .trim()
    )
    .filter((p) => p.length > 1)
  return paragraphes.join('\n\n')
}

// Titre d'une lecture : ses premiers mots
export function titreDepuis(texte) {
  // le texte commence par un titre (« # Le loup et l'agneau ») : on le prend
  const titre = /^\s*(?:(?:\^\^|>>)\s+)?#+\s+([^\n]+)/.exec(texte || '')
  if (titre) {
    const t = sansMarques(titre[1]).replace(/\u2028/g, ' ').trim()
    return t.length > 48 ? t.slice(0, 46) + '…' : t
  }
  const mots = sansMarques(texte)
    .replace(/\u2028/g, ' ')
    .replace(/^\s*(?:[•●▪◦■□➢►▶✓✔*·]|\d{1,2}[.)]|[-–—])\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 7)
    .join(' ')
  return mots.length > 48 ? mots.slice(0, 46) + '…' : mots || 'Lecture'
}

// Mot = lettres/chiffres, avec apostrophes et traits d'union à l'intérieur (« l'école », « peut-être »),
// ou nombre à virgule (« 25,5 », lu d'un seul tenant par la voix)
const MOT = /\p{N}+(?:[.,]\p{N}+)+|[\p{L}\p{N}]+(?:['’\-‐][\p{L}\p{N}]+)*/gu

// Découpe en lignes (« paragraphes »), chacune en morceaux { mot, texte, debut, fin, index }.
// infos[i] = { type, marqueFin, finBloc } : type de la ligne (titre, liste, tiret, texte),
// position de la fin de son marqueur (« # », « • », « 1. »), dernière ligne de son paragraphe ?
export function decouperMots(texte) {
  const paragraphes = []
  const infos = []
  let index = 0
  const regexPara = /[^\n]+/g
  let p
  while ((p = regexPara.exec(texte))) {
    const base = p.index
    const contenu = p[0]
    const morceaux = []
    let dernier = 0
    let m
    const ligne = typeLigne(contenu)
    // gras / italique / souligné : marques cachées, style de chaque lettre
    const { cache, style } = stylesLigne(contenu)
    for (let k = 0; k < ligne.debutMarque; k++) cache[k] = 1 // « ^^ » / « >> » de l'alignement
    const nonMot = (d, f) => {
      const visible = [...contenu.slice(d, f)].filter((_, k) => !cache[d + k]).join('')
      let st = 0
      for (let k = d; k < f; k++) if (!cache[k]) { st = style[k]; break }
      morceaux.push({ mot: false, texte: contenu.slice(d, f), affiche: visible, style: st, debut: base + d })
    }
    MOT.lastIndex = 0
    while ((m = MOT.exec(contenu))) {
      if (m.index > dernier) nonMot(dernier, m.index)
      morceaux.push({ mot: true, texte: m[0], style: style[m.index], debut: base + m.index, fin: base + m.index + m[0].length, index: index++ })
      dernier = m.index + m[0].length
    }
    if (dernier < contenu.length) nonMot(dernier, contenu.length)
    paragraphes.push(morceaux)
    const apres = texte.slice(base + contenu.length, base + contenu.length + 400)
    infos.push({
      type: ligne.type,
      niveau: ligne.niveau,
      align: ligne.align,
      marqueFin: base + ligne.marque,
      finBloc: !/^\n[ \t]*[^\s]/.test(apres),
    })
  }
  const mots = paragraphes.flat().filter((m) => m.mot)
  return { paragraphes, infos, mots }
}

// Phrase qui contient une position : { debut, fin } (fin non comprise).
// Une phrase se termine par . ! ? … ou par un retour à la ligne.
export function phraseAutour(texte, position) {
  const n = texte.length
  if (n === 0) return { debut: 0, fin: 0 }
  const p = Math.max(0, Math.min(n - 1, position))
  // début du paragraphe, puis on avance phrase par phrase jusqu'à celle qui contient p
  let debut = texte.lastIndexOf('\n', p - 1) + 1
  for (;;) {
    let fin = debut
    while (fin < n && texte[fin] !== '\n') {
      if (/[.!?…]/.test(texte[fin])) {
        let j = fin + 1
        while (j < n && /[.!?…]/.test(texte[j])) j++
        const guillemet = /^\s?[»”")]+/.exec(texte.slice(j, j + 4)) // « … ? » reste dans la phrase
        if (guillemet) j += guillemet[0].length
        if (j >= n || /\s/.test(texte[j])) {
          fin = j
          break
        }
      }
      fin++
    }
    if (p < fin || fin >= n || texte[fin] === '\n') {
      while (debut < fin && /\s/.test(texte[debut])) debut++
      return { debut, fin }
    }
    debut = fin
  }
}

// Index du mot qui contient (ou suit) une position du texte
export function motALaPosition(mots, position) {
  let bas = 0
  let haut = mots.length - 1
  let res = -1
  while (bas <= haut) {
    const milieu = (bas + haut) >> 1
    if (mots[milieu].debut <= position) {
      res = milieu
      bas = milieu + 1
    } else haut = milieu - 1
  }
  if (res !== -1 && position < mots[res].fin) return res
  return Math.min(res + 1, mots.length - 1)
}

// Découpe le passage [debut, fin[ en morceaux de phrases pour la voix.
// Le premier morceau est court pour que la lecture démarre vite.
// Les positions restent celles du texte complet (les retours à la ligne
// deviennent des espaces, même longueur).
export function decouperPourVoix(texte, debut, fin, { premier = 220, suivants = 650 } = {}) {
  const passage = texte.slice(debut, fin)
  const phrases = []
  // fin de phrase = ponctuation suivie d'un espace (pas « 2.5 » ni « 10:30 »)
  const regex = /(?:[^.!?…;:\n]|[.!?…;:](?=[^\s"»”).!?…;:]))*(?:[.!?…;:]+["»”)]*|\n+|$)/g
  let m
  while ((m = regex.exec(passage))) {
    if (m[0] === '') {
      regex.lastIndex++
      if (regex.lastIndex > passage.length) break
      continue
    }
    phrases.push({ debut: debut + m.index, texte: m[0] })
  }

  const morceaux = []
  let courant = null
  const pousser = () => {
    if (!courant) return
    // retire les espaces au début / à la fin en gardant les bonnes positions
    // marqueurs de mise en page non lus (« # » des titres, puces, tirets), même longueur
    const brut = courant.texte
      .replace(/(^|\n)([ \t]*)(\^\^|>>)(?=\s)/g, (t, a, b, c) => a + b + '  ') // alignement
      .replace(/(^|\n)([ \t]*)(#+|[•●▪◦■□➢►▶✓✔·]|[-–—])/g, (t, a, b, c) => a + b + ' '.repeat(c.length))
      .replace(/[*_]/g, ' ') // gras, italique, souligné, lignes à compléter
      .replace(/\.{4,}|…{2,}|☐/g, (t) => ' '.repeat(t.length)) // pointillés et cases à compléter : silence
      .replace(/[\n\u2028]/g, ' ') // retours à la ligne (y compris ceux de la feuille, au milieu d'une phrase)
    const avant = brut.length - brut.trimStart().length
    const propre = brut.trim()
    if (/[\p{L}\p{N}]/u.test(propre)) morceaux.push({ debut: courant.debut + avant, texte: propre })
    courant = null
  }
  for (const ph of phrases) {
    // phrase trop longue (sans ponctuation) : coupée aux espaces
    const parts = []
    if (ph.texte.length > suivants) {
      let reste = ph.texte
      let pos = ph.debut
      while (reste.length > suivants) {
        let coupe = reste.lastIndexOf(' ', suivants)
        if (coupe < suivants / 2) coupe = suivants
        parts.push({ debut: pos, texte: reste.slice(0, coupe) })
        pos += coupe
        reste = reste.slice(coupe)
      }
      parts.push({ debut: pos, texte: reste })
    } else parts.push(ph)

    for (const part of parts) {
      const limite = morceaux.length === 0 ? premier : suivants
      if (courant && courant.texte.length + part.texte.length > limite) pousser()
      if (!courant) courant = { debut: part.debut, texte: part.texte }
      else courant.texte += part.texte
      // fin de ligne (titre, élément de liste, réplique) : morceau à part → petite pause
      if (part.texte.endsWith('\n')) pousser()
    }
  }
  pousser()
  return morceaux
}

// =============================================================
//  Prononciations corrigées pour la voix (demande de Max, 22/11/2026).
//  Piper lit « p'tit » comme « pé tit » : on lui envoie « pti ».
//  Le texte AFFICHÉ ne change pas (seul le texte envoyé à la voix est remplacé) ;
//  pour ajouter un mot : une ligne [expression, remplacement] dans la liste.
// =============================================================
const SANS_LETTRE_AVANT = '(?<![\\p{L}\\p{N}])'
const PRONONCIATIONS = [
  // p'tit, P'tit, p'tits (apostrophe droite ou typographique) : le « t » final ne se dit pas → « pti »
  [new RegExp(`${SANS_LETTRE_AVANT}([pP])['’]tit(s?)(?![\\p{L}\\p{N}])`, 'gu'), '$1ti$2'],
  // p'tite, p'tites : le « t » se dit → « ptite »
  [new RegExp(`${SANS_LETTRE_AVANT}([pP])['’]tite(s?)(?![\\p{L}\\p{N}])`, 'gu'), '$1tite$2'],
]
// « P'tit » → « Pti », « p'tits » → « ptis », « p'tite » → « ptite »
export function prononciationVoix(texte) {
  return PRONONCIATIONS.reduce((t, [regex, remplace]) => t.replace(regex, remplace), texte)
}

// Remplace le mot [debut, fin[ par « nouveau ». Si « nouveau » est vide, le mot est supprimé
// avec une espace voisine (pas de double espace) : espaces après le mot, sinon l'espace avant.
export function remplacerMot(texte, debut, fin, nouveau) {
  if (nouveau === '') {
    const blanc = (c) => c === ' ' || c === '\t'
    if (blanc(texte[fin])) while (blanc(texte[fin])) fin++
    else if (debut > 0 && blanc(texte[debut - 1])) debut--
  }
  return texte.slice(0, debut) + nouveau + texte.slice(fin)
}

// Petit son vide (WAV) : joué au moment du toucher pour « débloquer »
// le son sur iPad/iPhone avant l'arrivée de la vraie voix.
export function sonVide() {
  const n = 800
  const buffer = new ArrayBuffer(44 + n)
  const v = new DataView(buffer)
  const ecrire = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  ecrire(0, 'RIFF')
  v.setUint32(4, 36 + n, true)
  ecrire(8, 'WAVE')
  ecrire(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true)
  v.setUint32(28, 8000, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  ecrire(36, 'data')
  v.setUint32(40, n, true)
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128)
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

// =============================================================
//  Voix Piper : elle ne dit pas quand chaque mot est prononcé.
//  On l'estime : la durée du son est répartie entre les mots selon
//  leur longueur, avec un temps de pause après la ponctuation.
//  (Les morceaux envoyés à la voix sont courts — une phrase environ —
//  donc l'écart reste petit, et la phrase surlignée reste exacte.)
// =============================================================
export function dureeWav(buffer) {
  const v = new DataView(buffer)
  // en-tête WAV classique : octets/seconde à la position 28, données à partir de 44
  const octetsParSeconde = v.getUint32(28, true)
  return octetsParSeconde ? (buffer.byteLength - 44) / octetsParSeconde : 0
}

export function estimerMots(texte, dureeSecondes) {
  const MOT_LOCAL = /\p{N}+(?:[.,]\p{N}+)+|[\p{L}\p{N}]+(?:['’\-‐][\p{L}\p{N}]+)*/gu
  const mots = [...texte.matchAll(MOT_LOCAL)]
  if (mots.length === 0) return []
  const poids = mots.map((m, i) => {
    const suite = texte.slice(m.index + m[0].length, i + 1 < mots.length ? mots[i + 1].index : texte.length)
    let pause = 0
    if (/[.!?…]/.test(suite)) pause = 6
    else if (/[,;:]/.test(suite)) pause = 3.5
    else if (/[«»"()—–-]/.test(suite)) pause = 1
    return { parle: m[0].length + 1.5, pause }
  })
  const total = poids.reduce((t, p) => t + p.parle + p.pause, 0)
  const utile = Math.max(0.2, dureeSecondes - 0.18) // petit silence en fin de son
  let cumul = 0
  return mots.map((m, i) => {
    const ms = Math.round(50 + (cumul / total) * utile * 1000) // ~50 ms de silence au début
    cumul += poids[i].parle + poids[i].pause
    return { ms, debut: m.index, longueur: m[0].length }
  })
}

// =============================================================
//  « Corriger tout » et les lignes de la feuille (photo analysée par PaddleOCR)
//  Dans le texte, « \u2028 » = retour à la ligne de la feuille au milieu d'une phrase
//  (voir analysePage.js). Une zone de texte ne l'affiche pas : dans l'éditeur, chaque
//  ligne de la feuille devient une vraie ligne. À l'enregistrement, on retrouve la sorte
//  de chaque retour : celle du texte d'origine si les deux lignes n'ont pas changé, sinon
//  « milieu de phrase » quand la ligne suivante continue la phrase.
// =============================================================
const SEP = '\u2028'
export const aLignesFeuille = (texte) => (texte || '').includes(SEP)

export function texteVersEdition(texte) {
  return (texte || '').replace(/\u2028/g, '\n')
}

export function editionVersTexte(edition, origine = '') {
  if (!aLignesFeuille(origine)) return edition
  // sorte de chaque retour du texte d'origine, entre deux lignes données
  const sortes = new Map()
  const re = /([^\n\u2028]*)([\n\u2028])(?=([^\n\u2028]*))/g
  let m
  while ((m = re.exec(origine))) {
    if (m[1].trim() && m[3].trim()) sortes.set(`${m[1].trim()}\u0000${m[3].trim()}`, m[2])
    if (re.lastIndex === m.index) re.lastIndex++
  }
  return edition
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((bloc) => {
      const lignes = bloc.split('\n')
      let sortie = lignes[0]
      for (let i = 1; i < lignes.length; i++) {
        const a = lignes[i - 1].trim()
        const b = lignes[i].trim()
        let sep = sortes.get(`${a}\u0000${b}`)
        if (!sep) {
          // la ligne suivante continue la phrase (pas de titre, de liste ni de réplique)
          const continue_ = typeLigne(lignes[i]).type === 'texte' && typeLigne(lignes[i - 1]).type !== 'titre' && !/[.!?…:»"]\s*$/.test(a)
          sep = continue_ ? SEP : '\n'
        }
        sortie += sep + lignes[i]
      }
      return sortie
    })
    .join('\n\n')
}
