import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Compass, Earth, Map as IconeCarte, Thermometer } from 'lucide-react'
import Chargement from '../../components/Chargement.jsx'
import CarteMonde from '../../components/atlas/CarteMonde.jsx'
import { ColonneAtlas, Explication, Ligne, Titre } from '../../components/atlas/Commandes.jsx'
import { useAtlasMonde } from '../../hooks/useAtlasMonde.js'
import { useAtlasFuseaux } from '../../hooks/useAtlasFuseaux.js'
import { usePleinEcran } from '../../hooks/usePleinEcran.js'
import { LIGNES, PLANISPHERES, PROJECTIONS, PROJECTION_BASE, PROPRIETES, ZONES_CLIMAT, construireVue, continentsAffiches } from '../../utils/atlasMonde.js'

// =============================================================
//  ATLAS · Monde
//  Une carte vierge (les continents, sans rien d'écrit) et, à gauche, de petits menus
//  repliés : Continents et océans · Repères (lignes, hémisphères, pôles) · Fuseaux horaires ·
//  Zones climatiques · Projections et planisphères. Tout se coche séparément et se superpose :
//  fuseaux + lignes + limites des pays + noms… Deux seules exceptions, car elles ne tiennent
//  pas ensemble : la couleur des terres (continents OU zones climatiques) et la projection
//  (une seule à la fois, planisphères compris). La colonne peut se réduire à une bande d'icônes.
// =============================================================
const CENTRES = [
  { id: 0, nom: 'Greenwich (0°)' },
  { id: -95, nom: 'Amériques (95° O)' },
  { id: 105, nom: 'Asie (105° E)' },
  { id: 160, nom: 'Pacifique (160° E)' },
]
const LIGNES_CLIMAT = ['equateur', 'cancer', 'capricorne', 'arctique', 'antarctique']

export default function AtlasMondeView() {
  const { continents, frontieres, pays: contoursPays, erreur } = useAtlasMonde()
  const { racine, pleinEcran, basculer: basculerPleinEcran } = usePleinEcran()
  const [selection, setSelection] = useState(null)

  // Couleur des terres : 'aucune' (carte vierge) | 'continents' | 'climat'
  const [fond, setFond] = useState('aucune')
  // Continents et océans
  const [nomsContinents, setNomsContinents] = useState(false)
  const [nomsOceans, setNomsOceans] = useState(false)
  const [pays, setPays] = useState(false)
  const [scinde, setScinde] = useState(false)
  // Repères
  const [lignes, setLignes] = useState([])
  const [hemisNS, setHemisNS] = useState(false)
  const [hemisEO, setHemisEO] = useState(false)
  const [poles, setPoles] = useState(false)
  const [nomsLignes, setNomsLignes] = useState(true)
  // Fuseaux
  const [fuseaux, setFuseaux] = useState(false)
  const [heure, setHeure] = useState(12)
  const [fuseauxMode, setFuseauxMode] = useState('precis') // 'precis' : frontières légales réelles · 'theorique' : 24 tranches de 15°
  // Zones climatiques
  const [nomsClimat, setNomsClimat] = useState(true)
  // Projection : 'defaut' (Robinson) | 'p:<projection>' | 'pl:<planisphère>'
  const [cadre, setCadre] = useState('defaut')
  const [centre, setCentre] = useState(0)
  const [latitudeGlobe, setLatitudeGlobe] = useState(20)
  // Pendant la rotation du globe : tracés allégés ; le détail complet revient peu après le dernier mouvement
  const [enRotation, setEnRotation] = useState(false)
  const finRotation = useRef(null)
  useEffect(() => () => clearTimeout(finRotation.current), [])
  const tourner = (lon, lat) => {
    setCentre(lon)
    setLatitudeGlobe(lat)
    setEnRotation(true)
    clearTimeout(finRotation.current)
    finRotation.current = setTimeout(() => setEnRotation(false), 180)
  }
  const [grille, setGrille] = useState(false)
  const [tissot, setTissot] = useState(false)

  const basculer = (liste, setListe, id) => setListe(liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id])
  const choisirFond = (mode) => setFond((f) => (f === mode ? 'aucune' : mode))

  // Les fuseaux légaux ne se chargent qu'à la première demande
  const donneesFuseaux = useAtlasFuseaux(fuseaux && fuseauxMode === 'precis')
  const fuseauxLegaux = useMemo(() => (fuseaux && fuseauxMode === 'precis' && donneesFuseaux ? { zones: donneesFuseaux.monde, couleur: donneesFuseaux.couleur } : null), [fuseaux, fuseauxMode, donneesFuseaux])

  const listeContinents = useMemo(() => continentsAffiches(scinde), [scinde])
  const projectionId = cadre.startsWith('p:') ? cadre.slice(2) : null
  const defProjection = projectionId ? PROJECTIONS.find((p) => p.id === projectionId) : null
  const defPlani = cadre.startsWith('pl:') ? PLANISPHERES.find((p) => p.id === cadre.slice(3)) : null

  // La projection de la carte (par défaut : Robinson, centrée sur Greenwich)
  const reglage = useMemo(() => {
    if (defProjection) return { projectionId: defProjection.id, centre, latitude: latitudeGlobe, pole: 'nord' }
    if (defPlani) return { projectionId: defPlani.projection, centre: defPlani.centre, inverse: !!defPlani.inverse, pole: defPlani.pole || 'nord' }
    return { projectionId: PROJECTION_BASE, centre: 0 }
  }, [defProjection, defPlani, centre, latitudeGlobe])
  const vue = useMemo(() => construireVue(reglage), [reglage])

  // Lignes dessinées : celles cochées + les limites des hémisphères (équateur ; Greenwich et 180°) + celles des zones climatiques
  const lignesDessinees = useMemo(() => {
    const limites = [...lignes, ...(hemisNS ? ['equateur'] : []), ...(hemisEO ? ['greenwich', 'antimeridien'] : []), ...(fond === 'climat' ? LIGNES_CLIMAT : [])]
    return [...new Set(limites)]
  }, [lignes, hemisNS, hemisEO, fond])

  if (erreur) {
    return <div className="min-h-dvh flex items-center justify-center bg-[#f4f6f8] text-slate-700">La carte n’a pas pu être chargée. Recharge la page.</div>
  }
  if (!continents || !frontieres) return <Chargement message="Chargement de la carte du monde…" />

  const comptes = {
    continents: (fond === 'continents' ? 1 : 0) + (nomsContinents ? 1 : 0) + (nomsOceans ? 1 : 0) + (pays ? 1 : 0) + (scinde ? 1 : 0),
    reperes: lignes.length + (hemisNS ? 1 : 0) + (hemisEO ? 1 : 0) + (poles ? 1 : 0),
    fuseaux: fuseaux ? 1 : 0,
    climats: fond === 'climat' ? 1 : 0,
    projections: (cadre !== 'defaut' ? 1 : 0) + (grille ? 1 : 0) + (tissot ? 1 : 0),
  }

  const sections = [
    {
      id: 'continents',
      nom: 'Continents et océans',
      icone: Earth,
      compte: comptes.continents,
      contenu: (
        <>
          <Ligne carre actif={fond === 'continents'} titre="Continents en couleur" aide="Un seul des deux : continents ou zones climatiques" onClick={() => choisirFond('continents')} />
          <Ligne carre actif={nomsContinents} titre="Noms des continents" onClick={() => setNomsContinents((x) => !x)} />
          <Ligne carre actif={nomsOceans} titre="Noms des océans" onClick={() => setNomsOceans((x) => !x)} />
          <Ligne carre actif={pays} titre="Limites des pays" aide="Pointillés : tracé contesté. Toucher un pays pour son nom" onClick={() => setPays((x) => !x)} />
          <Ligne carre actif={scinde} titre="Séparer l’Amérique" aide="Amérique du Nord et du Sud" onClick={() => setScinde((x) => !x)} />
          <Explication texte="Carte vierge au départ : toucher un continent pour son nom, pincer ou tourner la molette pour zoomer." />
        </>
      ),
    },
    {
      id: 'reperes',
      nom: 'Repères : lignes, hémisphères, pôles',
      icone: Compass,
      compte: comptes.reperes,
      contenu: (
        <>
          <Titre>Parallèles et méridiens</Titre>
          {LIGNES.filter((l) => !l.auxiliaire).map((l) => (
            <Ligne key={l.id} carre actif={lignes.includes(l.id)} titre={l.nom} pastille={l.couleur} onClick={() => basculer(lignes, setLignes, l.id)} />
          ))}
          <Titre>Hémisphères et pôles</Titre>
          <Ligne carre actif={hemisNS} titre="Hémisphères nord et sud" aide="Séparés par l’équateur" onClick={() => setHemisNS((x) => !x)} />
          <Ligne carre actif={hemisEO} titre="Hémisphères est et ouest" aide="Séparés par Greenwich et le méridien 180°" onClick={() => setHemisEO((x) => !x)} />
          <Ligne carre actif={poles} titre="Pôles Nord et Sud" onClick={() => setPoles((x) => !x)} />
          <Ligne carre actif={nomsLignes} titre="Noms des lignes et hémisphères" onClick={() => setNomsLignes((x) => !x)} />
        </>
      ),
    },
    {
      id: 'fuseaux',
      nom: 'Fuseaux horaires',
      icone: Clock,
      compte: comptes.fuseaux,
      contenu: (
        <>
          <Ligne carre actif={fuseaux} titre="Fuseaux horaires" aide="Heures légales ou tranches théoriques" onClick={() => setFuseaux((x) => !x)} />
          {fuseaux && (
            <>
              <Ligne actif={fuseauxMode === 'precis'} titre="Précis : fuseaux légaux" aide="Frontières réelles, demi-heures comprises (Inde +5:30…)" onClick={() => setFuseauxMode('precis')} />
              <Ligne actif={fuseauxMode === 'theorique'} titre="Théorique : tranches de 15°" aide="24 tranches de 15° de longitude" onClick={() => setFuseauxMode('theorique')} />
              {fuseauxMode === 'precis' && !donneesFuseaux && <p className="px-3 py-1 text-[12px] text-slate-500">Chargement des fuseaux…</p>}
              <div className="px-2 py-1">
                <label className="block text-[15px] font-semibold text-slate-800" htmlFor="heure-greenwich">
                  À Greenwich : <span className="font-black text-sky-700">{heure} h</span>
                </label>
                <input id="heure-greenwich" type="range" min="0" max="23" step="1" value={heure} onChange={(e) => setHeure(Number(e.target.value))} className="mt-1 w-full accent-sky-600" />
              </div>
              <Explication
                titre="Comment lire la carte ?"
                texte={
                  fuseauxMode === 'precis'
                    ? 'Une couleur par fuseau légal : le décalage avec Greenwich (UTC+1 = une heure de plus), puis l’heure qu’il y est quand il est l’heure choisie à Greenwich. « +1j » : déjà le lendemain ; « −1j » : encore la veille. Les frontières suivent celles des pays et de leurs régions ; en mer, des tranches de 15°. Heure d’hiver : l’heure d’été n’est pas incluse. La Belgique est en UTC+1 (UTC+2 en été). Zoomer pour voir les petits fuseaux.'
                    : 'Rangée du haut : le décalage de chaque fuseau avec Greenwich (+1 = une heure de plus). Rangée du dessous : l’heure qu’il y est quand il est l’heure choisie à Greenwich. « +1j » : déjà le lendemain ; « −1j » : encore la veille. La Belgique est dans le fuseau +1 (+2 en été, à l’heure d’été).'
                }
              />
            </>
          )}
        </>
      ),
    },
    {
      id: 'climats',
      nom: 'Zones climatiques',
      icone: Thermometer,
      compte: comptes.climats,
      contenu: (
        <>
          <Ligne carre actif={fond === 'climat'} titre="Zones climatiques" aide="Colorie les terres et les mers, trace tropiques et cercles polaires" onClick={() => choisirFond('climat')} />
          {fond === 'climat' && (
            <>
              {[ZONES_CLIMAT[0], ZONES_CLIMAT[1], ZONES_CLIMAT[3]].map((z) => (
                <div key={z.id} className="flex items-center gap-2.5 px-2 py-1">
                  <span className="w-[18px] h-[18px] shrink-0 rounded border border-black/10" style={{ background: z.terre }} />
                  <span className="leading-tight">
                    <span className="block text-[15px] font-bold text-slate-900">{z.nom}</span>
                    <span className="block text-[11px] text-slate-500">{z.aide}</span>
                  </span>
                </div>
              ))}
              <Ligne carre actif={nomsClimat} titre="Noms des zones et des lignes" onClick={() => setNomsClimat((x) => !x)} />
              <Explication
                titre="Pourquoi ces zones ?"
                texte="Le Soleil chauffe surtout là où il passe haut dans le ciel. Les tropiques (23° 26′) sont les limites où il peut être à la verticale ; les cercles polaires (66° 34′), celles où le jour ou la nuit peuvent durer 24 h. Cela donne 3 zones, 5 avec le Nord et le Sud."
              />
            </>
          )}
        </>
      ),
    },
    {
      id: 'projections',
      nom: 'Projections et planisphères',
      icone: IconeCarte,
      compte: comptes.projections,
      contenu: (
        <>
          <Titre>Projection</Titre>
          <Ligne actif={cadre === 'defaut'} titre="Par défaut" aide="Robinson, centrée sur Greenwich" onClick={() => setCadre('defaut')} />
          {PROJECTIONS.map((p) => (
            <Ligne key={p.id} actif={cadre === `p:${p.id}`} titre={p.nom} aide={PROPRIETES[p.propriete].court} onClick={() => setCadre(`p:${p.id}`)} />
          ))}
          {defProjection && (
            <>
              <Explication titre={defProjection.nom} badge={PROPRIETES[defProjection.propriete]} texte={defProjection.texte} />
              <Titre>Centre de la carte</Titre>
              {CENTRES.map((c) => (
                <Ligne key={c.id} actif={centre === c.id} titre={c.nom} onClick={() => { setCentre(c.id); setLatitudeGlobe(20) }} />
              ))}
            </>
          )}
          <Titre>Planisphères du monde</Titre>
          {PLANISPHERES.map((p) => (
            <Ligne key={p.id} actif={cadre === `pl:${p.id}`} titre={p.nom} aide={cadre === `pl:${p.id}` ? undefined : 'Selon le pays : centre et sens'} onClick={() => setCadre(`pl:${p.id}`)} />
          ))}
          {defPlani && <Explication titre={defPlani.nom} texte={defPlani.texte} />}
          <Titre>Affichage</Titre>
          <Ligne carre actif={grille} titre="Grille (tous les 30°)" onClick={() => setGrille((x) => !x)} />
          <Ligne carre actif={tissot} titre="Cercles de déformation" aide="Des cercles identiques sur le globe" onClick={() => setTissot((x) => !x)} />
          <p className="px-3 pt-2 text-[11px] leading-snug text-slate-400">Une seule projection à la fois (planisphères compris) : recliquer sur le choix actif ne le retire pas, choisis « Par défaut ».</p>
        </>
      ),
    },
  ]

  return (
    <div ref={racine} className="h-dvh flex bg-[#f4f6f8] text-slate-900 overflow-hidden">
      <ColonneAtlas
        titre="Le monde"
        sections={sections}
        pleinEcran={pleinEcran}
        onPleinEcran={basculerPleinEcran}
        introduction="Carte vierge. Ouvre un menu et coche ce que tu veux voir : tout peut s’afficher en même temps."
        pied="Contours : Natural Earth (domaine public) · Projections : d3-geo · Fuseaux : timezone-boundary-builder © contributeurs d’OpenStreetMap (ODbL)"
      />

      <main className="flex-1 min-w-0 p-2">
        <CarteMonde
          vue={vue}
          donneesContinents={continents}
          listeContinents={listeContinents}
          frontieres={frontieres}
          pays={contoursPays}
          avecPays={pays}
          hemispheres={{ ns: hemisNS, eo: hemisEO }}
          poles={poles}
          couleurs={fond === 'continents'}
          nomsContinents={nomsContinents}
          nomsOceans={nomsOceans}
          lignes={lignesDessinees}
          nomsLignes={(nomsLignes && (lignes.length > 0 || hemisNS || hemisEO)) || (fond === 'climat' && nomsClimat)}
          fuseaux={fuseaux && fuseauxMode === 'theorique'}
          fuseauxLegaux={fuseauxLegaux}
          heure={heure}
          climat={fond === 'climat'}
          nomsZones={nomsClimat}
          avecGrille={grille}
          tissot={tissot}
          centre={reglage.centre}
          onRotation={tourner}
          rapide={enRotation}
          selection={selection}
          onSelection={setSelection}
        />
      </main>
    </div>
  )
}
