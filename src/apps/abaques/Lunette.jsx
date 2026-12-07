import { useEffect, useRef, useState } from 'react'
import { grouperMilliers } from './nombres.js'

// =============================================================
//  LUNETTE DE CONVERSION
//  Une loupe plantée sur le trait où se place la virgule. On la fait glisser
//  (ou on touche une colonne) : une flèche colorée part de la colonne de départ
//  et dit par combien le nombre est multiplié (flèche orange, vers la droite)
//  ou divisé (flèche bleue, vers la gauche).
//
//  - colonnes : les colonnes de l'abaque (voir donnees.js)
//  - pos      : index de la colonne où se trouve la virgule (à sa droite)
//  - depart   : index de la colonne de départ (le nombre y est écrit « tel quel »)
//  - onVue    : (index) => void, appelé à chaque saut (la colonne cadrée suit la lunette)
//  - onMove   : (index) => void · onAncrer : () => void (toucher la loupe = nouveau départ)
// =============================================================
const PAS_MS = 320 // durée d'un saut d'une colonne (voir aussi abaques.css : --ab-pas)

export default function Lunette({ colonnes, sub, pos, depart, onMove, onAncrer, onVue, avecUnites = true }) {
  const [glisse, setGlisse] = useState(false)
  const origine = useRef(null)
  const conteneur = useRef(null)
  const total = colonnes.length * sub

  // Position affichée : elle rattrape `pos` colonne par colonne (un saut toutes les 0,32 s),
  // pour qu'on voie la lunette voyager et la flèche compter ×10, ×100, ×1 000…
  // Pendant un glissement au doigt, elle suit directement.
  const [vue, setVue] = useState(pos)
  const enRoute = useRef(false)
  useEffect(() => {
    if (vue === pos) {
      enRoute.current = false
      return undefined
    }
    if (glisse) {
      setVue(pos)
      return undefined
    }
    const t = setTimeout(() => setVue((v) => v + Math.sign(pos - v)), enRoute.current ? PAS_MS : 0)
    enRoute.current = true
    return () => clearTimeout(t)
  }, [vue, pos, glisse])

  // Prévient l'abaque de la colonne où se trouve la lunette en ce moment (pour son cadre rouge)
  useEffect(() => {
    onVue?.(vue)
  }, [vue]) // eslint-disable-line react-hooks/exhaustive-deps

  const x = (index) => ((colonnes[index].derniereCase + 1) / total) * 100
  const rangs = colonnes[vue].derniereCase - colonnes[depart].derniereCase // cases parcourues (+ = vers la droite)
  const facteur = grouperMilliers(String(10 ** Math.abs(rangs)))

  const indexSous = (clientX) => {
    const r = conteneur.current.getBoundingClientRect()
    const fraction = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    return Math.min(colonnes.length - 1, Math.max(0, Math.round((fraction * total) / sub) - 1))
  }

  const debut = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    origine.current = { x: e.clientX, bouge: false }
    setGlisse(true)
  }
  const deplace = (e) => {
    if (!origine.current) return
    if (Math.abs(e.clientX - origine.current.x) > 5) origine.current.bouge = true
    if (origine.current.bouge) onMove(indexSous(e.clientX))
  }
  const fin = () => {
    if (origine.current && !origine.current.bouge) onAncrer()
    origine.current = null
    setGlisse(false)
  }
  const clavier = (e) => {
    if (e.key === 'ArrowLeft') onMove(Math.max(0, pos - 1))
    else if (e.key === 'ArrowRight') onMove(Math.min(colonnes.length - 1, pos + 1))
    else return
    e.preventDefault()
  }

  const versLaDroite = rangs > 0
  // L'étiquette de l'unité se met du côté opposé à la flèche (pour ne pas cacher « × 100 »)
  const aGauche = rangs === 0 ? x(vue) > 50 : rangs < 0

  return (
    <div ref={conteneur} className={`ab-lun ${glisse ? 'ab-lun-glisse' : ''} ${vue !== pos ? 'ab-lun-roule' : ''}`}>
      {rangs !== 0 && (
        <>
          <div
            className={`ab-fleche ${versLaDroite ? 'ab-fleche-droite' : 'ab-fleche-gauche'}`}
            style={{ left: `${Math.min(x(depart), x(vue))}%`, width: `${Math.abs(x(vue) - x(depart))}%` }}
          >
            <span>{versLaDroite ? '×' : '÷'}&nbsp;{facteur}</span>
          </div>
          <span className="ab-depart" style={{ left: `${x(depart)}%` }} />
        </>
      )}

      <div className={`ab-lunette ${glisse ? 'ab-glisse' : ''}`} style={{ left: `${x(vue)}%` }}>
        <span className="ab-manche" />
        <button
          type="button"
          className="ab-verre"
          role="slider"
          aria-label="Lunette de conversion : place de la virgule"
          aria-valuemin={0}
          aria-valuemax={colonnes.length - 1}
          aria-valuenow={pos}
          aria-valuetext={`virgule après ${colonnes[pos].nom}`}
          onPointerDown={debut}
          onPointerMove={deplace}
          onPointerUp={fin}
          onPointerCancel={fin}
          onKeyDown={clavier}
        >
          <span className="ab-verre-virgule">,</span>
        </button>
        {avecUnites && (
          <span className={`ab-lun-unite ${aGauche ? 'ab-lun-unite-gauche' : ''}`}>{colonnes[vue].symbole}</span>
        )}
      </div>
    </div>
  )
}
