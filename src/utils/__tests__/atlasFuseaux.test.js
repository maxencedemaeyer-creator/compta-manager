import { describe, it, expect } from 'vitest'
import { geoContains } from 'd3-geo'
import donnees from '../../data/atlas-fuseaux.json'
import { couleursFuseaux, geoFuseau, heureLocale, nomDecalage } from '../atlasFuseaux.js'

describe('ATLAS · fuseaux horaires · noms et heures', () => {
  it('nomme les décalages, demi-heures comprises', () => {
    expect(nomDecalage(0)).toBe('UTC±0')
    expect(nomDecalage(1)).toBe('UTC+1')
    expect(nomDecalage(5.5)).toBe('UTC+5:30')
    expect(nomDecalage(5.75)).toBe('UTC+5:45')
    expect(nomDecalage(-3.5)).toBe('UTC−3:30')
  })
  it('heure locale : minutes et changement de jour', () => {
    expect(heureLocale(12, 1)).toEqual({ texte: '13h', jour: 0 })
    expect(heureLocale(12, 5.5)).toEqual({ texte: '17h30', jour: 0 })
    expect(heureLocale(20, 5.5)).toEqual({ texte: '1h30', jour: 1 })
    expect(heureLocale(2, -3)).toEqual({ texte: '23h', jour: -1 })
  })
})

describe('ATLAS · fuseaux horaires · données légales (heure d’hiver actuelle)', () => {
  const quel = (zones, lon, lat) => zones.find((f) => geoContains(geoFuseau(f.p), [lon, lat]))?.z
  // Villes et leur décalage légal actuel (sans l'heure d'été)
  const VILLES = {
    Bruxelles: [4.35, 50.85, 1],
    Paris: [2.35, 48.86, 1],
    Madrid: [-3.7, 40.4, 1],
    Londres: [-0.13, 51.5, 0],
    Lisbonne: [-9.14, 38.72, 0],
    Reykjavik: [-21.9, 64.15, 0],
    Athènes: [23.73, 37.98, 2],
    Helsinki: [24.94, 60.17, 2],
    Kaliningrad: [20.5, 54.7, 2],
    Moscou: [37.6, 55.75, 3],
    Istanbul: [29, 41, 3],
    Samara: [50.1, 53.2, 4],
    Bakou: [49.9, 40.4, 4],
    Ekaterinbourg: [60.6, 56.8, 5],
    Rabat: [-6.84, 34.02, 1],
  }
  it.each(Object.entries(VILLES))('Europe : %s', (nom, [lon, lat, z]) => {
    expect(quel(donnees.europe, lon, lat)).toBe(z)
  })
  it('monde : Inde +5:30, Népal +5:45, Tokyo +9, Sydney +10, New York −5, Los Angeles −8, Pacifique −12 (mer)', () => {
    const m = donnees.monde
    expect(quel(m, 77.2, 28.6)).toBe(5.5)
    expect(quel(m, 85.3, 27.7)).toBe(5.75)
    expect(quel(m, 139.7, 35.7)).toBe(9)
    expect(quel(m, 151.2, -33.9)).toBe(10)
    expect(quel(m, -74, 40.7)).toBe(-5)
    expect(quel(m, -118.2, 34)).toBe(-8)
    expect(quel(m, -178, -10)).toBe(-12)
  })
  it('chaque fuseau d’Europe est aussi dans le monde, avec un nom de couleur et au moins un emplacement de nom', () => {
    const couleurs = couleursFuseaux(donnees.monde)
    for (const f of donnees.europe) {
      expect(donnees.monde.some((m) => m.z === f.z), String(f.z)).toBe(true)
      expect(couleurs[f.z]).toMatch(/^#/)
      expect(f.lab.length, String(f.z)).toBeGreaterThan(0)
    }
  })
})
