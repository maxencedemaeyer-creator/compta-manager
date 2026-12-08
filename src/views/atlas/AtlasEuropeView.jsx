import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Maximize, Minimize } from 'lucide-react'
import Chargement from '../../components/Chargement.jsx'
import CarteEurope from '../../components/atlas/CarteEurope.jsx'
import { Explication, Legende, Liste, Ligne, Titre } from '../../components/atlas/Commandes.jsx'
import { useAtlasEurope } from '../../hooks/useAtlasEurope.js'
import {
  CATEGORIES_LIMITES,
  CANDIDATS_UE,
  DATE_STATUTS,
  ESPACE_SCHENGEN,
  LEGENDE_EURO,
  LEGENDE_SCHENGEN,
  LEGENDE_UE,
  LISTES,
  MEMBRES_UE,
  MERS,
  MONTAGNES,
  SOMMETS_PAR_LONGITUDE,
  TOUS_LES_SOMMETS,
  sommetsAffiches,
  ZONE_EURO,
  ANNEES_EURO,
  COULEUR_PAR_ANNEE_EURO,
  construireVueEurope,
  fichePays,
  formaterAlt,
  remplissage,
} from '../../utils/atlasEurope.js'

// =============================================================
//  ATLAS · Europe
//  Huit volets : carte vierge · pays · capitales · Union européenne ·
//  zone euro · espace Schengen · montagnes · limites de l'Europe.
//  Même disposition que le monde et la Belgique : une carte et, à gauche,
//  une colonne mince avec tous les choix. Sur chaque carte, un bouton
//  « Belgique » (propre à cette carte) met la Belgique en couleur.
// =============================================================
const VOLETS = [
  { id: 'vierge', nom: 'Carte vierge', aide: 'Rien d’écrit : toucher un pays pour son nom' },
  { id: 'pays', nom: 'Pays', aide: 'Couleurs et noms des pays' },
  { id: 'capitales', nom: 'Capitales', aide: 'Un point et un nom par capitale' },
  { id: 'ue', nom: 'Union européenne', aide: 'Membre · en attente · non membre' },
  { id: 'euro', nom: 'Zone euro', aide: 'Euro ou pas euro' },
  { id: 'schengen', nom: 'Espace Schengen', aide: 'Circuler sans contrôle aux frontières' },
  { id: 'montagnes', nom: 'Montagnes', aide: 'Pyrénées, Alpes, Caucase, Oural' },
  { id: 'limites', nom: 'Limites de l’Europe', aide: 'Géographique et politique' },
]

const AUCUN = []

export default function AtlasEuropeView() {
  const { donnees, erreur } = useAtlasEurope()
  const racine = useRef(null)
  const [volet, setVolet] = useState('pays')
  const [pleinEcran, setPleinEcran] = useState(false)
  const [selection, setSelection] = useState(null)
  // Un bouton « Belgique » par carte : chaque volet garde le sien
  const [belgiques, setBelgiques] = useState({})

  // « Noms des pays » et « Noms des mers » : deux boutons, tout en haut, valables pour toutes les cartes
  const [nomsPays, setNomsPays] = useState(true)
  const [nomsMers, setNomsMers] = useState(false)
  // Mers cochées une par une (liste en bas de la colonne, sur toutes les vues) ; le bouton « Noms des mers » du haut les affiche toutes
  const [mersChoisies, setMersChoisies] = useState([])
  // Années mises en évidence dans la légende (UE et zone euro) ; vide = vue par défaut
  const [annees, setAnnees] = useState([])
  // Carte vierge : frontières visibles ou non
  const [frontieres, setFrontieres] = useState(true)
  // Pays
  const [paysCouleurs, setPaysCouleurs] = useState(true)
  // Capitales
  const [capNoms, setCapNoms] = useState(true)
  // Montagnes
  const [montagnes, setMontagnes] = useState(['pyrenees', 'alpes', 'caucase'])
  const [sommets, setSommets] = useState(['aneto', 'mont-blanc', 'elbrouz']) // sommets cochés un par un
  const [tousSommets, setTousSommets] = useState(false) // « tous les points culminants »
  // Limites
  const [vueLimites, setVueLimites] = useState('geo')
  const [traceLimite, setTraceLimite] = useState(true)
  const [nomsLimite, setNomsLimite] = useState(true)

  useEffect(() => {
    const maj = () => setPleinEcran(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', maj)
    return () => document.removeEventListener('fullscreenchange', maj)
  }, [])
  function basculerPleinEcran() {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else racine.current?.requestFullscreen?.().catch(() => {})
  }
  const basculer = (liste, setListe, id) => setListe(liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id])

  const vue = useMemo(() => construireVueEurope(), [])

  // Couleur de chaque pays, selon le volet
  const remplir = useMemo(() => {
    if (!donnees) return {}
    const opts = { limites: vueLimites, annees }
    const v = volet === 'pays' && !paysCouleurs ? 'vierge' : volet
    return Object.fromEntries(donnees.pays.map((c) => [c.id, remplissage(v, c.id, opts)]))
  }, [donnees, volet, paysCouleurs, vueLimites, annees])

  // Ce que la carte affiche, selon le volet
  const affichage = useMemo(() => {
    switch (volet) {
      case 'capitales':
        return { capitales: capNoms, capitalesAvant: true }
      case 'montagnes':
        return { nomsHors: false, montagnes }
      case 'limites':
        return { limiteTrace: traceLimite, limiteNoms: nomsLimite }
      default:
        return {}
    }
  }, [volet, capNoms, montagnes, traceLimite, nomsLimite])

  // Les mers nommées, sur toutes les vues : toutes si le bouton du haut est coché ; sinon celles cochées en bas de la colonne
  const mersAffichees = useMemo(() => (nomsMers ? MERS.map((m) => m.id) : mersChoisies), [nomsMers, mersChoisies])
  // Les sommets dessinés : cochés un par un + (si « tous les points culminants ») tous, sans doublon
  const sommetsDessines = useMemo(() => (volet === 'montagnes' ? sommetsAffiches(sommets, tousSommets).map((s) => s.id) : AUCUN), [volet, sommets, tousSommets])

  // Légende de l'UE et de la zone euro : une couleur par année d'entrée dans l'UE (en haut à droite de la carte)
  const legendeEuro = useMemo(() => ANNEES_EURO.map((a) => ({ texte: String(a), couleur: COULEUR_PAR_ANNEE_EURO[a] })), [])

  const fiche = useMemo(() => (selection ? fichePays(volet, selection) : null), [selection, volet])

  if (erreur) {
    return <div className="min-h-dvh flex items-center justify-center bg-[#f4f6f8] text-slate-700">La carte n’a pas pu être chargée. Recharge la page.</div>
  }
  if (!donnees) return <Chargement message="Chargement de la carte de l’Europe…" />

  return (
    <div ref={racine} className="h-dvh flex bg-[#f4f6f8] text-slate-900 overflow-hidden">
      <aside className="shrink-0 w-72 flex flex-col bg-white border-r border-slate-200">
        <div className="shrink-0 flex items-center gap-2 px-3 py-3 border-b border-slate-200">
          <Link to="/maxence/atlas" aria-label="Retour à l’Atlas" className="w-10 h-10 shrink-0 rounded-xl border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="flex-1 text-xl font-black tracking-tight">Europe</h1>
          <button
            type="button"
            onClick={basculerPleinEcran}
            aria-label={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'}
            className="w-10 h-10 shrink-0 rounded-xl border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95"
          >
            {pleinEcran ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>
        </div>

        <div className="shrink-0 px-2 py-1.5 border-b border-slate-200">
          <Ligne carre actif={nomsPays} titre="Noms des pays" aide="Pour toutes les cartes · les petits pays apparaissent en zoomant" onClick={() => setNomsPays((x) => !x)} />
          <Ligne carre actif={nomsMers} titre="Noms des mers" aide="Pour toutes les cartes · une par une, en bas de la colonne" onClick={() => setNomsMers((x) => !x)} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-4">
          <Titre>Volets</Titre>
          {VOLETS.map((v) => (
            <Ligne
              key={v.id}
              actif={volet === v.id}
              titre={v.nom}
              aide={v.aide}
              onClick={() => {
                setVolet(v.id)
                setSelection(null)
                setAnnees([])
              }}
            />
          ))}

          {volet === 'vierge' && (
            <>
              <Titre>Frontières</Titre>
              <Ligne actif={frontieres} titre="Avec les frontières" aide="Le contour de chaque pays est tracé" onClick={() => setFrontieres(true)} />
              <Ligne actif={!frontieres} titre="Sans les frontières" aide="Seules les côtes se voient : à toi de deviner où passent les frontières" onClick={() => setFrontieres(false)} />
              <Explication titre="Carte vierge" texte="Aucune couleur par pays. Toucher un pays pour voir son nom ; pincer ou tourner la molette pour zoomer. Le bouton « Noms des pays », tout en haut, écrit ou efface les noms. Le bouton « Belgique », sur la carte, colorie la Belgique." />
            </>
          )}

          {volet === 'pays' && (
            <>
              <Titre>Affichage</Titre>
              <Ligne carre actif={paysCouleurs} titre="Pays en couleur" onClick={() => setPaysCouleurs((x) => !x)} />
            </>
          )}

          {volet === 'capitales' && (
            <>
              <Titre>Affichage</Titre>
              <Ligne carre actif={capNoms} titre="Noms des capitales" onClick={() => setCapNoms((x) => !x)} />
              <Explication texte="Chaque capitale est un point. Toucher un pays pour voir sa capitale. Les noms qui se gênent apparaissent en zoomant." />
            </>
          )}

          {volet === 'ue' && (
            <>
              <Titre>Statut</Titre>
              <Legende couleur={`linear-gradient(90deg, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[0]]}, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[ANNEES_EURO.length - 1]]})`} titre="Membres" aide="Du plus ancien (foncé) au plus récent (clair), selon l’année d’adhésion" nombre={MEMBRES_UE.length} />
              <Liste titre="Voir la liste" texte={LISTES.membre()} />
              <Legende couleur={LEGENDE_UE[1].couleur} titre="En attente" aide="Candidats (9) et Kosovo (demande déposée)" nombre={CANDIDATS_UE.length} />
              <Liste titre="Voir la liste" texte={LISTES.attente()} />
              <Legende couleur={LEGENDE_UE[2].couleur} titre="Non membres" aide="Dont le Royaume-Uni (parti en 2020)" />
              <Explication texte="Les membres sont en bleu : plus il est foncé, plus le pays a rejoint l’UE tôt. Toucher une année, en haut à droite de la carte, met en évidence les pays de cette année (plusieurs possibles) ; toucher ailleurs rétablit la vue par défaut. Toucher un pays pour son statut, son année d’adhésion ou l’état de sa candidature." />
              <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
            </>
          )}

          {volet === 'euro' && (
            <>
              <Titre>Monnaie</Titre>
              <Legende couleur={`linear-gradient(90deg, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[0]]}, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[ANNEES_EURO.length - 1]]})`} titre="Euro" aide="Zone euro : 21 pays dans l’UE, du plus ancien (foncé) au plus récent (clair)" nombre={ZONE_EURO.length} />
              <Liste titre="Voir la liste" texte={LISTES.euro()} />
              <Legende couleur={LEGENDE_EURO[1].couleur} titre="Pas l’euro" aide="Membres de l’UE qui gardent leur monnaie" />
              <Legende couleur={LEGENDE_EURO[2].couleur} titre="Euro hors zone euro" aide="Utilisé par accord ou de leur propre chef" />
              <Liste titre="Voir la liste" texte={LISTES.usage()} />
              <Legende couleur={LEGENDE_EURO[3].couleur} titre="Pas l’euro" aide="Pays hors de l’UE" />
              <Explication texte="Les pays de la zone euro sont en bleu : plus il est foncé, plus le pays est entré tôt dans l’UE (toucher une année, en haut à droite de la carte, met en évidence ses pays ; toucher ailleurs rétablit la vue). Les autres membres de l’UE sont en bleu très pâle. La Bulgarie a rejoint la zone euro le 1er janvier 2026." />
              <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
            </>
          )}

          {volet === 'schengen' && (
            <>
              <Titre>Espace Schengen</Titre>
              <Legende couleur={LEGENDE_SCHENGEN[0].couleur} titre="Schengen, dans l’UE" nombre={ESPACE_SCHENGEN.filter((p) => p.ue === 'membre').length} />
              <Legende couleur={LEGENDE_SCHENGEN[1].couleur} titre="Schengen, hors UE" aide={LEGENDE_SCHENGEN[1].aide} nombre={ESPACE_SCHENGEN.filter((p) => p.ue !== 'membre').length} />
              <Liste titre="Voir les 29 pays" texte={LISTES.schengen()} />
              <Legende couleur={LEGENDE_SCHENGEN[2].couleur} titre="UE, en attente" aide={LEGENDE_SCHENGEN[2].aide} />
              <Legende couleur={LEGENDE_SCHENGEN[3].couleur} titre="UE, a choisi de rester dehors" aide={LEGENDE_SCHENGEN[3].aide} />
              <Legende couleur={LEGENDE_SCHENGEN[4].couleur} titre="Hors Schengen" />
              <Explication texte="Dans l’espace Schengen, on passe d’un pays à l’autre sans contrôle aux frontières. Il compte 29 pays : 25 de l’UE et 4 qui n’en font pas partie. La Bulgarie et la Roumanie l’ont rejoint en entier le 1er janvier 2025." />
              <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
            </>
          )}

          {volet === 'montagnes' && (
            <>
              <Titre>Chaînes</Titre>
              {MONTAGNES.map((m) => (
                <Ligne
                  key={m.id}
                  carre
                  actif={montagnes.includes(m.id)}
                  titre={m.nom}
                  aide={`${m.longueur} · ${m.point}`}
                  pastille="rgba(120,72,30,0.55)"
                  onClick={() => basculer(montagnes, setMontagnes, m.id)}
                />
              ))}
              <Titre>Sommets</Titre>
              {SOMMETS_PAR_LONGITUDE.map((s) => (
                <Ligne
                  key={s.id}
                  carre
                  actif={tousSommets || sommets.includes(s.id)}
                  desactive={tousSommets}
                  titre={s.nom}
                  aide={`${s.massif} · ${formaterAlt(s.alt)}${tousSommets ? ' · inclus dans « tous »' : ''}`}
                  pastille="#7c2d12"
                  onClick={() => basculer(sommets, setSommets, s.id)}
                />
              ))}
              <Ligne
                carre
                actif={tousSommets}
                titre="Tous les points culminants"
                aide={`Le plus haut sommet de chaque pays d’Europe · ${TOUS_LES_SOMMETS.length} sommets, chacun une seule fois`}
                pastille="#b45309"
                onClick={() => setTousSommets((x) => !x)}
              />
              {tousSommets && <Liste titre="Voir la liste des pays" texte={LISTES.culminants()} />}
              <Explication titre="À retenir" texte="Les Pyrénées séparent la France de l’Espagne : leur sommet, l’Aneto (3 404 m), est côté espagnol. Les Alpes ont le Mont Blanc (4 807 m, mesure de 2026). L’Elbrouz (5 642 m), dans le Caucase, est le plus haut sommet d’Europe si l’on place la limite sur la crête du Caucase. L’Oural marque la limite avec l’Asie." />
            </>
          )}

          {volet === 'limites' && (
            <>
              <Titre>Vue</Titre>
              <Ligne actif={vueLimites === 'geo'} titre="Géographique" aide="Le continent : ce qui est de ce côté de la limite" onClick={() => setVueLimites('geo')} />
              <Ligne actif={vueLimites === 'pol'} titre="Politique" aide="Pays entiers, selon leur rattachement" onClick={() => setVueLimites('pol')} />
              <Titre>Légende</Titre>
              {vueLimites === 'geo' ? (
                <>
                  <Legende couleur={CATEGORIES_LIMITES.europe.couleur} titre="Europe" aide="Y compris la partie européenne de la Russie, du Kazakhstan, de la Turquie…" />
                  <Legende couleur={CATEGORIES_LIMITES.hors.couleur} titre="Hors Europe" />
                </>
              ) : (
                Object.entries(CATEGORIES_LIMITES).map(([cle, c]) => <Legende key={cle} couleur={c.couleur} titre={c.nom} aide={c.aide} />)
              )}
              <Titre>Affichage</Titre>
              <Ligne carre actif={traceLimite} titre="Limite géographique" pastille="#dc2626" onClick={() => setTraceLimite((x) => !x)} />
              <Ligne carre actif={nomsLimite} titre="Noms de la limite" onClick={() => setNomsLimite((x) => !x)} />
              <Explication
                titre="La limite de l’Europe"
                texte="Ce n’est pas une mer : l’Europe et l’Asie forment un seul bloc. La limite habituelle suit les monts Oural, le fleuve Oural, la mer Caspienne, la crête du Caucase, la mer Noire, le Bosphore et les Dardanelles. Politiquement, la Russie, la Turquie, la Géorgie, l’Azerbaïdjan et le Kazakhstan sont à cheval ; Chypre et l’Arménie sont en Asie mais liées à l’Europe."
              />
            </>
          )}
        </div>

        {/* Mers : tout en bas, sur toutes les vues, une case par mer */}
        <details className="shrink-0 border-t border-slate-200 group" open>
          <summary className="cursor-pointer select-none px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 hover:text-slate-700 flex items-center justify-between">
            <span>Mers et océans</span>
            <span className="normal-case tracking-normal text-[12px] font-semibold text-slate-500">{nomsMers ? 'toutes' : `${mersChoisies.length} / ${MERS.length}`}</span>
          </summary>
          <div className="max-h-[34vh] overflow-y-auto px-2 pb-1">
            {MERS.map((m) => (
              <Ligne
                key={m.id}
                carre
                actif={nomsMers || mersChoisies.includes(m.id)}
                desactive={nomsMers}
                titre={m.nom}
                aide={nomsMers ? 'Affichée par « Noms des mers »' : undefined}
                onClick={() => basculer(mersChoisies, setMersChoisies, m.id)}
              />
            ))}
            {!nomsMers && (
              <div className="flex gap-2 px-2 py-1.5">
                <button type="button" onClick={() => setMersChoisies(MERS.map((m) => m.id))} className="rounded-lg border border-slate-300 px-3 py-1 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:scale-95">
                  Tout cocher
                </button>
                <button type="button" onClick={() => setMersChoisies([])} className="rounded-lg border border-slate-300 px-3 py-1 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:scale-95">
                  Tout décocher
                </button>
              </div>
            )}
          </div>
        </details>

        <p className="shrink-0 border-t border-slate-200 px-3 py-2 text-[10px] leading-snug text-slate-400">Contours : Natural Earth (domaine public) · Projection : Lambert azimutale équivalente (d3-geo)</p>
      </aside>

      <main className="flex-1 min-w-0 p-2">
        <CarteEurope
          key="europe"
          vue={vue}
          pays={donnees.pays}
          limite={donnees.limite}
          remplir={remplir}
          noms={nomsPays}
          nomsHors={affichage.nomsHors !== false}
          capitales={!!affichage.capitales}
          capitalesAvant={!!affichage.capitalesAvant}
          mers={mersAffichees}
          mersAvant={!nomsMers}
          montagnes={affichage.montagnes || AUCUN}
          sommets={sommetsDessines}
          limiteTrace={!!affichage.limiteTrace}
          limiteNoms={!!affichage.limiteNoms}
          frontieres={volet !== 'vierge' || frontieres}
          legende={volet === 'euro' || volet === 'ue' ? legendeEuro : null}
          belgique={!!belgiques[volet]}
          onBelgique={() => setBelgiques((b) => ({ ...b, [volet]: !b[volet] }))}
          selection={selection}
          onSelection={(id) => {
            setSelection(id)
            setAnnees([]) // un clic ailleurs sur la carte : retour à la vue par défaut
          }}
          anneesChoisies={annees}
          onLegende={(a) => setAnnees((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]))}
          fiche={fiche}
        />
      </main>
    </div>
  )
}
