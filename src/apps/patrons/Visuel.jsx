import { Loader2, Scissors } from 'lucide-react'

// Image du modèle ; sans image : carré Vichy avec le nom du site
export default function Visuel({ patron, cherche, className = '' }) {
  if (patron.image) return <img src={patron.image} alt="" decoding="async" className={`w-full h-full object-cover ${className}`} />
  return (
    <span className="patrons-vichy-fin w-full h-full flex flex-col items-center justify-center gap-2 p-3">
      <span className="w-14 h-14 rounded-full bg-white ring-1 ring-blue-200 shadow-sm flex items-center justify-center text-blue-600">
        {cherche ? <Loader2 size={24} className="animate-spin" /> : <Scissors size={24} />}
      </span>
      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-blue-900 max-w-full truncate">
        {cherche ? 'Je cherche la photo…' : patron.site}
      </span>
    </span>
  )
}
