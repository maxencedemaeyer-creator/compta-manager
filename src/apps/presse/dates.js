import { decalerJour, jourDe } from '../concerts/dates.js'

export { decalerJour, jourDe }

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
