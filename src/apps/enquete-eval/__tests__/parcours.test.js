import { describe, expect, it } from 'vitest'
import { LIEUX, decouper, estFinEtape, etapeDe, melanger } from '../parcours.js'

describe('voyage', () => {
  it('chaque question est dans une seule étape, quel que soit le total', () => {
    for (let n = 1; n <= 120; n += 1) {
      const e = decouper(n)
      expect(e.reduce((s, x) => s + x.taille, 0)).toBe(n)
      e.forEach((x, k) => expect(x.debut).toBe(k ? e[k - 1].debut + e[k - 1].taille : 0))
      expect(new Set(e.map((x) => x.nom)).size).toBe(e.length)
      expect(e.at(-1).nom).toBe(LIEUX.at(-1).nom)
    }
    expect(decouper(0)).toEqual([])
  })
  it('forme courte : 6 étapes de 7 ou 8 questions', () => {
    const e = decouper(43)
    expect(e.map((x) => x.taille)).toEqual([8, 7, 7, 7, 7, 7])
    expect([0, 7, 8, 42].map((i) => etapeDe(e, i))).toEqual([0, 0, 1, 5])
    expect([6, 7, 8, 42].map((i) => estFinEtape(e, i))).toEqual([false, true, false, true])
  })
  it('mélanger garde les mêmes éléments', () => {
    expect(melanger([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })
})
