import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { COMPAGNONS } from './parcours.js'
import './voyage.css'

// =============================================================
//  Le voyage de l'élève : chemin, choix du compagnon, souvenir entre deux étapes, arrivée.
//  Rien ici n'est enregistré et rien ne réagit au contenu des réponses (voir parcours.js).
// =============================================================

// Chemin en haut de l'écran : une portion par étape, le compagnon avance à chaque question
export function Chemin({ etapes, numero, i, total, compagnon }) {
  const e = etapes[numero]
  const reste = e.debut + e.taille - i
  const position = ((numero + (i - e.debut) / e.taille) / etapes.length) * 100
  return (
    <div className="mb-2">
      <div className="relative mx-4 pt-11">
        <div className="absolute top-0 transition-all duration-500" style={{ left: `${position}%`, marginLeft: -20 }} aria-hidden="true">
          <div key={i} className="ee-saut w-10 text-center text-4xl leading-none">{compagnon}</div>
        </div>
        <div className="flex gap-1" role="progressbar" aria-label="Avancement du voyage" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i + 1}>
          {etapes.map((x, k) => (
            <div key={x.nom} className="flex-1">
              <div className="h-3 overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-slate-200">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500" style={{ width: k < numero ? '100%' : k > numero ? 0 : `${((i - x.debut) / x.taille) * 100}%` }} />
              </div>
              <div className={`mt-1 text-center text-xl leading-none ${k > numero ? 'opacity-35 grayscale' : ''}`} aria-hidden="true">{x.emoji}</div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-1 text-center text-sm font-semibold text-slate-600">
        {e.nom} · {reste > 1 ? `encore ${reste} questions` : numero === etapes.length - 1 ? 'dernière question !' : 'dernière question de l’étape !'}
      </p>
    </div>
  )
}

export function Decor({ lieu }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between px-4 text-5xl opacity-30 lg:text-7xl" aria-hidden="true">
      {lieu.decor.map((d, k) => <span key={k}>{d}</span>)}
    </div>
  )
}

export function ChoixCompagnon({ onChoisir }) {
  return (
    <div className="ee-entree text-center">
      <h2 className="text-2xl font-extrabold text-sky-800">Choisis ton compagnon de voyage</h2>
      <p className="mt-1 text-slate-600">Il avance avec toi jusqu’aux étoiles.</p>
      <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
        {COMPAGNONS.map(([emoji, nom]) => (
          <button key={nom} type="button" onClick={() => onChoisir(emoji)} className="rounded-3xl bg-white p-2 shadow-sm transition active:scale-90">
            <span className="block text-6xl leading-tight">{emoji}</span>
            <span className="font-semibold">{nom}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Souvenirs({ etapes, gagnes }) {
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-label={`${gagnes} souvenirs sur ${etapes.length}`}>
      {etapes.map((e, k) => (
        <span key={e.nom} className={`flex h-12 w-12 items-center justify-center rounded-full text-2xl ${k < gagnes ? 'bg-white shadow' : 'border-2 border-dashed border-slate-300 text-slate-400'} ${k === gagnes - 1 ? 'ee-pop' : ''}`}>
          {k < gagnes ? e.souvenir[0] : '?'}
        </span>
      ))}
    </div>
  )
}

// Pause entre deux étapes. : le souvenir gagné, un clic et on repart.
export function Pause({ etapes, finie, compagnon, onContinuer }) {
  const [signe, nom] = etapes[finie].souvenir
  const suivante = etapes[finie + 1]
  return (
    <div className="ee-entree text-center">
      <div className="text-6xl leading-none" aria-hidden="true">{compagnon}<span className="ee-pop ml-2 inline-block">{signe}</span></div>
      <h2 className="mt-2 text-2xl font-extrabold text-emerald-700">Étape {finie + 1} terminée !</h2>
      <p className="mb-3">Tu gagnes <b>{nom}</b>.</p>
      <Souvenirs etapes={etapes} gagnes={finie + 1} />
      <button type="button" onClick={onContinuer} className="mt-5 rounded-2xl bg-sky-600 px-6 py-3 text-lg font-bold text-white shadow-md transition active:scale-95">
        En route : {suivante.nom.toLowerCase()} {suivante.emoji} <ArrowRight className="ml-1 inline" size={22} />
      </button>
    </div>
  )
}

// Arrivée : tous les souvenirs et une pluie d'étoiles
export function Arrivee({ etapes, compagnon }) {
  const [pluie] = useState(() => Array.from({ length: 26 }, (_, k) => ({
    x: Math.random() * 96, d: Math.random() * 1.5, t: 2.5 + Math.random() * 2, s: ['⭐', '🌟', '✨', '🎉'][k % 4],
  })))
  return (
    <>
      <div aria-hidden="true">{pluie.map((p, k) => <span key={k} className="ee-chute text-3xl" style={{ left: `${p.x}%`, animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }}>{p.s}</span>)}</div>
      <div className="mb-4 text-8xl leading-none" aria-hidden="true"><span className="ee-flotte inline-block">{compagnon}</span></div>
      <Souvenirs etapes={etapes} gagnes={etapes.length} />
    </>
  )
}
