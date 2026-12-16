// =============================================================
//  Compta Maison › Dépenses et frais : calculs purs (aucune dépendance au site).
//
//  Un « poste » est une dépense récurrente ou une facture suivie
//  (Verisure, électricité, assurance…). Deux modes :
//   - 'fixe'     : montant identique à chaque échéance, avec un
//                  HISTORIQUE de tarifs (chaque tarif vaut « à partir
//                  du JJ/MM/AAAA »). Une augmentation = un nouveau
//                  tarif : les années passées ne bougent jamais.
//   - 'variable' : factures réelles saisies une à une (énergie, eau…).
//
//  Les dépenses passées ne sont PAS stockées une par une pour les
//  postes fixes : elles sont recalculées à partir du début, de la
//  fréquence et de l'historique de tarifs. Dates = 'AAAA-MM-JJ'.
// =============================================================

import { aujourdhui, anneeDe, moisDe, ajouterMois, moisEntre, arrondi, pad, dateLisible } from '../commun/format.js'
// Les outils communs restent accessibles depuis ce fichier (anciens imports)
export { aujourdhui, anneeDe, moisDe, ajouterMois, moisEntre, euro, euroRond, pourcent, nomMois, dateLisible, moisAnnee } from '../commun/format.js'

export const FREQUENCES = [
  { id: 'mensuel', nom: 'Chaque mois', pas: 1, parAn: 12 },
  { id: 'bimestriel', nom: 'Tous les 2 mois', pas: 2, parAn: 6 },
  { id: 'trimestriel', nom: 'Chaque trimestre', pas: 3, parAn: 4 },
  { id: 'semestriel', nom: 'Chaque semestre', pas: 6, parAn: 2 },
  { id: 'annuel', nom: 'Chaque année', pas: 12, parAn: 1 },
  { id: 'ponctuel', nom: 'Une seule fois', pas: 0, parAn: 0 },
]
const frequence = (id) => FREQUENCES.find((f) => f.id === id) || FREQUENCES[0]
export const nomFrequence = (id) => frequence(id).nom

// Couleurs : palette catégorielle validée (ordre fixe, jamais cyclée)
export const CATEGORIES = [
  { id: 'logement', nom: 'Logement', couleur: '#257de0' },
  { id: 'energie', nom: 'Énergie & eau', couleur: '#f47230' },
  { id: 'assurances', nom: 'Assurances', couleur: '#00b894' },
  { id: 'abonnements', nom: 'Abonnements & télécom', couleur: '#f2a600' },
  { id: 'transport', nom: 'Voiture & transport', couleur: '#ee7fac' },
  { id: 'sante', nom: 'Santé', couleur: '#008a17' },
  { id: 'taxes', nom: 'Taxes & impôts', couleur: '#6a4ce2' },
  { id: 'enfant', nom: 'Enfant', couleur: '#14b8c4' },
  { id: 'animaux', nom: 'Animaux', couleur: '#a16207' },
  { id: 'autre', nom: 'Autre', couleur: '#ec4647' },
]
// Un poste peut avoir plusieurs catégories : la première est la principale (couleur, graphiques, totaux)
export const categoriesDe = (poste) => (poste.categories?.length ? poste.categories : [poste.categorie || 'autre'])
export const categoriePrincipale = (poste) => {
  const id = categoriesDe(poste)[0]
  return CATEGORIES.some((x) => x.id === id) ? id : 'autre'
}
export const categorie = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1]

// ---------- Tarifs ----------
export const tarifsTries = (poste) => [...(poste.tarifs || [])].sort((a, b) => a.depuis.localeCompare(b.depuis))

// Montant en vigueur à une date donnée
export function prixA(poste, date) {
  const tarifs = tarifsTries(poste)
  if (!tarifs.length) return 0
  let courant = tarifs[0]
  for (const t of tarifs) if (t.depuis <= date) courant = t
  return courant.montant
}

export const prixActuel = (poste, aujourdhuiISO = aujourdhui()) => prixA(poste, aujourdhuiISO)

// Prix à AFFICHER pour un poste à une date : la date est ramenée dans la vie du poste
// (« une seule fois » → sa date ; pas encore commencé → 1er paiement ; terminé → dernier paiement).
// Évite d'afficher un tarif qui ne s'applique à aucun paiement réel.
export function prixAffiche(poste, dateISO = aujourdhui()) {
  let ref = dateISO
  if (poste.debut && (poste.frequence === 'ponctuel' || ref < poste.debut)) ref = poste.debut
  else if (poste.fin && ref > poste.fin) ref = poste.fin
  return prixA(poste, ref)
}

// ---------- Dépenses ----------
// Toutes les dépenses d'un poste jusqu'à une date : [{ date, montant }]
export function depenses(poste, jusquau = aujourdhui()) {
  if (poste.mode === 'variable') {
    // factures échues (date ≤ aujourd'hui) ; celles datées plus tard sont « à venir » (voir depensesPrevues)
    return [...(poste.releves || [])]
      .filter((r) => r.date <= jusquau)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ date: r.date, montant: r.montant }))
  }
  if (!poste.debut) return []
  const limite = poste.fin && poste.fin < jusquau ? poste.fin : jusquau
  const { pas } = frequence(poste.frequence)
  const jour = Number(poste.debut.slice(8, 10))
  const liste = []
  for (let k = 0; k < 2400; k++) {
    const date = k === 0 ? poste.debut : ajouterMois(poste.debut, k * pas, jour)
    if (date > limite) break
    liste.push({ date, montant: prixA(poste, date) })
    if (!pas) break
  }
  return liste
}

export const total = (liste) => arrondi(liste.reduce((s, d) => s + d.montant, 0))

// { '2026': 1234.5 } ou { '2026-03': 120 }
export function grouper(liste, parMois = false) {
  const sortie = {}
  for (const d of liste) {
    const cle = parMois ? d.date.slice(0, 7) : d.date.slice(0, 4)
    sortie[cle] = arrondi((sortie[cle] || 0) + d.montant)
  }
  return sortie
}

// Équivalent par mois d'un montant à fréquence donnée
export function equivalentMensuel(montant, freq) {
  const { parAn } = frequence(freq)
  return (montant * parAn) / 12
}

// « Terminé » = la date de fin (dernier paiement) est passée
export const estActif = (poste, aujourdhuiISO = aujourdhui()) => !poste.fin || poste.fin >= aujourdhuiISO
// Un poste à montant fixe dont le premier paiement est dans le futur n'a pas encore commencé
export const aCommence = (poste, aujourdhuiISO = aujourdhui()) => poste.mode === 'variable' || !poste.debut || poste.debut <= aujourdhuiISO
export const estEnCours = (poste, aujourdhuiISO = aujourdhui()) => estActif(poste, aujourdhuiISO) && aCommence(poste, aujourdhuiISO)

// Place d'un poste (ou d'un revenu) dans une ANNÉE donnée, pour la liste « lissé par mois » de cette année :
//  'termine' = dernier paiement avant le 1er janvier (rien compté cette année-là)
//  'futur'   = premier paiement après le 31 décembre (rien compté cette année-là)
//  'annee'   = le poste compte cette année-là (même s'il commence ou s'arrête en cours d'année)
export function situationAnnee(poste, annee) {
  if (poste.fin && anneeDe(poste.fin) < annee) return 'termine'
  const debut = poste.mode === 'variable'
    ? poste.debut || [...(poste.releves || [])].map((r) => r.date).sort()[0] || ''
    : poste.debut
  if (debut && anneeDe(debut) > annee) return 'futur'
  return 'annee'
}

// Montant d'une échéance pour l'année affichée : tarif d'aujourd'hui pour l'année en cours,
// sinon celui du dernier paiement de l'année (hausses déjà datées comprises)
export function prixPourAnnee(poste, annee, aujourdhuiISO = aujourdhui()) {
  if (annee === anneeDe(aujourdhuiISO)) return prixAffiche(poste, aujourdhuiISO)
  const dansAnnee = depenses(poste, `${annee}-12-31`).filter((d) => anneeDe(d.date) === annee)
  return dansAnnee.length ? dansAnnee[dansAnnee.length - 1].montant : prixAffiche(poste, `${annee}-12-31`)
}

// Coût mensuel « de croisière » aujourd'hui (0 pour un poste terminé ou ponctuel)
export function coutMensuelActuel(poste, aujourdhuiISO = aujourdhui()) {
  if (!estEnCours(poste, aujourdhuiISO)) return 0
  if (poste.mode === 'variable') {
    // 12 mois se terminant à la dernière facture connue (pas à aujourd'hui : des factures pas
    // encore saisies ne doivent pas faire chuter la moyenne)
    const toutes = depenses(poste).filter((d) => d.date <= aujourdhuiISO)
    if (!toutes.length) return 0
    const ref = toutes[toutes.length - 1].date
    const recentes = toutes.filter((d) => d.date > ajouterMois(ref, -12))
    const mois = Math.min(12, Math.max(1, moisEntre(recentes[0].date, ref) + 1))
    return total(recentes) / mois
  }
  return equivalentMensuel(prixActuel(poste, aujourdhuiISO), poste.frequence)
}

export const coutAnnuelActuel = (poste, aujourdhuiISO = aujourdhui()) => coutMensuelActuel(poste, aujourdhuiISO) * 12

// Dates de début et de fin d'un poste, dites par rapport à aujourd'hui
export function infoDates(poste, auj = aujourdhui()) {
  const mmaa = (d) => `${d.slice(5, 7)}/${d.slice(0, 4)}`
  if (poste.mode !== 'variable' && poste.debut && poste.debut > auj) return ` · dès le ${dateLisible(poste.debut)}${poste.fin ? `, jusqu’en ${mmaa(poste.fin)}` : ''}`
  if (poste.fin) return poste.fin >= auj ? ` · jusqu’en ${mmaa(poste.fin)}` : ` · arrêté en ${mmaa(poste.fin)}`
  return ''
}

// ---------- Prévisions (années à venir) ----------
// Toutes les dépenses d'un poste sur une année entière, y compris celles pas encore payées :
//  - poste fixe : échéances prévues au tarif en vigueur (hausses déjà datées dans le futur comprises) ;
//    celles qui ne sont pas encore échues sont marquées « prevu »
//  - poste variable : factures déjà notées + coût mensuel actuel reconduit sur les mois à venir
export function depensesPrevues(poste, annee, aujourdhuiISO = aujourdhui()) {
  const dansAnnee = (d) => anneeDe(d.date) === annee
  if (poste.mode !== 'variable') {
    return depenses(poste, `${annee}-12-31`).filter(dansAnnee).map((d) => (d.date > aujourdhuiISO ? { ...d, prevu: true } : d))
  }
  const reelles = depenses(poste, aujourdhuiISO).filter(dansAnnee)
  // factures déjà notées mais datées plus tard : « à venir »
  const aVenir = [...(poste.releves || [])]
    .filter((r) => r.date > aujourdhuiISO && anneeDe(r.date) === annee)
    .map((r) => ({ date: r.date, montant: r.montant, prevu: true }))
  const mensuel = coutMensuelActuel(poste, aujourdhuiISO)
  const sortie = [...reelles.map((d) => ({ ...d })), ...aVenir]
  for (let m = 1; m <= 12 && mensuel > 0; m++) {
    const cle = `${annee}-${pad(m)}`
    const date = `${cle}-15`
    // pas de reconduction : mois passé/en cours, après la fin, ou mois qui a déjà sa facture (échue ou à venir)
    if (cle <= aujourdhuiISO.slice(0, 7) || (poste.fin && date > poste.fin) || sortie.some((d) => d.date.startsWith(cle))) continue
    sortie.push({ date, montant: arrondi(mensuel), prevu: true })
  }
  return sortie
}

// Total d'un poste sur une année ENTIÈRE (déjà payé + à venir) : base du montant lissé (÷ 12)
export const totalAnnee = (poste, annee, aujourdhuiISO = aujourdhui()) => total(depensesPrevues(poste, annee, aujourdhuiISO))

export function toutesDepensesPrevues(postes, annee, aujourdhuiISO = aujourdhui()) {
  return postes.flatMap((p) =>
    depensesPrevues(p, annee, aujourdhuiISO).map((d) => ({ ...d, poste: p.id, categorie: categoriePrincipale(p), beneficiaire: (p.beneficiaire || '').trim() }))
  )
}

// Années à venir à proposer : l'année suivante, et jusqu'à la fin des crédits en cours (15 ans max)
export function anneesFutures(postes, aujourdhuiISO = aujourdhui()) {
  const courante = anneeDe(aujourdhuiISO)
  const fins = postes.filter((p) => p.fin && estActif(p, aujourdhuiISO)).map((p) => anneeDe(p.fin))
  const derniere = Math.min(courante + 15, Math.max(courante + 1, ...fins))
  return Array.from({ length: derniere - courante }, (_, i) => courante + 1 + i)
}

// Prochain paiement d'un poste à montant fixe (ou null s'il n'y en a plus)
export function prochaineEcheance(poste, aujourdhuiISO = aujourdhui()) {
  if (poste.mode === 'variable' || !poste.debut || !estActif(poste, aujourdhuiISO)) return null
  const suivante = depenses(poste, ajouterMois(aujourdhuiISO, 13)).find((d) => d.date > aujourdhuiISO)
  return suivante || null
}

// Aperçu des échéances d'un poste fixe en cours de saisie (vérification des dates dans le formulaire)
export function apercuEcheances({ frequence: freq, debut, fin, montant }) {
  if (!debut) return null
  const { pas } = frequence(freq)
  const poste = { mode: 'fixe', frequence: freq, debut, fin, tarifs: [{ id: 'a', depuis: debut, montant: montant || 0 }] }
  const jour = Number(debut.slice(8, 10))
  if (!fin) return { jour, pas, nombre: null, premiere: debut, derniere: null, total: null }
  const liste = depenses(poste, fin)
  if (!liste.length) return { jour, pas, nombre: 0, premiere: debut, derniere: null, total: 0 }
  return { jour, pas, nombre: liste.length, premiere: liste[0].date, derniere: liste[liste.length - 1].date, total: total(liste) }
}

// Effet d'un nouveau tarif daté « depuis » (formulaire « le montant a changé ») :
//  premier = premier paiement qui prendra le nouveau montant
//  avant   = paiement juste avant cette date (il garde l'ancien montant), s'il y en a un
export function effetTarif(poste, depuis) {
  if (poste.mode === 'variable' || !poste.debut || !depuis) return { premier: null, avant: null }
  const liste = depenses(poste, ajouterMois(depuis, 25))
  const premier = liste.find((d) => d.date >= depuis) || null
  const avants = liste.filter((d) => d.date < depuis)
  return { premier, avant: avants.length ? avants[avants.length - 1] : null }
}

// Engagement à durée limitée (crédit…) : ce qu'il reste à payer jusqu'à la date de fin
export function restantAPayer(poste, aujourdhuiISO = aujourdhui()) {
  if (poste.mode === 'variable' || !poste.fin || poste.fin <= aujourdhuiISO) return { montant: 0, nombre: 0 }
  const futurs = depenses(poste, poste.fin).filter((d) => d.date > aujourdhuiISO)
  return { montant: total(futurs), nombre: futurs.length }
}

// Noms déjà utilisés dans « à qui je paie », les plus fréquents d'abord (mémoire pour la saisie)
export function beneficiairesConnus(postes) {
  const compte = new Map()
  for (const p of postes) {
    const nom = (p.beneficiaire || '').trim()
    if (nom) compte.set(nom, (compte.get(nom) || 0) + 1)
  }
  return [...compte.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([nom]) => nom)
}

// ---------- Évolution des prix ----------
// Changements de tarif d'un poste fixe : [{ id, depuis, avant, apres, pct }]
export function changements(poste) {
  const t = tarifsTries(poste)
  const sortie = []
  for (let i = 1; i < t.length; i++) {
    const avant = t[i - 1].montant
    sortie.push({ id: t[i].id, depuis: t[i].depuis, avant, apres: t[i].montant, pct: avant ? ((t[i].montant - avant) / avant) * 100 : 0 })
  }
  return sortie
}

// Points de la courbe de prix : tarifs (fixe) ou factures (variable)
export function pointsPrix(poste, aujourdhuiISO = aujourdhui()) {
  if (poste.mode === 'variable') return depenses(poste, aujourdhuiISO).map((d) => ({ date: d.date, valeur: d.montant }))
  return tarifsTries(poste).filter((t) => t.depuis <= aujourdhuiISO).map((t) => ({ date: t.depuis, valeur: t.montant }))
}

// Combien les changements de prix ont coûté (ou fait gagner) par rapport au tout premier tarif
export function surcout(poste, aujourdhuiISO = aujourdhui()) {
  if (poste.mode === 'variable') return 0
  const t = tarifsTries(poste)
  if (t.length < 2) return 0
  const initial = t[0].montant
  return arrondi(depenses(poste, aujourdhuiISO).reduce((s, d) => s + (d.montant - initial), 0))
}

// Variation du prix initial au prix actuel, en %
export function variationTotale(poste, aujourdhuiISO = aujourdhui()) {
  const pts = pointsPrix(poste, aujourdhuiISO)
  if (pts.length < 2 || !pts[0].valeur) return null
  return ((pts[pts.length - 1].valeur - pts[0].valeur) / pts[0].valeur) * 100
}

// ---------- Vue d'ensemble ----------
// Toutes les dépenses de tous les postes : [{ date, montant, poste, categorie }]
export function toutesDepenses(postes, aujourdhuiISO = aujourdhui()) {
  return postes.flatMap((p) => depenses(p, aujourdhuiISO).map((d) => ({ ...d, poste: p.id, categorie: categoriePrincipale(p), beneficiaire: (p.beneficiaire || '').trim() })))
}

export function anneesCouvertes(postes, aujourdhuiISO = aujourdhui()) {
  const debuts = postes.map((p) => depenses(p, aujourdhuiISO)[0]?.date).filter(Boolean)
  const fin = anneeDe(aujourdhuiISO)
  const debut = debuts.length ? Math.min(...debuts.map(anneeDe)) : fin
  return Array.from({ length: fin - debut + 1 }, (_, i) => debut + i)
}

// Hausses (ou baisses) de tarif dans les N derniers mois, les plus récentes d'abord
export function changementsRecents(postes, mois = 12, aujourdhuiISO = aujourdhui()) {
  const depuis = ajouterMois(aujourdhuiISO, -mois)
  return postes
    .flatMap((p) => changements(p).map((c) => ({ ...c, poste: p })))
    .filter((c) => c.depuis > depuis && c.depuis <= aujourdhuiISO)
    .sort((a, b) => b.depuis.localeCompare(a.depuis))
}

// ---------- Modifications de l'historique (renvoient de nouveaux tableaux) ----------
export const nouvelId = () => Math.random().toString(36).slice(2, 10)

export function avecTarif(poste, { depuis, montant }) {
  const sans = (poste.tarifs || []).filter((t) => t.depuis !== depuis) // même date = on remplace
  return [...sans, { id: nouvelId(), depuis, montant }].sort((a, b) => a.depuis.localeCompare(b.depuis))
}
export const sansTarif = (poste, id) => (poste.tarifs || []).filter((t) => t.id !== id)
export const avecReleve = (poste, releve) => [...(poste.releves || []), { id: nouvelId(), ...releve }].sort((a, b) => a.date.localeCompare(b.date))
export const sansReleve = (poste, id) => (poste.releves || []).filter((r) => r.id !== id)
