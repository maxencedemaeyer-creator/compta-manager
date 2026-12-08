import { describe, expect, it } from 'vitest'
import { DIAGRAMMES, H, L, ORDRE } from '../diagrammes.js'
import { FORMES } from '../formes.jsx'
import { ancetres, contient, etapeDe, geometrie, plusProfond } from '../outils.js'

describe.each(ORDRE)('diagramme « %s »', (id) => {
  const d = DIAGRAMMES[id]
  const { parId, rect } = geometrie(d)

  it('ses ensembles sont bien emboîtés dans leurs parents', () => {
    for (const e of d.ensembles) {
      const r = rect(e)
      expect(r.w, `${e.id} a une largeur`).toBeGreaterThan(0)
      expect(r.h, `${e.id} a une hauteur`).toBeGreaterThan(0)
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= L && r.y + r.h <= H, `${e.id} dans le cadre`).toBe(true)
      for (const p of e.parents || []) {
        const rp = rect(parId.get(p))
        expect(r.x >= rp.x && r.y >= rp.y && r.x + r.w <= rp.x + rp.w && r.y + r.h <= rp.y + rp.h, `${e.id} dans ${p}`).toBe(true)
      }
    }
  })

  it('chaque ensemble apparaît à une étape, les parents avant les enfants', () => {
    const etape = etapeDe(d)
    for (const e of d.ensembles) {
      expect(etape.has(e.id), `${e.id} a une étape`).toBe(true)
      for (const p of e.parents || []) expect(etape.get(p)).toBeLessThanOrEqual(etape.get(e.id))
    }
    d.etapes.forEach((e) => expect(e.definition.length).toBeGreaterThan(10))
  })

  it('chaque forme existe et est posée dans sa maison, et nulle part ailleurs', () => {
    for (const f of d.formes) {
      expect(FORMES[f.forme], `forme ${f.forme}`).toBeTruthy()
      expect(parId.has(f.maison), `maison ${f.maison}`).toBe(true)
      expect(contient(rect(parId.get(f.maison)), f), `${f.id} dans ${f.maison}`).toBe(true)
      // la boîte la plus précise sous la forme est bien sa maison
      expect(plusProfond(d, f), `${f.id} : boîte la plus précise`).toBe(f.maison)
      // …et toutes les boîtes qui la contiennent sont des parents de sa maison
      const anc = ancetres(d, f.maison)
      for (const e of d.ensembles) if (contient(rect(e), f)) expect(anc.has(e.id), `${f.id} ne doit pas être dans ${e.id}`).toBe(true)
    }
  })

  it('les ids des formes sont uniques', () => {
    const ids = d.formes.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('géométrie', () => {
  it('les carrés sont à l’intersection des losanges et des rectangles', () => {
    const d = DIAGRAMMES.quadrilateres
    const { rect } = geometrie(d)
    const r = rect(d.ensembles.find((e) => e.id === 'carres'))
    expect(r).toEqual({ x: 585, y: 262, w: 110, h: 300 })
    expect([...ancetres(d, 'carres')].sort()).toEqual(['carres', 'losanges', 'parallelogrammes', 'quadrilateres', 'rectangles', 'trapezes'])
  })

  it('le point le plus précis est trouvé', () => {
    expect(plusProfond(DIAGRAMMES.quadrilateres, { x: 640, y: 400 })).toBe('carres')
    expect(plusProfond(DIAGRAMMES.quadrilateres, { x: 755, y: 400 })).toBe('rectangles')
    expect(plusProfond(DIAGRAMMES.quadrilateres, { x: 3, y: 3 })).toBe(null)
  })
})
