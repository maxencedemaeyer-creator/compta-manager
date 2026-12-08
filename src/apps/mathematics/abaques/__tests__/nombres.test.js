import { describe, expect, it } from 'vitest'
import { analyserNombre, lireNombre, placerNombre } from '../nombres.js'
import { ABAQUES, colonnesDe, nombreDeCases, colonneRef } from '../donnees.js'

describe('analyserNombre', () => {
  it('accepte virgule, point et espaces', () => {
    expect(analyserNombre('2 345,67')).toEqual({ entier: '2345', decimal: '67' })
    expect(analyserNombre('2345.6')).toEqual({ entier: '2345', decimal: '6' })
    expect(analyserNombre(',5')).toEqual({ entier: '0', decimal: '5' })
  })
  it('refuse ce qui n’est pas un nombre', () => {
    expect(analyserNombre('')).toBeNull()
    expect(analyserNombre('abc')).toBeNull()
    expect(analyserNombre('1,2,3')).toBeNull()
    expect(analyserNombre(',')).toBeNull()
  })
})

describe('placerNombre / lireNombre', () => {
  it('place le chiffre des unités dans la case voulue', () => {
    const { cases, depasse } = placerNombre('2345,67', 5, 10)
    // 2 3 4 5 dans les cases 2 à 5, puis 6 et 7 à droite de la case des unités
    expect(cases).toEqual([null, null, 2, 3, 4, 5, 6, 7, null, null])
    expect(depasse).toBe(false)
  })
  it('signale ce qui ne tient pas', () => {
    expect(placerNombre('12345', 2, 10).depasse).toBe(true)
    expect(placerNombre('1,2345', 8, 10).depasse).toBe(true)
  })
  it('relit le nombre posé', () => {
    const { cases } = placerNombre('2345,67', 5, 10)
    expect(lireNombre(cases, 5).texte).toBe('2\u00a0345,67')
  })
  it('déplace la virgule vers la gauche et vers la droite', () => {
    // 2345 posé avec les unités en case 4 (cases 1..4), virgule déplacée
    const { cases } = placerNombre('2345', 4, 10)
    expect(lireNombre(cases, 4).texte).toBe('2 345')
    expect(lireNombre(cases, 2).texte).toBe('23,45')
    expect(lireNombre(cases, 1).texte).toBe('2,345')
    expect(lireNombre(cases, 0).texte).toBe('0,2345')
    expect(lireNombre(cases, 6).texte).toBe('234 500')
  })
  it('compte les zéros posés dans les cases vides', () => {
    const { cases } = placerNombre('0,05', 3, 8)
    expect(lireNombre(cases, 3).texte).toBe('0,05')
    expect(lireNombre(cases, 5).texte).toBe('5')
    expect(lireNombre(cases, 2).texte).toBe('0,005')
  })
  it('rend null pour un abaque vide', () => {
    expect(lireNombre(Array(5).fill(null), 2)).toBeNull()
  })
})

describe('abaques', () => {
  it('ont le bon nombre de cases', () => {
    expect(nombreDeCases(ABAQUES.nombres)).toBe(15)
    expect(nombreDeCases(ABAQUES.masses)).toBe(10)
    expect(nombreDeCases(ABAQUES.surfaces)).toBe(14)
    expect(nombreDeCases(ABAQUES.volumes)).toBe(21)
  })
  it('ont leur unité de référence comme sur la feuille', () => {
    expect(colonneRef(ABAQUES.masses).symbole).toBe('g')
    expect(colonneRef(ABAQUES.masses).index).toBe(6)
    expect(colonneRef(ABAQUES.longueurs).symbole).toBe('m')
    expect(colonneRef(ABAQUES.capacites).symbole).toBe('l')
    expect(colonneRef(ABAQUES.surfaces).symbole).toBe('m²')
    expect(colonneRef(ABAQUES.volumes).symbole).toBe('m³')
    expect(colonneRef(ABAQUES.nombres).nom).toBe('unités')
  })
  it('abrègent les classes des nombres (Md, Mi, M)', () => {
    const symboles = colonnesDe(ABAQUES.nombres).map((c) => c.symbole)
    expect(symboles.slice(0, 9)).toEqual(['CMd', 'DMd', 'UMd', 'CMi', 'DMi', 'UMi', 'CM', 'DM', 'UM'])
    expect(symboles.slice(9)).toEqual(['C', 'D', 'U', 'd', 'c', 'm'])
  })
  it('numérotent les cases sans trou', () => {
    const cols = colonnesDe(ABAQUES.volumes)
    expect(cols[1].premiereCase).toBe(3)
    expect(cols[1].derniereCase).toBe(5)
  })
})
