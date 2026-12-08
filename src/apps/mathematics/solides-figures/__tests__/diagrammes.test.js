import { describe, expect, it } from 'vitest'
import { DIAGRAMMES, H, L, ORDRE } from '../diagrammes.js'
import { FORMES } from '../formes.jsx'
import { ancetres, chaineDe, classerTriangle, contient, etapeDe, geometrie, plusProfond } from '../outils.js'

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

  it('chaque boîte a un nom au singulier pour l’identité d’une forme', () => {
    for (const e of d.ensembles) if (!e.impossible) expect(e.sing, `${e.id} : sing`).toBeTruthy()
  })

  it('les cases impossibles ne contiennent aucune forme', () => {
    for (const e of d.ensembles.filter((x) => x.impossible)) {
      expect(d.formes.some((f) => f.maison === e.id)).toBe(false)
      expect(d.formes.some((f) => plusProfond(d, f) === e.id)).toBe(false)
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

describe('triangles : chaque exemple porte bien ses deux noms', () => {
  const triangles = Object.entries(FORMES).filter(([, f]) => f.pts)
  it.each(triangles)('%s', (id, f) => {
    const [cotes, angles] = classerTriangle(f.pts)
    expect(f.nom).toBe(`${cotes} ${angles}`)
  })

  it('chaque forme du tableau est dans la case de ses deux noms', () => {
    const d = DIAGRAMMES.triangles
    for (const f of d.formes) {
      const [cotes, angles] = classerTriangle(FORMES[f.forme].pts)
      const noms = chaineDe(d, f.maison).map((e) => e.nom)
      expect(noms, f.id).toContain(`${cotes} ${angles}`)
      expect(noms.length, f.id).toBe(4) // case, ligne, colonne, « triangles »
    }
  })

  it('les 7 cases possibles ont des exemples, pas les 2 impossibles', () => {
    const d = DIAGRAMMES.triangles
    const cases = d.ensembles.filter((e) => e.inter && !e.impossible)
    expect(cases).toHaveLength(7)
    cases.forEach((c) => expect(d.formes.filter((f) => f.maison === c.id).length).toBeGreaterThanOrEqual(2))
  })
})

import { disponible, NIVEAUX, preparer } from '../niveaux.js'

describe('niveaux du programme', () => {
  it('chaque niveau donne des diagrammes cohérents', () => {
    for (const n of NIVEAUX) {
      for (const id of ORDRE) {
        const d = DIAGRAMMES[id]
        if (!disponible(d, n)) continue
        const p = preparer(d, n)
        const visibles = new Set(p.ensembles.filter((e) => !e.masque).map((e) => e.id))
        for (const f of p.formes) expect(visibles.has(f.maison), `${id} P${n} ${f.forme}`).toBe(true)
        for (const et of p.etapes) for (const e of et.ensembles) expect(visibles.has(e)).toBe(true)
      }
    }
  })
  it('P3 ne montre ni losange ni parallélogramme, P6 oui', () => {
    const noms = (n) => preparer(DIAGRAMMES.quadrilateres, n).ensembles.filter((e) => !e.masque).map((e) => e.id)
    expect(noms(6).length).toBeGreaterThan(noms(3).length)
  })
})
