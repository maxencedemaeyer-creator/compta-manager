import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Minus, Plus, Maximize2, MapPin } from 'lucide-react'
import {
  COULEUR_MER,
  HACHURE_EURO,
  ELEMENTS_LIMITE,
  MERS,
  MONTAGNES,
  PAYS,
  IDS_SOMMETS_PROPRES,
  SOMMET_PAR_ID,
  formaterAlt,
  nomCourt,
  paysDe,
  placerEtiquettes,
  zoneGeo,
} from '../../utils/atlasEurope.js'
import { geoFuseau, heureLocale, marqueJour, nomDecalage } from '../../utils/atlasFuseaux.js'

// =============================================================
//  Carte de l'Europe de l'ATLAS (SVG, projection Lambert azimutale équivalente)
//  Les contours sont en longitude / latitude, projetés par d3-geo.
//  Glisser pour déplacer, molette / pincer / boutons pour zoomer, toucher un
//  pays pour son nom. Tailles (textes, traits) en pixels d'écran : constantes
//  au zoom. Les noms ne se recouvrent jamais : les petits pays apparaissent
//  en zoomant.
// =============================================================
const ZOOM_MAX_DEFAUT = 40 // les micro-États (Monaco, Saint-Marin…) ne montrent leur vraie forme qu'à fort zoom
const COULEUR_TRAIT = '#64748b'
const COULEUR_BELGIQUE = '#e11d48'
const MICRO_ETATS = ['ad', 'mc', 'sm', 'va', 'li', 'mt']

const halo = (fs, couleur = '#ffffff') => ({ stroke: couleur, strokeWidth: fs * 0.3, paintOrder: 'stroke', strokeLinejoin: 'round' })

// Les terres : ne se redessinent que si les couleurs changent
const Terres = memo(function Terres({ pays, remplir, frontieres }) {
  return (
    <>
      {/* Sans frontières : un trait sous les pays ; les surfaces le recouvrent à l'intérieur, seule la côte (terre / mer) reste tracée */}
      {!frontieres && (
        <g stroke={COULEUR_TRAIT} strokeWidth="3.6" fill="none" strokeLinejoin="round" pointerEvents="none">
          {pays.map((c) => (
            <path key={c.id} d={c.d} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}
    <g stroke={frontieres ? COULEUR_TRAIT : '#ece7d5'} strokeWidth={frontieres ? '0.8' : '1.2'} vectorEffect="non-scaling-stroke" strokeLinejoin="round">
      {pays.map((c) => {
        const f = remplir[c.id]
        if (f && typeof f === 'object' && !c.dEurope) {
          // Pays « à cheval » dont la carte n'a pas de partie européenne (Géorgie) : tout en Asie
          return <path key={c.id} d={c.d} data-id={c.id} fill={f.asie} vectorEffect="non-scaling-stroke" />
        }
        if (f && typeof f === 'object') {
          return (
            <g key={c.id}>
              <path d={c.dEurope} data-id={c.id} fill={f.europe} vectorEffect="non-scaling-stroke" />
              <path d={c.dAsie} data-id={c.id} fill={f.asie} vectorEffect="non-scaling-stroke" />
            </g>
          )
        }
        return <path key={c.id} d={c.d} data-id={c.id} fill={f || '#e6e2d3'} vectorEffect="non-scaling-stroke" />
      })}
    </g>
    </>
  )
})

// Largeur approximative d'un texte (en pixels d'écran)
const largeurTexte = (texte, fs, coef) => texte.length * fs * coef

export default function CarteEurope({
  vue,
  pays,
  limite,
  remplir,
  noms,
  nomsHors = true,
  capitales, // les points des capitales
  capitalesNoms = true, // et leurs noms
  capitalesAvant = false,
  mers = [], // identifiants des mers dont on écrit le nom
  mersAvant = false, // volet « Mers » : les mers cochées passent avant les noms de pays (elles s'écrivent toujours)
  montagnes = [],
  sommets = [], // identifiants des sommets à dessiner (déjà sans doublon)
  limiteTrace,
  limiteNoms,
  fuseaux = null, // fuseaux horaires légaux : { zones: [{ z, p, lab }], couleur: { z: couleur } } (ou null)
  fuseauxHeure = 12, // l'heure à Greenwich, pour écrire l'heure locale de chaque fuseau
  fuseauxNoms = true,
  // Micro-États : 'repere' = leur vraie forme, agrandie tant qu'elle est trop petite pour être vue (jusqu'à ~10 px), cerclée d'un anneau-repère ;
  // au zoom, la forme retrouve sa vraie taille et l'anneau s'efface (autres modes : 'ronds' = disque fixe, 'reel' = vraie taille seulement)
  micro = 'repere',
  zoomMax: ZOOM_MAX = ZOOM_MAX_DEFAUT,
  frontieres = true,
  legende,
  anneesChoisies = [],
  onLegende,
  belgique,
  onBelgique,
  selection,
  onSelection,
  fiche,
}) {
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

  const echelle = Math.min(taille.w / W, taille.h / H)
  const upp = 1 / echelle // unités du SVG par pixel d'écran
  const u = upp / zoom.k // ... et au zoom actuel
  const px = (n) => n * u

  // ---------- géométrie (calculée une fois) ----------
  const dPays = useMemo(
    () => pays.map((c) => ({ id: c.id, d: vue.path(c.geo), dEurope: c.europe ? vue.path(c.europe) : null, dAsie: c.asie ? vue.path(c.asie) : null })),
    [pays, vue]
  )
  // Taille réelle (en unités du SVG) et centre de chaque micro-État : servent à l'agrandir (et à décider quand l'anneau-repère s'efface)
  const { tailleMicro, centreMicro } = useMemo(() => {
    const t = {}
    const c0 = {}
    for (const id of MICRO_ETATS) {
      const c = pays.find((x) => x.id === id)
      if (!c) continue
      const [[x0, y0], [x1, y1]] = vue.path.bounds(c.geo)
      if (![x0, y0, x1, y1].every(Number.isFinite)) continue // contour vide : pas d'agrandissement possible
      t[id] = Math.max(x1 - x0, y1 - y0)
      c0[id] = [(x0 + x1) / 2, (y0 + y1) / 2]
    }
    return { tailleMicro: t, centreMicro: c0 }
  }, [pays, vue])
  const dMicro = useMemo(() => Object.fromEntries(dPays.filter((c) => MICRO_ETATS.includes(c.id)).map((c) => [c.id, c.d])), [dPays])
  const dBelgique = dPays.find((c) => c.id === 'be')?.d
  const dChoisi = selection ? dPays.find((c) => c.id === selection) : null
  const dFuseaux = useMemo(() => (fuseaux ? fuseaux.zones.map((f) => ({ ...f, couleur: fuseaux.couleur[f.z], d: vue.path(geoFuseau(f.p)) })) : []), [fuseaux, vue])
  const dLimite = useMemo(() => vue.path(limite), [limite, vue])
  const dMontagnes = useMemo(() => MONTAGNES.map((m) => ({ ...m, d: vue.path(zoneGeo(m.zone)) })), [vue])

  // ---------- déplacement et zoom (comme la carte du monde) ----------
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
      setZoom((v) => limiter({ ...v, x: v.x + dx * upp, y: v.y + dy * upp }))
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

  // ---------- points (capitales, sommets) ----------
  const points = useMemo(() => {
    const liste = []
    if (capitales) {
      for (const p of PAYS) {
        if (!p.cap) continue
        const q = vue.place(p.cap[1], p.cap[2])
        if (q) liste.push({ cle: `cap-${p.id}`, id: p.id, x: q[0], y: q[1], hors: p.zone === 'hors' })
      }
    }
    return liste
  }, [capitales, vue])
  const pointsSommets = useMemo(
    () => sommets.map((id) => SOMMET_PAR_ID[id]).filter(Boolean).map((s) => ({ ...s, principal: IDS_SOMMETS_PROPRES.includes(s.id), p: vue.place(...s.lieu) })).filter((s) => s.p),
    [sommets, vue]
  )

  // Micro-État : sa vraie forme, agrandie autour de son centre pour mesurer au moins ~10 px à l'écran (Monaco ×20 au départ, ×1 en zoomant)
  const TAILLE_VUE_PX = 10
  const agrandissement = (id) => {
    if (micro !== 'repere') return 1
    const taillePx = (tailleMicro[id] || 0) * zoom.k * echelle
    return taillePx > 0 ? Math.min(80, Math.max(1, TAILLE_VUE_PX / taillePx)) : 1
  }
  // Anneau-repère : visible tant que la forme est agrandie, s'efface quand elle a presque sa vraie taille
  const opaciteRepere = (id) => {
    if (micro === 'ronds') return 1
    if (micro === 'reel') return 0
    return Math.max(0, Math.min(1, (agrandissement(id) - 1.1) / 0.9))
  }

  // ---------- noms (placés sans recouvrement, selon le zoom) ----------
  const etiquettes = useMemo(() => {
    const items = []
    const boxe = (x, y, r) => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r })
    const obstacles = []
    const rond = px(8) // écart entre un point et son nom, en unités du SVG
    for (const q of points) obstacles.push(boxe(q.x, q.y, px(q.id === 'be' ? 6 : q.hors ? 3.5 : 4.5)))
    // Mode « repère » : le nom d'un micro-État se place à côté de son rond, pas dessus
    const repereVisible = (id) => frontieres && micro === 'repere' && opaciteRepere(id) > 0.2
    if (micro === 'repere') {
      for (const id of MICRO_ETATS) {
        const q = centreMicro[id]
        if (q && repereVisible(id)) obstacles.push(boxe(q[0], q[1], px(8)))
      }
    }
    for (const s of pointsSommets) obstacles.push(boxe(s.p[0], s.p[1], px(s.principal ? 8 : 5.5)))

    // Quatre emplacements possibles autour d'un point : à droite, à gauche, au-dessus, en dessous
    const autour = (x, y, w, h, ecart) => [
      { x: x + ecart + w / 2, y, w, h },
      { x: x - ecart - w / 2, y, w, h },
      { x, y: y - ecart - h / 2 - px(1), w, h },
      { x, y: y + ecart + h / 2 + px(1), w, h },
    ]

    // Les quatre sommets « propres » sont toujours lisibles ; ceux des pays passent après les noms de pays (ils apparaissent en zoomant)
    for (const s of pointsSommets) {
      const texte = `${s.nom} · ${formaterAlt(s.alt)}`
      const fs = s.principal ? 13 : 11.5
      const w = px(largeurTexte(texte, fs, 0.6))
      const h = px(fs * 1.2)
      items.push({ cle: `som-${s.id}`, type: s.principal ? 'sommet' : 'sommet-pays', texte, fs, ordre: s.principal ? -3 : 9, candidats: autour(s.p[0], s.p[1], w, h, px(s.principal ? 10 : 7)) })
    }
    // Noms de montagnes
    for (const m of dMontagnes) {
      if (!montagnes.includes(m.id)) continue
      const q = vue.place(...m.lab)
      if (!q) continue
      const fs = 14
      const texte = m.nom.toUpperCase()
      const w = px(largeurTexte(texte, fs, 0.74))
      const h = px(fs * 1.2)
      // Le nom de la chaîne passe avant les sommets ; à défaut de place, on le décale au-dessus ou au-dessous
      items.push({ cle: `mont-${m.id}`, type: 'montagne', texte, fs, ordre: -4, candidats: [0, -24, 24, -48, 48].map((d) => ({ x: q[0], y: q[1] + px(d), w, h })) })
    }
    // Noms de la limite géographique
    if (limiteNoms) {
      for (const el of ELEMENTS_LIMITE) {
        const q = vue.place(...el.lieu)
        if (!q) continue
        const fs = 13
        const w = px(largeurTexte(el.nom, fs, 0.56))
        const h = px(fs * 1.2)
        const a = ((el.rot || 0) * Math.PI) / 180
        items.push({
          cle: `lim-${el.nom}`,
          type: 'limite',
          texte: el.nom,
          fs,
          rot: el.rot || 0,
          ordre: -2,
          candidats: [{ x: q[0], y: q[1], w: Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), h: Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)) }],
        })
      }
    }
    // Noms des pays
    if (noms) {
      for (const p of PAYS) {
        if (!p.lab) continue
        if (p.zone === 'hors' && !nomsHors) continue
        const micro1 = micro === 'repere' && MICRO_ETATS.includes(p.id) && centreMicro[p.id]
        const q = micro1 ? centreMicro[p.id] : vue.place(...p.lab)
        if (!q) continue
        const texte = nomCourt(p)
        const fs = p.zone === 'hors' ? 12.5 : p.rang <= 1 ? 15 : p.rang <= 3 ? 13.5 : 12
        const ordre = p.id === 'be' ? -1 : p.rang + (capitales && capitalesNoms && capitalesAvant ? 0.7 : 0)
        const w = px(largeurTexte(texte, fs, 0.6))
        const h = px(fs * 1.2)
        // Micro-État avec son anneau : le nom à côté (à droite d'abord), jamais sur la forme
        // Autres pays : l'emplacement habituel, puis ceux de repli (ex. Allemagne, quand « Belgique » prend sa place au dézoom)
        const candidats =
          micro1 && repereVisible(p.id)
            ? autour(q[0], q[1], w, h, px(11))
            : [q, ...(p.labAlt || []).map((l) => vue.place(...l)).filter(Boolean)].map((c) => ({ x: c[0], y: c[1], w, h }))
        items.push({ cle: `pays-${p.id}`, type: 'pays', hors: p.zone === 'hors', texte, fs, ordre, candidats })
      }
    }
    // Noms des capitales
    if (capitales && capitalesNoms) {
      for (const q of points) {
        const p = paysDe(q.id)
        const texte = p.cap[0]
        const fs = q.hors ? 11 : 12
        const w = px(largeurTexte(texte, fs, 0.56))
        const h = px(fs * 1.2)
        const ordre = q.id === 'be' ? -1 : p.rang + (capitalesAvant ? 0 : 0.4)
        items.push({ cle: q.cle, type: 'capitale', hors: q.hors, texte, fs, ordre, candidats: autour(q.x, q.y, w, h, rond) })
      }
    }
    // Fuseaux horaires : décalage et heure locale (les noms qui se gênent apparaissent en zoomant)
    if (fuseauxNoms) {
      for (const f of dFuseaux) {
        const { texte, jour } = heureLocale(fuseauxHeure, f.z)
        const nom = nomDecalage(f.z)
        const hl = `${texte}${marqueJour(jour) ? ` ${marqueJour(jour)}` : ''}`
        const fs = 13
        const w = px(Math.max(nom.length, hl.length) * fs * 0.62)
        const h = px(fs * 2.5)
        const candidats = f.lab.map((l) => vue.place(...l)).filter(Boolean).map((c) => ({ x: c[0], y: c[1], w, h }))
        if (candidats.length) items.push({ cle: `fz-${f.z}`, type: 'fuseau', texte: nom, texte2: hl, fs, ordre: 0.5, candidats })
      }
    }
    // Mers et océans
    if (mers.length) {
      MERS.filter((m) => mers.includes(m.id)).forEach((m, i) => {
        const q = vue.place(...m.lieu)
        if (!q) return
        const fs = m.petit ? 12 : 14
        const texte = m.nom
        items.push({ cle: `mer-${m.id}`, type: 'mer', texte, fs, ordre: mersAvant ? -2 : 20, candidats: [{ x: q[0], y: q[1], w: px(largeurTexte(texte, fs, 0.55)), h: px(fs * 1.2) }] })
      })
    }
    return placerEtiquettes(items, obstacles, px(2))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dFuseaux, fuseauxHeure, fuseauxNoms, u, noms, nomsHors, capitales, capitalesNoms, capitalesAvant, mers, mersAvant, montagnes, limiteNoms, points, pointsSommets, dMontagnes, vue, micro, tailleMicro, centreMicro, frontieres])

  const boutons =
    'w-12 h-12 rounded-xl bg-white/90 backdrop-blur border border-slate-300 text-slate-700 flex items-center justify-center active:scale-95 hover:bg-white shadow-sm transition'

  return (
    <div ref={boite} className="relative w-full h-full rounded-xl overflow-hidden" style={{ background: COULEUR_MER }}>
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
          {/* Hachures vert et bleu : pays en voie d'adopter l'euro (rayures de 4 px à l'écran, quel que soit le zoom) */}
          <pattern id={HACHURE_EURO.id} width={px(8)} height={px(8)} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={px(8)} height={px(8)} fill={HACHURE_EURO.vert} />
            <rect width={px(4)} height={px(8)} fill={HACHURE_EURO.bleu} />
          </pattern>
        </defs>
        <g transform={`translate(${zoom.x} ${zoom.y}) scale(${zoom.k})`}>
          {/* Mers et océans (déborde du cadre : les grands écrans montrent un peu plus de carte) */}
          <rect x={-4000} y={-4000} width={W + 8000} height={H + 8000} fill={COULEUR_MER} data-id="" />

          <Terres pays={dPays} remplir={remplir} frontieres={frontieres} />

          {/* Fuseaux horaires légaux : une couleur par décalage, frontières réelles */}
          {dFuseaux.length > 0 && (
            <g pointerEvents="none" strokeLinejoin="round">
              {dFuseaux.map((f) => (
                <path key={f.z} d={f.d} fill={f.couleur} fillOpacity="0.45" stroke="rgba(30,64,175,0.75)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          )}

          {dChoisi && <path d={dChoisi.d} fill="rgba(15,23,42,0.18)" stroke="#0f172a" strokeWidth="2.5" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          {belgique && dBelgique && <path d={dBelgique} fill={COULEUR_BELGIQUE} stroke="#881337" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" pointerEvents="none" />}

          {/* Micro-États : leur vraie forme, agrandie tant qu'elle est trop petite pour être vue, (cliquables dans tous les cas) */}
          <g strokeWidth="1.2" stroke="#334155" vectorEffect="non-scaling-stroke" strokeLinejoin="round">
            {MICRO_ETATS.map((id) => {
              const q = centreMicro[id]
              if (!q) return null
              const f = remplir[id]
              const fond = typeof f === 'string' ? f : '#e6e2d3'
              const k = agrandissement(id)
              return (
                <g key={id}>
                  <circle cx={q[0]} cy={q[1]} r={px(11)} fill="transparent" stroke="none" data-id={id} />
                  {frontieres && micro === 'repere' && k > 1.05 && (
                    <path d={dMicro[id]} transform={`translate(${q[0]} ${q[1]}) scale(${k}) translate(${-q[0]} ${-q[1]})`} fill={fond} strokeWidth="0.5" data-id={id} vectorEffect="non-scaling-stroke" />
                  )}
                  {frontieres && micro === 'ronds' && <circle cx={q[0]} cy={q[1]} r={px(4.2)} fill={fond} data-id={id} vectorEffect="non-scaling-stroke" />}
                </g>
              )
            })}
          </g>

          {/* Massifs : une tache qui couvre toute la zone, pas une simple ligne */}
          <g pointerEvents="none" strokeLinejoin="round">
            {dMontagnes
              .filter((m) => montagnes.includes(m.id))
              .map((m) => (
                <path key={m.id} d={m.d} fill="rgba(146,84,28,0.5)" stroke="rgba(92,50,16,0.75)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
              ))}
          </g>

          {/* Limite géographique de l'Europe */}
          {limiteTrace && <path d={dLimite} fill="none" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="9 5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pointerEvents="none" />}

          {/* Sommets */}
          <g pointerEvents="none">
            {pointsSommets.map((s) => {
              const t = px(s.principal ? 8 : 5.5)
              return <path key={s.id} d={`M${s.p[0]} ${s.p[1] - t} L${s.p[0] + t} ${s.p[1] + t * 0.8} L${s.p[0] - t} ${s.p[1] + t * 0.8} Z`} fill={s.principal ? '#7c2d12' : '#b45309'} stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            })}
          </g>

          {/* Capitales : un point par capitale */}
          <g pointerEvents="none">
            {points.map((q) => (
              <circle key={q.cle} cx={q.x} cy={q.y} r={px(q.hors ? 3 : q.id === 'be' ? 5 : 3.8)} fill={q.hors ? '#64748b' : '#0f172a'} stroke="#fff" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          {/* Noms */}
          <g pointerEvents="none" textAnchor="middle">
            {etiquettes.map((t) => {
              const fs = px(t.fs)
              const props = { x: t.x, y: t.y + fs * 0.35, fontSize: fs }
              switch (t.type) {
                case 'pays':
                  return (
                    <text key={t.cle} {...props} fontWeight={t.hors ? 600 : 800} fontStyle={t.hors ? 'italic' : 'normal'} fill={t.hors ? '#64748b' : '#0f172a'} {...halo(fs, 'rgba(255,255,255,0.8)')}>
                      {t.texte}
                    </text>
                  )
                case 'capitale':
                  return (
                    <text key={t.cle} {...props} fontWeight="700" fill={t.hors ? '#475569' : '#1e293b'} {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {t.texte}
                    </text>
                  )
                case 'mer':
                  return (
                    <text key={t.cle} {...props} fontStyle="italic" fontWeight="600" letterSpacing={fs * 0.08} fill="#1d4ed8" {...halo(fs, 'rgba(211,232,247,0.85)')}>
                      {t.texte}
                    </text>
                  )
                case 'fuseau':
                  return (
                    <g key={t.cle} fontWeight="800">
                      <text x={t.x} y={t.y - fs * 0.3} fontSize={fs} fill="#1e3a8a" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                        {t.texte}
                      </text>
                      <text x={t.x} y={t.y + fs * 0.95} fontSize={fs} fill="#9a3412" {...halo(fs, 'rgba(255,255,255,0.9)')}>
                        {t.texte2}
                      </text>
                    </g>
                  )
                case 'montagne':
                  return (
                    <text key={t.cle} {...props} fontWeight="800" letterSpacing={fs * 0.14} fill="#5c3210" {...halo(fs, 'rgba(255,255,255,0.85)')}>
                      {t.texte}
                    </text>
                  )
                case 'sommet-pays':
                  return (
                    <text key={t.cle} {...props} fontWeight="700" fill="#92400e" {...halo(fs, 'rgba(255,255,255,0.92)')}>
                      {t.texte}
                    </text>
                  )
                case 'sommet':
                  return (
                    <text key={t.cle} {...props} fontWeight="800" fill="#7c2d12" {...halo(fs, 'rgba(255,255,255,0.95)')}>
                      {t.texte}
                    </text>
                  )
                default:
                  return (
                    <text key={t.cle} {...props} fontWeight="800" fontStyle="italic" fill="#b91c1c" transform={t.rot ? `rotate(${t.rot} ${t.x} ${t.y})` : undefined} {...halo(fs, 'rgba(255,255,255,0.9)')}>
                      {t.texte}
                    </text>
                  )
              }
            })}
          </g>
        </g>
      </svg>

      {/* Bouton annexe : la Belgique en couleur (propre à chaque carte) */}
      <button
        type="button"
        aria-pressed={!!belgique}
        onClick={onBelgique}
        className={`absolute top-3 left-3 h-12 rounded-xl border px-3.5 flex items-center gap-2 text-[15px] font-bold shadow-sm transition active:scale-95 ${
          belgique ? 'bg-rose-600 border-rose-700 text-white' : 'bg-white/90 backdrop-blur border-slate-300 text-slate-700 hover:bg-white'
        }`}
      >
        <span className="w-4 h-4 rounded-sm border border-black/20" style={{ background: belgique ? '#fff' : COULEUR_BELGIQUE }} />
        Belgique
      </button>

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

      {/* Légende (années et couleurs), en haut à droite sous les boutons de zoom */}
      {legende && (
        <div className="absolute top-[68px] right-3 rounded-xl bg-white/90 backdrop-blur border border-slate-300 p-1 shadow-sm" role="group" aria-label="Légende : année d’entrée (toucher pour mettre en évidence)">
          {legende.map((l) => {
            const choisi = anneesChoisies.includes(Number(l.texte))
            const estompe = anneesChoisies.length > 0 && !choisi
            return (
              <button
                key={l.texte}
                type="button"
                aria-pressed={choisi}
                onClick={() => onLegende?.(Number(l.texte))}
                className={`w-full flex items-center gap-2 rounded-lg px-1.5 py-0.5 transition ${choisi ? 'bg-sky-100 ring-2 ring-sky-600' : 'hover:bg-slate-100'} ${estompe ? 'opacity-40' : ''}`}
              >
                <span className="w-6 h-4 shrink-0 rounded-sm border border-black/20" style={{ background: l.couleur }} />
                <span className="text-[14px] font-bold tabular-nums text-slate-800">{l.texte}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Pays touché */}
      {fiche && (
        <div className="absolute bottom-4 left-4 max-w-sm pointer-events-none">
          <div className="rounded-2xl bg-white/95 border border-slate-300 px-4 py-2.5 shadow-md">
            <p className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MapPin size={18} className="shrink-0 text-sky-600" />
              {fiche.titre}
              {fiche.badge && (
                <span className="rounded-full px-2.5 py-0.5 text-[12px] font-bold" style={{ background: fiche.badge.fond, color: fiche.badge.couleurTexte }}>
                  {fiche.badge.texte}
                </span>
              )}
            </p>
            {fiche.lignes.map((l) => (
              <p key={l} className="mt-1 text-[13px] leading-snug text-slate-700">
                {l}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
