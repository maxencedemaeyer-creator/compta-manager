import { describe, expect, it } from 'vitest'
import { BLOCS, COMPOSITES, FORME_COURTE, QUESTIONS_PAR_DEFAUT, avecScience, lireConfig, noteSur100, niveauDeClasse } from '../questionnaire.js'
import { REFERENCES } from '../references.js'
import { alphaCronbach, enrichir, fiabilites, indices, qualiteDe, spearman, correlationsAvecStress, hypotheses, repartition } from '../analyse.js'
import { construireFeuilles, fabriquerXlsx, versCsv } from '../exportExcel.js'
import { unzipSync, strFromU8 } from 'fflate'

const Q = QUESTIONS_PAR_DEFAUT

// Fabrique un élève : tout au même niveau (1-5 pour échelles, 0-10 pour le curseur)
function eleve(id, { stress = 3, prepa = 3, parents = 3, classe = 'P5A' } = {}) {
  const reponses = {}
  for (const q of Q) {
    if (q.controle !== undefined) reponses[q.id] = q.controle
    else if (q.type === 'echelle') {
      const n = q.bloc === 'preparation' ? prepa : q.bloc === 'pression_parents' ? parents : COMPOSITES.stress.blocs.includes(q.bloc) ? stress : 3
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
    expect(c.every((x) => !COMPOSITES.stress.blocs.includes(x.variable.bloc))).toBe(true)
    expect(c.some((x) => x.variable.cle === 'q:attention')).toBe(false)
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
  it('construit les 8 feuilles et un xlsx lisible', () => {
    const f = construireFeuilles(lignes, Q)
    expect(f.map((x) => x.nom)).toEqual(['Réponses', 'Réponses (long)', 'Indices', 'Questions', 'Construits', 'Résumé', 'Corrélations', 'Références'])
    expect(f[0].lignes).toHaveLength(3)
    const dico = f[3].lignes
    expect(dico[0]).toContain('Formulation scientifique')
    const ventre = dico.find((r) => r[0] === 'ventre')
    expect(ventre[dico[0].indexOf('Formulation scientifique')]).toMatch(/abdominales/)
    expect(f[7].lignes.length).toBeGreaterThan(20)
    const zip = unzipSync(fabriquerXlsx(f))
    expect(Object.keys(zip)).toContain('xl/worksheets/sheet8.xml')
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

describe('questionnaire scientifique', () => {
  it('chaque question a une formulation scientifique et des références connues', () => {
    for (const q of Q) {
      expect(q.sci?.construit, q.id).toBeTruthy()
      expect(q.sci?.formulation, q.id).toBeTruthy()
      for (const r of q.sci.refs) expect(REFERENCES[r], `${q.id} → ${r}`).toBeTruthy()
    }
    for (const [k, b] of Object.entries(BLOCS)) for (const r of b.sci.refs) expect(REFERENCES[r], `${k} → ${r}`).toBeTruthy()
  })
  it('par défaut : seules les 43 questions de la forme courte sont affichées', () => {
    expect(Q.filter((q) => q.actif).length).toBe(FORME_COURTE.size)
    expect(Q.filter((q) => q.actif).every((q) => FORME_COURTE.has(q.id))).toBe(true)
  })
  it('une question masquée ne compte pas dans l’indice', () => {
    const e = eleve('a', { stress: 5 })
    delete e.reponses.coeur // masquée par défaut
    expect(indices(e, Q).corps).toBe(100)
  })
  it('identifiants uniques, forme courte valide', () => {
    expect(new Set(Q.map((q) => q.id)).size).toBe(Q.length)
    for (const id of FORME_COURTE) expect(Q.some((q) => q.id === id), id).toBe(true)
  })
  it('complète une ancienne question (v1) sans casser une formulation existante', () => {
    expect(avecScience({ id: 'tete', bloc: 'corps', type: 'echelle', texte: 'x' }).sci.construit).toMatch(/céphalées/i)
    expect(avecScience({ id: 'ventre', texte: 'x', sci: { construit: 'Mon construit' } }).sci.construit).toBe('Mon construit')
    const c = lireConfig({ questions: [{ id: 'ventre', bloc: 'corps', type: 'echelle', texte: 'x' }] })
    expect(c.version).toBe(1)
    expect(c.questions[0].sci.formulation).toBeTruthy()
    expect(lireConfig(null).version).toBe(2)
  })
})

describe('fiabilité et qualité', () => {
  it('α de Cronbach élevé pour des items cohérents', () => {
    const lignes = Array.from({ length: 30 }, (_, k) => eleve(`e${k}`, { stress: (k % 5) + 1 }))
    const a = alphaCronbach(lignes, Q, COMPOSITES.stress.blocs)
    expect(a.k).toBeGreaterThan(5)
    expect(a.alpha).toBeGreaterThan(0.95)
    expect(fiabilites(lignes, Q).find((f) => f.cle === 'corps').alpha).toBeGreaterThan(0.9)
  })
  it('α non calculable avec trop peu d’élèves', () => {
    expect(alphaCronbach([eleve('a')], Q, ['corps']).alpha).toBeNull()
  })
  it('repère le contrôle d’attention raté et les réponses identiques', () => {
    const ok = qualiteDe(eleve('a', { stress: 2 }), Q)
    expect(ok.attention).toBe(true)
    const e = eleve('b')
    e.reponses.attention = 1
    const q = qualiteDe(e, Q)
    expect(q.attention).toBe(false)
    expect(q.lignesDroites).toBe(true)
    expect(q.douteuse).toBe(true)
  })
})

describe('comparaison de groupes', () => {
  it('khi² et Kruskal-Wallis donnent les valeurs de référence', async () => {
    const { pKhiDeux, kruskalWallis } = await import('../analyse.js')
    expect(pKhiDeux(3.841, 1)).toBeCloseTo(0.05, 3)
    expect(pKhiDeux(5.991, 2)).toBeCloseTo(0.05, 3)
    const kw = kruskalWallis([[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15]])
    expect(kw.H).toBeCloseTo(12.5, 6)
    expect(kw.p).toBeCloseTo(Math.exp(-6.25), 6)
    expect(kw.effet).toBe('grand')
    expect(kruskalWallis([[1, 2], [3]])).toBeNull()
  })
  it('la question fratrie existe, compare la pression des parents', async () => {
    const { indiceParChoix } = await import('../analyse.js')
    const q = Q.find((x) => x.id === 'fratrie')
    expect(q.actif).toBe(true)
    const l = enrichir(['L’aîné·e (le ou la plus grand·e)', 'Le ou la plus jeune'].flatMap((f, i) => Array.from({ length: 6 }, (_, k) => {
      const e = eleve(`${i}-${k}`, { parents: i === 0 ? 5 : 1 }); e.reponses.fratrie = f; return e
    })), Q)
    const g = indiceParChoix(l, q, 'pression_parents')
    expect(g[0].moyenne).toBeGreaterThan(g[1].moyenne)
  })
})
