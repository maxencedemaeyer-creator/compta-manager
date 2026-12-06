// =============================================================
//  Compta Maison : calculs purs (aucune dépendance au site).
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
  { id: 'autre', nom: 'Autre', couleur: '#ec4647' },
]
// Un poste peut avoir plusieurs catégories : la première est la principale (couleur, graphiques, totaux)
export const categoriesDe = (poste) => (poste.categories?.length ? poste.categories : [poste.categorie || 'autre'])
export const categoriePrincipale = (poste) => {
  const id = categoriesDe(poste)[0]
  return CATEGORIES.some((x) => x.id === id) ? id : 'autre'
}
export const categorie = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1]

// ---------- Dates ----------
const pad = (n) => String(n).padStart(2, '0')
export function aujourdhui() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const anneeDe = (date) => Number(String(date).slice(0, 4))
export const moisDe = (date) => Number(String(date).slice(5, 7))

// date + n mois, en gardant le jour d'origine (ramené à la fin du mois si besoin : 31 → 30/28)
export function ajouterMois(date, n, jourVoulu) {
  const [a, m, j] = date.split('-').map(Number)
  const total = a * 12 + (m - 1) + n
  const an = Math.floor(total / 12)
  const mo = (total % 12) + 1
  const dernier = new Date(an, mo, 0).getDate()
  return `${an}-${pad(mo)}-${pad(Math.min(jourVoulu || j, dernier))}`
}

// Nombre de mois entiers entre deux dates (a ≤ b)
export function moisEntre(a, b) {
  return (anneeDe(b) - anneeDe(a)) * 12 + (moisDe(b) - moisDe(a)) - (Number(b.slice(8, 10)) < Number(a.slice(8, 10)) ? 1 : 0)
}

const arrondi = (x) => Math.round(x * 100) / 100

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

// ---------- Dépenses ----------
// Toutes les dépenses d'un poste jusqu'à une date : [{ date, montant }]
export function depenses(poste, jusquau = aujourdhui()) {
  if (poste.mode === 'variable') {
    // toutes les factures notées comptent, même datées plus tard (échéance à venir) : sinon elles
    // seraient listées sur la page du poste mais absentes des totaux et graphiques
    return [...(poste.releves || [])]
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

export const estActif = (poste, aujourdhuiISO = aujourdhui()) => !poste.fin || poste.fin >= aujourdhuiISO

// Coût mensuel « de croisière » aujourd'hui (0 pour un poste terminé ou ponctuel)
export function coutMensuelActuel(poste, aujourdhuiISO = aujourdhui()) {
  if (!estActif(poste, aujourdhuiISO)) return 0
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
  const mensuel = coutMensuelActuel(poste, aujourdhuiISO)
  const sortie = reelles.map((d) => ({ ...d }))
  for (let m = 1; m <= 12 && mensuel > 0; m++) {
    const cle = `${annee}-${pad(m)}`
    const date = `${cle}-15`
    if (cle <= aujourdhuiISO.slice(0, 7) || (poste.fin && date > poste.fin) || reelles.some((d) => d.date.startsWith(cle))) continue
    sortie.push({ date, montant: arrondi(mensuel), prevu: true })
  }
  return sortie
}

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

// ---------- Affichage ----------
const fmt2 = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' })
const fmt0 = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const euro = (x) => fmt2.format(Number.isFinite(x) ? x : 0)
export const euroRond = (x) => fmt0.format(Number.isFinite(x) ? x : 0)
export const pourcent = (x) => `${x > 0 ? '+' : ''}${x.toLocaleString('fr-BE', { maximumFractionDigits: 1 })} %`
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const nomMois = (m) => MOIS[m - 1]
export const dateLisible = (date) => (date ? `${Number(date.slice(8, 10))} ${MOIS[moisDe(date) - 1]} ${anneeDe(date)}` : '')
export const moisAnnee = (cle) => `${MOIS[Number(cle.slice(5, 7)) - 1]} ${cle.slice(0, 4)}`
