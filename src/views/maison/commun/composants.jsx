// Kit d'interface de Compta Maison : sobre, dense, chiffres alignés
import { Children, useState } from 'react'
import { ChevronDown, Maximize2 } from 'lucide-react'

// ---------- Mise en page (mobile / tablette-ordinateur) ----------
// Mobile : une seule colonne, simplifiée (principal → liste → analyses repliées).
// Tablette et ordinateur (md+) : deux colonnes. À gauche le principal puis les analyses,
// à droite la liste sur toute la hauteur.
export function MiseEnPage({ principal, liste, analyses }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-start lg:gap-6">
      <div className="min-w-0 space-y-4 md:col-start-1 md:row-start-1">{principal}</div>
      <div className="min-w-0 space-y-4 md:col-start-2 md:row-start-1 md:row-span-2">{liste}</div>
      {analyses && <div className="min-w-0 md:col-start-1 md:row-start-2">{analyses}</div>}
    </div>
  )
}

// Analyses secondaires : repliées derrière un bouton sur mobile, toujours visibles en grand écran.
export function PlusDAnalyses({ children }) {
  const [ouvert, setOuvert] = useState(false)
  const blocs = Children.toArray(children)
  if (!blocs.length) return null
  return (
    <div className="space-y-4">
      <button
        type="button" onClick={() => setOuvert((v) => !v)} aria-expanded={ouvert}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 md:hidden"
      >
        {ouvert ? 'Masquer les analyses' : `Plus d’analyses (${blocs.length})`}
        <ChevronDown size={16} className={`transition-transform ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      <div className={`space-y-4 ${ouvert ? '' : 'hidden'} md:block`}>{blocs}</div>
    </div>
  )
}

export const champClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'

export function Carte({ titre, aide, children, className = '', repliable = false, replieParDefaut = true, onAgrandir = null }) {
  const [ouvert, setOuvert] = useState(!replieParDefaut)
  const visible = !repliable || ouvert
  return (
    <section className={`overflow-hidden rounded-lg border border-slate-200 bg-white ${className}`}>
      {titre && (
        <header className={`bg-slate-50 px-4 py-2.5 ${visible ? 'border-b border-slate-200' : ''}`}>
          {repliable ? (
            <button type="button" onClick={() => setOuvert((v) => !v)} aria-expanded={ouvert} className="flex w-full items-center justify-between gap-2 text-left">
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">{titre}</span>
                {visible && aide && <span className="mt-0.5 block text-xs normal-case text-slate-500">{aide}</span>}
              </span>
              <ChevronDown size={16} className={`shrink-0 text-slate-500 transition-transform ${ouvert ? 'rotate-180' : ''}`} />
            </button>
          ) : onAgrandir ? (
            // titre cliquable : ouvre la vue en grand (fenêtre dédiée)
            <button type="button" onClick={onAgrandir} className="group flex w-full items-center justify-between gap-2 text-left" aria-label={`${titre} : voir en grand`}>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 group-hover:text-slate-900">{titre}</span>
                {aide && <span className="mt-0.5 block text-xs normal-case text-slate-500">{aide}</span>}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-blue-700 ring-1 ring-slate-200 group-hover:ring-blue-300">
                <Maximize2 size={13} /> En grand
              </span>
            </button>
          ) : (
            <>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">{titre}</h2>
              {aide && <p className="mt-0.5 text-xs normal-case text-slate-500">{aide}</p>}
            </>
          )}
        </header>
      )}
      {visible && <div className="p-4">{children}</div>}
    </section>
  )
}

export function Stat({ label, valeur, detail, ton, accent = false }) {
  return (
    <div className={`rounded-lg border border-slate-200 bg-white px-3.5 py-3 ${accent ? 'border-l-4 border-l-blue-500' : ''}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${ton || 'text-slate-900'}`}>{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-slate-400">{detail}</p>}
    </div>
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

// Choix de la période : l'année en cours toujours visible ; années passées et prévisions
// regroupées derrière un bouton chacune ; « Tout » facultatif.
export function SelecteurPeriode({ courante, passees = [], futures = [], valeur, onChange, avecTout = false }) {
  const [ouvert, setOuvert] = useState(null) // 'passees' | 'futures' | null
  const nombre = (v) => Number(v)
  const dansPassees = valeur !== 'tout' && passees.includes(nombre(valeur))
  const dansFutures = valeur !== 'tout' && futures.includes(nombre(valeur))
  const base = 'inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs font-semibold ring-1 sm:px-3 sm:text-sm'
  const actif = 'bg-slate-900 text-white ring-slate-900'
  const inactif = 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
  const choisir = (a) => {
    onChange(String(a))
    setOuvert(null)
  }
  const groupe = (id, titre, annees, selectionne) =>
    annees.length > 0 && (
      <button type="button" onClick={() => setOuvert(ouvert === id ? null : id)} aria-expanded={ouvert === id} className={`${base} ${selectionne ? actif : inactif}`}>
        <span className="truncate">{selectionne ? `${titre} · ${valeur}` : titre}</span>
        <ChevronDown size={14} className={`transition-transform ${ouvert === id ? 'rotate-180' : ''}`} />
      </button>
    )
  const liste = (annees) => (
    <div className="mt-2 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2">
      {annees.map((a) => (
        <button key={a} type="button" onClick={() => choisir(a)} className={`${base} ${valeur === String(a) ? actif : inactif}`}>{a}</button>
      ))}
    </div>
  )
  return (
    <div>
      <div className="grid auto-cols-fr grid-flow-col gap-1.5 sm:gap-2" role="group" aria-label="Période">
        <button type="button" onClick={() => choisir(courante)} className={`${base} ${valeur === String(courante) ? actif : inactif}`}>{courante}</button>
        {groupe('passees', 'Passées', passees, dansPassees)}
        {groupe('futures', 'À venir', futures, dansFutures)}
        {avecTout && (
          <button type="button" onClick={() => choisir('tout')} className={`${base} ${valeur === 'tout' ? actif : inactif}`}>Tout</button>
        )}
      </div>
      {ouvert === 'passees' && liste([...passees].reverse())}
      {ouvert === 'futures' && liste(futures)}
    </div>
  )
}

// Les chiffres de l'année, toujours calculés de la même façon :
//   total de l'année ENTIÈRE (déjà fait + à venir)  ÷ 12  =  montant lissé par mois.
export function StatsAnnee({ annee, anneeCourante, totalAnnee, fait, nom = 'Dépenses', lisseLabel = 'À mettre de côté par mois', verbeFait = 'payé', resteLabel = 'Reste à payer', explication }) {
  const euro0 = (x) => new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(x)
  const courante = annee === anneeCourante
  return (
    <div className="space-y-2">
      <div className={`grid grid-cols-2 gap-3 ${courante ? 'md:grid-cols-4' : ''}`}>
        <Stat
          label={`${nom} ${annee}`} valeur={euro0(totalAnnee)}
          detail={courante ? `${verbeFait} + à venir, année entière` : annee > anneeCourante ? 'prévision de l’année entière' : 'total de l’année'}
        />
        <Stat accent label={lisseLabel} valeur={euro0(totalAnnee / 12)} detail="total de l’année ÷ 12" />
        {courante && (
          <>
            <Stat label={`Déjà ${verbeFait}`} valeur={euro0(fait)} detail={totalAnnee ? `${Math.round((fait / totalAnnee) * 100)} % de l’année` : undefined} />
            <Stat label={resteLabel} valeur={euro0(totalAnnee - fait)} detail="d’ici fin décembre" />
          </>
        )}
      </div>
      {explication && <p className="px-1 text-xs text-slate-500">{explication}</p>}
    </div>
  )
}
