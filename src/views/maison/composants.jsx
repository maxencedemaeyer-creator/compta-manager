import { categorie } from './maisonCalc.js'

// Petits éléments d'interface de Compta Maison
export const champClass =
  'w-full rounded-2xl border border-emerald-900/10 bg-white px-4 py-3 text-[15px] text-emerald-950 placeholder:text-emerald-900/30 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:border-transparent'

export function Carte({ titre, aide, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${className}`}>
      {titre && <h2 className="text-sm font-semibold text-slate-800">{titre}</h2>}
      {aide && <p className="mt-0.5 text-xs text-slate-500">{aide}</p>}
      <div className={titre ? 'mt-3' : ''}>{children}</div>
    </section>
  )
}

export function Stat({ label, valeur, detail, ton }) {
  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-black/5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${ton || 'text-slate-900'}`}>{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-slate-400">{detail}</p>}
    </div>
  )
}

export function Pastille({ id, avecNom = false }) {
  const c = categorie(id)
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.couleur }} />
      {avecNom && <span>{c.nom}</span>}
    </span>
  )
}

export function Champ({ label, aide, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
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
      className={`rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 px-5 py-3 text-[15px] font-semibold text-white shadow-sm active:scale-[0.98] disabled:opacity-50 ${props.className || ''}`}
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
      className={`rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-black/10 hover:bg-slate-50 active:scale-[0.98] ${props.className || ''}`}
    >
      {children}
    </button>
  )
}
