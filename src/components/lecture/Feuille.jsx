import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Morceau } from './Morceau.jsx'

// =============================================================
//  Appli « Lis-moi » : « Comme la feuille » (Max, déc. 2026)
//  La page photographiée refaite à l'identique : chaque ligne de la feuille
//  reste une ligne à l'écran (mêmes mots sur la même ligne), les blocs gardent
//  leur place (colonnes, encadrés, titre centré, date à droite…).
//  La police de l'élève (Lexend, Andika, Verdana) est gardée : sa taille est
//  calculée pour que chaque ligne tienne exactement dans la largeur qu'elle
//  avait sur la feuille. La hauteur s'adapte (interligne choisi par l'élève).
//  « Taille du texte » = zoom de la page (on fait défiler sur le côté si besoin).
//  Géométrie : lecture.feuille (analysePage.js). Si le texte a été corrigé au
//  point de ne plus correspondre (nombre de blocs), l'appli revient au texte adapté.
// =============================================================

// Blocs du texte (séparés par une ligne vide) : listes d'indices de lignes
export function blocsDuTexte(paragraphes, infos) {
  const blocs = []
  let bloc = []
  paragraphes.forEach((_, i) => {
    bloc.push(i)
    if (!infos || infos[i]?.finBloc !== false) {
      blocs.push(bloc)
      bloc = []
    }
  })
  if (bloc.length) blocs.push(bloc)
  return blocs
}

// Lignes de la feuille d'une ligne du texte : coupée à chaque « \u2028 »
function lignesPapier(morceaux, info) {
  const type = info?.type || 'texte'
  const marqueFin = info?.marqueFin ?? -1
  const lignes = [[]]
  morceaux.forEach((m, k) => {
    const dansMarque = !m.mot && m.debut < marqueFin
    const cache = dansMarque && type === 'titre'
    const base = { m, k, morceaux, cache, affiche: dansMarque && type === 'liste' ? (m.affiche ?? m.texte).replace(/^(\s*)\*/, '$1•') : undefined }
    const vu = m.mot ? null : (base.affiche ?? m.affiche ?? m.texte)
    if (m.mot || !vu.includes('\u2028')) {
      lignes[lignes.length - 1].push(base)
      return
    }
    const parts = vu.split('\u2028')
    let decalage = 0
    parts.forEach((p, j) => {
      if (j > 0) lignes.push([])
      if (p) lignes[lignes.length - 1].push({ ...base, m: { ...m, debut: m.debut + decalage }, affiche: p })
      decalage += p.length + 1
    })
  })
  return lignes.filter((l) => l.length)
}

const texteVisible = (ligne) => ligne.map((x) => (x.cache ? '' : x.m.mot ? x.m.texte : (x.affiche ?? x.m.affiche ?? x.m.texte))).join('').trim()

/** Correspondance texte ↔ géométrie, ou null si elles ne vont plus ensemble. */
export function preparerFeuille(paragraphes, infos, feuille) {
  if (!feuille?.pages?.length || !paragraphes.length) return null
  const blocsTexte = blocsDuTexte(paragraphes, infos)
  const blocsGeo = feuille.pages.flatMap((p, n) => (p?.blocs || []).map((b) => ({ ...b, page: n })))
  if (blocsTexte.length !== blocsGeo.length) return null
  return blocsTexte.map((indices, i) => {
    const lignes = indices.flatMap((ix) => lignesPapier(paragraphes[ix], infos?.[ix]).map((l) => ({ morceaux: l, info: infos?.[ix] })))
    const g = blocsGeo[i]
    return { geo: g, lignes, exact: (g.lignes?.length || 0) === lignes.length }
  })
}

// Largeur d'un texte écrit en 100 px dans une police (avec l'espacement des lettres et des mots)
let toile = null
function mesurer(texte, famille, poids, lettresEm, motsEm) {
  toile ??= document.createElement('canvas').getContext('2d')
  toile.font = `${poids} 100px ${famille}`
  const espaces = (texte.match(/ /g) || []).length
  return toile.measureText(texte).width + [...texte].length * lettresEm * 100 + espaces * motsEm * 100
}
const em = (v) => parseFloat(v) || 0
// alignement du bloc sur la feuille (analysePage.js) : c = centré, d = à droite
const ALIGNE = { c: 'center', d: 'right' }

export default function Feuille({ blocs, pages, debutSel, finSel, douteux, sonsMots, famille, interligne, espacement, zoom = 1 }) {
  const cadre = useRef(null)
  const [largeur, setLargeur] = useState(0)
  const [policesPretes, setPolicesPretes] = useState(0)

  useLayoutEffect(() => {
    const el = cadre.current
    if (!el) return
    const calculer = () => setLargeur(el.clientWidth)
    calculer()
    const obs = new ResizeObserver(calculer)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  // la police doit être chargée pour mesurer juste
  useLayoutEffect(() => {
    let vivant = true
    Promise.all([document.fonts.load(`400 100px ${famille}`), document.fonts.load(`700 100px ${famille}`)])
      .catch(() => {})
      .then(() => vivant && setPolicesPretes((n) => n + 1))
    return () => {
      vivant = false
    }
  }, [famille])

  const W = Math.max(0, largeur * zoom)
  const ls = em(espacement.lettres)
  const ws = em(espacement.mots)

  // Taille de police : la plus grande qui fait tenir chaque ligne dans sa largeur d'origine
  const tailles = useMemo(() => {
    if (!W) return null
    const fits = []
    const parLigne = blocs.map((b) => {
      const titre = b.lignes.some((l) => l.info?.type === 'titre')
      const t = Math.max(1, Math.min(2.6, b.geo.t || 1))
      return b.lignes.map((l, i) => {
        const gl = b.exact ? b.geo.lignes[i] : null
        const txt = texteVisible(l.morceaux)
        if (!gl || txt.length < 1) return null
        const fit = (100 * gl.l * W) / Math.max(1, mesurer(txt, famille, titre ? 700 : 400, ls, ws)) / (titre ? t : 1)
        if (txt.length >= 6) fits.push(fit)
        return fit
      })
    })
    if (!fits.length) return { base: 18, parLigne }
    fits.sort((a, b) => a - b)
    // presque la plus petite (une ligne mal mesurée ne rapetisse pas toute la page)
    const base = Math.max(9, Math.min(72, fits[Math.floor(fits.length * 0.08)] * 0.97))
    return { base, parLigne }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocs, W, famille, ls, ws, policesPretes])

  // Hauteur : chaque bloc garde sa place sur la feuille, mais l'interligne choisi par l'élève le
  // rend plus haut. On le pousse alors vers le bas, avec ce qui est en dessous dans la même
  // colonne (les écarts entre blocs de la feuille sont gardés) : rien ne se chevauche et la page
  // ne s'étire que là où il faut.
  const refsBlocs = useRef([])
  const [hauts, setHauts] = useState(null) // { tops: [], hauteurs pages: [] }
  useLayoutEffect(() => {
    if (!tailles || !W) return
    const tops = []
    const finsPages = []
    pages.forEach((_, n) => {
      const ici = blocs.map((b, i) => ({ g: b.geo, i })).filter(({ g }) => g.page === n).sort((a, b) => a.g.y - b.g.y || a.g.x - b.g.x)
      const places = []
      let fin = 0
      for (const { g, i } of ici) {
        const el = refsBlocs.current[i]
        const H = el ? el.offsetHeight : g.h * W
        let top = g.y * W
        for (const p of places) {
          // bloc au-dessus, dans la même colonne (ils se recouvrent en largeur)
          const recouvre = Math.min(p.g.x + p.g.l, g.x + g.l) - Math.max(p.g.x, g.x)
          if (recouvre <= 0.005 || p.g.y >= g.y) continue
          const ecart = Math.max(0, g.y - (p.g.y + p.g.h)) * W
          top = Math.max(top, p.top + p.H + ecart)
        }
        places.push({ g, top, H })
        tops[i] = top
        fin = Math.max(fin, top + H)
      }
      finsPages[n] = fin
    })
    const avant = JSON.stringify(hauts)
    const apres = { tops: tops.map((t) => Math.round(t)), fins: finsPages.map((f) => Math.round(f)) }
    if (JSON.stringify(apres) !== avant) setHauts(apres)
  })

  if (!blocs) return null
  const dansSel = (x) => x?.mot && debutSel !== null && x.index >= debutSel && x.index <= finSel

  return (
    <div ref={cadre} className="w-full overflow-x-auto overflow-y-visible">
      {tailles &&
        pages.map((page, n) => {
          const dansPage = blocs.map((b, i) => ({ b, i })).filter(({ b }) => b.geo.page === n)
          return (
            <div key={n} className="relative" style={{ width: W, height: (hauts?.fins[n] ?? (page?.hauteur || 1) * W) + tailles.base * interligne, marginTop: n ? '2.5em' : 0 }}>
              {n > 0 && (
                <div aria-hidden className="absolute -top-[1.6em] left-0 right-0 border-t border-dashed border-current text-center text-[0.55em] opacity-30" style={{ fontSize: tailles.base }} />
              )}
              {dansPage.map(({ b, i }) => {
                const titre = b.lignes.some((l) => l.info?.type === 'titre')
                const niveau = b.lignes.find((l) => l.info?.type === 'titre')?.info?.niveau
                const t = Math.max(1, Math.min(2.6, b.geo.t || 1))
                const taille = tailles.base * (titre ? t : 1)
                return (
                  <div
                    key={i}
                    ref={(el) => (refsBlocs.current[i] = el)}
                    className="absolute"
                    style={{ left: b.geo.x * W, top: hauts?.tops[i] ?? b.geo.y * W, minWidth: b.geo.l * W, textAlign: ALIGNE[b.geo.a], fontSize: taille, lineHeight: interligne, fontWeight: titre ? (niveau === 2 ? 700 : 800) : undefined }}
                  >
                    {b.lignes.map((l, j) => {
                      const gl = b.exact ? b.geo.lignes[j] : null
                      const fit = tailles.parLigne[i]?.[j]
                      // ligne un peu plus large que les autres : elle seule est un peu plus petite
                      const reduite = fit && fit < tailles.base * 0.97 ? Math.max(0.7, fit / tailles.base) : 1
                      return (
                        <div key={j} className="whitespace-nowrap" style={{ paddingLeft: gl && !b.geo.a ? gl.x * W : 0, fontSize: reduite < 1 ? `${reduite}em` : undefined }}>
                          {l.morceaux.map(({ m, k: kk, morceaux, cache, affiche }) => (
                            <Morceau
                              key={`${m.debut}-${kk}`}
                              m={m}
                              k={kk}
                              morceaux={morceaux}
                              dansSel={dansSel}
                              debutSel={debutSel}
                              finSel={finSel}
                              douteux={douteux}
                              sonsMots={sonsMots}
                              cache={cache}
                              affiche={affiche}
                            />
                          ))}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )
        })}
    </div>
  )
}
