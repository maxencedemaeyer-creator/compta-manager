import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { COMPAGNONS, melanger } from './parcours.js'
import { MINI_JEUX } from './reglages.js'
import './voyage.css'

// =============================================================
//  Le voyage de l'élève : chemin, choix du compagnon, pauses avec mini-jeux, arrivée.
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

// ---------- Mini-jeux (≈ 10 s, sans perdant ni chrono, toujours facultatifs) ----------
function Bulles() {
  const [bulles] = useState(() => melanger(['🐠', '🐟', '🐡', '🦐', '🐬', '🦑', '🐢', '🐳']))
  const [eclatees, setEclatees] = useState([])
  return (
    <>
      <p className="font-semibold">{eclatees.length === bulles.length ? 'Tout le monde est libre !' : 'Éclate les bulles !'}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {bulles.map((b, k) => {
          const ok = eclatees.includes(k)
          return (
            <button key={b} type="button" disabled={ok} aria-label={ok ? b : 'Bulle'} onClick={() => setEclatees((l) => (l.includes(k) ? l : [...l, k]))}
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-4xl ${ok ? '' : 'ee-flotte border-4 border-white bg-gradient-to-br from-sky-100 to-sky-400 shadow-md'}`} style={{ animationDelay: `${k * -0.35}s` }}>
              {ok && <span className="ee-pop">{b}</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}

function Intrus() {
  const [grille] = useState(() => {
    const [commun, autre] = melanger([['🐝', '🐞'], ['🍎', '🍅'], ['🐶', '🐻'], ['🌼', '🌻']])[0]
    return melanger([autre, ...Array(14).fill(commun)]).map((x) => ({ x, intrus: x === autre }))
  })
  const [trouve, setTrouve] = useState(false)
  return (
    <>
      <p className="font-semibold">{trouve ? 'Bien vu, tu as l’œil !' : 'Trouve l’intrus !'}</p>
      <div className="mt-3 grid grid-cols-5 gap-1">
        {grille.map((c, k) => (
          <button key={k} type="button" onClick={() => c.intrus && setTrouve(true)}
            className={`rounded-xl py-1 text-4xl transition active:scale-90 ${trouve && c.intrus ? 'ee-pop bg-amber-200' : trouve ? 'opacity-30' : ''}`}>{c.x}</button>
        ))}
      </div>
    </>
  )
}

function Cadeaux() {
  const [tresors] = useState(() => melanger(['👑', '🎩', '🕶️', '🎸', '🛹', '🍕']).slice(0, 3))
  const [choix, setChoix] = useState(null)
  return (
    <>
      <p className="font-semibold">{choix === null ? 'Ouvre un cadeau. Que cache-t-il ?' : 'Surprise !'}</p>
      <div className="mt-3 flex justify-center gap-4">
        {tresors.map((t, k) => (
          <button key={t} type="button" disabled={choix !== null} onClick={() => setChoix(k)} aria-label={choix === k ? t : `Cadeau ${k + 1}`}
            className={`h-20 w-20 rounded-2xl text-5xl ${choix === k ? 'bg-amber-200' : 'bg-amber-50 shadow'} ${choix !== null && choix !== k ? 'opacity-40' : ''}`}>
            {choix === k ? <span className="ee-pop inline-block">{t}</span> : '🎁'}
          </button>
        ))}
      </div>
    </>
  )
}

function Paires() {
  const [cartes] = useState(() => melanger(['🍓', '🍌', '🍇', '🍓', '🍌', '🍇']))
  const [vues, setVues] = useState([]) // 1 ou 2 cartes retournées
  const [gagnees, setGagnees] = useState([])
  const clic = (k) => {
    if (gagnees.includes(k) || (vues.length === 1 && vues[0] === k)) return
    if (vues.length !== 1) return setVues([k]) // une paire ratée se referme au clic suivant
    if (cartes[vues[0]] === cartes[k]) { setGagnees([...gagnees, vues[0], k]); setVues([]) } else setVues([vues[0], k])
  }
  return (
    <>
      <p className="font-semibold">{gagnees.length === cartes.length ? 'Toutes les paires, bravo !' : 'Retrouve les 3 paires !'}</p>
      <div className="mx-auto mt-3 grid max-w-[260px] grid-cols-3 gap-2">
        {cartes.map((c, k) => {
          const visible = vues.includes(k) || gagnees.includes(k)
          return (
            <button key={k} type="button" onClick={() => clic(k)} aria-label={visible ? c : `Carte ${k + 1}`}
              className={`h-16 rounded-2xl text-4xl shadow ${gagnees.includes(k) ? 'bg-emerald-100' : visible ? 'bg-white' : 'bg-sky-500'}`}>
              {visible && <span className="ee-pop inline-block">{c}</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}

const PLACES = [[45, 40], [8, 10], [78, 62], [20, 66], [82, 8], [50, 5]]
function Attrape() {
  const [n, setN] = useState(0)
  const fini = n >= PLACES.length
  return (
    <>
      <p className="font-semibold">{fini ? 'Attrapé !' : 'Attrape le papillon !'}</p>
      <div className="relative mt-3 h-40 rounded-2xl bg-emerald-50">
        <button type="button" disabled={fini} onClick={() => setN(n + 1)} aria-label="Papillon" className="absolute p-1 text-5xl leading-none transition-all duration-300"
          style={{ left: `${PLACES[fini ? 0 : n][0]}%`, top: `${PLACES[fini ? 0 : n][1]}%`, marginLeft: -12 }}>🦋</button>
      </div>
    </>
  )
}

const JEUX = [Bulles, Intrus, Cadeaux, Paires, Attrape]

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

// Pause entre deux étapes. Le bouton « Continuer » est toujours actif : le jeu se passe librement.
export function Pause({ etapes, finie, compagnon, onContinuer }) {
  const Jeu = JEUX[finie % JEUX.length]
  const [signe, nom] = etapes[finie].souvenir
  const suivante = etapes[finie + 1]
  return (
    <div className="ee-entree text-center">
      <div className="text-6xl leading-none" aria-hidden="true">{compagnon}<span className="ee-pop ml-2 inline-block">{signe}</span></div>
      <h2 className="mt-2 text-2xl font-extrabold text-emerald-700">Étape {finie + 1} terminée !</h2>
      <p className="mb-3">Tu gagnes <b>{nom}</b>.</p>
      <Souvenirs etapes={etapes} gagnes={finie + 1} />
      {MINI_JEUX && <div className="mx-auto mt-4 max-w-sm rounded-3xl bg-white p-4 shadow-sm"><Jeu /></div>}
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
