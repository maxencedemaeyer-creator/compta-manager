import { depenses, depensesPrevues } from '../depenses/depensesCalc.js'

// =============================================================
//  Compta Maison › Revenus : calculs.
//  Un revenu a la même forme qu'un poste de dépense à montant fixe
//  (début, fréquence, fin, historique de montants) : on réutilise donc
//  le calendrier de depenses/depensesCalc.js (échéances, hausses,
//  prévisions…). Seul ajout : « qui gagne ».
// =============================================================

// Les deux personnes de la maison (couleurs de la palette catégorielle, ordre fixe)
export const PERSONNES = [
  { id: 'maxence', nom: 'Maxence', couleur: '#257de0' },
  { id: 'julie', nom: 'Julie', couleur: '#ee7fac' },
  { id: 'couple', nom: 'Couple', couleur: '#00b894' }, // rentrée attribuée aux deux
]
// Les revenus à retenir sont ceux du couple : Maxence + Julie + Couple (tout est additionné).
// Rentrée ponctuelle (prime, remboursement…) = fréquence « Une seule fois » à la date indiquée.
export const estPonctuel = (revenu) => revenu.frequence === 'ponctuel'
export const personne = (id) => PERSONNES.find((p) => p.id === id) || { id: id || 'autre', nom: id || 'Non précisé', couleur: '#94a3b8' }

// Tous les revenus d'une année entière (perçus + à venir), avec « qui gagne »
export function toutesRecettes(revenus, annee, aujourdhuiISO) {
  return revenus.flatMap((r) => depensesPrevues(r, annee, aujourdhuiISO).map((d) => ({ ...d, revenu: r.id, personne: r.quiGagne || '' })))
}

// Tout ce qui a été perçu jusqu'à aujourd'hui
export function recettesPercues(revenus, aujourdhuiISO) {
  return revenus.flatMap((r) => depenses(r, aujourdhuiISO).map((d) => ({ ...d, revenu: r.id, personne: r.quiGagne || '' })))
}
