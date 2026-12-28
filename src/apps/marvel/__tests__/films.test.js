import { describe, expect, it } from 'vitest'
import { FILMS, ORDRE_CHRONO, PHASES, SAGAS, grouper, ordonner, dateCourte, estSorti } from '../films.js'
import { lireReponse } from '../affiches.js'

describe('Marvel : données des films', () => {
  it('identifiants uniques et champs complets', () => {
    const ids = new Set(FILMS.map((f) => f.id))
    expect(ids.size).toBe(FILMS.length)
    for (const f of FILMS) {
      expect(f.sortie).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(PHASES[f.phase]).toBeTruthy()
      expect(SAGAS.some((s) => s.id === f.saga)).toBe(true)
      expect(f.wiki && f.wikiFr && f.resume && f.realisation && f.epoque).toBeTruthy()
    }
  })

  it('chronologie : rangs de 1 à N, sans doublon', () => {
    const rangs = FILMS.map((f) => f.chrono).sort((a, b) => a - b)
    expect(rangs).toEqual(FILMS.map((_, i) => i + 1))
    expect(ORDRE_CHRONO.length).toBe(FILMS.length)
    expect(ordonner(FILMS, 'chrono')[0].id).toBe('captain-america-first-avenger')
  })

  it('tri par sortie : par phase, dans l’ordre des dates', () => {
    const liste = ordonner(FILMS, 'sortie')
    expect(liste[0].id).toBe('iron-man')
    for (let i = 1; i < liste.length; i++) expect(liste[i].sortie >= liste[i - 1].sortie).toBe(true)
    expect(grouper(FILMS, 'sortie')).toHaveLength(6)
  })

  it('séries : 6, avec pastille et saison', () => {
    const series = FILMS.filter((f) => f.type === 'serie')
    expect(series).toHaveLength(6)
    for (const f of series) expect(f.saisons && f.episodes).toBeTruthy()
  })

  it('tri par film : chaque film dans un seul groupe', () => {
    const total = grouper(FILMS, 'saga').reduce((n, g) => n + g.films.length, 0)
    expect(total).toBe(FILMS.length)
  })

  it('dates et films à venir', () => {
    expect(dateCourte('2008-04-30')).toBe('30 avr. 2008')
    const secretWars = FILMS.find((f) => f.id === 'avengers-secret-wars')
    expect(estSorti(secretWars, new Date(2026, 11, 21))).toBe(false)
    expect(estSorti(FILMS[0], new Date(2026, 11, 21))).toBe(true)
  })

  it('affiches : suit normalisation et redirections de Wikipédia', () => {
    const { final, parTitre } = lireReponse({
      query: {
        normalized: [{ from: 'Thor_(film)', to: 'Thor (film)' }],
        redirects: [{ from: 'Thor (film)', to: 'Thor (2011 film)' }],
        pages: { 1: { title: 'Thor (2011 film)', thumbnail: { source: 'https://x/thor.jpg' } } },
      },
    })
    expect(parTitre[final('Thor_(film)')]).toBe('https://x/thor.jpg')
  })
})
