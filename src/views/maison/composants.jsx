import { categorie } from './maisonCalc.js'

// Kit d'interface de Compta Maison : sobre, dense, chiffres alignés
export const champClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'

export function Carte({ titre, aide, children, className = '' }) {
  return (
    <section className={`overflow-hidden rounded-lg border border-slate-200 bg-white ${className}`}>
      {titre && (
        <header className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">{titre}</h2>
          {aide && <p className="mt-0.5 text-xs normal-case text-slate-500">{aide}</p>}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function Stat({ label, valeur, detail, ton }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${ton || 'text-slate-900'}`}>{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-slate-400">{detail}</p>}
    </div>
  )
}

export function Pastille({ id, avecNom = false }) {
  const c = categorie(id)
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.couleur }} />
      {avecNom && <span>{c.nom}</span>}
    </span>
  )
}

export function Champ({ label, aide, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</span>
      {children}
      {aide && <span className="mt-1 block text-xs text-slate-500">{aide}</span>}
    </label>
  )
}

// Montant saisi « 12,50 » ou « 12.5 » → nombre (NaN si illisible)
export function lireMontant(texte) {
  const n = parseFloat(String(texte).replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

export function BoutonPrincipal({ children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 active:bg-slate-950 disabled:opacity-50 ${props.className || ''}`}
    >
      {children}
    </button>
  )
}

export function BoutonSecondaire({ children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${props.className || ''}`}
    >
      {children}
    </button>
  )
}
