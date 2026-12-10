import { describe, it, expect } from 'vitest'
import { PERSONNES, estPonctuel, estUnique, personne, recettesPercues, toutesRecettes } from '../revenusCalc.js'
import { avecTarif, coutMensuelActuel, grouper, total } from '../../depenses/depensesCalc.js'

const salaire = {
  id: 's', mode: 'fixe', quiGagne: 'maxence', frequence: 'mensuel', debut: '2025-01-28',
  tarifs: [{ id: 'a', depuis: '2025-01-28', montant: 2400 }, { id: 'b', depuis: '2026-03-01', montant: 2500 }],
}

describe('revenus', () => {
  it('qui gagne : deux personnes + repli', () => {
    expect(personne('julie').nom).toBe('Julie')
    expect(personne('x').nom).toBe('x')
    expect(personne('').nom).toBe('Non précisé')
  })
  it('une augmentation ne change pas les années passées', () => {
    const avant = grouper(recettesPercues([salaire], '2026-12-06'))
    const apres = grouper(recettesPercues([{ ...salaire, tarifs: avecTarif(salaire, { depuis: '2026-09-01', montant: 2700 }) }], '2026-12-06'))
    expect(avant['2025']).toBe(2400 * 12 - 2400 + 2400) // janv. à déc. 2025 = 12 versements
    expect(apres['2025']).toBe(avant['2025'])
  })
  it('année entière = perçu + à venir, marqué « prévu »', () => {
    const l = toutesRecettes([salaire], 2026, '2026-06-30')
    expect(l).toHaveLength(12)
    expect(l.filter((d) => d.prevu)).toHaveLength(6)
    expect(l.every((d) => d.personne === 'maxence')).toBe(true)
    expect(total(l)).toBe(2400 * 2 + 2500 * 10)
  })
  it('revenu mensuel actuel, versement le dernier du mois inclus', () => {
    expect(coutMensuelActuel(salaire, '2026-12-06')).toBe(2500)
    expect(coutMensuelActuel({ ...salaire, fin: '2026-06-28' }, '2026-12-06')).toBe(0)
  })
})

describe('rentrées ponctuelles et couple', () => {
  const prime = { id: 'p', mode: 'fixe', quiGagne: 'couple', frequence: 'ponctuel', debut: '2026-12-20', tarifs: [{ id: 'a', depuis: '2026-12-20', montant: 1000 }] }
  const cadeau = { id: 'c', mode: 'fixe', quiGagne: 'julie', frequence: 'ponctuel', debut: '2026-03-10', tarifs: [{ id: 'a', depuis: '2026-03-10', montant: 250 }] }
  it('3 attributions : Maxence, Julie, Couple', () => {
    expect(PERSONNES.map((p) => p.id)).toEqual(['maxence', 'julie', 'couple'])
    expect(estPonctuel(prime)).toBe(true)
    expect(estPonctuel(salaire)).toBe(false)
  })
  it('une prime future est « à venir », une prime passée est perçue ; une seule fois', () => {
    const l = toutesRecettes([prime, cadeau], 2026, '2026-12-06')
    expect(l).toHaveLength(2)
    expect(l.find((d) => d.revenu === 'p').prevu).toBe(true)
    expect(l.find((d) => d.revenu === 'c').prevu).toBeUndefined()
    expect(toutesRecettes([prime], 2027, '2026-12-06')).toHaveLength(0)
  })
  it('revenu du couple = tout additionné (Maxence + Julie + Couple)', () => {
    const l = toutesRecettes([salaire, prime, cadeau], 2026, '2026-12-06')
    expect(total(l)).toBe(2400 * 2 + 2500 * 10 + 1000 + 250)
    expect(coutMensuelActuel(prime, '2026-12-06')).toBe(0) // un ponctuel ne fait pas partie du revenu mensuel régulier
  })

  it('primes et divers : uniques ou récurrentes, compatibles avec les anciens revenus', () => {
    const ancienne = { frequence: 'ponctuel', debut: '2026-05-10' } // sans champ prime
    const pecule = { id: 'p', mode: 'fixe', prime: true, frequence: 'annuel', debut: '2025-06-15', fin: '', tarifs: [{ id: 'a', depuis: '2025-06-15', montant: 1800 }] }
    expect(estPonctuel(ancienne)).toBe(true)
    expect(estUnique(ancienne)).toBe(true)
    expect(estPonctuel(pecule)).toBe(true)
    expect(estUnique(pecule)).toBe(false)
    expect(estPonctuel(salaire)).toBe(false)
    expect(estPonctuel({ ...salaire, prime: false })).toBe(false)
    // une prime annuelle tombe une fois par an, y compris dans les prévisions
    expect(toutesRecettes([pecule], 2027, '2026-12-10').map((d) => d.date)).toEqual(['2027-06-15'])
  })
})
