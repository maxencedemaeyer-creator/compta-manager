import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { extraireLiens, lienPartage, titreAffiche } from '../liens.js'

const dossier = new URL('../', import.meta.url)

describe('Idées DIY', () => {
  it('retrouve les liens collés ou partagés, sans doublon', () => {
    expect(extraireLiens('Regarde https://a.be/etagere?utm_source=x et https://www.a.be/etagere')).toEqual(['https://a.be/etagere'])
    expect(lienPartage('?lien=https://a.be/x?b=1&c=2')).toBe('https://a.be/x?b=1&c=2')
  })
  it('nomme un projet sans titre', () => {
    expect(titreAffiche({ url: 'https://pin.it/abc', site: 'Pinterest' })).toBe('Projet Pinterest')
  })
  it('ne touche jamais aux données de « Patrons et modèles »', () => {
    const acces = readFileSync(new URL('acces.js', dossier), 'utf8')
    expect(acces).toContain("'diy_liens'")
    expect(acces).toContain("'diy_categories'")
    for (const f of readdirSync(dossier).filter((n) => /\.jsx?$/.test(n))) {
      expect(readFileSync(new URL(f, dossier), 'utf8')).not.toMatch(/patrons_|\/patrons\//)
    }
  })
})
