import { describe, it, expect } from 'vitest'
import { normaliserLien, hoteDe, tailleLisible } from '../piecesUtils.js'

describe('piecesUtils', () => {
  it('normalise les liens', () => {
    expect(normaliserLien('exemple.be/page')).toBe('https://exemple.be/page')
    expect(normaliserLien('http://a.com')).toBe('http://a.com/')
    expect(normaliserLien('javascript:alert(1)')).toBeNull()
    expect(normaliserLien('pasunlien')).toBeNull()
    expect(normaliserLien('  ')).toBeNull()
  })
  it('hôte et taille', () => {
    expect(hoteDe('https://www.exemple.be/x')).toBe('exemple.be')
    expect(tailleLisible(2048)).toBe('2 Ko')
  })
})
