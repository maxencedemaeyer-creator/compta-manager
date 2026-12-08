import { describe, it, expect } from 'vitest'
import donnees from '../../data/atlas-europe.json'
import { PAYS, construireVueEurope, nomCourt, paysGeo, placerEtiquettes } from '../atlasEurope.js'

describe('ATLAS · Europe · affichage', () => {
  const vue = construireVueEurope()

  it('le nom « Allemagne » trouve une place au dézoom, à côté de « Belgique » (emplacements de repli)', () => {
    for (const largeurEcran of [900, 1200]) {
      const px = (n) => n / (largeurEcran / vue.largeur)
      const items = PAYS.filter((p) => p.lab).map((p) => {
        const fs = p.zone === 'hors' ? 12.5 : p.rang <= 1 ? 15 : p.rang <= 3 ? 13.5 : 12
        const w = px(nomCourt(p).length * fs * 0.6)
        const h = px(fs * 1.2)
        const cands = [p.lab, ...(p.labAlt || [])].map((l) => vue.place(...l)).filter(Boolean).map((c) => ({ x: c[0], y: c[1], w, h }))
        return { cle: p.id, ordre: p.id === 'be' ? -1 : p.rang, candidats: cands }
      })
      const places = placerEtiquettes(items, [], px(2)).map((r) => r.cle)
      expect(places, `largeur ${largeurEcran}`).toContain('de')
      expect(places).toContain('be')
    }
  })

  it('chaque micro-État a un contour réel avec une taille mesurable (le Vatican n’est plus un simple point)', () => {
    const pays = paysGeo(donnees)
    for (const id of ['va', 'mc', 'sm', 'li', 'mt', 'ad']) {
      const [[x0, y0], [x1, y1]] = vue.path.bounds(pays.find((c) => c.id === id).geo)
      expect([x0, y0, x1, y1].every(Number.isFinite), id).toBe(true)
      expect(Math.max(x1 - x0, y1 - y0), id).toBeGreaterThan(0)
    }
  })
})
