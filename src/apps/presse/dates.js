import { FUSEAU } from './reglages.js'

// Jours au format AAAA-MM-JJ, toujours à l'heure belge (le serveur, lui, est à l'heure UTC).
const format = new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit' })

export const jourDe = (date) => format.format(date)

export function decalerJour(jour, n) {
  const d = new Date(`${jour}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const hier = (maintenant = new Date()) => decalerJour(jourDe(maintenant), -1)

export const jourEnLettres = (jour) =>
  new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${jour}T12:00:00Z`))

// « 28 décembre - 3 janvier »
export const periode = (debut, fin) => {
  const f = new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', day: 'numeric', month: 'long' })
  return `${f.format(new Date(`${debut}T12:00:00Z`))} - ${f.format(new Date(`${fin}T12:00:00Z`))}`
}

// « ven. » + « 25 », pour les pastilles du choix du jour
export function jourCourt(jour) {
  const d = new Date(`${jour}T12:00:00Z`)
  return { nom: new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', weekday: 'short' }).format(d).replace('.', ''), numero: d.getUTCDate() }
}
