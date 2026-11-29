import { describe, it, expect } from 'vitest'
import { filtrer, trier, tirer, typeDe } from '../cuisineUtils.js'

const PLATS = [
  { id: 'a', nom: 'Lasagnes', type: 'pates' },
  { id: 'b', nom: 'Écrevisses', type: 'poisson', note: 'à la crème' },
  { id: 'c', nom: 'Omelette' },
]

describe('cuisineUtils', () => {
  it('trie sans tenir compte des accents', () => {
    expect(trier(PLATS).map((p) => p.id)).toEqual(['b', 'a', 'c'])
  })
  it('filtre par type et par texte', () => {
    expect(filtrer(PLATS, 'pates').map((p) => p.id)).toEqual(['a'])
    expect(filtrer(PLATS, 'autre').map((p) => p.id)).toEqual(['c'])
    expect(filtrer(PLATS, 'tous', 'ecrevisse').map((p) => p.id)).toEqual(['b'])
    expect(filtrer(PLATS, 'tous', 'CRÈME').map((p) => p.id)).toEqual(['b'])
  })
  it('tire au hasard en évitant le dernier plat', () => {
    expect(tirer([], null)).toBeNull()
    expect(tirer([PLATS[0]], 'a').id).toBe('a')
    expect(tirer(PLATS, 'a', () => 0).id).toBe('b')
    expect(tirer(PLATS, null, () => 0.999).id).toBe('c')
  })
  it('type inconnu = autre', () => {
    expect(typeDe('zzz').id).toBe('autre')
  })
})
