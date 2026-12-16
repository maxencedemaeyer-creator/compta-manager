import { useEffect } from 'react'
import { X } from 'lucide-react'

// =============================================================
//  Fenêtre pop-up de Compta Maison (large, défilante, Échap pour fermer).
//  Sur téléphone : feuille qui monte du bas. Sur grand écran : centrée.
//  large = vue « en grand » d'un graphique (Mois par mois…).
// =============================================================
export function Fenetre({ ouvert, onFermer, titre, sousTitre, children, large = false, titreClasse = 'font-display', entete = null }) {
  useEffect(() => {
    if (!ouvert) return
    const touche = (e) => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', touche)
      document.body.style.overflow = ''
    }
  }, [ouvert, onFermer])
  if (!ouvert) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={titre}>
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onFermer} />
      <div className={`relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${large ? 'sm:max-w-5xl' : 'sm:max-w-2xl'}`}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className={`${titreClasse} text-xl font-semibold tracking-tight text-slate-900`}>{titre}</h2>
            {sousTitre && <p className="mt-0.5 text-sm text-slate-500">{sousTitre}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {entete}
            <button type="button" onClick={onFermer} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Fermer">
              <X size={20} />
            </button>
          </div>
        </header>
        <div className="overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      </div>
    </div>
  )
}
