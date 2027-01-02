// =============================================================
//  Appli « Lis-moi » : traducteur (Max, janv. 2027)
//  Le texte est envoyé à /api/traduire, qui le fait traduire par un vrai service de traduction
//  (voir api/_traduction.js) : il faut internet ; rien n'est enregistré.
//   - traduireTexte(texte, de, vers)      : ligne par ligne, la mise en page est gardée
//   - traduireMot(texte, debut, fin, …)   : un mot DANS sa phrase (« avocat » : le fruit ou le métier)
//   - langueDe(texte)                     : devine la langue (clé de LANGUES)
//  Ajouter une langue : une entrée dans LANGUES, ses petits mots dans PETITS_MOTS,
//  et son code dans api/_traduction.js.
// =============================================================
import { sansMarques, typeLigne } from './miseEnPage.js'

// voix : accents acceptés pour l'écoute, du préféré au moins bon
export const LANGUES = {
  fr: { nom: 'Français', drapeau: '🇫🇷', voix: ['fr-BE', 'fr-FR'], invite: 'Écris ton texte ici…' },
  en: { nom: 'Anglais', drapeau: '🇬🇧', voix: ['en-GB', 'en-US'], invite: 'Write your text here…' },
  nl: { nom: 'Néerlandais', drapeau: '🇳🇱', voix: ['nl-BE', 'nl-NL'], invite: 'Schrijf hier je tekst…' },
  es: { nom: 'Espagnol', drapeau: '🇪🇸', voix: ['es-ES'], invite: 'Escribe tu texto aquí…' },
  pt: { nom: 'Portugais', drapeau: '🇵🇹', voix: ['pt-PT'], invite: 'Escreve o teu texto aqui…' },
  'pt-br': { nom: 'Portugais (Brésil)', drapeau: '🇧🇷', voix: ['pt-BR'], invite: 'Escreva seu texto aqui…' },
  ro: { nom: 'Roumain', drapeau: '🇷🇴', voix: ['ro-RO'], invite: 'Scrie textul tău aici…' },
  pl: { nom: 'Polonais', drapeau: '🇵🇱', voix: ['pl-PL'], invite: 'Wpisz tutaj swój tekst…' },
  ar: { nom: 'Arabe', drapeau: '🇸🇦', voix: ['ar-SA', 'ar-001'], sens: 'rtl', invite: 'اكتب نصك هنا…' },
}
/** Attributs HTML d'un texte dans cette langue (l'arabe s'écrit de droite à gauche) */
export const attributsLangue = (l) => ({ lang: l, dir: LANGUES[l]?.sens || 'ltr' })

// ---------- Langue choisie (gardée sur la tablette) ----------
const CLE_LANGUE = 'lisMoi_langueTraduction'
export function langueChoisie() {
  try {
    const l = localStorage.getItem(CLE_LANGUE)
    return LANGUES[l] ? l : 'en'
  } catch {
    return 'en'
  }
}
export function retenirLangue(l) {
  try {
    localStorage.setItem(CLE_LANGUE, l)
  } catch {
    /* navigation privée */
  }
}
/** Vers quelle langue traduire un texte écrit en `de` : la langue choisie, sinon le français (ou l'anglais) */
export const cibleDepuis = (de, choix = langueChoisie()) => (choix !== de ? choix : de === 'fr' ? 'en' : 'fr')

// L'ancien traducteur gardait ≈ 50 Mo sur la tablette : on rend la place
globalThis.caches?.delete('lis-moi-traduction-v1').catch(() => {})

// ---------- Appel du service ----------
export class ErreurTraduction extends Error {}
async function demander(corps) {
  let rep
  try {
    rep = await fetch('/api/traduire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
  } catch {
    throw new ErreurTraduction('Pas de connexion internet : le traducteur en a besoin.')
  }
  const r = await rep.json().catch(() => null)
  if (!rep.ok || !r || r.erreur) throw new ErreurTraduction(r?.erreur || 'Le traducteur ne répond pas. Réessaie dans un instant.')
  return r
}

// ---------- Texte entier ----------
const memoire = new Map() // « fr-en|ligne » → traduction (déjà faite pendant cette visite)
const LOT = { lignes: 12, caracteres: 1500 } // petits lots : les premières lignes s'affichent vite

/** Découpe un texte de Lis-moi en lignes à traduire : [{ type, niveau, puce, source }] */
export function lignesATraduire(texte) {
  return (texte || '')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const { type, niveau, marque, debutMarque } = typeLigne(l)
      const puce = type === 'liste' || type === 'tiret' ? l.slice(debutMarque, marque).trim() : ''
      return { type, niveau, puce, source: sansMarques(l.slice(marque)).replace(/\u2028/g, ' ').replace(/\s+/g, ' ').trim() }
    })
    .filter((l) => l.source)
}

/** Traduit tout le texte ; onLignes(lignes traduites jusqu'ici) au fur et à mesure. */
export async function traduireTexte(texte, de, vers, { onLignes = () => {}, annule = () => false } = {}) {
  const cle = (l) => `${de}-${vers}|${l.source}`
  // rien à traduire (« ______ », « 12 ») : recopié tel quel
  const lignes = lignesATraduire(texte).map((l) => ({ ...l, cible: /\p{L}/u.test(l.source) ? (memoire.get(cle(l)) ?? null) : l.source }))
  onLignes([...lignes])
  const aFaire = lignes.filter((l) => l.cible === null)
  while (aFaire.length && !annule()) {
    const lot = []
    let taille = 0
    while (aFaire.length && lot.length < LOT.lignes && (!lot.length || taille + aFaire[0].source.length < LOT.caracteres)) {
      taille += aFaire[0].source.length
      lot.push(aFaire.shift())
    }
    const { traductions: res } = await demander({ textes: lot.map((l) => l.source), de, vers })
    if (memoire.size > 2000) memoire.clear()
    lot.forEach((l, i) => {
      l.cible = res[i]
      memoire.set(cle(l), l.cible)
    })
    onLignes([...lignes])
  }
  return lignes
}

// ---------- Un mot ----------
/** Traduit le mot texte[debut, fin[ dans sa phrase [phrase.debut, phrase.fin[ → { mot, phrase } */
export async function traduireMot(texte, debut, fin, phrase, de, vers) {
  // (marques de mise en page retirées sur la phrase entière : « **avocat** » les a de part et d'autre du mot)
  const marquee = `${texte.slice(phrase.debut, debut)}\uE000${texte.slice(debut, fin)}\uE000${texte.slice(fin, phrase.fin)}`
  const [avant, mot, apres] = sansMarques(marquee)
    .replace(/\u2028/g, ' ')
    .replace(/^\s*(?:(?:\^\^|>>)\s+)?(?:#+|[•●▪◦*·])\s+/, '')
    .split('\uE000')
  const cle = `${de}-${vers}|${avant}[[${mot}]]${apres}`
  if (!memoire.has(cle)) {
    if (/\p{L}/u.test(avant + apres)) memoire.set(cle, await demander({ mot, avant, apres, de, vers }))
    else memoire.set(cle, { mot: (await demander({ textes: [mot], de, vers })).traductions[0], phrase: null })
  }
  return memoire.get(cle)
}

// ---------- Langue d'un texte ----------
// Petits mots et lettres propres à chaque langue (le portugais du Brésil ne se distingue pas : « pt »)
const PETITS_MOTS = {
  fr: 'le la les un une des de du et est dans que qui il elle on nous vous je tu ne pas pour avec sur ce cette son sa ses au aux en par plus mais ou où sont était',
  en: 'the a an of and is in that who he she it we you i not for with on this his her their at by more but or are was were to my your they have has be do does',
  nl: 'de het een van en is in dat die hij zij ze wij we je jij ik niet voor met op dit zijn haar hun aan bij meer maar of waren was naar mijn jouw er heeft hebben wordt ook',
  es: 'el la los las un una de del y es en que quien él ella nosotros yo tú no para con sobre este esta su sus al por más pero o son era está hay muy mi se lo',
  pt: 'o a os as um uma de do da dos das e é em no na que quem ele ela nós eu tu não para com sobre este esta seu sua ao à por mais mas ou são era está há muito meu minha se',
  ro: 'un o de și este e în că care el ea noi eu tu nu pentru cu pe acest această său sa la prin mai dar sau sunt era au fost foarte mea meu se din lui ale',
  pl: 'i w z na do nie to jest się że który która on ona my ja ty dla o ten ta jego jej przez ale lub są był była było bardzo mój moja jak po od za ma',
}
const MOTS_DE = Object.fromEntries(Object.entries(PETITS_MOTS).map(([l, m]) => [l, new Set(m.split(' '))]))
const LETTRES_DE = { fr: /[èêëîïùûœ]|ç[aou]/, es: /[ñ¿¡]/, pt: /[ãõ]/, ro: /[ășțşţ]/, pl: /[ąęłńśźż]/, nl: /ij|aa|oe[^u]|sch/, en: /^(?:\w+ing|th\w+)$/ }
export function langueDe(texte) {
  const t = sansMarques(texte || '').toLowerCase().slice(0, 6000)
  const arabes = (t.match(/\p{Script=Arabic}/gu) || []).length
  if (arabes > (t.match(/\p{Script=Latin}/gu) || []).length) return 'ar'
  const mots = (t.match(/[\p{L}¿¡]+/gu) || []).slice(0, 600)
  let meilleure = 'fr' // à égalité, le français
  let record = 0
  for (const l of Object.keys(MOTS_DE)) {
    const points = mots.reduce((n, m) => n + (MOTS_DE[l].has(m) ? 1 : 0) + (LETTRES_DE[l].test(m) ? 0.5 : 0), 0)
    if (points > record) {
      record = points
      meilleure = l
    }
  }
  return meilleure
}

// ---------- Voix ----------
// Les voix de l'appareil (iPad, Android, ordinateur). Sans voix pour cette langue : pas de bouton
// d'écoute, plutôt qu'un texte arabe lu par une voix française.
const normal = (v) => v.lang.replace('_', '-').toLowerCase()
export function voixPour(langue) {
  const dispo = globalThis.speechSynthesis?.getVoices() || []
  for (const accent of LANGUES[langue].voix) {
    const v = dispo.filter((x) => normal(x) === accent.toLowerCase())
    if (v.length) return v.find((x) => x.localService) || v[0]
  }
  return dispo.find((x) => normal(x).split('-')[0] === langue.split('-')[0]) || null
}
export function dire(texte, langue, { vitesse = 0.9, onFin = () => {} } = {}) {
  const synthese = globalThis.speechSynthesis
  const voix = synthese && voixPour(langue)
  if (!voix) return false
  synthese.cancel()
  const u = new SpeechSynthesisUtterance(texte)
  u.voice = voix
  u.lang = voix.lang
  u.rate = vitesse
  u.onend = onFin
  u.onerror = onFin
  synthese.speak(u)
  return true
}
export const seTaire = () => globalThis.speechSynthesis?.cancel()
