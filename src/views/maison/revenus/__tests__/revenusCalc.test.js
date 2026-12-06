import { describe, it, expect } from 'vitest'
import { personne, recettesPercues, toutesRecettes } from '../revenusCalc.js'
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
