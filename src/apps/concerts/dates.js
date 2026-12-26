export const FUSEAU = 'Europe/Brussels'

// Jours au format AAAA-MM-JJ, toujours à l'heure belge (le serveur, lui, est à l'heure UTC).
const format = new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit' })

export const jourDe = (date) => format.format(date)

export function decalerJour(jour, n) {
  const d = new Date(`${jour}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
