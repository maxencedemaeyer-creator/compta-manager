import { describe, expect, it } from 'vitest'
import { FINS, GROUPES, SUJETS, VERBES } from './verbes.js'
import { composer, creerChoisis, creerConjugue, analyserReponse, creerEcris, creerErreur, decoupe, formesFautives, melanger, pronomLigne } from './logique.js'

const TOUS = GROUPES.map((g) => g.id)

describe('données', () => {
  it('chaque verbe a 6 formes, des compléments et un groupe connu', () => {
    for (const v of VERBES) {
      expect(v.formes, v.inf).toHaveLength(6)
      expect(v.comps.length, v.inf).toBeGreaterThanOrEqual(2)
      expect(TOUS).toContain(v.groupe)
    }
  })
  it('pas de verbe en double', () => {
    expect(new Set(VERBES.map((v) => v.inf)).size).toBe(VERBES.length)
  })
  it('radical + terminaison redonne la forme (verbes réguliers)', () => {
    for (const v of VERBES.filter((x) => FINS[x.groupe])) {
      for (let i = 0; i < 6; i++) {
        const d = decoupe(v, i)
        expect(d, `${v.inf} ${i}`).not.toBeNull()
        expect(d.radical + d.terminaison).toBe(v.formes[i])
      }
    }
  })
  it('les verbes réguliers suivent leur groupe (er, ir, dre)', () => {
    for (const v of VERBES.filter((x) => x.groupe === 'er')) expect(v.inf.endsWith('er')).toBe(true)
    for (const v of VERBES.filter((x) => x.groupe === 'ir')) expect(v.inf.endsWith('ir')).toBe(true)
    for (const v of VERBES.filter((x) => x.groupe === 'dre')) expect(v.inf.endsWith('dre')).toBe(true)
  })
  it('chaque sujet a une personne de 0 à 5 et toutes les personnes sont couvertes', () => {
    expect(new Set(SUJETS.map((s) => s.p))).toEqual(new Set([0, 1, 2, 3, 4, 5]))
  })
})

describe('phrases', () => {
  it('élision de je', () => {
    expect(composer({ t: 'je', p: 0 }, 'achète', 'du pain')).toMatchObject({ avant: 'J’', elide: true })
    expect(composer({ t: 'je', p: 0 }, 'chante', 'x')).toMatchObject({ avant: 'Je', elide: false })
    expect(composer({ t: 'les enfants', p: 5 }, 'jouent', 'x').avant).toBe('Les enfants')
    expect(pronomLigne(VERBES.find((v) => v.inf === 'ouvrir'), 0, ['je'])).toBe('j’')
  })
})

describe('tirages', () => {
  for (const groupes of [['er'], ['er', 'ir', 'dre'], TOUS, ['irr']]) {
    it(`Choisis : une seule bonne réponse (${groupes.join(',')})`, () => {
      for (let k = 0; k < 40; k++) {
        for (const ex of creerChoisis(groupes, 8)) {
          expect(groupes).toContain(ex.verbe.groupe)
          expect(ex.bonne).toBe(ex.verbe.formes[ex.sujet.p])
          expect(new Set(ex.options).size).toBe(3)
          expect(ex.options.filter((o) => o === ex.bonne)).toHaveLength(1)
          for (const o of ex.options) expect(ex.verbe.formes).toContain(o)
        }
      }
    })
    it(`Erreur : exactement une phrase fausse (${groupes.join(',')})`, () => {
      for (let k = 0; k < 40; k++) {
        for (const ex of creerErreur(groupes, 6)) {
          expect(ex.phrases).toHaveLength(4)
          expect(ex.phrases.filter((p) => p.faux)).toHaveLength(1)
          expect(ex.phrases[ex.cible].faux).toBe(true)
          expect(new Set(ex.phrases.map((p) => p.personne)).size).toBe(4)
          for (const p of ex.phrases) expect(p.faux ? p.forme !== p.juste : p.forme === p.juste).toBe(true)
        }
      }
    })
    it(`Écris : la bonne réponse est toujours acceptée (${groupes.join(',')})`, () => {
      for (let k = 0; k < 40; k++) {
        for (const ex of creerEcris(groupes, 8)) {
          expect(ex.bonne).toBe(ex.verbe.formes[ex.personne])
          expect(analyserReponse(ex, ex.bonne).ok).toBe(true)
          expect(analyserReponse(ex, `  ${ex.sujet.t} ${ex.bonne.toUpperCase()}. `).ok).toBe(true)
        }
      }
    })
    it(`Conjugue : les 6 étiquettes sont bien là (${groupes.join(',')})`, () => {
      for (const ex of creerConjugue(groupes, 3)) expect(ex.tuiles.map((t) => t.forme).sort()).toEqual([...ex.verbe.formes].sort())
    })
  }
  it('Écris : diagnostic des erreurs', () => {
    const danser = { inf: 'danser', groupe: 'er', formes: ['danse', 'danses', 'danse', 'dansons', 'dansez', 'dansent'], comps: ['x'] }
    const ex = { verbe: danser, personne: 1, sujet: { t: 'tu', p: 1 }, bonne: 'danses' }
    expect(analyserReponse(ex, '').type).toBe('vide')
    expect(analyserReponse(ex, 'danser').type).toBe('infinitif')
    expect(analyserReponse(ex, 'dansent')).toEqual({ ok: false, type: 'personne', personne: 5 })
    expect(analyserReponse(ex, 'dansés').type).toBe('accent')
    expect(analyserReponse(ex, 'dansee').type).toBe('terminaison')
    expect(analyserReponse(ex, 'saute').type).toBe('autre')
    const acheter = VERBES.find((v) => v.inf === 'acheter')
    expect(analyserReponse({ verbe: acheter, personne: 0, bonne: 'achète' }, 'achete').type).toBe('accent')
    expect(analyserReponse({ verbe: acheter, personne: 0, bonne: 'achète' }, "j’achète").ok).toBe(true)
  })
  it('formes fautives : toujours différentes de la bonne forme', () => {
    for (const v of VERBES) for (let p = 0; p < 6; p++) for (const f of formesFautives(v, p)) expect(f).not.toBe(v.formes[p])
  })
  it('mélanger garde les mêmes éléments', () => {
    expect(melanger([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })
})
