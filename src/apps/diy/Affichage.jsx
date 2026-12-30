import { useState } from 'react'
import { Grid2x2, Grid3x3, Square } from 'lucide-react'

// Taille des projets dans la galerie : grande (par défaut), moyenne ou petite.
// Le choix est retenu sur l'appareil (l'iPhone et l'ordinateur peuvent être différents).
const CLE = 'diy-affichage'
const TAILLES = [
  { id: 'grand', nom: 'Grandes images', Icone: Square },
  { id: 'moyen', nom: 'Images moyennes', Icone: Grid2x2 },
  { id: 'petit', nom: 'Petites images', Icone: Grid3x3 },
]

export const GRILLES = {
  grand: 'grid-cols-2 sm:grid-cols-3 gap-3',
  moyen: 'grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3',
  petit: 'grid-cols-4 sm:grid-cols-6 gap-2',
}

function lire() {
  try {
    const t = localStorage.getItem(CLE)
    return TAILLES.some((x) => x.id === t) ? t : 'grand'
  } catch {
    return 'grand'
  }
}

export function useAffichage() {
  const [taille, setTaille] = useState(lire)
  const choisir = (t) => {
    setTaille(t)
    try {
      localStorage.setItem(CLE, t)
    } catch {
      // stockage bloqué : le choix vaut jusqu'à la fermeture
    }
  }
  return [taille, choisir]
}

export default function ChoixAffichage({ taille, onChoisir }) {
  return (
    <div role="group" aria-label="Taille des images" className="flex rounded-full bg-white ring-1 ring-orange-100 shadow-sm">
      {TAILLES.map(({ id, nom, Icone }) => (
        <button
          key={id}
          onClick={() => onChoisir(id)}
          aria-pressed={taille === id}
          aria-label={nom}
          title={nom}
          className={`w-11 h-11 rounded-full flex items-center justify-center ${taille === id ? 'bg-orange-950 text-white' : 'text-orange-800'}`}
        >
          <Icone size={19} />
        </button>
      ))}
    </div>
  )
}
