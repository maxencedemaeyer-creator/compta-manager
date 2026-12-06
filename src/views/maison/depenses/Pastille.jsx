import { categorie } from './depensesCalc.js'

export function Pastille({ id, avecNom = false }) {
  const c = categorie(id)
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.couleur }} />
      {avecNom && <span>{c.nom}</span>}
    </span>
  )
}
