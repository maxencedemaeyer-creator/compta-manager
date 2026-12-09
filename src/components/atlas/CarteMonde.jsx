import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Minus, Plus, Maximize2, MapPin } from 'lucide-react'
import { fichePaysMonde } from '../../utils/atlasMondePays.js'
import { placerEtiquettes } from '../../utils/atlasEtiquettes.js'
import { geoFuseau, heureLocale, marqueJour, nomDecalage } from '../../utils/atlasFuseaux.js'
import {
  FUSEAUX,
  HEMISPHERES,
  LIGNES,
  OCEANS,
  POLES,
  ZONES_CLIMAT,
  allegerGeo,
  bandeGeo,
  cerclesTissot,
  grille,
  heureDuFuseau,
  ligneGeo,
  signe,
} from '../../utils/atlasMonde.js'

// =============================================================
//  Carte du monde de l'ATLAS (SVG, fond clair, à projeter)
//  La carte est dessinée par d3-geo à partir des continents en
//  longitude / latitude. Couches possibles : continents, océans,
//  lignes imaginaires, fuseaux horaires, zones climatiques, grille,
//  cercles de déformation. Glisser pour déplacer, molette / pincer /
//  boutons pour zoomer, toucher un continent pour afficher son nom.
//  Tailles (textes, traits) en pixels d'écran : constantes au zoom.
// =============================================================
const ZOOM_MAX = 12
const COULEUR_EAU = '#d3e8f7'
const COULEUR_TERRE = '#ece7d5'
const COULEUR_TRAIT = '#475569'

// Abscisse d'un nom centré en x, ramenée dans le cadre (largeur d'un nom ≈ 0,66 × taille de police × nombre de lettres)
const caler = (x, nom, fs, W) => {
  const moitie = (nom.length * fs * 0.66) / 2 + 4
  return Math.min(W - moitie, Math.max(moitie, x))
}
const halo = (fs, couleur = '#ffffff') => ({ stroke: couleur, strokeWidth: fs * 0.3, paintOrder: 'stroke', strokeLinejoin: 'round' })

// Terres : ne se redessinent que si la projection ou le mode de couleur change
const Terres = memo(function Terres({ continents, mode, zones }) {
  const traits = (
    <g fill="transparent" stroke={COULEUR_TRAIT} strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinejoin="round">
      {continents.map((c) => (
        <path key={c.id} d={c.d} data-id={c.id} fill={mode === 'climat' ? 'transparent' : mode === 'continents' ? c.couleur : COULEUR_TERRE} vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  )
  if (mode !== 'climat') return traits
  return (
    <g>
      {zones.map((z) => (
        <g key={z.id} clipPath={`url(#monde-clim-${z.id})`} pointerEvents="none">
          {continents.map((c) => (
            <path key={c.id} d={c.d} fill={z.terre} />
          ))}
        </g>
      ))}
      {traits}
    </g>
  )
})

export default function CarteMonde({ vue, donneesContinents, listeContinents, frontieres, pays, avecPays, hemispheres, poles, couleurs, nomsContinents, nomsOceans, lignes, nomsLignes, fuseaux, fuseauxLegaux = null, heure, climat, nomsZones = true, avecGrille, tissot, centre, onRotation, rapide = false, selection, onSelection }) {
  const W = vue.largeur
  const H = vue.hauteur
  const boite = useRef(null)
  const svgRef = useRef(null)
  const [taille, setTaille] = useState({ w: 1000, h: 800 })
  const [zoom, setZoom] = useState({ k: 1, x: 0, y: 0 })
  const pointeurs = useRef(new Map())
  const geste = useRef(null)

  useEffect(() => {
    const el = boite.current
    if (!el) return
    const ro = new ResizeObserver(() => setTaille({ w: el.clientWidth || 1000, h: el.clientHeight || 800 }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Nouvelle projection : on revient à la vue entière
  useEffect(() => setZoom((z) => (z.k === 1 && z.x === 0 && z.y === 0 ? z : { k: 1, x: 0, y: 0 })), [vue])

  const echelle = Math.min(taille.w / W, taille.h / H)
  const upp = 1 / echelle
  const px = (n) => (n * upp) / zoom.k

  // ---------- géométrie (recalculée seulement si la projection change) ----------
  // Pendant la rotation du globe (`rapide`) : tracés allégés (calculés une fois), contours invisibles des pays laissés de côté
  const legers = useMemo(
    () => ({
      continents: new Map(donneesContinents.map((c) => [c.id, allegerGeo(c.geo)])),
      pays: { ordinaires: allegerGeo(frontieres.pays), contestees: allegerGeo(frontieres.contestees) },
    }),
    [donneesContinents, frontieres]
  )
  const continents = useMemo(
    () =>
      listeContinents.map((c) => ({
        id: c.id,
        couleur: c.couleur,
        d: vue.path(rapide ? legers.continents.get(c.id) : donneesContinents.find((x) => x.id === c.id).geo),
      })),
    [donneesContinents, listeContinents, vue, rapide, legers]
  )
  const dPays = useMemo(() => {
    if (!avecPays) return null
    const g = rapide ? legers.pays : frontieres
    return { ordinaires: vue.path(rapide ? g.ordinaires : g.pays), contestees: vue.path(g.contestees) }
  }, [avecPays, frontieres, vue, rapide, legers])
  // Contours des pays, invisibles : ils servent à reconnaître le pays touché (seulement quand les limites des pays sont affichées)
  const dPaysTouchables = useMemo(() => (avecPays && !rapide ? pays.map((p) => ({ id: `p:${p.id}`, d: vue.path(p.geo) })) : []), [avecPays, pays, vue, rapide])
  const bandesHemispheres = useMemo(
    () =>
      HEMISPHERES.filter((h) => hemispheres[h.groupe]).map((h) => ({ ...h, d: vue.path(bandeGeo({ lat: h.lat, lon: h.lon })), p: vue.place(...h.label) })),
    [hemispheres, vue]
  )
  const marquesPoles = useMemo(() => (poles ? POLES.map((o) => ({ ...o, p: vue.place(0, o.lat) })).filter((o) => o.p) : []), [poles, vue])
  const zonesClimat = useMemo(() => ZONES_CLIMAT.map((z) => ({ ...z, d: vue.path(bandeGeo({ lat: z.lat })) })), [vue])
  const bandesFuseaux = useMemo(() => FUSEAUX.map((f) => ({ ...f, d: vue.path(bandeGeo({ lon: [f.de, f.a] })) })), [vue])
  // Fuseaux légaux (frontières réelles) : [{ z, d, couleur, lab }]
  const fuseauxLegers = useMemo(() => (fuseauxLegaux ? fuseauxLegaux.zones.map((f) => allegerGeo(geoFuseau(f.p))) : []), [fuseauxLegaux])
  const dFuseauxLegaux = useMemo(
    () =>
      fuseauxLegaux
        ? fuseauxLegaux.zones.map((f, i) => ({ ...f, couleur: fuseauxLegaux.couleur[f.z], d: vue.path(rapide ? fuseauxLegers[i] : geoFuseau(f.p)) }))
        : [],
    [fuseauxLegaux, fuseauxLegers, vue, rapide]
  )
  const dLignes = useMemo(() => LIGNES.filter((l) => lignes.includes(l.id)).map((l) => ({ ...l, d: vue.path(ligneGeo(l)) })), [vue, lignes])
  const dGrille = useMemo(() => (avecGrille ? vue.path(grille()) : null), [vue, avecGrille])
  const dTissot = useMemo(() => (tissot ? vue.path(cerclesTissot()) : null), [vue, tissot])

  // ---------- déplacement et zoom ----------
  const limiter = useCallback(
    (v) => {
      const k = Math.min(ZOOM_MAX, Math.max(1, v.k))
      return { k, x: Math.min(0, Math.max(W * (1 - k), v.x)), y: Math.min(0, Math.max(H * (1 - k), v.y)) }
    },
    [W, H]
  )
  const versCarte = useCallback(
    (clientX, clientY) => {
      const r = svgRef.current.getBoundingClientRect()
      const ech = Math.min(r.width / W, r.height / H)
      const ox = r.left + (r.width - W * ech) / 2
      const oy = r.top + (r.height - H * ech) / 2
      return [(clientX - ox) / ech, (clientY - oy) / ech]
    },
    [W, H]
  )
  const zoomerAutour = useCallback(
    (facteur, ux, uy) => {
      setZoom((v) => {
        const k = Math.min(ZOOM_MAX, Math.max(1, v.k * facteur))
        const f = k / v.k
        return limiter({ k, x: ux - (ux - v.x) * f, y: uy - (uy - v.y) * f })
      })
    },
    [limiter]
  )

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const surMolette = (e) => {
      e.preventDefault()
      const [ux, uy] = versCarte(e.clientX, e.clientY)
      zoomerAutour(Math.exp(-e.deltaY * 0.0022), ux, uy)
    }
    el.addEventListener('wheel', surMolette, { passive: false })
    return () => el.removeEventListener('wheel', surMolette)
  }, [versCarte, zoomerAutour])

  // Globe : le glisser le fait tourner (tant qu'on n'a pas zoomé). Les mouvements sont regroupés
  // à raison d'un recalcul par image affichée.
  const rotation = useRef({ lon: 0, lat: 20, attente: null, raf: 0 })
  rotation.current.lon = centre
  rotation.current.lat = vue.latitude ?? 20
  useEffect(() => () => cancelAnimationFrame(rotation.current.raf), [])
  function tourner(dx, dy) {
    const r = rotation.current
    const pxRayon = (W / 2) * echelle // rayon du globe en pixels d'écran
    const deg = (180 / Math.PI) / pxRayon
    const base = r.attente || { lon: r.lon, lat: r.lat }
    let lon = base.lon - dx * deg
    lon = ((((lon + 180) % 360) + 360) % 360) - 180
    const lat = Math.max(-90, Math.min(90, base.lat + dy * deg))
    r.attente = { lon, lat }
    if (!r.raf)
      r.raf = requestAnimationFrame(() => {
        r.raf = 0
        const a = r.attente
        r.attente = null
        if (a) onRotation?.(Math.round(a.lon * 10) / 10, Math.round(a.lat * 10) / 10)
      })
  }

  function surAppui(e) {
    svgRef.current.setPointerCapture?.(e.pointerId)
    pointeurs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointeurs.current.size === 1) geste.current = { depart: { x: e.clientX, y: e.clientY }, bouge: false, cible: e.target?.dataset?.id }
    else if (geste.current) geste.current.bouge = true
  }
  function surMouvement(e) {
    const p = pointeurs.current
    if (!p.has(e.pointerId)) return
    const avant = p.get(e.pointerId)
    if (p.size === 1) {
      const dx = e.clientX - avant.x
      const dy = e.clientY - avant.y
      if (geste.current && Math.hypot(e.clientX - geste.current.depart.x, e.clientY - geste.current.depart.y) > 6) geste.current.bouge = true
      p.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (vue.globe && onRotation && zoom.k <= 1.01) {
        if (geste.current?.bouge) tourner(dx, dy)
      } else setZoom((v) => limiter({ ...v, x: v.x + dx * upp, y: v.y + dy * upp }))
    } else if (p.size === 2) {
      const autre = [...p.entries()].find(([id]) => id !== e.pointerId)[1]
      const distAvant = Math.hypot(avant.x - autre.x, avant.y - autre.y)
      const distApres = Math.hypot(e.clientX - autre.x, e.clientY - autre.y)
      const milieuAvant = versCarte((avant.x + autre.x) / 2, (avant.y + autre.y) / 2)
      const milieuApres = versCarte((e.clientX + autre.x) / 2, (e.clientY + autre.y) / 2)
      p.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (distAvant > 0) {
        setZoom((v) => {
          const k = Math.min(ZOOM_MAX, Math.max(1, (v.k * distApres) / distAvant))
          const f = k / v.k
          return limiter({ k, x: milieuApres[0] - (milieuAvant[0] - v.x) * f, y: milieuApres[1] - (milieuAvant[1] - v.y) * f })
        })
      }
    }
  }
  function surRelache(e) {
    const p = pointeurs.current
    p.delete(e.pointerId)
    if (p.size === 0 && geste.current) {
      if (!geste.current.bouge) onSelection?.(geste.current.cible || null)
      geste.current = null
    }
  }

  // ---------- noms ----------
  const nomsC = useMemo(
    () =>
      nomsContinents
        ? listeContinents.flatMap((c) => c.labels.map((l, i) => ({ cle: `${c.id}${i}`, id: c.id, nom: c.nom, p: vue.place(...l) }))).filter((c) => c.p)
        : [],
    [nomsContinents, listeContinents, vue]
  )
  // Un nom d'océan trop près d'un nom de continent est supprimé (vues polaires, où tout se rapproche)
  const nomsO = useMemo(
    () =>
      nomsOceans
        ? OCEANS.flatMap((o) => o.lieux.filter((l) => !(fuseaux && l[1] < -38)).map((l, i) => ({ cle: `${o.id}${i}`, nom: o.nom, p: vue.place(...l) })))
            .filter((o) => o.p)
            .filter((o) => !nomsC.some((c) => Math.abs(c.p[0] - o.p[0]) < 120 && Math.abs(c.p[1] - o.p[1]) < 26))
        : [],
    [nomsOceans, nomsC, vue, fuseaux]
  )
  const nomsL = useMemo(() => {
    if (!nomsLignes) return []
    return dLignes
      .map((l) => {
        if (l.lat !== undefined) {
          const p = vue.place(centre + 177, l.lat) || vue.place(centre + 160, l.lat)
          return p && { ...l, p, a: 'end', dy: -1 }
        }
        const p = vue.place(l.lon, fuseaux ? -36 : -50) // avec les fuseaux, les numéros occupent le bas de la carte
        return p && { ...l, p, a: l.lon > 90 ? 'end' : 'start', dy: 0 }
      })
      .filter(Boolean)
  }, [nomsLignes, dLignes, vue, centre, fuseaux])

  // Noms des fuseaux légaux : décalage et heure locale, sans recouvrir les noms de continents et d'océans (les petits fuseaux apparaissent en zoomant)
  const nomsFuseaux = useMemo(() => {
    if (!dFuseauxLegaux.length) return []
    const fs = 12
    const obstacles = [...nomsC.map((c) => [c.p, c.nom, 18]), ...nomsO.map((o) => [o.p, o.nom, 17])].map(([p, nom, taille]) => ({
      x0: p[0] - px(nom.length * taille * 0.36),
      x1: p[0] + px(nom.length * taille * 0.36),
      y0: p[1] - px(taille * 0.7),
      y1: p[1] + px(taille * 0.7),
    }))
    const items = dFuseauxLegaux.map((f, i) => {
      const { texte, jour } = heureLocale(heure, f.z)
      const nom = nomDecalage(f.z)
      const hl = `${texte}${marqueJour(jour) ? ` ${marqueJour(jour)}` : ''}`
      const w = px(Math.max(nom.length, hl.length) * fs * 0.62)
      const h = px(fs * 2.5)
      return { cle: `fz${f.z}`, ordre: i, nom, hl, candidats: f.lab.map((l) => vue.place(...l)).filter(Boolean).map((c) => ({ x: c[0], y: c[1], w, h })) }
    })
    return placerEtiquettes(items, obstacles, px(3))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dFuseauxLegaux, heure, nomsC, nomsO, vue, zoom.k, echelle])

  const nomsZonesClimat = useMemo(
    () => (climat && nomsZones ? zonesClimat.flatMap((z) => z.label.map((l, i) => ({ cle: `${z.id}${i}`, nom: z.nom, p: vue.place(...l) }))).filter((z) => z.p) : []),
    [climat, nomsZones, zonesClimat, vue]
  )

  const paysChoisi = avecPays && selection?.startsWith('p:') ? fichePaysMonde(selection.slice(2)) : null
  const continentChoisi = selection && !selection.startsWith('p:') ? listeContinents.find((c) => c.id === selection) : null
  const dChoisi = selection ? (selection.startsWith('p:') ? dPaysTouchables.find((c) => c.id === selection)?.d : continents.find((c) => c.id === selection)?.d) : null
  const boutons =
    'w-12 h-12 rounded-xl bg-white/90 backdrop-blur border border-slate-300 text-slate-700 flex items-center justify-center active:scale-95 hover:bg-white shadow-sm transition'
  const modeCouleur = climat ? 'climat' : couleurs ? 'continents' : 'neutre'
  const belgique = fuseaux || fuseauxLegaux ? vue.place(4.4, 50.85) : null

  return (
    <div ref={boite} className="relative w-full h-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full h-full select-none cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
        onPointerDown={surAppui}
        onPointerMove={surMouvement}
        onPointerUp={surRelache}
        onPointerCancel={surRelache}
        onDoubleClick={(e) => {
          const [ux, uy] = versCarte(e.clientX, e.clientY)
          zoomerAutour(2, ux, uy)
        }}
      >
        <defs>
          {climat &&
            zonesClimat.map((z) => (
              <clipPath key={z.id} id={`monde-clim-${z.id}`}>
                <path d={z.d} />
              </clipPath>
            ))}
        </defs>

        <g transform={`translate(${zoom.x} ${zoom.y}) scale(${zoom.k})`}>
          {/* Mers et océans */}
          <path d={vue.contourD} fill={COULEUR_EAU} data-id="" />
          {climat && (
            <g pointerEvents="none">
              {zonesClimat.map((z) => (
                <path key={z.id} d={z.d} fill={z.mer} />
              ))}
            </g>
          )}

          <Terres continents={continents} mode={modeCouleur} zones={zonesClimat} />

          {dChoisi && <path d={dChoisi} fill="rgba(15,23,42,0.18)" stroke="#0f172a" strokeWidth="2.5" vectorEffect="non-scaling-stroke" pointerEvents="none" />}

          {/* Hémisphères : deux moitiés teintées, avec leur nom */}
          {bandesHemispheres.length > 0 && (
            <g pointerEvents="none">
              {bandesHemispheres.map((h) => (
                <path key={h.id} d={h.d} fill={h.couleur} />
              ))}
            </g>
          )}

          {/* Pays touchables (invisibles), sous les traits des frontières */}
          {dPaysTouchables.length > 0 && (
            <g fill="transparent" stroke="none">
              {dPaysTouchables.map((p) => (
                <path key={p.id} d={p.d} data-id={p.id} />
              ))}
            </g>
          )}

          {/* Frontières entre pays (pointillés : tracé contesté) */}
          {dPays && (
            <g pointerEvents="none" fill="none" strokeLinejoin="round" strokeLinecap="round">
              <path d={dPays.ordinaires} stroke="#64748b" strokeWidth="0.9" vectorEffect="non-scaling-stroke" />
              <path d={dPays.contestees} stroke="#64748b" strokeWidth="1.1" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
            </g>
          )}

          {/* Fuseaux horaires : une tranche sur deux est grisée */}
          {fuseaux && (
            <g pointerEvents="none">
              {bandesFuseaux.map((f) => (
                <path key={f.n} d={f.d} fill={f.n % 2 === 0 ? 'rgba(30,64,175,0.0)' : 'rgba(30,64,175,0.13)'} stroke="rgba(30,64,175,0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          )}

          {/* Fuseaux légaux : un fuseau par décalage (UTC+1, UTC+5:30…), frontières réelles */}
          {dFuseauxLegaux.length > 0 && (
            <g pointerEvents="none" strokeLinejoin="round">
              {dFuseauxLegaux.map((f) => (
                <path key={f.z} d={f.d} fill={f.couleur} fillOpacity="0.42" stroke="rgba(30,64,175,0.7)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          )}

          {dGrille && <path d={dGrille} fill="none" stroke="rgba(51,65,85,0.45)" strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          {dTissot && <path d={dTissot} fill="rgba(220,38,38,0.35)" stroke="#991b1b" strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />}

          {/* Lignes imaginaires */}
          <g pointerEvents="none" fill="none" strokeLinecap="round">
            {dLignes.map((l) => (
              <path key={l.id} d={l.d} stroke={l.couleur} strokeWidth={l.largeur} strokeDasharray={l.tirets} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {nomsL.length > 0 && (
            <g pointerEvents="none" fontStyle="italic" fontWeight="700">
              {nomsL.map((l) => {
                const fs = px(14)
                return (
                  <text key={l.id} x={l.p[0] + (l.a === 'start' ? px(8) : l.dy === 0 ? -px(8) : 0)} y={l.p[1] + (l.dy < 0 ? -px(5) : fs * 0.35)} fontSize={fs} textAnchor={l.a} fill={l.couleur} {...halo(fs, 'rgba(255,255,255,0.9)')}>
                    {l.nom}
                  </text>
                )
              })}
            </g>
          )}

          {/* Noms des hémisphères */}
          {nomsLignes && bandesHemispheres.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fontWeight="800" fill="#334155">
              {bandesHemispheres.filter((h) => h.p).map((h) => {
                const fs = px(17)
                return (
                  <text key={h.id} x={caler(h.p[0], h.nom, fs, W)} y={h.p[1] + fs * 0.35} fontSize={fs} letterSpacing={fs * 0.04} {...halo(fs, 'rgba(255,255,255,0.85)')}>
                    {h.nom.toUpperCase()}
                  </text>
                )
              })}
            </g>
          )}

          {/* Pôles */}
          {marquesPoles.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fontWeight="800">
              {marquesPoles.map((o) => {
                const fs = px(15)
                const nord = o.lat > 0
                return (
                  <g key={o.id}>
                    <circle cx={o.p[0]} cy={o.p[1]} r={px(6)} fill="#0f172a" stroke="#fff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
                    <text x={o.p[0]} y={o.p[1] + (nord ? px(24) : -px(14))} fontSize={fs} fill="#0f172a" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {o.nom}
                    </text>
                  </g>
                )
              })}
            </g>
          )}

          {/* Zones climatiques : noms */}
          {nomsZonesClimat.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fontWeight="800">
              {nomsZonesClimat.map((z) => {
                const fs = px(19)
                return (
                  <text key={z.cle} x={caler(z.p[0], z.nom, fs, W)} y={z.p[1] + fs * 0.35} fontSize={fs} fill="#0f172a" {...halo(fs, 'rgba(255,255,255,0.8)')}>
                    {z.nom}
                  </text>
                )
              })}
            </g>
          )}

          {/* Noms des océans */}
          {nomsO.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fill="#1d4ed8" fontStyle="italic" fontWeight="600">
              {nomsO.map((o) => {
                const fs = px(17)
                return (
                  <text key={o.cle} x={caler(o.p[0], o.nom, fs, W)} y={o.p[1] + fs * 0.35} fontSize={fs} letterSpacing={fs * 0.1} {...halo(fs, 'rgba(211,232,247,0.85)')}>
                    {o.nom}
                  </text>
                )
              })}
            </g>
          )}

          {/* Noms des continents */}
          {nomsC.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fill="#0f172a" fontWeight="800">
              {nomsC.map((c) => {
                const fs = px(c.id === 'antarctique' ? 15 : 18)
                return (
                  <text key={c.cle} x={caler(c.p[0], c.nom, fs, W)} y={c.p[1] + fs * 0.35} fontSize={fs} letterSpacing={fs * 0.06} {...halo(fs, 'rgba(255,255,255,0.8)')}>
                    {c.nom.toUpperCase()}
                  </text>
                )
              })}
            </g>
          )}

          {/* Fuseaux légaux : décalage et heure locale */}
          {nomsFuseaux.length > 0 && (
            <g pointerEvents="none" textAnchor="middle" fontWeight="800">
              {nomsFuseaux.map((f) => {
                const fs = px(12)
                return (
                  <g key={f.cle}>
                    <text x={f.x} y={f.y - fs * 0.25} fontSize={fs} fill="#1e3a8a" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {f.nom}
                    </text>
                    <text x={f.x} y={f.y + fs * 1.0} fontSize={fs} fill="#9a3412" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {f.hl}
                    </text>
                  </g>
                )
              })}
            </g>
          )}

          {/* Fuseaux : numéros (décalage avec Greenwich) et heures locales */}
          {fuseaux && (
            <g pointerEvents="none" textAnchor="middle" fontWeight="800" fill="#1e3a8a">
              {bandesFuseaux.map((f) => {
                const haut = vue.place(f.milieu, -47)
                const bas = vue.place(f.milieu, -57)
                if (!haut || !bas) return null
                const fs = px(f.de === f.a || f.a - f.de < 10 ? 11 : 14)
                const { h, jour } = heureDuFuseau(heure, f.n)
                return (
                  <g key={f.n}>
                    <text x={haut[0]} y={haut[1] + fs * 0.35} fontSize={fs} {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {signe(f.n)}
                    </text>
                    <text x={bas[0]} y={bas[1] + fs * 0.35} fontSize={fs} fill="#9a3412" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {h}h
                      {jour !== 0 && (
                        <tspan fontSize={fs * 0.72} dy={-fs * 0.3}>
                          {jour > 0 ? '+1j' : '−1j'}
                        </tspan>
                      )}
                    </text>
                  </g>
                )
              })}
            </g>
          )}
          {belgique && (
            <g pointerEvents="none">
              <circle cx={belgique[0]} cy={belgique[1]} r={px(5)} fill="#dc2626" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <text x={belgique[0] - px(8)} y={belgique[1] - px(16)} fontSize={px(13)} textAnchor="end" fontWeight="800" fill="#991b1b" {...halo(px(13), 'rgba(255,255,255,0.9)')}>
                Belgique
              </text>
            </g>
          )}

          {/* Contour de la carte */}
          <path d={vue.contourD} fill="none" stroke="#94a3b8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
        </g>
      </svg>

      {/* Zoom */}
      <div className="absolute top-3 right-3 flex gap-2">
        <button type="button" aria-label="Zoomer" className={boutons} onClick={() => zoomerAutour(1.6, W / 2, H / 2)}>
          <Plus size={22} />
        </button>
        <button type="button" aria-label="Dézoomer" className={boutons} onClick={() => zoomerAutour(1 / 1.6, W / 2, H / 2)}>
          <Minus size={22} />
        </button>
        {zoom.k > 1.01 && (
          <button type="button" aria-label="Vue entière" className={boutons} onClick={() => setZoom({ k: 1, x: 0, y: 0 })}>
            <Maximize2 size={20} />
          </button>
        )}
      </div>

      {/* Nom du continent touché */}
      {paysChoisi && (
        <div className="absolute bottom-4 left-4 pointer-events-none">
          <div className="rounded-2xl bg-white/95 border border-slate-300 px-4 py-2 shadow-md">
            <p className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MapPin size={18} className="shrink-0 text-sky-600" />
              {paysChoisi.nom}
            </p>
            {paysChoisi.capitale && <p className="pl-[26px] -mt-0.5 text-[12px] italic text-slate-500">{paysChoisi.capitale}</p>}
          </div>
        </div>
      )}
      {continentChoisi && (
        <div className="absolute bottom-4 left-4 pointer-events-none">
          <span className="inline-flex items-center gap-2 rounded-2xl bg-white/95 border border-slate-300 px-4 py-2 text-lg font-bold text-slate-900 shadow-md">
            <MapPin size={18} className="shrink-0 text-sky-600" />
            {continentChoisi.nom}
          </span>
        </div>
      )}
    </div>
  )
}
