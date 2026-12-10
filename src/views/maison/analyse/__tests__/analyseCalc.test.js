import { describe, it, expect } from 'vitest'
import { analyseComplete, facteurPrix, tauxInflation, vieQuotidienne, bilanAnnee, inflationPerso, moisLourds, opportunites, prospective, serieMensuelle } from '../analyseCalc.js'

const AUJ = '2026-12-10'
const salaire = { id: 's', mode: 'fixe', quiGagne: 'maxence', frequence: 'mensuel', debut: '2024-01-25', tarifs: [{ id: 'a', depuis: '2024-01-25', montant: 3000 }] }
const salaireJ = { id: 'j', mode: 'fixe', quiGagne: 'julie', frequence: 'mensuel', debut: '2024-01-25', tarifs: [{ id: 'a', depuis: '2024-01-25', montant: 2000 }] }
const prime = { id: 'p', mode: 'fixe', quiGagne: 'couple', prime: true, frequence: 'annuel', debut: '2024-12-15', tarifs: [{ id: 'a', depuis: '2024-12-15', montant: 1200 }] }
const credit = { id: 'c', nom: 'Crédit', mode: 'fixe', categories: ['logement'], frequence: 'mensuel', debut: '2020-01-05', fin: '2027-06-05', tarifs: [{ id: 'a', depuis: '2020-01-05', montant: 1000 }] }
const assurance = {
  id: 'a', nom: 'Assurance auto', beneficiaire: 'AXA', mode: 'fixe', categories: ['assurances'], frequence: 'mensuel', debut: '2022-01-10',
  tarifs: [{ id: 't1', depuis: '2022-01-10', montant: 50 }, { id: 't2', depuis: '2026-03-10', montant: 60 }],
}
const habitation = { id: 'h', nom: 'Assurance habitation', beneficiaire: 'AXA', mode: 'fixe', categories: ['assurances'], frequence: 'annuel', debut: '2021-09-01', tarifs: [{ id: 't', depuis: '2021-09-01', montant: 480 }] }
const electricite = {
  id: 'e', nom: 'Électricité', mode: 'variable', categories: ['energie'], releves: [
    ...Array.from({ length: 12 }, (_, i) => ({ id: `x${i}`, date: `2025-${String(i + 1).padStart(2, '0')}-20`, montant: 100 })),
    ...Array.from({ length: 11 }, (_, i) => ({ id: `y${i}`, date: `2026-${String(i + 1).padStart(2, '0')}-20`, montant: 130 })),
  ],
}
const postes = [credit, assurance, habitation, electricite]
const revenus = [salaire, salaireJ, prime]

describe('analyse : bilan et série', () => {
  it('bilan de l’année entière : primes à part, reste à vivre sans les primes', () => {
    const b = bilanAnnee(postes, revenus, 2026, AUJ)
    expect(b.reguliers).toBe(60000)
    expect(b.primes).toBe(1200)
    expect(b.resteAVivre).toBeCloseTo(5000 - b.totalDep / 12)
    expect(b.tauxFactures).toBeCloseTo((b.totalDep / 61200) * 100)
    // vie quotidienne estimée comptée dans les dépenses totales et l'épargne
    expect(b.vie.mensuel).toBeGreaterThan(800)
    expect(b.epargne).toBeCloseTo(61200 - b.totalDep - b.vie.annuel)
    expect(b.tauxCharges).toBeCloseTo(((b.totalDep + b.vie.annuel) / 61200) * 100)
  })
  it('série de 24 mois, cumul à partir du mois en cours', () => {
    const s = serieMensuelle(postes, revenus, AUJ)
    expect(s).toHaveLength(24)
    expect(s.find((m) => m.courant).cle).toBe('2026-12')
    expect(s[0].cumul).toBeNull()
    expect(s.filter((m) => m.prevu)).toHaveLength(12)
  })
  it('mois lourds : l’échéance annuelle dépasse le lissé', () => {
    const b = bilanAnnee(postes, revenus, 2026, AUJ)
    const lourds = moisLourds([{ cle: '2027-09', dep: b.depMensuel * 2, prevu: true }, { cle: '2027-10', dep: b.depMensuel, prevu: true }], b.depMensuel)
    expect(lourds.map((m) => m.cle)).toEqual(['2027-09'])
  })
})

describe('analyse : inflation personnelle', () => {
  it('même panier, aujourd’hui vs il y a 12 mois', () => {
    const inf = inflationPerso(postes, AUJ)
    const auto = inf.lignes.find((l) => l.poste.id === 'a')
    expect(auto.pct).toBeCloseTo(20)
    const elec = inf.lignes.find((l) => l.poste.id === 'e')
    expect(elec.pct).toBeGreaterThan(10)
    // le crédit n'a pas bougé
    expect(inf.lignes.find((l) => l.poste.id === 'c').pct).toBe(0)
  })
})

describe('analyse : pistes', () => {
  const pistes = opportunites(postes, revenus, AUJ)
  const types = pistes.map((p) => p.type)
  it('repère hausse, dérive, fractionnement, contrat ancien, regroupement et fin de crédit', () => {
    expect(types).toContain('hausse')
    expect(types).toContain('derive')
    expect(types).toContain('fractionnement')
    expect(types).toContain('ancien') // habitation : tarif inchangé depuis 2021
    expect(types).toContain('groupe') // deux contrats AXA
    expect(types).toContain('liberation') // crédit fini en 2027
  })
  it('hausse chiffrée à l’année, pistes chiffrées en premier', () => {
    expect(pistes.find((p) => p.type === 'hausse').gainAnnuel).toBe(120)
    expect(pistes[0].gainAnnuel).toBeGreaterThan(0)
  })
})

describe('analyse : prospective et score', () => {
  it('la fin du crédit fait baisser les factures, l’inflation les fait monter', () => {
    const p0 = prospective(postes, revenus, AUJ, { scenario: 0, indexation: false, annees: 3 })
    expect(p0).toHaveLength(4)
    expect(p0[2].totalDep).toBeLessThan(p0[0].totalDep)
    expect(p0[1].fins.map((f) => f.nom)).toContain('Crédit')
    const p3 = prospective(postes, revenus, AUJ, { scenario: 3, indexation: false, annees: 3 })
    expect(p3[3].totalDep).toBeGreaterThan(p0[3].totalDep)
    expect(p3[3].cumul).toBeLessThan(p0[3].cumul)
  })
  it('score entre 0 et 100 avec un verdict', () => {
    const a = analyseComplete(postes, revenus, AUJ)
    expect(a.sante.score).toBeGreaterThanOrEqual(0)
    expect(a.sante.score).toBeLessThanOrEqual(100)
    expect(a.sante.parts.reduce((s, p) => s + p.max, 0)).toBe(100)
    expect(typeof a.sante.verdict).toBe('string')
  })
  it('sans aucune donnée : pas de plantage', () => {
    const a = analyseComplete([], [], AUJ)
    expect(a.bilan.tauxCharges).toBeNull()
    expect(a.pistes).toEqual([])
  })
})

describe('analyse : vie quotidienne et inflation belge', () => {
  it('prévisions du Bureau du Plan puis 2 %', () => {
    expect(tauxInflation(2026)).toBe(3.7)
    expect(tauxInflation(2027)).toBe(4)
    expect(tauxInflation(2030)).toBe(2)
    expect(tauxInflation(2030, 3)).toBe(3)
    expect(facteurPrix(2026, 2028)).toBeCloseTo(1.04 * 1.02)
  })
  it('montants indiqués fixes, estimations selon le niveau de vie, inflation après 2026', () => {
    const moyen = vieQuotidienne(2026)
    const sobre = vieQuotidienne(2026, { niveau: 'sobre' })
    expect(moyen.lignes.find((l) => l.id === 'courses').mensuel).toBe(600)
    expect(sobre.lignes.find((l) => l.id === 'courses').mensuel).toBe(600)
    expect(sobre.mensuel).toBeLessThan(moyen.mensuel)
    expect(vieQuotidienne(2027).mensuel).toBeCloseTo(moyen.mensuel * 1.04, 0)
  })
})
