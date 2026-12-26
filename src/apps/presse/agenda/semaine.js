import { decalerJour } from '../dates.js'

// =============================================================
//  Calcul de la semaine affichée (lundi → dimanche), sans écran.
// =============================================================
export function lundiDe(jour) {
  const n = new Date(`${jour}T12:00:00Z`).getUTCDay()
  return decalerJour(jour, -((n + 6) % 7))
}

const ordre = (a, b) => a.debut.localeCompare(b.debut) || (a.heure || '00').localeCompare(b.heure || '00')

// Semaine en cours : ce qui reste à voir d'abord, le passé à part.
export function semaine(evenements, lundi, aujourdhui) {
  const dimanche = decalerJour(lundi, 6)
  const depart = aujourdhui > lundi && aujourdhui <= dimanche ? aujourdhui : lundi
  const deLaSemaine = evenements.filter((e) => e.debut <= dimanche && e.fin >= lundi).sort(ordre)
  const jours = []
  for (let j = depart; j <= dimanche; j = decalerJour(j, 1)) {
    const liste = deLaSemaine.filter((e) => e.debut === j)
    if (liste.length) jours.push({ jour: j, liste })
  }
  return {
    enCours: deLaSemaine.filter((e) => e.debut < depart && e.fin >= depart),
    jours,
    passes: deLaSemaine.filter((e) => e.fin < depart),
  }
}

// Les prochains grands rendez-vous après cette semaine
export const bientot = (evenements, lundi, nombre = 5) => {
  const dimanche = decalerJour(lundi, 6)
  return evenements.filter((e) => e.grand && e.debut > dimanche).sort(ordre).slice(0, nombre)
}
