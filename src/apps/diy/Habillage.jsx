import { useEffect } from 'react'
import { X } from 'lucide-react'

// =============================================================
//  Habillage de « Idées DIY » : jumeau de « Patrons et modèles »,
//  avec un panneau d'atelier perforé (petits trous sur fond crème)
//  et un orange terre cuite. Styles, boutons, fenêtre qui monte du
//  bas, et couleurs proposées pour les catégories.
// =============================================================
const STYLES = `
.diy-fond {
  background-color: #fffaf2;
  background-image: radial-gradient(circle, rgba(154,52,18,.17) 2.4px, transparent 3px);
  background-size: 26px 26px;
}
.diy-fond-fin {
  background-color: #ffedd5;
  background-image: radial-gradient(circle, rgba(154,52,18,.26) 2px, transparent 2.6px);
  background-size: 18px 18px;
}
.diy-titre { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; letter-spacing: -0.01em; }
.diy-app, .diy-app * { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.diy-app img { -webkit-user-drag: none; -webkit-touch-callout: none; user-select: none; }
.diy-ligne { scrollbar-width: none; }
.diy-ligne::-webkit-scrollbar { display: none; }
@keyframes diy-apparait { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
.diy-apparait { animation: diy-apparait .3s ease-out both; }
@keyframes diy-tampon { 0% { transform: scale(1.8); opacity: 0 } 60% { transform: scale(.92); opacity: 1 } 100% { transform: scale(1) } }
.diy-tampon { animation: diy-tampon .4s ease-out both; }
@media (prefers-reduced-motion: reduce) { .diy-apparait, .diy-tampon { animation: none; } }
`
export const StylesDiy = () => <style>{STYLES}</style>

// Champs en 16 px : l'iPhone ne zoome pas quand on touche le champ
export const champ =
  'w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-orange-900/40 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent'
export const boutonOrange =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-orange-700/25 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none'
export const boutonBlanc =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-orange-800 ring-1 ring-orange-200 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none'

export const COULEURS = [
  { id: 'orange', nom: 'Orange', hex: '#f97316' },
  { id: 'bleu', nom: 'Bleu', hex: '#2563eb' },
  { id: 'vert', nom: 'Vert', hex: '#16a34a' },
  { id: 'rose', nom: 'Rose', hex: '#ec4899' },
  { id: 'jaune', nom: 'Jaune', hex: '#eab308' },
  { id: 'rouge', nom: 'Rouge', hex: '#dc2626' },
  { id: 'violet', nom: 'Violet', hex: '#8b5cf6' },
  { id: 'turquoise', nom: 'Turquoise', hex: '#06b6d4' },
  { id: 'brun', nom: 'Brun', hex: '#92400e' },
  { id: 'gris', nom: 'Gris', hex: '#64748b' },
]
export const hexCouleur = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).hex

export function Pastille({ couleur, taille = 14 }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full ring-2 ring-white shadow-sm"
      style={{ width: taille, height: taille, backgroundColor: hexCouleur(couleur) }}
    />
  )
}

export function Erreur({ children }) {
  return children ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p> : null
}

// Fenêtre : monte du bas sur téléphone, centrée sur ordinateur
export function Feuille({ onClose, titre, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={titre}>
      <div className="absolute inset-0 bg-orange-950/40" onClick={onClose} />
      <div className="diy-apparait diy-fond relative w-full sm:max-w-md rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain">
        <div className="px-5 sm:px-7 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between mb-4 gap-3">
            <h2 className="diy-titre text-3xl text-orange-950 leading-tight line-clamp-3 [overflow-wrap:anywhere]">{titre}</h2>
            <button onClick={onClose} className="w-11 h-11 shrink-0 rounded-full bg-white ring-1 ring-orange-100 text-orange-700 flex items-center justify-center" aria-label="Fermer">
              <X size={20} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
