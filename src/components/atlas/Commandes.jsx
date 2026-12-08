import { Link } from 'react-router-dom'
import { ArrowLeft, Check, ChevronDown, Maximize, Minimize, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useState } from 'react'

// =============================================================
//  Éléments de la colonne de choix de l'ATLAS (série Europe)
//  Même présentation que la série Monde : rond = un seul choix,
//  carré = plusieurs choix possibles.
// =============================================================
export function Titre({ children }) {
  return <h2 className="px-2 pt-3 pb-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{children}</h2>
}

// desactive : la ligne est cochée « d'office » par un autre choix (on ne peut pas la décocher ici)
export function Ligne({ actif, onClick, titre, aide, carre = false, pastille, desactive = false, logo = null }) {
  return (
    <button
      type="button"
      role={carre ? 'checkbox' : 'radio'}
      aria-checked={actif}
      aria-disabled={desactive || undefined}
      onClick={desactive ? undefined : onClick}
      className={`w-full flex items-center gap-2.5 rounded-lg px-2 py-1 text-left transition ${actif ? 'bg-sky-50' : 'hover:bg-slate-50'} ${desactive ? 'opacity-60 cursor-default' : ''}`}
    >
      <span
        className={`w-[18px] h-[18px] shrink-0 flex items-center justify-center border-2 ${carre ? 'rounded' : 'rounded-full'} ${
          actif ? 'bg-sky-600 border-sky-600 text-white' : 'border-slate-300 bg-white'
        }`}
      >
        {actif && <Check size={12} strokeWidth={4} />}
      </span>
      {logo && (
        <span className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white" style={{ background: logo.couleur }}>
          <logo.Icone size={16} />
        </span>
      )}
      <span className="leading-tight min-w-0 flex-1">
        <span className={`block text-[15px] ${actif ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>{titre}</span>
        {logo ? <span className="block mt-0.5">{logo.trait}</span> : aide && <span className="block text-[11px] text-slate-500">{aide}</span>}
      </span>
      {pastille && <span className="w-4 h-4 shrink-0 rounded-sm border border-black/10" style={{ background: pastille }} />}
    </button>
  )
}

// Une ligne de légende : une couleur et ce qu'elle veut dire (pas cliquable)
export function Legende({ couleur, titre, aide, nombre }) {
  return (
    <div className="flex items-center gap-2.5 px-2 py-1">
      <span className="w-[18px] h-[18px] shrink-0 rounded border border-black/10" style={{ background: couleur }} />
      <span className="leading-tight min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-slate-900">{titre}</span>
        {aide && <span className="block text-[11px] text-slate-500">{aide}</span>}
      </span>
      {nombre !== undefined && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[12px] font-black text-slate-700">{nombre}</span>}
    </div>
  )
}

export function Explication({ titre, texte, badge, children }) {
  return (
    <div className="mx-1 mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3">
      {titre && (
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[15px] font-black text-slate-900">{titre}</p>
          {badge && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badge.couleur}`}>{badge.court}</span>}
        </div>
      )}
      {badge && <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{badge.nom}</p>}
      {texte && <p className="mt-1 text-[13px] leading-snug text-slate-700">{texte}</p>}
      {children}
    </div>
  )
}

// Liste dépliable (noms de pays)
export function Liste({ titre, texte }) {
  return (
    <details className="mx-2 mt-1 group">
      <summary className="cursor-pointer select-none text-[12px] font-semibold text-sky-700 hover:text-sky-900">{titre}</summary>
      <p className="mt-1 text-[12px] leading-snug text-slate-600">{texte}</p>
    </details>
  )
}

// Petit menu replié par défaut : une icône, un titre, le nombre de choix actifs, et ses lignes quand il est ouvert
export function Section({ titre, icone: Icone, ouvert, onBasculer, compte = 0, children }) {
  return (
    <section className="border-b border-slate-100 last:border-b-0">
      <button
        type="button"
        aria-expanded={ouvert}
        onClick={onBasculer}
        className="w-full flex items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-slate-50 active:bg-slate-100 transition"
      >
        {Icone && <Icone size={19} className="shrink-0 text-slate-500" />}
        <span className="flex-1 min-w-0 text-[15px] font-bold text-slate-900">{titre}</span>
        {compte > 0 && <span className="shrink-0 rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-black leading-none text-white">{compte}</span>}
        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && <div className="pb-2 pl-1">{children}</div>}
    </section>
  )
}

// La colonne de gauche commune à toutes les cartes de l'ATLAS : titre, plein écran, petits menus repliés
// (sections : [{ id, nom, icone, compte, contenu }]) et version réduite (une bande d'icônes avec pastilles).
export function ColonneAtlas({ titre, sections, pleinEcran, onPleinEcran, introduction, pied, largeur = 'w-72' }) {
  const [reduit, setReduit] = useState(false)
  const [ouvertes, setOuvertes] = useState([])
  const basculerMenu = (id) => setOuvertes((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const ouvrirDepuisBande = (id) => {
    setReduit(false)
    setOuvertes((l) => (l.includes(id) ? l : [...l, id]))
  }
  const bouton = 'w-10 h-10 shrink-0 rounded-xl border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95'
  const boutonPleinEcran = (
    <button type="button" onClick={onPleinEcran} aria-label={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'} className={bouton}>
      {pleinEcran ? <Minimize size={19} /> : <Maximize size={19} />}
    </button>
  )
  return (
    <aside className={`shrink-0 flex flex-col bg-white border-r border-slate-200 transition-[width] duration-150 ${reduit ? 'w-[60px]' : largeur}`}>
      {reduit ? (
        <>
          <div className="shrink-0 flex flex-col items-center gap-2 px-2 py-3 border-b border-slate-200">
            <button type="button" onClick={() => setReduit(false)} aria-label="Agrandir la colonne" title="Agrandir la colonne" className={bouton}>
              <PanelLeftOpen size={20} />
            </button>
            <Link to="/maxence/atlas" aria-label="Retour à l’Atlas" className={bouton}>
              <ArrowLeft size={20} />
            </Link>
            {boutonPleinEcran}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center gap-1.5 px-2 py-3">
            {sections.map((sec) => {
              const Icone = sec.icone
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => ouvrirDepuisBande(sec.id)}
                  aria-label={sec.nom}
                  title={sec.nom}
                  className={`relative w-11 h-11 shrink-0 rounded-xl flex items-center justify-center transition active:scale-95 ${sec.compte > 0 ? 'bg-sky-50 text-sky-700' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <Icone size={22} />
                  {sec.compte > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] rounded-full bg-sky-600 px-1 py-0.5 text-center text-[10px] font-black leading-none text-white">{sec.compte}</span>}
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <div className="shrink-0 flex items-center gap-2 px-3 py-3 border-b border-slate-200">
            <Link to="/maxence/atlas" aria-label="Retour à l’Atlas" className={bouton}>
              <ArrowLeft size={20} />
            </Link>
            <h1 className="flex-1 text-xl font-black tracking-tight">{titre}</h1>
            {boutonPleinEcran}
            <button type="button" onClick={() => setReduit(true)} aria-label="Réduire la colonne" title="Réduire la colonne" className={bouton}>
              <PanelLeftClose size={20} />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-4 pt-1">
            {introduction && <p className="px-2 pt-1 pb-1 text-[12px] leading-snug text-slate-500">{introduction}</p>}
            {sections.map((sec) => (
              <Section key={sec.id} titre={sec.nom} icone={sec.icone} ouvert={ouvertes.includes(sec.id)} onBasculer={() => basculerMenu(sec.id)} compte={sec.compte}>
                {sec.contenu}
              </Section>
            ))}
          </div>
          {pied && <p className="shrink-0 border-t border-slate-200 px-3 py-2 text-[10px] leading-snug text-slate-400">{pied}</p>}
        </>
      )}
    </aside>
  )
}
