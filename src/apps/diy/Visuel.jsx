import { Loader2, Hammer } from 'lucide-react'
import { titreAffiche } from './liens.js'

// Image du projet ; sans image : panneau d’atelier avec le nom du site
// (en petite taille : le titre, car la carte n'en affiche pas)
export default function Visuel({ projet, cherche, taille = 'grand', className = '' }) {
  if (projet.image) return <img src={projet.image} alt="" decoding="async" className={`w-full h-full object-cover ${className}`} />
  if (taille === 'petit') {
    return (
      <span className="diy-fond-fin w-full h-full flex items-center justify-center p-1">
        {cherche ? (
          <Loader2 size={22} className="animate-spin text-orange-700" />
        ) : (
          <span className="rounded-lg bg-white px-1 py-0.5 text-center text-[11px] leading-tight font-semibold text-orange-900 max-w-full line-clamp-3 [overflow-wrap:anywhere]">{titreAffiche(projet)}</span>
        )}
      </span>
    )
  }
  return (
    <span className="diy-fond-fin w-full h-full flex flex-col items-center justify-center gap-2 p-3">
      <span className="w-14 h-14 rounded-full bg-white ring-1 ring-orange-200 shadow-sm flex items-center justify-center text-orange-700">
        {cherche ? <Loader2 size={24} className="animate-spin" /> : <Hammer size={24} />}
      </span>
      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-orange-900 max-w-full truncate">
        {cherche ? 'Je cherche la photo…' : projet.site}
      </span>
    </span>
  )
}
