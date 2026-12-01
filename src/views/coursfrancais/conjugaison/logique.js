import { FINS, SUJETS, VERBES } from './verbes.js'

// =============================================================
//  Fonctions pures du jeu (faciles à tester) : découpe radical /
//  terminaison, composition des phrases, tirage des manches.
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

export const verbesPour = (groupes) => VERBES.filter((v) => groupes.includes(v.groupe))

// Radical et terminaison de la forme i (null pour les irréguliers)
export function decoupe(verbe, i) {
  const fins = verbe.fins || FINS[verbe.groupe]
  if (!fins) return null
  const fin = fins[i]
  const forme = verbe.formes[i]
  if (!forme.endsWith(fin)) return null
  return { radical: forme.slice(0, forme.length - fin.length), terminaison: fin }
}

// « je » devient « j’ » devant une voyelle (ou un h muet)
export const elision = (forme) => VOYELLE.test(forme)
export const pronomLigne = (verbe, i, pronoms) => (i === 0 && elision(verbe.formes[0]) ? 'j’' : pronoms[i])

// Découpe une phrase : { avant, elide, verbe, apres }
export function composer(sujet, forme, comp) {
  const elide = sujet.t === 'je' && elision(forme)
  const brut = elide ? 'j’' : sujet.t
  const avant = brut.charAt(0).toUpperCase() + brut.slice(1)
  return { avant, elide, verbe: forme, apres: `${comp}.` }
}

// Quelle autre personne est la plus souvent confondue avec celle-ci ?
const CONFUSIONS = { 0: [2, 1, 5], 1: [2, 0, 4], 2: [5, 1, 0], 3: [5, 4, 2], 4: [3, 1, 5], 5: [2, 3, 4] }

// Formes fautives plausibles pour la personne p (toujours différentes de la bonne forme)
export function formesFautives(verbe, p) {
  const bonne = verbe.formes[p]
  const vues = new Set([bonne])
  const res = []
  for (const q of [...CONFUSIONS[p], 0, 1, 2, 3, 4, 5]) {
    const f = verbe.formes[q]
    if (!vues.has(f)) {
      vues.add(f)
      res.push(f)
    }
  }
  return res
}

const sujetsDe = (p) => SUJETS.filter((s) => s.p === p)
const tirerVerbes = (groupes, n, alea) => {
  const base = melanger(verbesPour(groupes), alea)
  const res = []
  while (res.length < n) res.push(...base.slice(0, n - res.length))
  return res
}

// ---------- Volet « Choisis » ----------
export function creerChoisis(groupes, n = 8, alea = Math.random) {
  return tirerVerbes(groupes, n, alea).map((verbe) => {
    const personne = piocher([0, 1, 2, 2, 3, 4, 5, 5], alea)
    const sujet = piocher(sujetsDe(personne), alea)
    const bonne = verbe.formes[personne]
    const options = melanger([bonne, ...formesFautives(verbe, personne).slice(0, 2)], alea)
    return { verbe, personne, sujet, comp: piocher(verbe.comps, alea), options, bonne }
  })
}

// ---------- Volet « Écris » ----------
//  Phrase à compléter : « Tu (danser) …… sur la piste. » L'élève tape la forme.
export function creerEcris(groupes, n = 8, alea = Math.random) {
  return tirerVerbes(groupes, n, alea).map((verbe) => {
    const personne = piocher([0, 1, 2, 2, 3, 4, 5, 5], alea)
    const sujet = piocher(sujetsDe(personne), alea)
    return { verbe, personne, sujet, comp: piocher(verbe.comps, alea), bonne: verbe.formes[personne] }
  })
}

const sansAccents = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function nettoyer(saisie) {
  const mots = saisie.toLowerCase().replace(/[’`]/g, "'").replace(/[.!?,;]/g, ' ').trim().split(/\s+/).filter(Boolean)
  // si l'élève a recopié le sujet (« tu danses »), on ne garde que le dernier mot
  const dernier = mots[mots.length - 1] || ''
  return dernier.includes("'") ? dernier.slice(dernier.lastIndexOf("'") + 1) : dernier
}

// Que penser de la réponse tapée ? { ok } ou { ok: false, type, personne? }
//  type : 'vide' | 'accent' | 'infinitif' | 'personne' | 'terminaison' | 'autre'
export function analyserReponse(ex, saisie) {
  const r = nettoyer(saisie)
  const bonne = ex.bonne.toLowerCase()
  if (!r) return { ok: false, type: 'vide' }
  if (r === bonne) return { ok: true }
  if (sansAccents(r) === sansAccents(bonne)) return { ok: false, type: 'accent' }
  if (r === ex.verbe.inf) return { ok: false, type: 'infinitif' }
  const q = ex.verbe.formes.findIndex((f) => f.toLowerCase() === r)
  if (q >= 0) return { ok: false, type: 'personne', personne: q }
  const d = decoupe(ex.verbe, ex.personne)
  if (d && d.radical && r.startsWith(d.radical.toLowerCase())) return { ok: false, type: 'terminaison' }
  return { ok: false, type: 'autre' }
}

// ---------- Volet « Conjugue » ----------
export function creerConjugue(groupes, n = 3, alea = Math.random) {
  return tirerVerbes(groupes, n, alea).map((verbe) => ({
    verbe,
    tuiles: melanger(verbe.formes.map((forme, id) => ({ id, forme })), alea),
  }))
}

// ---------- Volet « Chasse l'erreur » ----------
export function creerErreur(groupes, n = 6, alea = Math.random) {
  return tirerVerbes(groupes, n, alea).map((verbe) => {
    const personnes = melanger([0, 1, 2, 3, 4, 5], alea).slice(0, 4)
    const cible = Math.floor(alea() * personnes.length)
    const phrases = personnes.map((personne, k) => {
      const sujet = piocher(sujetsDe(personne), alea)
      const juste = verbe.formes[personne]
      const faux = k === cible
      const forme = faux ? piocher(formesFautives(verbe, personne).slice(0, 2), alea) : juste
      return { personne, sujet, comp: verbe.comps[k % verbe.comps.length], juste, forme, faux }
    })
    return { verbe, phrases, cible }
  })
}
