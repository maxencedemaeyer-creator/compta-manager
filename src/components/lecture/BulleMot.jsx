import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Languages, Pencil, Play, Volume2, X } from 'lucide-react'
import { BoutonEcouter, ChoixLangue } from './traduction.jsx'
import { ErreurTraduction, attributsLangue } from '../../utils/traducteur.js'

// =============================================================
//  Appli « Lis-moi » : petite bulle au-dessus du mot touché
//  Un mot   : 🔊 écouter ce mot · « Phrase » (choisir et lire la phrase)
//             · « D'ici » (lire jusqu'à la fin) · ✏️ corriger ce mot
//             · traduire ce mot (dans sa phrase)
//  Un passage (après un glissement) : ▶ Lire le passage · le traduire
// =============================================================
export default function BulleMot({ mot, ancre, passage = false, onLirePassage, onLireDIci, onEcouterMot, onPhrase, onCorriger, onTraduire, langueCible, onFermer }) {
  const [edition, setEdition] = useState(null)
  const [pos, setPos] = useState(null)
  const [traduction, setTraduction] = useState(null) // { attente } | { texte, langue } | { erreur }
  const bulle = useRef(null)

  // Position : au-dessus du mot (ou en dessous s'il n'y a pas la place)
  useLayoutEffect(() => {
    if (!ancre || !bulle.current) return
    const r = ancre.getBoundingClientRect()
    const b = bulle.current.getBoundingClientRect()
    const marge = 10
    // un passage : bulle sous le dernier mot (pour ne pas cacher le texte choisi)
    let dessous = passage ? r.bottom + marge + b.height < window.innerHeight - 190 : r.top - b.height - marge < 70
    if (passage && !dessous && r.top - b.height - marge < 70) dessous = true
    const top = dessous ? r.bottom + marge : r.top - b.height - marge
    const left = Math.min(window.innerWidth - b.width - 8, Math.max(8, r.left + r.width / 2 - b.width / 2))
    setPos({ top, left, dessous })
  }, [ancre, edition, passage, traduction])

  // On fait défiler la page : la bulle disparaît
  useEffect(() => {
    if (edition !== null) return
    const fermer = () => onFermer()
    window.addEventListener('scroll', fermer, { passive: true, once: true })
    return () => window.removeEventListener('scroll', fermer)
  }, [onFermer, edition])

  const demande = useRef(0) // (langue changée en cours de route : seule la dernière demande compte)
  const traduire = async (vers = langueCible) => {
    const n = ++demande.current
    const maj = (t) => n === demande.current && setTraduction(t)
    setTraduction({ attente: 'Je traduis…', langue: vers })
    try {
      maj(await onTraduire(vers))
    } catch (e) {
      console.warn('Traducteur :', e)
      maj({ erreur: e instanceof ErreurTraduction ? e.message : 'Pas de traduction pour le moment.', langue: vers })
    }
  }
  const boutonTraduire = onTraduire && (
    <button onClick={() => traduire()} className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/15" aria-label={passage ? 'Traduire le passage' : 'Traduire ce mot'}>
      <Languages size={20} />
    </button>
  )

  const valider = () => {
    const v = edition.trim()
    // case vide = supprimer le mot (ex. une lettre qui n'existe pas, lue par erreur sur la photo)
    if (v !== mot.texte) onCorriger(v)
    else onFermer()
  }

  return (
    <div
      ref={bulle}
      className="fixed z-30 rounded-2xl bg-indigo-950 p-1.5 text-white shadow-2xl shadow-indigo-950/40"
      style={pos ? { top: pos.top, left: pos.left } : { top: -999, left: -999 }}
      onClick={(e) => e.stopPropagation()}
    >
      {traduction && (
        <div className="mb-1 flex max-w-[min(26rem,calc(100vw-2rem))] items-center gap-2 rounded-xl bg-white/10 py-1 pl-3 pr-1" aria-live="polite">
          <span {...(traduction.texte ? attributsLangue(traduction.langue) : {})} className={`max-h-[35dvh] min-h-9 min-w-0 flex-1 overflow-y-auto py-1.5 ${traduction.texte ? 'text-lg font-semibold' : 'text-sm text-white/70'}`}>
            {traduction.texte || traduction.attente || traduction.erreur}
          </span>
          {traduction.texte && <BoutonEcouter texte={traduction.texte} langue={traduction.langue} petit clair />}
          <ChoixLangue sombre valeur={traduction.langue} onChange={traduire} label="Traduire en" className="h-9 w-24 shrink-0 px-2 text-sm" />
        </div>
      )}
      {passage ? (
        <div className="flex items-center gap-1">
          <button onClick={onLirePassage} className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 px-4 font-semibold">
            <Play size={18} fill="currentColor" /> Lire le passage
          </button>
          {boutonTraduire}
          <button onClick={onFermer} className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/15" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
      ) : edition === null ? (
        <div className="flex items-center gap-1">
          <button onClick={onEcouterMot} className="flex h-11 items-center gap-1.5 rounded-xl px-3 font-semibold active:bg-white/15" aria-label="Écouter ce mot">
            <Volume2 size={20} /> Mot
          </button>
          <button onClick={onPhrase} className="flex h-11 items-center rounded-xl bg-white/10 px-3 font-semibold active:bg-white/20">
            Phrase
          </button>
          <button onClick={onLireDIci} className="flex h-11 items-center gap-1.5 rounded-xl px-3 font-semibold active:bg-white/15" aria-label="Lire à partir d'ici">
            <Play size={16} fill="currentColor" /> D’ici
          </button>
          {boutonTraduire}
          <button onClick={() => setEdition(mot.texte)} className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/15" aria-label="Corriger ce mot">
            <Pencil size={18} />
          </button>
        </div>
      ) : (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault()
            valider()
          }}
        >
          <input
            autoFocus
            value={edition}
            placeholder="Vide = supprimer"
            onChange={(e) => setEdition(e.target.value)}
            className="h-11 w-44 rounded-xl bg-white px-3 text-lg text-indigo-950 outline-none"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button type="submit" className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500" aria-label="Valider">
            <Check size={20} />
          </button>
          <button type="button" onClick={onFermer} className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/15" aria-label="Annuler">
            <X size={20} />
          </button>
        </form>
      )}
      {/* petite pointe vers le mot */}
      {pos && !pos.dessous && (
        <span className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-x-8 border-t-8 border-x-transparent border-t-indigo-950" />
      )}
      {pos && pos.dessous && (
        <span className="absolute bottom-full left-1/2 h-0 w-0 -translate-x-1/2 border-x-8 border-b-8 border-x-transparent border-b-indigo-950" />
      )}
    </div>
  )
}
