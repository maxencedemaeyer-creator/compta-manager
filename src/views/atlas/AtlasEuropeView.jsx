import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Euro, Globe, Landmark, Map as IconeCarte, Maximize, Minimize, Mountain, PanelLeftClose, PanelLeftOpen, Waves } from 'lucide-react'
import Chargement from '../../components/Chargement.jsx'
import CarteEurope from '../../components/atlas/CarteEurope.jsx'
import { Explication, Legende, Liste, Ligne, Section, Titre } from '../../components/atlas/Commandes.jsx'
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
  ANNEES_ZONE_EURO,
  COULEUR_PAR_ANNEE_ZONE_EURO,
  HACHURE_EURO,
  COULEUR_PAR_ANNEE_EURO,
  construireVueEurope,
  fichePays,
  formaterAlt,
  remplissage,
} from '../../utils/atlasEurope.js'

// =============================================================
//  ATLAS · Europe
//  Une carte vierge (frontières seules) et, à gauche, des petits menus repliés :
//  Pays et frontières · Capitales · Union européenne · Mers · Montagnes · Limites.
//  Tout se coche et se décoche séparément, et plusieurs choses s'affichent en même temps.
//  Seule exception : les couleurs des pays (pays / UE / zone euro / Schengen / limites),
//  car deux colorations ne tiennent pas sur les mêmes pays — un seul choix à la fois.
//  La colonne peut se réduire à une bande d'icônes pour laisser toute la place à la carte.
//  Sur la carte, un bouton « Belgique » (propre à cette carte) met la Belgique en couleur.
// =============================================================
const SECTIONS = [
  { id: 'pays', nom: 'Pays et frontières', icone: IconeCarte },
  { id: 'capitales', nom: 'Capitales', icone: Landmark },
  { id: 'ue', nom: 'UE, euro, Schengen', icone: Euro },
  { id: 'mers', nom: 'Mers et océans', icone: Waves },
  { id: 'montagnes', nom: 'Montagnes', icone: Mountain },
  { id: 'limites', nom: 'Limites de l’Europe', icone: Globe },
]

// Couleurs des pays : un seul mode à la fois. Ce que la fiche d'un pays touché raconte dépend du mode.
const MODE_VERS_VOLET = { aucune: 'vierge', pays: 'pays', ue: 'ue', euro: 'euro', schengen: 'schengen', geo: 'limites', pol: 'limites' }

const AUCUN = []

export default function AtlasEuropeView() {
  const { donnees, erreur } = useAtlasEurope()
  const racine = useRef(null)
  const [pleinEcran, setPleinEcran] = useState(false)
  const [selection, setSelection] = useState(null)
  // Colonne de gauche : réduite (bande d'icônes) ou non ; menus ouverts (tous repliés au départ)
  const [reduit, setReduit] = useState(false)
  const [ouvertes, setOuvertes] = useState([])
  // Couleurs des pays : 'aucune' (carte vierge) | 'pays' | 'ue' | 'euro' | 'schengen' | 'geo' | 'pol'
  const [couleurs, setCouleurs] = useState('aucune')
  // Années mises en évidence dans la légende (UE et zone euro) ; vide = vue par défaut
  const [annees, setAnnees] = useState([])
  // Pays et frontières
  const [frontieres, setFrontieres] = useState(true)
  const [nomsPays, setNomsPays] = useState(false)
  const [nomsHors, setNomsHors] = useState(true) // noms des pays voisins de l'Europe (Maroc, Iran…)
  const [belgique, setBelgique] = useState(false)
  // Capitales
  const [capitales, setCapitales] = useState(false)
  const [capNoms, setCapNoms] = useState(true)
  // Mers : « Toutes les mers » + une par une
  const [nomsMers, setNomsMers] = useState(false)
  const [mersChoisies, setMersChoisies] = useState([])
  // Montagnes
  const [montagnes, setMontagnes] = useState([])
  const [sommets, setSommets] = useState([]) // sommets cochés un par un
  const [tousSommets, setTousSommets] = useState(false) // « tous les points culminants »
  // Limites
  const [traceLimite, setTraceLimite] = useState(false)
  const [nomsLimite, setNomsLimite] = useState(false)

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
  const basculerMenu = (id) => setOuvertes((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  // Choisir un mode de couleur (recliquer sur le mode actif = retour à la carte vierge)
  function choisirCouleurs(mode) {
    setCouleurs((c) => (c === mode ? 'aucune' : mode))
    setSelection(null)
    setAnnees([])
  }
  // Depuis la bande d'icônes : on rouvre la colonne, sur ce menu
  function ouvrirDepuisBande(id) {
    setReduit(false)
    setOuvertes((l) => (l.includes(id) ? l : [...l, id]))
  }

  const vue = useMemo(() => construireVueEurope(), [])

  // Couleur de chaque pays, selon le mode
  const remplir = useMemo(() => {
    if (!donnees) return {}
    const opts = { limites: couleurs, annees }
    return Object.fromEntries(donnees.pays.map((c) => [c.id, remplissage(MODE_VERS_VOLET[couleurs], c.id, opts)]))
  }, [donnees, couleurs, annees])

  // Les mers nommées : toutes si « Toutes les mers » est coché ; sinon celles cochées une par une
  const mersAffichees = useMemo(() => (nomsMers ? MERS.map((m) => m.id) : mersChoisies), [nomsMers, mersChoisies])
  // Les sommets dessinés : cochés un par un + (si « tous les points culminants ») tous, sans doublon
  const sommetsDessines = useMemo(() => sommetsAffiches(sommets, tousSommets).map((s) => s.id), [sommets, tousSommets])

  // Légende de l'UE et de la zone euro : une couleur par année d'entrée dans l'UE (en haut à droite de la carte)
  const legendeUE = useMemo(() => ANNEES_EURO.map((a) => ({ texte: String(a), couleur: COULEUR_PAR_ANNEE_EURO[a] })), [])
  // Zone euro : une teinte de vert par année d'entrée dans l'euro
  const legendeZoneEuro = useMemo(() => ANNEES_ZONE_EURO.map((a) => ({ texte: String(a), couleur: COULEUR_PAR_ANNEE_ZONE_EURO[a] })), [])

  // La fiche : selon le mode de couleur ; sans couleur, la capitale si elles sont affichées
  const fiche = useMemo(() => {
    if (!selection) return null
    const volet = couleurs === 'aucune' && capitales ? 'capitales' : MODE_VERS_VOLET[couleurs]
    const f = fichePays(volet, selection)
    if (f && capitales && volet !== 'capitales') {
      const cap = fichePays('capitales', selection)
      if (cap?.lignes.length) f.lignes.push(...cap.lignes)
    }
    return f
  }, [selection, couleurs, capitales])

  if (erreur) {
    return <div className="min-h-dvh flex items-center justify-center bg-[#f4f6f8] text-slate-700">La carte n’a pas pu être chargée. Recharge la page.</div>
  }
  if (!donnees) return <Chargement message="Chargement de la carte de l’Europe…" />

  // Nombre de choix actifs par menu (pastille, y compris dans la bande réduite)
  const comptes = {
    pays: (nomsPays ? 1 : 0) + (couleurs === 'pays' ? 1 : 0) + (belgique ? 1 : 0) + (frontieres ? 0 : 1),
    capitales: capitales ? 1 + (capNoms ? 1 : 0) : 0,
    ue: ['ue', 'euro', 'schengen'].includes(couleurs) ? 1 : 0,
    mers: nomsMers ? MERS.length : mersChoisies.length,
    montagnes: montagnes.length + sommets.length + (tousSommets ? 1 : 0),
    limites: (couleurs === 'geo' || couleurs === 'pol' ? 1 : 0) + (traceLimite ? 1 : 0) + (nomsLimite ? 1 : 0),
  }
  const boutonEntete = 'w-10 h-10 shrink-0 rounded-xl border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95'

  return (
    <div ref={racine} className="h-dvh flex bg-[#f4f6f8] text-slate-900 overflow-hidden">
      <aside className={`shrink-0 flex flex-col bg-white border-r border-slate-200 transition-[width] duration-150 ${reduit ? 'w-[60px]' : 'w-72'}`}>
        {reduit ? (
          /* Colonne réduite : une icône par menu (la pastille dit combien de choix sont actifs) */
          <>
            <div className="shrink-0 flex flex-col items-center gap-2 px-2 py-3 border-b border-slate-200">
              <button type="button" onClick={() => setReduit(false)} aria-label="Agrandir la colonne" title="Agrandir la colonne" className={boutonEntete}>
                <PanelLeftOpen size={20} />
              </button>
              <Link to="/maxence/atlas" aria-label="Retour à l’Atlas" className={boutonEntete}>
                <ArrowLeft size={20} />
              </Link>
              <button type="button" onClick={basculerPleinEcran} aria-label={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'} className={boutonEntete}>
                {pleinEcran ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center gap-1.5 px-2 py-3">
              {SECTIONS.map((sec) => {
                const Icone = sec.icone
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => ouvrirDepuisBande(sec.id)}
                    aria-label={sec.nom}
                    title={sec.nom}
                    className={`relative w-11 h-11 shrink-0 rounded-xl flex items-center justify-center transition active:scale-95 ${comptes[sec.id] > 0 ? 'bg-sky-50 text-sky-700' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    <Icone size={22} />
                    {comptes[sec.id] > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] rounded-full bg-sky-600 px-1 py-0.5 text-center text-[10px] font-black leading-none text-white">{comptes[sec.id]}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <div className="shrink-0 flex items-center gap-2 px-3 py-3 border-b border-slate-200">
              <Link to="/maxence/atlas" aria-label="Retour à l’Atlas" className={boutonEntete}>
                <ArrowLeft size={20} />
              </Link>
              <h1 className="flex-1 text-xl font-black tracking-tight">Europe</h1>
              <button type="button" onClick={basculerPleinEcran} aria-label={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'} className={boutonEntete}>
                {pleinEcran ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
              <button type="button" onClick={() => setReduit(true)} aria-label="Réduire la colonne" title="Réduire la colonne" className={boutonEntete}>
                <PanelLeftClose size={20} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-4 pt-1">
              <p className="px-2 pt-1 pb-1 text-[12px] leading-snug text-slate-500">Carte vierge, frontières seules. Ouvre un menu et coche ce que tu veux voir : tout peut s’afficher en même temps.</p>

              {/* ---------- Pays et frontières ---------- */}
              <Section titre="Pays et frontières" icone={IconeCarte} ouvert={ouvertes.includes('pays')} onBasculer={() => basculerMenu('pays')} compte={comptes.pays}>
                <Ligne carre actif={frontieres} titre="Frontières" aide="Décoché : seules les côtes se voient, à toi de deviner où passent les frontières" onClick={() => setFrontieres((x) => !x)} />
                <Ligne carre actif={nomsPays} titre="Noms des pays" aide="Les petits pays apparaissent en zoomant · sinon, toucher un pays pour son nom" onClick={() => setNomsPays((x) => !x)} />
                <Ligne carre actif={nomsHors} desactive={!nomsPays} titre="Noms des pays voisins" aide="Maroc, Algérie, Iran… (hors Europe, en italique)" onClick={() => setNomsHors((x) => !x)} />
                <Ligne carre actif={couleurs === 'pays'} titre="Pays en couleur" aide="Une couleur pastel par pays, deux voisins jamais pareils" onClick={() => choisirCouleurs('pays')} />
                <Ligne carre actif={belgique} titre="Belgique en couleur" aide="Comme le bouton « Belgique » sur la carte" pastille="#e11d48" onClick={() => setBelgique((x) => !x)} />
                <Explication texte="Pincer ou tourner la molette pour zoomer ; les micro-États (Monaco, Saint-Marin, Vatican, Liechtenstein, Andorre, Malte) sont agrandis à leur vraie forme, cerclée d’un anneau, jusqu’à ce que le zoom les rende visibles." />
              </Section>

              {/* ---------- Capitales ---------- */}
              <Section titre="Capitales" icone={Landmark} ouvert={ouvertes.includes('capitales')} onBasculer={() => basculerMenu('capitales')} compte={comptes.capitales}>
                <Ligne carre actif={capitales} titre="Capitales" aide="Un point par capitale" onClick={() => setCapitales((x) => !x)} />
                <Ligne carre actif={capitales && capNoms} desactive={!capitales} titre="Noms des capitales" onClick={() => setCapNoms((x) => !x)} />
                <Explication texte="Toucher un pays pour voir sa capitale. Les noms qui se gênent apparaissent en zoomant." />
              </Section>

              {/* ---------- UE, euro, Schengen : un seul à la fois (les couleurs se superposeraient) ---------- */}
              <Section titre="UE, euro, Schengen" icone={Euro} ouvert={ouvertes.includes('ue')} onBasculer={() => basculerMenu('ue')} compte={comptes.ue}>
                <Ligne actif={couleurs === 'ue'} titre="Union européenne" aide="Membre · en attente · non membre" onClick={() => choisirCouleurs('ue')} />
                {couleurs === 'ue' && (
                  <div className="ml-3 border-l-2 border-sky-100 pl-1">
                    <Legende couleur={`linear-gradient(90deg, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[0]]}, ${COULEUR_PAR_ANNEE_EURO[ANNEES_EURO[ANNEES_EURO.length - 1]]})`} titre="Membres" aide="Du plus ancien (foncé) au plus récent (clair), selon l’année d’adhésion" nombre={MEMBRES_UE.length} />
                    <Liste titre="Voir la liste" texte={LISTES.membre()} />
                    <Legende couleur={LEGENDE_UE[1].couleur} titre="En attente" aide="Candidats (9) et Kosovo (demande déposée)" nombre={CANDIDATS_UE.length} />
                    <Liste titre="Voir la liste" texte={LISTES.attente()} />
                    <Legende couleur={LEGENDE_UE[2].couleur} titre="Non membres" aide="Dont le Royaume-Uni (parti en 2020)" />
                    <Explication texte="Les membres sont en bleu : plus il est foncé, plus le pays a rejoint l’UE tôt. Toucher une année, en haut à droite de la carte, met en évidence les pays de cette année (plusieurs possibles) ; toucher ailleurs rétablit la vue par défaut. Toucher un pays pour son statut, son année d’adhésion ou l’état de sa candidature." />
                    <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
                  </div>
                )}

                <Ligne actif={couleurs === 'euro'} titre="Zone euro" aide="Euro ou pas euro" onClick={() => choisirCouleurs('euro')} />
                {couleurs === 'euro' && (
                  <div className="ml-3 border-l-2 border-sky-100 pl-1">
                    <Legende couleur={`linear-gradient(90deg, ${COULEUR_PAR_ANNEE_ZONE_EURO[ANNEES_ZONE_EURO[0]]}, ${COULEUR_PAR_ANNEE_ZONE_EURO[ANNEES_ZONE_EURO[ANNEES_ZONE_EURO.length - 1]]})`} titre="Zone euro" aide="Du plus ancien (foncé) au plus récent (clair), selon l’année d’entrée dans l’euro" nombre={ZONE_EURO.length} />
                    <Liste titre="Voir la liste" texte={LISTES.euro()} />
                    <Legende couleur={`repeating-linear-gradient(45deg, ${HACHURE_EURO.vert} 0 4px, ${HACHURE_EURO.bleu} 4px 8px)`} titre="En voie d’adoption" aide="Membres de l’UE qui préparent l’entrée dans la zone euro" nombre={LISTES.voie().split(', ').length} />
                    <Liste titre="Voir la liste" texte={LISTES.voie()} />
                    <Legende couleur={LEGENDE_EURO[2].couleur} titre="Gardent leur monnaie" aide="Membres de l’UE qui ne veulent pas (ou pas encore) de l’euro" />
                    <Liste titre="Voir la liste" texte={LISTES.gardent()} />
                    <Legende couleur={LEGENDE_EURO[3].couleur} titre="Hors UE" aide="Dont Andorre, Monaco, Saint-Marin, Vatican, Monténégro et Kosovo, qui utilisent l’euro sans être dans la zone euro" />
                    <Explication texte="Comme pour l’UE : plus le vert est foncé, plus le pays est entré tôt dans l’euro (toucher une année, en haut à droite de la carte, met en évidence ses pays ; toucher ailleurs rétablit la vue). La Bulgarie a rejoint la zone euro le 1er janvier 2026." />
                    <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
                  </div>
                )}

                <Ligne actif={couleurs === 'schengen'} titre="Espace Schengen" aide="Circuler sans contrôle aux frontières" onClick={() => choisirCouleurs('schengen')} />
                {couleurs === 'schengen' && (
                  <div className="ml-3 border-l-2 border-sky-100 pl-1">
                    <Legende couleur={LEGENDE_SCHENGEN[0].couleur} titre="Schengen, dans l’UE" nombre={ESPACE_SCHENGEN.filter((p) => p.ue === 'membre').length} />
                    <Legende couleur={LEGENDE_SCHENGEN[1].couleur} titre="Schengen, hors UE" aide={LEGENDE_SCHENGEN[1].aide} nombre={ESPACE_SCHENGEN.filter((p) => p.ue !== 'membre').length} />
                    <Liste titre="Voir les 29 pays" texte={LISTES.schengen()} />
                    <Legende couleur={LEGENDE_SCHENGEN[2].couleur} titre="UE, en attente" aide={LEGENDE_SCHENGEN[2].aide} />
                    <Legende couleur={LEGENDE_SCHENGEN[3].couleur} titre="UE, a choisi de rester dehors" aide={LEGENDE_SCHENGEN[3].aide} />
                    <Legende couleur={LEGENDE_SCHENGEN[4].couleur} titre="Hors Schengen" />
                    <Explication texte="Dans l’espace Schengen, on passe d’un pays à l’autre sans contrôle aux frontières. Il compte 29 pays : 25 de l’UE et 4 qui n’en font pas partie. La Bulgarie et la Roumanie l’ont rejoint en entier le 1er janvier 2025." />
                    <p className="px-3 pt-2 text-[11px] text-slate-400">Situation au {DATE_STATUTS}.</p>
                  </div>
                )}
                {!['ue', 'euro', 'schengen'].includes(couleurs) && <p className="px-3 pt-1.5 text-[11px] leading-snug text-slate-400">Un seul de ces trois choix à la fois : leurs couleurs se superposeraient sur les mêmes pays. Recliquer sur le choix actif le retire.</p>}
              </Section>

              {/* ---------- Mers et océans ---------- */}
              <Section titre="Mers et océans" icone={Waves} ouvert={ouvertes.includes('mers')} onBasculer={() => basculerMenu('mers')} compte={comptes.mers}>
                <Ligne carre actif={nomsMers} titre="Toutes les mers" aide="Écrit le nom de chacune" onClick={() => setNomsMers((x) => !x)} />
                <div className="mt-1 border-t border-slate-100 pt-1">
                  {MERS.map((m) => (
                    <Ligne
                      key={m.id}
                      carre
                      actif={nomsMers || mersChoisies.includes(m.id)}
                      desactive={nomsMers}
                      titre={m.nom}
                      aide={nomsMers ? 'Affichée par « Toutes les mers »' : undefined}
                      onClick={() => basculer(mersChoisies, setMersChoisies, m.id)}
                    />
                  ))}
                </div>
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
              </Section>

              {/* ---------- Montagnes ---------- */}
              <Section titre="Montagnes" icone={Mountain} ouvert={ouvertes.includes('montagnes')} onBasculer={() => basculerMenu('montagnes')} compte={comptes.montagnes}>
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
              </Section>

              {/* ---------- Limites de l'Europe ---------- */}
              <Section titre="Limites de l’Europe" icone={Globe} ouvert={ouvertes.includes('limites')} onBasculer={() => basculerMenu('limites')} compte={comptes.limites}>
                <Titre>Colorier les pays</Titre>
                <Ligne actif={couleurs === 'geo'} titre="Géographique" aide="Le continent : ce qui est de ce côté de la limite" onClick={() => choisirCouleurs('geo')} />
                <Ligne actif={couleurs === 'pol'} titre="Politique" aide="Pays entiers, selon leur rattachement" onClick={() => choisirCouleurs('pol')} />
                {(couleurs === 'geo' || couleurs === 'pol') && (
                  <div className="ml-3 border-l-2 border-sky-100 pl-1">
                    {couleurs === 'geo' ? (
                      <>
                        <Legende couleur={CATEGORIES_LIMITES.europe.couleur} titre="Europe" aide="Y compris la partie européenne de la Russie, du Kazakhstan, de la Turquie…" />
                        <Legende couleur={CATEGORIES_LIMITES.hors.couleur} titre="Hors Europe" />
                      </>
                    ) : (
                      Object.entries(CATEGORIES_LIMITES).map(([cle, c]) => <Legende key={cle} couleur={c.couleur} titre={c.nom} aide={c.aide} />)
                    )}
                  </div>
                )}
                <Titre>Tracé</Titre>
                <Ligne carre actif={traceLimite} titre="Limite géographique" pastille="#dc2626" onClick={() => setTraceLimite((x) => !x)} />
                <Ligne carre actif={nomsLimite} titre="Noms de la limite" onClick={() => setNomsLimite((x) => !x)} />
                <Explication
                  titre="La limite de l’Europe"
                  texte="Ce n’est pas une mer : l’Europe et l’Asie forment un seul bloc. La limite habituelle suit les monts Oural, le fleuve Oural, la mer Caspienne, la crête du Caucase, la mer Noire, le Bosphore et les Dardanelles. Politiquement, la Russie, la Turquie, la Géorgie, l’Azerbaïdjan et le Kazakhstan sont à cheval ; Chypre et l’Arménie sont en Asie mais liées à l’Europe."
                />
              </Section>
            </div>

            <p className="shrink-0 border-t border-slate-200 px-3 py-2 text-[10px] leading-snug text-slate-400">Contours : Natural Earth (domaine public) · Projection : Lambert azimutale équivalente (d3-geo)</p>
          </>
        )}
      </aside>

      <main className="flex-1 min-w-0 p-2">
        <CarteEurope
          key="europe"
          vue={vue}
          pays={donnees.pays}
          limite={donnees.limite}
          remplir={remplir}
          noms={nomsPays}
          nomsHors={nomsHors}
          capitales={capitales}
          capitalesNoms={capNoms}
          capitalesAvant={capitales}
          mers={mersAffichees}
          mersAvant={!nomsMers}
          montagnes={montagnes.length ? montagnes : AUCUN}
          sommets={sommetsDessines}
          limiteTrace={traceLimite}
          limiteNoms={nomsLimite}
          frontieres={frontieres}
          legende={couleurs === 'ue' ? legendeUE : couleurs === 'euro' ? legendeZoneEuro : null}
          belgique={belgique}
          onBelgique={() => setBelgique((b) => !b)}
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
