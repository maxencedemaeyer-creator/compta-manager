import { describe, expect, it } from 'vitest'
import { AUX, COMPOSES, FEUILLE_PAPIER, SIMPLES, SUJETS, TEMPS, VERBES, VERBES_PAPIER } from './donnees.js'
import { accord, creerAux, creerPP, creerQuelTemps, creerTri, forme, optionsTemps, tempsAux, texte } from './logique.js'

const toutesLesComposees = () => VERBES.flatMap((v) => SUJETS.flatMap((s) => COMPOSES.flatMap((t) => v.comps.map((c) => forme(v, s, t.id, c)))))
const bas = (s) => s.toLowerCase().replace(/'/g, '’')

describe('données', () => {
  it('chaque auxiliaire a 6 formes à chaque temps simple', () => {
    for (const a of ['avoir', 'etre']) for (const t of TEMPS) expect(AUX[a][t.id], `${a} ${t.id}`).toHaveLength(6)
  })
  it('chaque temps simple fabrique un temps composé et inversement', () => {
    for (const t of TEMPS) expect(tempsAux(t.compose)).toBe(t.id)
  })
  it('les formes simples ont un temps connu et chaque temps a au moins un piège', () => {
    for (const s of SIMPLES) expect(TEMPS.map((t) => t.id)).toContain(s.t)
    for (const t of TEMPS) expect(SIMPLES.some((s) => s.t === t.id && s.piege), t.id).toBe(true)
  })
  it('les verbes ont un participe, des compléments et assez de pièges', () => {
    for (const v of VERBES) {
      expect(v.comps.length, v.inf).toBeGreaterThanOrEqual(2)
      expect(v.faux.length, v.inf).toBeGreaterThanOrEqual(2)
      expect(v.faux, v.inf).not.toContain(v.pp)
    }
  })
})

describe('différent de la feuille papier', () => {
  it('aucun verbe de la feuille papier', () => {
    for (const v of VERBES) expect(VERBES_PAPIER, v.inf).not.toContain(v.inf)
  })
  it('aucune forme de la feuille papier, ni composée ni simple', () => {
    // forme verbale = sujet + verbe (sans « Il faut » ni complément)
    const verbale = (f) => bas(`${f.avant.replace(/^Il faut /, '')}${f.avant.endsWith('’') ? '' : ' '}${f.type === 'compose' ? `${f.aux} ${f.pp}` : f.v}`)
    const formes = [...toutesLesComposees(), ...SIMPLES.map((s) => ({ type: 'simple', ...s }))]
    for (const f of formes) {
      const v = verbale(f)
      const phrase = bas(texte(f))
      for (const p of FEUILLE_PAPIER.map(bas)) {
        expect(v === p || v.endsWith(` ${p}`), `${v} = ${p}`).toBe(false)
        // formes de la feuille avec un complément (« elle est malade »…)
        if (p.split(' ').length > 2 || /malade|sage|là|chien/.test(p)) expect(phrase.includes(p), `${phrase} ~ ${p}`).toBe(false)
      }
    }
  })
})

describe('formes composées', () => {
  it('élision et subjonctif', () => {
    const grimper = VERBES.find((v) => v.inf === 'grimper')
    expect(texte(forme(grimper, SUJETS[0], 'pc', 'x'))).toBe('J’ai grimpé x.')
    expect(texte(forme(grimper, SUJETS[2], 'subjp', 'x'))).toBe('Il faut qu’il ait grimpé x.')
    expect(texte(forme(grimper, SUJETS[0], 'subjp', 'x'))).toBe('Il faut que j’aie grimpé x.')
  })
  it('accord avec être, pas avec avoir', () => {
    const aller = VERBES.find((v) => v.inf === 'aller')
    const gagner = VERBES.find((v) => v.inf === 'gagner')
    expect(accord(aller, SUJETS[7])).toBe('allées')
    expect(accord(aller, SUJETS[3])).toBe('allée')
    expect(accord(aller, SUJETS[6])).toBe('allés')
    expect(accord(gagner, SUJETS[7])).toBe('gagné')
    expect(texte(forme(aller, SUJETS[0], 'pc', 'x'))).toBe('Je suis allé x.')
  })
})

describe('manches', () => {
  it('« Simple ou composé » : moitié-moitié', () => {
    for (let k = 0; k < 30; k++) {
      const m = creerTri(10)
      expect(m).toHaveLength(10)
      expect(m.filter((f) => f.type === 'compose')).toHaveLength(5)
      expect(m.some((f) => f.piege)).toBe(true)
    }
  })
  it('« L’auxiliaire » : 3 options différentes dont la bonne, jamais « je »', () => {
    for (let k = 0; k < 50; k++)
      for (const ex of creerAux(8)) {
        expect(new Set(ex.options).size).toBe(3)
        expect(ex.options).toContain(ex.bonne)
        expect(ex.sujet.t).not.toBe('je')
      }
  })
  it('« Le participe » : 3 options différentes dont la bonne', () => {
    for (let k = 0; k < 50; k++)
      for (const ex of creerPP(8)) {
        expect(new Set(ex.options).size).toBe(3)
        expect(ex.options).toContain(ex.bonne)
      }
  })
  it('« Quel est ce temps » : 4 options dont la bonne et son jumeau', () => {
    for (let k = 0; k < 50; k++)
      for (const ex of creerQuelTemps(10)) {
        expect(new Set(ex.options).size).toBe(4)
        expect(ex.options).toContain(ex.temps)
      }
    const f = forme(VERBES[0], SUJETS[4], 'pqp', 'x')
    expect(optionsTemps(f)).toContain('imparfait')
  })
})
