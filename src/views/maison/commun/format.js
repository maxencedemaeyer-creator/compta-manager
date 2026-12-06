// =============================================================
//  Compta Maison : outils communs (dates, montants, affichage).
//  Utilisés par tous les volets (Dépenses, Revenus, Balance).
// =============================================================

// ---------- Dates ----------
export const pad = (n) => String(n).padStart(2, '0')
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

export const arrondi = (x) => Math.round(x * 100) / 100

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
