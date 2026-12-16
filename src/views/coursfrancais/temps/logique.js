import { AUX, COMPOSES, SIMPLES, SUJETS, TEMPS, VERBES, estCompose } from './donnees.js'

// =============================================================
//  Fonctions pures du jeu (faciles à tester) : fabrication des formes
//  composées, tirage des quatre volets.
// =============================================================
const VOYELLE = /^[aeiouyhàâéèêëîïôöûüœ]/i

export function melanger(liste, alea = Math.random) {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const piocher = (liste, alea = Math.random) => liste[Math.floor(alea() * liste.length)]
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Temps simple de l'auxiliaire pour un temps composé (ex. 'pqp' -> 'imparfait')
export const tempsAux = (compose) => COMPOSES.find((t) => t.id === compose).aux
// Temps composé fabriqué par un temps simple (ex. 'imparfait' -> 'pqp')
export const composeDe = (simple) => TEMPS.find((t) => t.id === simple).compose

// Participe passé accordé (avec être, il s'accorde avec le sujet)
export function accord(verbe, sujet) {
  if (verbe.aux !== 'etre') return verbe.pp
  return verbe.pp + (sujet.f ? 'e' : '') + (sujet.pl ? 's' : '')
}

// Début de phrase : sujet (élidé si besoin), précédé de « Il faut que » au subjonctif
export function debut(sujet, motSuivant, subjonctif) {
  let s = sujet.t
  if (s === 'je' && VOYELLE.test(motSuivant)) s = 'j’'
  if (!subjonctif) return majuscule(s)
  if (/^(il|elle|ils|elles)$/.test(s)) return `Il faut qu’${s}`
  return `Il faut que ${s}`
}

// Une forme composée complète, en morceaux pour l'affichage
//  -> { temps, verbe, sujet, avant, aux, pp, apres, tempsAux }
export function forme(verbe, sujet, compose, comp) {
  const ta = tempsAux(compose)
  const aux = AUX[verbe.aux][ta][sujet.p]
  return { type: 'compose', temps: compose, tempsAux: ta, verbe, sujet, avant: debut(sujet, aux, ta === 'subj'), aux, pp: accord(verbe, sujet), apres: `${comp}.` }
}

// « j’ » se colle au mot suivant, les autres sujets sont suivis d'une espace
export const colle = (avant) => avant.endsWith('’')

// Texte brut de la forme verbale (pour les tests et les messages)
export function texte(f) {
  const verbe = f.type === 'compose' ? `${f.aux} ${f.pp}` : f.v
  return `${f.avant}${colle(f.avant) ? '' : ' '}${verbe} ${f.apres}`
}

// ---------- Tirages ----------
function suiteVerbes(n, alea, filtre = () => true) {
  const base = melanger(VERBES.filter(filtre), alea)
  const res = []
  while (res.length < n) res.push(...base.slice(0, n - res.length))
  return res
}
// Tous les temps composés, à peu près autant de fois chacun
function suiteTemps(n, alea, liste = COMPOSES) {
  const res = []
  while (res.length < n) res.push(...melanger(liste.map((t) => t.id), alea))
  return res.slice(0, n)
}
function composeAuHasard(verbe, temps, alea, sujets = SUJETS) {
  return forme(verbe, piocher(sujets, alea), temps, piocher(verbe.comps, alea))
}
function simplesAuHasard(n, alea, nbPieges) {
  const pieges = melanger(SIMPLES.filter((s) => s.piege), alea).slice(0, nbPieges)
  const autres = melanger(SIMPLES.filter((s) => !s.piege), alea).slice(0, n - pieges.length)
  return [...pieges, ...autres].map((s) => ({ type: 'simple', temps: s.t, ...s }))
}

// ---------- Volet 1 « Simple ou composé ? » ----------
export function creerTri(n = 10, alea = Math.random) {
  const nbComposes = Math.ceil(n / 2)
  const temps = suiteTemps(nbComposes, alea)
  const composes = suiteVerbes(nbComposes, alea).map((v, i) => composeAuHasard(v, temps[i], alea))
  const simples = simplesAuHasard(n - nbComposes, alea, 2)
  return melanger([...composes, ...simples], alea)
}

// ---------- Volet 2 « L'auxiliaire » ----------
//  Choisir la bonne forme de l'auxiliaire pour un temps composé donné.
//  Pas de « je » ici : « j’ » trahirait la réponse (j’ai / je suis).
const SANS_JE = SUJETS.filter((s) => s.t !== 'je')
export function optionsAux(f, alea = Math.random) {
  const autreAux = f.verbe.aux === 'avoir' ? 'etre' : 'avoir'
  const bonne = f.aux
  const pieges = [
    AUX[autreAux][f.tempsAux][f.sujet.p], // bon temps, mauvais auxiliaire
    ...melanger(TEMPS.filter((t) => t.id !== f.tempsAux), alea).map((t) => AUX[f.verbe.aux][t.id][f.sujet.p]), // bon auxiliaire, mauvais temps
  ]
  const vus = new Set([bonne])
  const res = [bonne]
  for (const p of pieges) {
    if (res.length >= 3) break
    if (!vus.has(p)) {
      vus.add(p)
      res.push(p)
    }
  }
  return melanger(res, alea)
}
export function creerAux(n = 8, alea = Math.random) {
  const temps = suiteTemps(n, alea)
  return suiteVerbes(n, alea).map((v, i) => {
    const f = composeAuHasard(v, temps[i], alea, SANS_JE)
    return { ...f, options: optionsAux(f, alea), bonne: f.aux }
  })
}

// ---------- Volet 3 « Le participe passé » ----------
export function optionsPP(f, alea = Math.random) {
  const bonne = f.pp
  const pieges = []
  if (f.pp !== f.verbe.pp) pieges.push(f.verbe.pp) // oubli de l'accord avec être
  pieges.push(f.verbe.inf, ...melanger(f.verbe.faux, alea))
  const res = [bonne]
  for (const p of pieges) {
    if (res.length >= 3) break
    if (!res.includes(p)) res.push(p)
  }
  return melanger(res, alea)
}
export function creerPP(n = 8, alea = Math.random) {
  const temps = suiteTemps(n, alea)
  // un peu plus de verbes avec être, pour travailler l'accord
  const etre = suiteVerbes(Math.ceil(n * 0.4), alea, (v) => v.aux === 'etre')
  const avoir = suiteVerbes(n - etre.length, alea, (v) => v.aux === 'avoir')
  return melanger([...etre, ...avoir], alea).map((v, i) => {
    const f = composeAuHasard(v, temps[i], alea)
    return { ...f, options: optionsPP(f, alea), bonne: f.pp }
  })
}

// ---------- Volet 4 « Quel est ce temps ? » ----------
//  4 noms de temps : le bon, son « jumeau » (simple <-> composé) et 2 autres du même genre.
export function optionsTemps(f, alea = Math.random) {
  const jumeau = estCompose(f.temps) ? tempsAux(f.temps) : composeDe(f.temps)
  const memeGenre = (estCompose(f.temps) ? COMPOSES : TEMPS).map((t) => t.id).filter((id) => id !== f.temps)
  return melanger([f.temps, jumeau, ...melanger(memeGenre, alea).slice(0, 2)], alea)
}
export function creerQuelTemps(n = 10, alea = Math.random) {
  const nbComposes = Math.round(n * 0.6)
  const temps = suiteTemps(nbComposes, alea)
  const composes = suiteVerbes(nbComposes, alea).map((v, i) => composeAuHasard(v, temps[i], alea))
  const simples = simplesAuHasard(n - nbComposes, alea, 1)
  return melanger([...composes, ...simples], alea).map((f) => ({ ...f, options: optionsTemps(f, alea) }))
}
