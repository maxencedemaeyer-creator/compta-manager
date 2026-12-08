import { useCallback, useEffect, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import { FormeSeule, nomForme } from './formes.jsx'
import { ancetres, brasser } from './outils.js'

// =============================================================
//  Mode « Défi » : une forme mystère apparaît, il faut la glisser
//  (ou toucher la boîte) dans la boîte la PLUS PRÉCISE qui lui convient.
//  Toute la logique est dans useDefi ; <PlateauDefi> est l'affichage.
// =============================================================
const NB_FORMES = 8
const PAUSE_BRAVO = 1700

const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export function useDefi(diagramme) {
  const [etat, setEtat] = useState(null)

  const demarrer = useCallback(() => {
    const file = brasser(diagramme.formes.map((f) => f.id)).slice(0, NB_FORMES)
    setEtat({ file, i: 0, essais: 0, bons: 0, places: new Set(), message: null, ok: false, fini: false, flash: null })
  }, [diagramme])

  const quitter = useCallback(() => setEtat(null), [])

  const repondre = useCallback(
    (ensembleId) => {
      setEtat((prev) => {
        if (!prev || prev.ok || prev.fini) return prev
        const forme = diagramme.formes.find((f) => f.id === prev.file[prev.i])
        if (!ensembleId) {
          return { ...prev, message: { type: 'info', texte: 'Dépose la forme dans une des boîtes.' } }
        }
        const maison = diagramme.ensembles.find((e) => e.id === forme.maison)
        if (diagramme.ensembles.find((e) => e.id === ensembleId)?.impossible) {
          return { ...prev, essais: prev.essais + 1, message: { type: 'non', texte: 'Cette case est impossible : aucun triangle n’a ces deux noms à la fois.' } }
        }
        if (ensembleId === forme.maison) {
          return {
            ...prev,
            ok: true,
            flash: null,
            places: new Set(prev.places).add(forme.id),
            bons: prev.bons + (prev.essais === 0 ? 1 : 0),
            message: { type: 'ok', texte: `${majuscule(nomForme(forme.forme, diagramme.niveau))} : bravo, c’est bien dans « ${maison.nom} » !` },
          }
        }
        const essais = prev.essais + 1
        const etapeMaison = diagramme.etapes.find((e) => e.ensembles.includes(forme.maison))
        let message
        if (ancetres(diagramme, forme.maison).has(ensembleId)) {
          message = { type: 'presque', texte: 'Oui, elle y va… mais il y a plus précis (par exemple les deux noms à la fois). Cherche encore !' }
        } else {
          message = { type: 'non', texte: 'Pas dans cette boîte. Regarde bien la forme et réessaie !' }
        }
        if (essais >= 2 && etapeMaison) message = { ...message, indice: etapeMaison.definition }
        return { ...prev, essais, message, flash: essais >= 3 ? forme.maison : null }
      })
    },
    [diagramme],
  )

  const suivant = useCallback(() => {
    setEtat((prev) => {
      if (!prev || !prev.ok) return prev
      const i = prev.i + 1
      if (i >= prev.file.length) return { ...prev, fini: true, message: null, ok: false }
      return { ...prev, i, essais: 0, ok: false, message: null, flash: null }
    })
  }, [])

  // Après un bon placement, on passe tout seul à la forme suivante
  useEffect(() => {
    if (!etat?.ok) return undefined
    const t = setTimeout(suivant, PAUSE_BRAVO)
    return () => clearTimeout(t)
  }, [etat?.ok, etat?.i, suivant])

  const formeCourante = etat && !etat.fini ? diagramme.formes.find((f) => f.id === etat.file[etat.i]) : null
  return { etat, formeCourante, demarrer, quitter, repondre, suivant }
}

// La forme mystère : on la saisit et on la glisse sur le schéma
function Mystere({ forme, bloque, onDeposer }) {
  const [drag, setDrag] = useState(null)
  const nettoyage = useRef(null)
  useEffect(() => () => nettoyage.current?.(), [])

  const saisir = (e) => {
    if (bloque) return
    e.preventDefault()
    const dep = { x: e.clientX, y: e.clientY }
    setDrag({ x: dep.x, y: dep.y })
    const bouge = (ev) => setDrag({ x: ev.clientX, y: ev.clientY })
    const fin = (ev) => {
      nettoyage.current?.()
      setDrag(null)
      if (Math.hypot(ev.clientX - dep.x, ev.clientY - dep.y) > 10) onDeposer(ev.clientX, ev.clientY)
    }
    nettoyage.current = () => {
      window.removeEventListener('pointermove', bouge)
      window.removeEventListener('pointerup', fin)
      window.removeEventListener('pointercancel', fin)
      nettoyage.current = null
    }
    window.addEventListener('pointermove', bouge)
    window.addEventListener('pointerup', fin)
    window.addEventListener('pointercancel', fin)
  }

  return (
    <>
      <div
        className={`sf-mystere ${bloque ? 'is-ok' : ''} ${drag ? 'is-drag' : ''}`}
        onPointerDown={saisir}
        role="img"
        aria-label="Forme à ranger"
      >
        <FormeSeule forme={forme.forme} taille={96} rot={forme.rot} flip={forme.flip} echelle={0.95} />
        <span className="sf-mystere-aide">{bloque ? '✔' : 'glisse-moi'}</span>
      </div>
      {drag && (
        <div className="sf-fantome" style={{ left: drag.x, top: drag.y }}>
          <FormeSeule forme={forme.forme} taille={110} rot={forme.rot} flip={forme.flip} echelle={1} />
        </div>
      )}
    </>
  )
}

export function PlateauDefi({ defi, diagramme, onDeposer, onRejouer, onQuitter }) {
  const { etat, formeCourante, suivant } = defi
  if (!etat) return null

  if (etat.fini) {
    const total = etat.file.length
    const etoiles = etat.bons >= total - 1 ? 3 : etat.bons >= Math.ceil(total / 2) ? 2 : 1
    return (
      <div className="sf-defi sf-defi-fin">
        <div className="sf-etoiles" aria-label={`${etoiles} étoiles sur 3`}>
          {[1, 2, 3].map((n) => (
            <Star key={n} size={46} className={n <= etoiles ? 'on' : ''} style={{ '--i': n }} />
          ))}
        </div>
        <div className="sf-fin-texte">
          <strong>
            {etat.bons} forme{etat.bons > 1 ? 's' : ''} sur {total} rangée{etat.bons > 1 ? 's' : ''} du premier coup !
          </strong>
          <span>{diagramme.titre}</span>
        </div>
        <button type="button" className="sf-btn sf-btn-primaire" onClick={onRejouer}>
          ↻ Rejouer
        </button>
        <button type="button" className="sf-btn" onClick={onQuitter}>
          Retour à l’exploration
        </button>
      </div>
    )
  }

  const m = etat.message
  return (
    <div className="sf-defi">
      <div className="sf-defi-tete">
        <span className="sf-puce">
          Forme {etat.i + 1} / {etat.file.length}
        </span>
        <span className="sf-puce sf-puce-etoile">
          <Star size={16} /> {etat.bons}
        </span>
      </div>
      <Mystere key={etat.i} forme={formeCourante} bloque={etat.ok} onDeposer={onDeposer} />
      <div className={`sf-bulle ${m ? `sf-bulle-${m.type}` : ''}`} aria-live="polite">
        {m ? (
          <>
            <span>{m.texte}</span>
            {m.indice && <em>Indice : {m.indice}</em>}
          </>
        ) : (
          <span>Dans quelle boîte va cette forme ? Glisse-la, ou touche la boîte.</span>
        )}
      </div>
      {etat.ok && (
        <button type="button" className="sf-btn sf-btn-primaire" onClick={suivant}>
          Suivante ▶
        </button>
      )}
      <button type="button" className="sf-btn sf-btn-discret" onClick={onQuitter}>
        Arrêter
      </button>
    </div>
  )
}
