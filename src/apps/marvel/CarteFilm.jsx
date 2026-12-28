import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import Affiche from './Affiche.jsx'
import { dateCourte } from './films.js'

// Une vignette de la grille : l'affiche, le titre et la date en bas,
// la pastille verte en haut à droite si le film est vu (on peut la toucher pour cocher / décocher).
export default function CarteFilm({ film, url, vu, sorti, rang, lien, onBasculer }) {
  return (
    <Link
      to={lien}
      className={`group relative block aspect-[2/3] overflow-hidden rounded-xl bg-zinc-800 shadow-lg shadow-black/40 transition duration-200 active:scale-[0.97] sm:hover:-translate-y-1 ${
        vu ? 'ring-2 ring-emerald-400/80 ring-offset-2 ring-offset-zinc-950' : 'ring-1 ring-white/5'
      }`}
    >
      <Affiche film={film} url={url} className={`transition duration-300 sm:group-hover:scale-105 ${sorti ? '' : 'opacity-60 grayscale-[40%]'}`} />

      {/* bas : titre + date de sortie */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent px-2 pb-1.5 pt-8">
        {film.type === 'serie' && (
          <span className="mb-1 inline-block rounded bg-sky-500 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white shadow">Série</span>
        )}
        {film.type === 'hors-mcu' && (
          <span className="mb-1 inline-block rounded bg-amber-500 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-zinc-950 shadow">Hors MCU</span>
        )}
        <div className="line-clamp-2 text-[11px] font-semibold leading-tight text-white sm:text-xs">{film.titre}</div>
        <div className="mt-0.5 text-[10px] text-white/65">{dateCourte(film.sortie)}</div>
      </div>

      {/* haut gauche : rang dans la chronologie, ou « bientôt » */}
      {!sorti ? (
        <span className="absolute left-1.5 top-1.5 rounded-md bg-[#e23636] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow">Bientôt</span>
      ) : rang ? (
        <span className="absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-md bg-black/70 px-1 text-[10px] font-bold text-white backdrop-blur">{rang}</span>
      ) : null}

      {/* haut droite : pastille « vu » */}
      {sorti && (
        <button
          type="button"
          aria-label={vu ? `Marquer « ${film.titre} » comme non vu` : `Marquer « ${film.titre} » comme vu`}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onBasculer()
          }}
          className="absolute right-0 top-0 p-1.5"
        >
          {vu ? (
            <span key="vu" className="marvel-pop grid h-7 w-7 place-items-center rounded-full bg-emerald-500 text-white shadow-md shadow-emerald-900/60 ring-2 ring-zinc-950/40">
              <Check size={17} strokeWidth={3.5} />
            </span>
          ) : (
            <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white/40 bg-black/30 text-transparent backdrop-blur-sm transition sm:opacity-0 sm:group-hover:opacity-100">
              <Check size={15} strokeWidth={3} />
            </span>
          )}
        </button>
      )}
    </Link>
  )
}
