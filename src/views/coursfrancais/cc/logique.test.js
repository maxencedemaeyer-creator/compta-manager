import { describe, it, expect } from 'vitest'
import { CATEGORIES } from './categories.js'
import {
  composer, composerAtelier, fabriquerQuestion, memeEnsemble, motsParCC, parserPhrase,
  phraseSansCC, preparerItem, texteAtelier, texteDe, tirerManche, tirerQuestions, tokeniser,
} from './logique.js'
import { PHRASES } from './phrases.js'
import { ITEMS_COMPLETE } from './exercices.js'
import { PHRASES_ATELIER } from './atelier.js'

const sans = (s) => phraseSansCC(parserPhrase(s))

describe('CC · phrase sans son complément circonstanciel', () => {
  it('garde la ponctuation finale avec la phrase', () => {
    expect(sans('Je dors {dans le canapé|lieu}.')).toBe('Je dors.')
  })
  it('CC en début de phrase : retire la virgule et met la majuscule', () => {
    expect(sans('{Hier soir|temps}, un cri a retenti dans le manoir.')).toBe('Un cri a retenti dans le manoir.')
  })
  it('CC en fin de phrase précédé d’une virgule', () => {
    expect(sans('Il a neigé, {si bien que les routes sont bloquées|consequence}.')).toBe('Il a neigé.')
  })
  it('deux CC : retire l’un puis l’autre', () => {
    const p = parserPhrase('Le détective cherche {à la cave|lieu} {avec une lampe|maniere}.')
    expect(texteDe(composer(p, new Set([0])))).toBe('Le détective cherche avec une lampe.')
    expect(texteDe(composer(p, new Set([1])))).toBe('Le détective cherche à la cave.')
    expect(texteDe(composer(p, new Set([0, 1])))).toBe('Le détective cherche.')
  })
  it('deux CC en début : le second prend la majuscule', () => {
    const p = parserPhrase('{Hier soir|temps}, {dans la cave|lieu}, un cri a retenti.')
    const seg = composer(p, new Set([0]))
    expect(texteDe(seg)).toBe('Dans la cave, un cri a retenti.')
    expect(seg[0].cc).toBe(1)
  })
  it('CC au début et à la fin', () => {
    expect(sans('{Ce soir|temps}, nous mangerons {dans la véranda|lieu}.')).toBe('Nous mangerons.')
  })
  it('toutes les phrases du jeu restent correctes sans CC (pas de virgule ni espace parasites)', () => {
    for (const p of PHRASES) {
      const t = phraseSansCC(p)
      expect(t, p.source).toMatch(/^[A-ZÀ-Ý]/)
      expect(t, p.source).toMatch(/[.!?]$/)
      expect(t, p.source).not.toMatch(/\s[.,!?]|,\s*[.!?]|\s{2,}|^,/)
      expect(t, p.source).not.toMatch(/[{}|]/)
    }
  })
})

describe('CC · données', () => {
  it('chaque phrase a au moins un CC, de catégorie connue', () => {
    const cats = new Set(CATEGORIES.map((c) => c.id))
    for (const p of PHRASES) {
      expect(p.ccs.length, p.source).toBeGreaterThan(0)
      for (const c of p.ccs) expect(cats.has(c.cat), p.source).toBe(true)
    }
  })
  it('chaque catégorie a au moins 6 phrases à un seul CC', () => {
    for (const c of CATEGORIES) {
      const n = PHRASES.filter((p) => p.ccs.length === 1 && p.ccs[0].cat === c.id).length
      expect(n, c.id).toBeGreaterThanOrEqual(6)
    }
  })
  it('les exercices ont 3 pièges et des CC de catégories connues', () => {
    const cats = new Set(CATEGORIES.map((c) => c.id))
    for (const it of ITEMS_COMPLETE) {
      expect(it.phrase.split('___').length, it.phrase).toBe(2)
      expect(it.pieges.length, it.phrase).toBeGreaterThanOrEqual(3)
      expect(it.ccs.length, it.phrase).toBeGreaterThanOrEqual(3)
      for (const c of it.ccs) expect(cats.has(c.cat), it.phrase).toBe(true)
      // une seule réponse par catégorie (sinon deux bonnes réponses possibles)
      const vus = it.ccs.map((c) => c.cat)
      expect(new Set(vus).size, it.phrase).toBe(vus.length)
    }
  })
  it('les phrases de l’atelier se composent bien', () => {
    for (const a of PHRASES_ATELIER) {
      const base = texteAtelier(composerAtelier(a, []))
      expect(base, a.id).toMatch(/^[A-ZÀ-Ý].*\.$/)
      for (const cc of a.ccs) for (const gap of cc.places) {
        const t = texteAtelier(composerAtelier(a, [{ i: cc.i, gap }]))
        expect(t, `${a.id} ${cc.texte} ${gap}`).not.toMatch(/\s,|,,|\s\.|\s{2,}/)
      }
    }
  })
})

describe('CC · retrouver les mots', () => {
  it('découpe en mots cliquables, la ponctuation reste à part', () => {
    const p = parserPhrase('Je dors {dans le canapé|lieu}.')
    const tok = tokeniser(p)
    const mots = tok.filter((t) => t.k === 'mot')
    expect(mots.map((m) => m.t)).toEqual(['Je', 'dors', 'dans', 'le', 'canapé'])
    expect(tok.at(-1)).toEqual({ k: 'ponct', t: '.' })
    const sets = motsParCC(tok, 1)
    expect(sets[0].size).toBe(3)
    expect(memeEnsemble(sets[0], new Set([2, 3, 4]))).toBe(true)
    expect(memeEnsemble(sets[0], new Set([2, 3]))).toBe(false)
  })
  it('la virgule après un CC en début de phrase n’est pas dans le CC', () => {
    const tok = tokeniser(parserPhrase('{Hier soir|temps}, un cri.'))
    expect(tok.filter((t) => t.cc === 0 && t.k === 'mot').map((t) => t.t)).toEqual(['Hier', 'soir'])
  })
})

describe('CC · manches et questions', () => {
  it('tirerManche respecte les catégories choisies', () => {
    const cats = ['lieu', 'temps']
    const m = tirerManche(PHRASES, cats, 8)
    expect(m.length).toBe(8)
    for (const p of m) for (const c of p.ccs) expect(cats).toContain(c.cat)
  })
  it('chaque question a exactement une bonne réponse', () => {
    for (const cats of [['lieu', 'temps', 'maniere'], CATEGORIES.map((c) => c.id)]) {
      for (let k = 0; k < 20; k++) {
        for (const q of tirerQuestions(ITEMS_COMPLETE, cats, 10)) {
          expect(q.choix.filter((c) => c.bon).length).toBe(1)
          expect(q.choix.length).toBeGreaterThanOrEqual(3)
          expect(new Set(q.choix.map((c) => c.texte)).size).toBe(q.choix.length)
          const bon = q.choix.find((c) => c.bon)
          expect(cats).toContain(bon.cat)
          if (q.mode === 'cat') {
            expect(bon.cat).toBe(q.cible)
            for (const c of q.choix) if (c.cat && !c.bon) expect(c.cat).not.toBe(q.cible)
          }
        }
      }
    }
  })
  it('fabriquerQuestion renvoie null si aucune catégorie ne convient', () => {
    const it = preparerItem({ phrase: 'Il dort ___.', cc: [['ici', 'lieu']], pieges: ['a', 'b', 'c'] })
    expect(fabriquerQuestion(it, ['temps'], 'cc')).toBeNull()
  })
})

describe('CC · atelier', () => {
  const a = PHRASES_ATELIER[0]
  it('place un CC au début, au milieu, à la fin', () => {
    expect(texteAtelier(composerAtelier(a, [{ i: 0, gap: 0 }]))).toBe('Dans le canapé, le chat dort.')
    expect(texteAtelier(composerAtelier(a, [{ i: 0, gap: 2 }]))).toBe('Le chat, dans le canapé, dort.')
    expect(texteAtelier(composerAtelier(a, [{ i: 0, gap: 3 }]))).toBe('Le chat dort dans le canapé.')
  })
  it('deux CC au début : une virgule après chacun', () => {
    expect(texteAtelier(composerAtelier(a, [{ i: 1, gap: 0 }, { i: 0, gap: 0 }]))).toBe('Toute la journée, dans le canapé, le chat dort.')
  })
  it('sans CC : la phrase de base', () => {
    expect(texteAtelier(composerAtelier(a, []))).toBe('Le chat dort.')
  })
})
