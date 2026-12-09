import { describe, expect, it } from 'vitest'
import { QUESTIONS_PAR_DEFAUT, noteSur100, niveauDeClasse } from '../questionnaire.js'
import { enrichir, indices, spearman, correlationsAvecStress, hypotheses, repartition } from '../analyse.js'
import { construireFeuilles, fabriquerXlsx, versCsv } from '../exportExcel.js'
import { unzipSync, strFromU8 } from 'fflate'

const Q = QUESTIONS_PAR_DEFAUT

// Fabrique un élève : tout au même niveau (1-5 pour échelles, 0-10 pour le curseur)
function eleve(id, { stress = 3, prepa = 3, parents = 3, classe = 'P5A' } = {}) {
  const reponses = {}
  for (const q of Q) {
    if (q.type === 'echelle') {
      const n = q.bloc === 'preparation' ? prepa : q.bloc === 'pression_parents' ? parents : ['ressenti', 'corps', 'peurs'].includes(q.bloc) ? stress : 3
      reponses[q.id] = n
    } else if (q.type === 'curseur') reponses[q.id] = (stress - 1) * 2.5
    else if (q.type === 'choix' && q.ordonne) reponses[q.id] = q.options[Math.round(((prepa - 1) / 4) * (q.options.length - 1))]
  }
  return { id, nom: id, prenom: 'X', classe, reponses, questionnaire: Q, date: '2026-12-09T10:00:00Z', passation: 'Déc 2026' }
}

describe('notes', () => {
  it('convertit en 0-100', () => {
    const e = Q.find((q) => q.id === 'ventre')
    expect(noteSur100(e, 1)).toBe(0)
    expect(noteSur100(e, 3)).toBe(50)
    expect(noteSur100(e, 5)).toBe(100)
    expect(noteSur100(Q.find((q) => q.id === 'stress_global'), 10)).toBe(100)
    expect(noteSur100(Q.find((q) => q.id === 'etude_quand'), 'La veille')).toBe(50)
    expect(noteSur100(e, undefined)).toBeNull()
  })
  it('déduit le niveau de la classe', () => {
    expect(niveauDeClasse('P6B')).toBe('P6')
    expect(niveauDeClasse('5e A')).toBe('P5')
    expect(niveauDeClasse('xyz')).toBe('')
  })
})

describe('indices et profils', () => {
  it('calcule stress et pression composés', () => {
    const i = indices(eleve('a', { stress: 5, parents: 1 }), Q)
    expect(i.stress).toBe(100)
    expect(i.pression_parents).toBe(0)
    expect(i.pression).toBeGreaterThan(0)
  })
  it('ignore la question « besoin » dans la préparation', () => {
    const a = eleve('a', { prepa: 5 })
    a.reponses.besoin = 1
    expect(indices(a, Q).preparation).toBe(100)
  })
  it('classe les profils', () => {
    const l = enrichir([eleve('a', { stress: 5, prepa: 1 }), eleve('b', { stress: 1, prepa: 5 }), eleve('c', { stress: 5, prepa: 5 }), eleve('d', { stress: 1, prepa: 1 })], Q)
    expect(l.map((x) => x.profil)).toEqual(['stresse_peu_prepare', 'serein_prepare', 'stresse_prepare', 'serein_sans_effort'])
  })
  it('indice vide si trop peu de réponses', () => {
    const a = eleve('a')
    a.reponses = {}
    expect(indices(a, Q).stress).toBeNull()
  })
})

describe('corrélations', () => {
  const lignes = enrichir(Array.from({ length: 40 }, (_, k) => eleve(`e${k}`, { stress: (k % 5) + 1, parents: (k % 5) + 1, prepa: ((k * 3) % 5) + 1 })), Q)
  it('spearman parfait et inverse', () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    expect(spearman(x, x).rho).toBeCloseTo(1)
    expect(spearman(x, [...x].reverse()).rho).toBeCloseTo(-1)
  })
  it('refuse sous le minimum de données', () => {
    expect(spearman([1, 2, 3], [1, 2, 3])).toBeNull()
  })
  it('trouve que la pression des parents va avec le stress', () => {
    const c = correlationsAvecStress(lignes, Q)
    const parents = c.find((x) => x.variable.cle === 'indice:pression_parents')
    expect(parents.res.rho).toBeGreaterThan(0.9)
    expect(c.every((x) => !['ressenti', 'corps', 'peurs'].includes(x.variable.bloc))).toBe(true)
    expect(hypotheses(c).some((h) => /pression/i.test(h.texte))).toBe(true)
  })
  it('répartition des réponses', () => {
    const r = repartition(lignes, Q.find((q) => q.id === 'ventre'))
    expect(r.total).toBe(40)
    expect(r.parts.reduce((s, p) => s + p.n, 0)).toBe(40)
  })
})

describe('export', () => {
  const lignes = enrichir([eleve('a'), eleve('b', { stress: 5 })], Q)
  it('construit les 6 feuilles et un xlsx lisible', () => {
    const f = construireFeuilles(lignes, Q)
    expect(f.map((x) => x.nom)).toEqual(['Réponses', 'Réponses (long)', 'Indices', 'Questions', 'Résumé', 'Corrélations'])
    expect(f[0].lignes).toHaveLength(3)
    const zip = unzipSync(fabriquerXlsx(f))
    expect(Object.keys(zip)).toContain('xl/worksheets/sheet6.xml')
    expect(strFromU8(zip['xl/workbook.xml'])).toContain('Réponses (long)')
  })
  it('anonymise', () => {
    const f = construireFeuilles(lignes, Q, { anonymiser: true })
    expect(f[0].lignes[0]).not.toContain('Nom')
    expect(JSON.stringify(f[0].lignes)).not.toMatch(/"X"/)
  })
  it('garde les réponses à des questions supprimées', () => {
    const l = enrichir([eleve('a')], Q.filter((q) => q.id !== 'ventre'))
    const f = construireFeuilles(l, Q.filter((q) => q.id !== 'ventre'))
    expect(f[0].lignes[0]).toContain('ventre')
  })
  it('csv avec séparateur point-virgule', () => {
    expect(versCsv([['a', 'b;c']])).toContain('a;"b;c"')
  })
})
