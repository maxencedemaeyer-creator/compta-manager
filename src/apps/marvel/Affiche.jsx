import { useState } from 'react'
import { sagaDe } from './films.js'

// L'affiche d'un film ; si elle manque (ou ne charge pas), une affiche « maison » aux couleurs de la saga.
export default function Affiche({ film, url, className = '', grand = false }) {
  const [rate, setRate] = useState(false)
  const couleur = sagaDe(film)?.couleur || '#e23636'

  // Séries (et films à venir) : Wikipédia n'a que le logo → logo entier sur fond aux couleurs de la saga
  if (url && !rate && /logo/i.test(url)) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center ${grand ? 'p-4' : 'p-2.5'} ${className}`}
        style={{ background: `radial-gradient(circle at 50% 40%, ${couleur}aa, #18181b 80%)` }}
      >
        <img
          src={url}
          alt={`Logo : ${film.titre}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setRate(true)}
          className="max-h-[55%] w-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
        />
      </div>
    )
  }
  if (url && !rate) {
    return (
      <img
        src={url}
        alt={`Affiche : ${film.titre}`}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setRate(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center p-2 text-center ${className}`}
      style={{ background: `radial-gradient(circle at 50% 30%, ${couleur}cc, #18181b 75%)` }}
    >
      <span className={`marvel-titre leading-none text-white/95 ${grand ? 'text-4xl' : 'text-xl'}`}>{film.titre}</span>
      <span className="mt-2 rounded bg-[#e23636] px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-white">{film.type === 'hors-mcu' ? 'MARVEL' : 'MARVEL STUDIOS'}</span>
    </div>
  )
}
