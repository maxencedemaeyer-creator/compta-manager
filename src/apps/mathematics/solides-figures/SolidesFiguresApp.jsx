import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, EyeOff, Lightbulb, Maximize, Minimize, MoreHorizontal, RotateCcw, Swords, Telescope, Type } from 'lucide-react'
import { DIAGRAMMES, ORDRE } from './diagrammes.js'
import { chaineDe, formesPourEnsembles, plusProfond } from './outils.js'
import { PlateauDefi, useDefi } from './Defi.jsx'
import { nomForme } from './formes.jsx'
import { disponible, NIVEAUX, NIVEAU_MAX, preparer } from './niveaux.js'
import Schema from './Schema.jsx'
import '@fontsource/chewy/latin-400.css'
import '@fontsource/lexend/latin-400.css'
import '@fontsource/lexend/latin-600.css'
import '@fontsource/lexend/latin-800.css'
import './solidesfigures.css'

// =============================================================
//  CLASSER LES SOLIDES ET FIGURES
//  Des ensembles emboîtés (boîtes 3D) pour voir toute la classification
//  des formes vues en primaire : Forme → solides / figures → …
//
//  Props : `retour` = adresse du bouton de retour,
//          `base`   = adresse de l'appli (les diagrammes y sont ajoutés : base/triangles…).
//  Aucune dépendance vers le reste du site.
// =============================================================
const CLE_PREFS = 'solides-figures:prefs'
const lirePrefs = () => {
  try {
    return { definition: false, noms: false, ...JSON.parse(localStorage.getItem(CLE_PREFS) || '{}') }
  } catch {
    return { definition: false, noms: false }
  }
}

const CLE_NIVEAU = 'solides-figures:niveau'
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export default function SolidesFiguresApp({ retour = '/mathematics', base = '/mathematics/solides-figures' }) {
  const { vue } = useParams()
  const [niveau, setNiveauEtat] = useState(() => {
    const n = Number(localStorage.getItem(CLE_NIVEAU))
    return NIVEAUX.includes(n) ? n : NIVEAU_MAX
  })
  const setNiveau = (n) => {
    setNiveauEtat(n)
    try {
      localStorage.setItem(CLE_NIVEAU, String(n))
    } catch {
      /* tant pis */
    }
  }
  const brut = DIAGRAMMES[vue]
  const diagramme = useMemo(() => (brut && disponible(brut, niveau) ? preparer(brut, niveau) : null), [brut, niveau])
  const disponibles = ORDRE.filter((id) => disponible(DIAGRAMMES[id], niveau))
  if (!diagramme) return <Navigate to={`${base}/${ORDRE[0]}`} replace />
  // le key remet tout à zéro quand on change de diagramme ou de niveau
  return <Vue key={`${diagramme.id}-${niveau}`} diagramme={diagramme} retour={retour} base={base} niveau={niveau} onNiveau={setNiveau} disponibles={disponibles} />
}

function Vue({ diagramme, retour, base, niveau, onNiveau, disponibles }) {
  const navigate = useNavigate()
  const svgRef = useRef(null)
  const [etape, setEtape] = useState(0)
  const [pulse, setPulse] = useState(null)
  const [choix, setChoix] = useState(null)
  const [prefs, setPrefs] = useState(lirePrefs)
  const [barreCachee, setBarreCachee] = useState(false)
  const [plein, setPlein] = useState(false)
  const defi = useDefi(diagramme)
  const enDefi = !!defi.etat
  const nb = diagramme.etapes.length

  const changerPref = (morceau) =>
    setPrefs((p) => {
      const n = { ...p, ...morceau }
      try {
        localStorage.setItem(CLE_PREFS, JSON.stringify(n))
      } catch {
        /* navigation privée : tant pis */
      }
      return n
    })

  const aller = useCallback(
    (n) => {
      const cible = Math.max(0, Math.min(nb - 1, n))
      if (cible === etape) return
      // mise en valeur : les formes déjà là qui entrent dans les boîtes qui apparaissent
      if (cible === etape + 1 && cible > 0) {
        const e = diagramme.etapes[cible]
        const ids = new Set(formesPourEnsembles(diagramme, e.ensembles).map((f) => f.id))
        const premiere = diagramme.ensembles.find((x) => x.id === e.ensembles[0])
        setPulse({ ids, couleur: premiere.couleur, cle: Date.now() })
      } else setPulse(null)
      setChoix(null)
      setEtape(cible)
    },
    [diagramme, etape, nb],
  )
  const recommencer = () => {
    setPulse(null)
    setEtape(0)
  }

  // Le plein écran
  useEffect(() => {
    const suivre = () => setPlein(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', suivre)
    return () => document.removeEventListener('fullscreenchange', suivre)
  }, [])
  const basculerPlein = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.()
  }

  // Le clavier (pour piloter depuis l'ordinateur de la classe)
  useEffect(() => {
    const touche = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return
      if (/button/i.test(e.target.tagName) && (e.key === ' ' || e.key === 'Enter')) return
      if (enDefi) return
      switch (e.key) {
        case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
          e.preventDefault(); aller(etape + 1); break
        case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
          e.preventDefault(); aller(etape - 1); break
        case 'Home': e.preventDefault(); recommencer(); break
        case 'End': e.preventDefault(); aller(nb - 1); break
        case 'f': case 'F': basculerPlein(); break
        case 'i': case 'I': changerPref({ definition: !prefs.definition }); break
        case 'n': case 'N': changerPref({ noms: !prefs.noms }); break
        case 'h': case 'H': setBarreCachee((b) => !b); break
        default:
      }
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }) // pas de dépendances : toujours la version à jour

  // Du point de l'écran au point du schéma
  const versSchema = (cx, cy) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM()
    if (!svg || !m) return null
    const r = svg.getBoundingClientRect()
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null
    const p = svg.createSVGPoint()
    p.x = cx
    p.y = cy
    return p.matrixTransform(m.inverse())
  }
  const deposer = (cx, cy) => {
    const pt = versSchema(cx, cy)
    if (!pt) return
    defi.repondre(plusProfond(diagramme, pt))
  }
  const toucherSchema = (e) => {
    if (!enDefi) return setChoix(null)
    deposer(e.clientX, e.clientY)
  }

  const formeChoisie = choix ? diagramme.formes.find((f) => f.id === choix) : null
  const chaine = useMemo(() => (formeChoisie ? chaineDe(diagramme, formeChoisie.maison).filter((e) => !e.impossible && e.sing) : []), [diagramme, formeChoisie])
  const etapeCourante = diagramme.etapes[etape]
  const couleurEtape = diagramme.ensembles.find((x) => x.id === etapeCourante.ensembles[0])?.couleur
  const zoomer = useCallback((id) => navigate(`${base}/${id}`), [navigate, base])
  const placees = useMemo(() => (enDefi ? defi.etat.places : null), [enDefi, defi.etat])

  return (
    <div className="sf">
      <header className="sf-entete">
        <Link to={retour} className="sf-btn sf-btn-rond" aria-label="Retour à Mathématics">
          <ArrowLeft size={22} />
        </Link>
        <div className="sf-titre">
          <small>Mathématics · Géométrie</small>
          <h1>Classer les solides et figures</h1>
        </div>
        <nav className="sf-onglets" aria-label="Diagrammes">
          {disponibles.map((id) => (
            <Link key={id} to={`${base}/${id}`} className={`sf-onglet ${id === diagramme.id ? 'is-actif' : ''}`} aria-current={id === diagramme.id ? 'page' : undefined}>
              {DIAGRAMMES[id].court}
            </Link>
          ))}
        </nav>
        <div className="sf-niveau" role="group" aria-label="Année du programme" title="Ce qui est au programme de chaque année (Référentiel 2022)">
          {NIVEAUX.map((n) => (
            <button key={n} type="button" className={n === niveau ? 'is-actif' : ''} aria-pressed={n === niveau} onClick={() => onNiveau(n)}>
              P{n}
            </button>
          ))}
        </div>
        <div className="sf-mode" role="group" aria-label="Mode">
          <button type="button" className={!enDefi ? 'is-actif' : ''} onClick={defi.quitter}>
            <Telescope size={18} /> <span>Explorer</span>
          </button>
          <button type="button" className={enDefi ? 'is-actif' : ''} onClick={defi.demarrer}>
            <Swords size={18} /> <span>Défi</span>
          </button>
        </div>
        <button type="button" className="sf-btn sf-btn-rond" onClick={basculerPlein} aria-label={plein ? 'Quitter le plein écran' : 'Plein écran'}>
          {plein ? <Minimize size={20} /> : <Maximize size={20} />}
        </button>
      </header>

      <main className="sf-scene">
        <Schema
          diagramme={diagramme}
          etape={etape}
          toutVoir={enDefi}
          places={placees}
          pulse={enDefi ? null : pulse}
          noms={!enDefi && prefs.noms}
          onZoom={enDefi ? null : zoomer}
          flashId={enDefi ? defi.etat.flash : null}
          svgRef={svgRef}
          onSvgClick={toucherSchema}
          choix={enDefi ? null : choix}
          onChoisir={enDefi ? null : setChoix}
        />
        {!enDefi && !choix && etape > 0 && <span className="sf-astuce">👆 Touche une forme : elle montre toutes ses boîtes</span>}
      </main>

      {!enDefi && formeChoisie && (
        <div className="sf-identite" key={choix}>
          <strong>
            {majuscule(nomForme(formeChoisie.forme, diagramme.niveau))} : c’est à la fois
          </strong>
          {chaine.map((e, i) => (
            <span key={e.id} className={`sf-chip ${i === 0 ? 'is-premier' : ''}`} style={{ background: e.couleur }}>
              {e.sing}
            </span>
          ))}
        </div>
      )}

      {!enDefi && prefs.definition && (
        <div className="sf-definition" style={{ '--c': couleurEtape }} key={etape}>
          <Lightbulb size={22} />
          <p>{etapeCourante.definition}</p>
        </div>
      )}

      {enDefi ? (
        <footer className="sf-barre sf-barre-defi">
          <PlateauDefi defi={defi} diagramme={diagramme} onDeposer={deposer} onRejouer={defi.demarrer} onQuitter={defi.quitter} />
        </footer>
      ) : (
        !barreCachee && (
          <footer className="sf-barre">
            <button type="button" className="sf-btn" onClick={() => aller(etape - 1)} disabled={etape === 0} title="Étape précédente (←)">
              <ChevronLeft size={22} /> <span>Précédent</span>
            </button>
            <button type="button" className="sf-btn sf-btn-primaire" onClick={() => aller(etape + 1)} disabled={etape === nb - 1} title="Étape suivante (→ ou espace)">
              <span>Suivant</span> <ChevronRight size={22} />
            </button>
            <div className="sf-etapes" style={{ '--c': couleurEtape }}>
              <span className="sf-etape-nom">{etapeCourante.titre}</span>
              <div className="sf-pastilles" role="tablist" aria-label="Étapes">
                {diagramme.etapes.map((e, i) => (
                  <button key={e.titre} type="button" role="tab" aria-selected={i === etape} title={e.titre} className={`sf-pastille ${i < etape ? 'is-fait' : ''} ${i === etape ? 'is-courant' : ''}`} onClick={() => aller(i)} />
                ))}
              </div>
            </div>
            <button type="button" className={`sf-btn sf-btn-bascule ${prefs.definition ? 'is-actif' : ''}`} aria-pressed={prefs.definition} onClick={() => changerPref({ definition: !prefs.definition })} title="Afficher / masquer la définition (I)">
              <Lightbulb size={20} /> <span>Définition</span>
            </button>
            <button type="button" className={`sf-btn sf-btn-bascule ${prefs.noms ? 'is-actif' : ''}`} aria-pressed={prefs.noms} onClick={() => changerPref({ noms: !prefs.noms })} title="Afficher / masquer le nom des formes (N)">
              <Type size={20} /> <span>Noms</span>
            </button>
            <button type="button" className="sf-btn sf-btn-rond" onClick={recommencer} aria-label="Recommencer" title="Recommencer (Début)">
              <RotateCcw size={20} />
            </button>
            <button type="button" className="sf-btn sf-btn-rond" onClick={() => setBarreCachee(true)} aria-label="Masquer la barre" title="Masquer la barre (H)">
              <EyeOff size={20} />
            </button>
          </footer>
        )
      )}
      {!enDefi && barreCachee && (
        <button type="button" className="sf-reveler" onClick={() => setBarreCachee(false)} aria-label="Réafficher la barre" title="Réafficher la barre (H)">
          <MoreHorizontal size={22} />
        </button>
      )}
    </div>
  )
}
