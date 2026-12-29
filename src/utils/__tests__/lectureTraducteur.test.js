import { describe, expect, it } from 'vitest'
import { langueDe, lignesATraduire, vouvoyerConsignes } from '../traducteur.js'

describe('traducteur', () => {
  it('reconnaît la langue du texte', () => {
    expect(langueDe('Le petit chat dort sur la chaise près du feu.')).toBe('fr')
    expect(langueDe('The harbour office opens at seven and closes when the last boat is tied up.')).toBe('en')
    expect(langueDe('')).toBe('fr')
  })
  it('met les consignes au « vous » (mieux traduites), sans toucher au reste', () => {
    expect(vouvoyerConsignes('Souligne les verbes et entoure les noms.')).toBe('Soulignez les verbes et entourez les noms.')
    expect(vouvoyerConsignes('Lis le texte. Réponds aux questions.')).toBe('Lisez le texte. Répondez aux questions.')
    for (const t of ['Il souligne les verbes et entoure les noms.', 'La classe est grande.', 'Classe : ______', 'Note : 8/10']) expect(vouvoyerConsignes(t)).toBe(t)
  })
  it('garde la mise en page, sans les marques', () => {
    const l = lignesATraduire('# Le **loup**\n\nIl était une\u2028fois un loup.\n• premier\n1. __Souligne__ : ______')
    expect(l.map((x) => [x.type, x.puce, x.source])).toEqual([
      ['titre', '', 'Le loup'],
      ['texte', '', 'Il était une fois un loup.'],
      ['liste', '•', 'premier'],
      ['liste', '1.', 'Souligne : ______'],
    ])
  })
})
