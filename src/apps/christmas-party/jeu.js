// =============================================================
//  CHRISTMAS PARTY : règles du jeu (sans Firebase, testées).
//   • calculer(defi, reponses) → { gains: { uid: points }, detail }
//   • construireManche(banque, utilises, manche, alea, historique) → 10 défis selon la TRAME, tirés au hasard
//   • totaux(resultats), trophees(defis, resultats, manche, joueurs)
// =============================================================
import { MINI_JEUX, TRAME, estJouable, figer } from './questions.js'

export const POINTS_MAX = 1000
export const CIBLE_STOP = 10000 // « Stop à 10 secondes »
export const VISIBLE_STOP = 3000 // le chrono disparaît au bout de 3 s
const RANGS = [1000, 700, 500, 350, 250]
const PARTICIPATION = 100

// Bonne réponse : 500 à 1000 points selon la vitesse
export function pointsVitesse(ms, dureeS) {
  const total = Math.max(1, dureeS * 1000)
  const part = Math.min(1, Math.max(0, (ms || 0) / total))
  return Math.round(POINTS_MAX - (POINTS_MAX / 2) * part)
}

// Points par rang (ex æquo = même rang)
function parRang(liste, cle, sens, gains) {
  const tries = [...liste].sort((a, b) => (sens === 'asc' ? a[cle] - b[cle] : b[cle] - a[cle]))
  let rang = 0
  tries.forEach((r, i) => {
    if (i > 0 && r[cle] !== tries[i - 1][cle]) rang = i
    r.rang = rang + 1
    gains[r.uid] = RANGS[rang] ?? PARTICIPATION
  })
  return tries
}

// Une seule réponse par joueur (la première reçue)
export function uniques(reponses) {
  const vues = new Map()
  for (const r of reponses || []) if (r?.uid && !vues.has(r.uid)) vues.set(r.uid, r)
  return [...vues.values()]
}

export function calculer(defi, reponses = []) {
  const gains = {}
  const type = defi?.type
  const liste = uniques(reponses)

  if (type === 'qcm' || type === 'vraifaux') {
    const nb = type === 'vraifaux' ? 2 : (defi.choix || []).length
    const compte = Array.from({ length: nb }, () => 0)
    for (const r of liste) {
      if (Number.isInteger(r.choix) && r.choix >= 0 && r.choix < nb) compte[r.choix]++
      gains[r.uid] = r.choix === defi.bonne ? pointsVitesse(r.ms, defi.duree) : 0
    }
    return { gains, detail: { compte, bonne: defi.bonne, justes: liste.filter((r) => r.choix === defi.bonne).map((r) => r.uid) } }
  }

  if (type === 'qui') {
    const votes = {}
    for (const r of liste) if (r.choix) votes[r.choix] = (votes[r.choix] || 0) + 1
    const max = Math.max(0, ...Object.values(votes))
    const elus = max > 0 ? Object.keys(votes).filter((k) => votes[k] === max) : []
    for (const r of liste) gains[r.uid] = elus.includes(r.choix) ? 500 : 0
    return { gains, detail: { votes, elus, max } }
  }

  if (type === 'estimation') {
    const cible = Number(defi.reponse)
    const valides = liste.filter((r) => Number.isFinite(r.nombre)).map((r) => ({ uid: r.uid, nombre: r.nombre, ecart: Math.abs(r.nombre - cible) }))
    const classement = parRang(valides, 'ecart', 'asc', gains)
    for (const r of classement) if (r.ecart === 0) gains[r.uid] = 1500 // pile poil : bonus
    return { gains, detail: { cible, classement } }
  }

  if (type === 'tape' || type === 'attrape') {
    const valides = liste.filter((r) => Number.isFinite(Number(r.valeur)) && (type === 'attrape' || r.valeur > 0)).map((r) => ({ uid: r.uid, valeur: Number(r.valeur) }))
    return { gains, detail: { classement: parRang(valides, 'valeur', 'desc', gains) } }
  }

  if (type === 'stop') {
    // Le plus proche de 10,00 s gagne (valeur = temps arrêté, en ms)
    const valides = liste.filter((r) => Number(r.valeur) > 0).map((r) => ({ uid: r.uid, valeur: Number(r.valeur), ecart: Math.abs(Number(r.valeur) - CIBLE_STOP) }))
    return { gains, detail: { classement: parRang(valides, 'ecart', 'asc', gains) } }
  }

  if (type === 'course') {
    // Arrivés d'abord (au temps), puis les autres à la distance parcourue
    const valides = liste.filter((r) => Number(r.valeur) > 0).map((r) => ({
      uid: r.uid, valeur: Number(r.valeur), fini: Number.isFinite(r.finiMs) ? r.finiMs : null,
      cle: Number.isFinite(r.finiMs) ? r.finiMs : 1e9 - Number(r.valeur),
    }))
    return { gains, detail: { classement: parRang(valides, 'cle', 'asc', gains) } }
  }

  if (type === 'reflexe') {
    const rates = liste.filter((r) => r.rate).map((r) => r.uid)
    for (const uid of rates) gains[uid] = 0
    const valides = liste.filter((r) => !r.rate && Number(r.valeur) > 0).map((r) => ({ uid: r.uid, valeur: Number(r.valeur) }))
    return { gains, detail: { classement: parRang(valides, 'valeur', 'asc', gains), rates } }
  }

  return { gains, detail: {} }
}

// ---------- Les manches ----------
const REPLIS = { perso: ['culture', 'actu'], actu: ['culture', 'perso'], culture: ['actu', 'perso'] }

export function miniJeu(numero, manche) {
  const m = MINI_JEUX[numero % MINI_JEUX.length]
  return { id: `jeu-${manche}-${numero}`, cat: 'jeu', type: m.type, texte: m.titre, titre: m.titre, regle: m.regle, emoji: m.emoji, duree: m.duree, graine: Math.floor(Math.random() * 1e9) }
}

// Tire les 10 défis d'une manche (sans reprendre une question déjà jouée tant qu'il en reste)
// Mots significatifs d'un texte (pour éviter deux questions trop proches dans la même manche)
function mots(t) {
  return new Set(String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4))
}
function proches(a, b) {
  const c = [...a].filter((w) => b.has(w)).length
  return c / (a.size + b.size - c || 1) >= 0.34
}

// Tirage d'une question au hasard, avec des préférences relâchées dans l'ordre si besoin :
//   1. jamais jouée dans cette partie (sinon on recommence la catégorie)
//   2. thème différent des autres questions de la manche (ex. pas deux fois les JO)
//   3. pas jouée lors des parties précédentes (historique)
//   4. texte pas trop proche d'une autre question de la manche (ex. deux « capitale de… »)
export function choisirQuestion(jouables, cat, { deja = new Set(), historique = new Set(), themes = new Set(), textes = [] } = {}, alea = Math.random) {
  const base = jouables.filter((x) => x.cat === cat)
  if (!base.length) return null
  const neuves = base.filter((x) => !deja.has(x.id))
  const criteres = [
    (x) => !x.theme || !themes.has(x.theme),
    (x) => !historique.has(x.id),
    (x) => { const m = mots(x.texte); return !textes.some((t) => proches(m, t)) },
  ]
  for (const pool0 of [neuves, base]) {
    for (let n = criteres.length; n >= 0; n--) {
      const pool = pool0.filter((x) => criteres.slice(0, n).every((f) => f(x)))
      if (pool.length) return pool[Math.floor(alea() * pool.length)]
    }
  }
  return null
}

export function construireManche(banque, utilises = [], manche = 1, alea = Math.random, historique = []) {
  const deja = new Set(utilises)
  const hist = new Set(historique)
  const themes = new Set()
  const textes = []
  const jouables = banque.filter((x) => x.actif !== false && estJouable(x))
  let nbJeux = (manche - 1) * 2
  const defis = TRAME.map((cat, k) => {
    // Les mini-jeux gardent toujours le même ordre (course de traîneaux d'abord…)
    if (cat === 'jeu') return { ...miniJeu(nbJeux++, manche), manche, numero: k + 1 }
    const ctx = { deja, historique: hist, themes, textes }
    let x = jouables.some((y) => y.cat === cat && !deja.has(y.id)) ? choisirQuestion(jouables, cat, ctx, alea) : null
    for (const autre of REPLIS[cat]) if (!x && jouables.some((y) => y.cat === autre && !deja.has(y.id))) x = choisirQuestion(jouables, autre, ctx, alea)
    if (!x) x = choisirQuestion(jouables, cat, ctx, alea) // tout a été joué : on recommence la catégorie
    if (!x) return { ...miniJeu(nbJeux++, manche), manche, numero: k + 1 }
    deja.add(x.id)
    if (x.theme) themes.add(x.theme)
    textes.push(mots(x.texte))
    return { ...figer(x), manche, numero: k + 1 }
  })
  return { defis, utilises: [...deja] }
}

// ---------- Scores ----------
export function totaux(resultats = {}, jusqua = Infinity) {
  const t = {}
  for (const [i, r] of Object.entries(resultats)) {
    if (Number(i) > jusqua) continue
    for (const [uid, g] of Object.entries(r?.gains || {})) t[uid] = (t[uid] || 0) + (g || 0)
  }
  return t
}

// Classement général : score décroissant, puis arrivée
export function classer(joueurs, scores) {
  const avec = joueurs.map((j) => ({ ...j, score: scores[j.uid] || 0 }))
  const tries = avec.sort((a, b) => b.score - a.score || (a.rejointLe || 0) - (b.rejointLe || 0))
  let rang = 0
  return tries.map((j, i) => {
    if (i > 0 && j.score !== tries[i - 1].score) rang = i
    return { ...j, rang: rang + 1 }
  })
}

// Trophées rigolos de fin de manche : [{ emoji, titre, uid, texte }]
export function trophees(defis, resultats, manche, joueurs) {
  const indices = defis.map((d, i) => (d.manche === manche ? i : -1)).filter((i) => i >= 0 && resultats[i])
  const nom = (uid) => joueurs.find((j) => j.uid === uid)
  const out = []
  const meilleur = (compte, sens = 'max') => {
    const e = Object.entries(compte).filter(([uid]) => nom(uid))
    if (!e.length) return null
    e.sort((a, b) => (sens === 'max' ? b[1] - a[1] : a[1] - b[1]))
    return e[0]
  }

  // Éclair : le plus de bonnes réponses, puis le plus rapide
  const justes = {}
  const temps = {}
  for (const i of indices) {
    const d = defis[i]
    if (d.type !== 'qcm' && d.type !== 'vraifaux') continue
    for (const uid of resultats[i].detail?.justes || []) justes[uid] = (justes[uid] || 0) + 1
    for (const [uid, r] of Object.entries(resultats[i].rep || {})) if (Number.isFinite(r.ms)) (temps[uid] ||= []).push(r.ms)
  }
  const ecl = meilleur(justes)
  if (ecl && ecl[1] > 0) out.push({ emoji: '⚡', titre: 'Cerveau éclair', uid: ecl[0], texte: `${ecl[1]} bonne${ecl[1] > 1 ? 's' : ''} réponse${ecl[1] > 1 ? 's' : ''}` })

  // Star : le plus de votes reçus dans « Qui de nous »
  const votes = {}
  const elus = []
  for (const i of indices) {
    const d = defis[i]
    if (d.type !== 'qui') continue
    for (const [uid, v] of Object.entries(resultats[i].detail?.votes || {})) votes[uid] = (votes[uid] || 0) + v
    for (const uid of resultats[i].detail?.elus || []) if (nom(uid)) elus.push({ uid, texte: d.texte })
  }
  const star = meilleur(votes)
  if (star && star[1] > 0) out.push({ emoji: '👑', titre: 'Star de la famille', uid: star[0], texte: `${star[1]} vote${star[1] > 1 ? 's' : ''} reçu${star[1] > 1 ? 's' : ''}` })

  // Pilote : le plus de mini-jeux gagnés
  const victoires = {}
  for (const i of indices) {
    const d = defis[i]
    if (d.cat !== 'jeu') continue
    for (const r of resultats[i].detail?.classement || []) if (r.rang === 1) victoires[r.uid] = (victoires[r.uid] || 0) + 1
  }
  const pil = meilleur(victoires)
  if (pil) out.push({ emoji: '🏎️', titre: 'Pilote de traîneau', uid: pil[0], texte: `${pil[1]} mini-jeu${pil[1] > 1 ? 'x' : ''} gagné${pil[1] > 1 ? 's' : ''}` })

  // Escargot : réponses les plus lentes en moyenne
  const moy = Object.fromEntries(Object.entries(temps).filter(([, l]) => l.length >= 2).map(([uid, l]) => [uid, l.reduce((a, b) => a + b, 0) / l.length]))
  const esc = meilleur(moy)
  if (esc && Object.keys(moy).length >= 2) out.push({ emoji: '🐌', titre: 'Escargot des neiges', uid: esc[0], texte: `${(esc[1] / 1000).toFixed(1).replace('.', ',')} s par réponse en moyenne` })

  // Lanterne rouge de la manche
  const manchePts = {}
  for (const j of joueurs) manchePts[j.uid] = 0
  for (const i of indices) for (const [uid, g] of Object.entries(resultats[i].gains || {})) if (uid in manchePts) manchePts[uid] += g
  const lan = meilleur(manchePts, 'min')
  if (lan && joueurs.length >= 3) out.push({ emoji: '🧊', titre: 'Glaçon de la manche', uid: lan[0], texte: `${lan[1]} point${lan[1] > 1 ? 's' : ''} seulement` })

  return { trophees: out, elus, manchePts }
}

// ---------- Divers ----------
export function nouveauCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join('')
}

export const AVATARS = ['🎅', '🤶', '🦌', '⛄', '🎄', '🍪', '🧝', '🎁', '🔔', '⭐', '🐧', '❄️', '🍫', '🧦', '🐻‍❄️', '🦊', '🦉', '🐶', '🐱', '🦄']
export const COULEURS = ['#e11d48', '#2563eb', '#059669', '#d97706', '#7c3aed', '#ea580c', '#0891b2', '#db2777', '#65a30d', '#4f46e5', '#0d9488', '#c026d3']

export function nombreDepuis(texte) {
  const t = String(texte ?? '').replace(/[\s  ]/g, '').replace(',', '.')
  if (!t) return NaN
  return Number(t)
}

export function formaterNombre(x) {
  if (!Number.isFinite(Number(x))) return '—'
  return Number(x).toLocaleString('fr-BE', { maximumFractionDigits: 2 })
}
