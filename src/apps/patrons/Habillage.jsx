import { useEffect } from 'react'
import { X } from 'lucide-react'

// =============================================================
//  Habillage de « Patrons et modèles » : jumeau de l'appli Couture,
//  en Vichy BLEU. Styles, boutons, fenêtre qui monte du bas,
//  et couleurs proposées pour les catégories.
// =============================================================
const STYLES = `
.patrons-vichy {
  background-color: #f8fbff;
  background-image:
    linear-gradient(90deg, rgba(59,130,246,.085) 50%, transparent 50%),
    linear-gradient(rgba(59,130,246,.085) 50%, transparent 50%);
  background-size: 44px 44px;
}
.patrons-vichy-fin {
  background-color: #fff;
  background-image:
    linear-gradient(90deg, rgba(59,130,246,.17) 50%, transparent 50%),
    linear-gradient(rgba(59,130,246,.17) 50%, transparent 50%);
  background-size: 22px 22px;
}
.patrons-titre { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; letter-spacing: -0.01em; }
.patrons-app, .patrons-app * { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.patrons-app img { -webkit-user-drag: none; -webkit-touch-callout: none; user-select: none; }
.patrons-ligne { scrollbar-width: none; }
.patrons-ligne::-webkit-scrollbar { display: none; }
@keyframes patrons-apparait { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
.patrons-apparait { animation: patrons-apparait .3s ease-out both; }
@keyframes patrons-tampon { 0% { transform: scale(1.8); opacity: 0 } 60% { transform: scale(.92); opacity: 1 } 100% { transform: scale(1) } }
.patrons-tampon { animation: patrons-tampon .4s ease-out both; }
@media (prefers-reduced-motion: reduce) { .patrons-apparait, .patrons-tampon { animation: none; } }
`
export const StylesPatrons = () => <style>{STYLES}</style>

// Champs en 16 px : l'iPhone ne zoome pas quand on touche le champ
export const champ =
  'w-full rounded-2xl border border-blue-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-blue-900/40 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent'
export const boutonBleu =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/25 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none'
export const boutonBlanc =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-blue-800 ring-1 ring-blue-200 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none'

export const COULEURS = [
  { id: 'bleu', nom: 'Bleu', hex: '#2563eb' },
  { id: 'vert', nom: 'Vert', hex: '#16a34a' },
  { id: 'rose', nom: 'Rose', hex: '#ec4899' },
  { id: 'jaune', nom: 'Jaune', hex: '#eab308' },
  { id: 'rouge', nom: 'Rouge', hex: '#dc2626' },
  { id: 'violet', nom: 'Violet', hex: '#8b5cf6' },
  { id: 'orange', nom: 'Orange', hex: '#f97316' },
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
      <div className="absolute inset-0 bg-blue-950/40" onClick={onClose} />
      <div className="patrons-apparait patrons-vichy relative w-full sm:max-w-md rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain">
        <div className="px-5 sm:px-7 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between mb-4 gap-3">
            <h2 className="patrons-titre text-3xl text-blue-950 leading-tight line-clamp-3 [overflow-wrap:anywhere]">{titre}</h2>
            <button onClick={onClose} className="w-11 h-11 shrink-0 rounded-full bg-white ring-1 ring-blue-100 text-blue-700 flex items-center justify-center" aria-label="Fermer">
              <X size={20} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
