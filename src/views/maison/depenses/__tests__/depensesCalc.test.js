import { describe, it, expect } from 'vitest'
import {
  apercuEcheances, prochaineEcheance, anneesFutures, depensesPrevues, beneficiairesConnus, categoriesDe, restantAPayer, ajouterMois, avecTarif, changements, coutMensuelActuel, depenses, grouper, prixA, surcout, total, variationTotale, changementsRecents, totalAnnee, situationAnnee, prixPourAnnee, infoDates, prixAffiche, effetTarif,
} from '../depensesCalc.js'

const verisure = {
  id: 'v', mode: 'fixe', frequence: 'mensuel', debut: '2023-01-15', categorie: 'abonnements',
  tarifs: [{ id: 'a', depuis: '2023-01-15', montant: 30 }, { id: 'b', depuis: '2025-03-01', montant: 36 }],
}

describe('dates', () => {
  it('garde le jour, ramène en fin de mois', () => {
    expect(ajouterMois('2024-01-31', 1, 31)).toBe('2024-02-29')
    expect(ajouterMois('2024-01-31', 2, 31)).toBe('2024-03-31')
    expect(ajouterMois('2024-11-15', 3)).toBe('2025-02-15')
  })
})

describe('poste fixe', () => {
  it('prix en vigueur à chaque date', () => {
    expect(prixA(verisure, '2023-06-01')).toBe(30)
    expect(prixA(verisure, '2025-02-28')).toBe(30)
    expect(prixA(verisure, '2025-03-01')).toBe(36)
  })

  it('une augmentation ne touche pas les années passées', () => {
    const avant = grouper(depenses(verisure, '2026-06-30'))
    const apres = grouper(depenses({ ...verisure, tarifs: avecTarif(verisure, { depuis: '2026-05-01', montant: 40 }) }, '2026-06-30'))
    expect(avant['2023']).toBe(360)
    expect(avant['2024']).toBe(360)
    expect(apres['2023']).toBe(360)
    expect(apres['2024']).toBe(360)
    expect(apres['2025']).toBe(avant['2025'])
    expect(apres['2026']).toBeGreaterThan(avant['2026'])
  })

  it('compte les échéances échues seulement', () => {
    const d = depenses(verisure, '2023-03-14')
    expect(d.map((x) => x.date)).toEqual(['2023-01-15', '2023-02-15'])
  })

  it('un poste arrêté ne coûte plus rien', () => {
    const fini = { ...verisure, fin: '2023-12-31' }
    expect(total(depenses(fini, '2026-01-01'))).toBe(360)
    expect(coutMensuelActuel(fini, '2026-01-01')).toBe(0)
  })

  it('fréquence annuelle : coût mensuel = montant / 12', () => {
    const assur = { mode: 'fixe', frequence: 'annuel', debut: '2024-02-10', tarifs: [{ id: 'x', depuis: '2024-02-10', montant: 600 }] }
    expect(coutMensuelActuel(assur, '2026-01-01')).toBe(50)
    expect(depenses(assur, '2026-03-01')).toHaveLength(3)
  })

  it('changements, variation et surcoût', () => {
    expect(changements(verisure)[0]).toMatchObject({ avant: 30, apres: 36, pct: 20 })
    expect(variationTotale(verisure, '2026-01-01')).toBeCloseTo(20)
    // mars 2025 → déc. 2025 = 10 échéances (le 15) à +6 €, + janvier 2026 (15) = 11 si date = 2026-01-20
    expect(surcout(verisure, '2026-01-20')).toBe(6 * 11)
  })

  it('hausses récentes', () => {
    expect(changementsRecents([verisure], 12, '2025-12-01')).toHaveLength(1)
    expect(changementsRecents([verisure], 12, '2026-06-01')).toHaveLength(0)
  })

  it('ponctuel : une seule dépense', () => {
    const p = { mode: 'fixe', frequence: 'ponctuel', debut: '2024-05-05', tarifs: [{ id: 'x', depuis: '2024-05-05', montant: 99 }] }
    expect(depenses(p, '2030-01-01')).toHaveLength(1)
  })
})

describe('poste variable', () => {
  const elec = {
    mode: 'variable', releves: [
      { id: '1', date: '2025-09-30', montant: 100 },
      { id: '2', date: '2025-10-31', montant: 140 },
      { id: '3', date: '2027-01-01', montant: 999 },
    ],
  }
  it('compte les factures échues, pas celles datées plus tard', () => {
    expect(total(depenses(elec, '2025-12-01'))).toBe(240)
  })
  it('moyenne mensuelle sur la période suivie', () => {
    expect(coutMensuelActuel(elec, '2025-11-15')).toBeCloseTo(240 / 2)
  })
})

describe('catégories, bénéficiaires, crédits', () => {
  it('catégories multiples : la première est la principale, anciens postes compatibles', () => {
    expect(categoriesDe({ categories: ['logement', 'taxes'] })).toEqual(['logement', 'taxes'])
    expect(categoriesDe({ categorie: 'energie' })).toEqual(['energie'])
    expect(categoriesDe({})).toEqual(['autre'])
  })
  it('mémoire des bénéficiaires', () => {
    const l = beneficiairesConnus([{ beneficiaire: 'Belfius' }, { beneficiaire: ' Proximus ' }, { beneficiaire: 'Belfius' }, {}])
    expect(l).toEqual(['Belfius', 'Proximus'])
  })
  it('crédit : reste à payer jusqu\'à la fin', () => {
    const credit = { mode: 'fixe', frequence: 'mensuel', debut: '2026-01-05', fin: '2026-12-05', tarifs: [{ id: 'x', depuis: '2026-01-05', montant: 200 }] }
    expect(restantAPayer(credit, '2026-06-10')).toEqual({ montant: 1200, nombre: 6 })
    expect(total(depenses(credit, '2030-01-01'))).toBe(2400)
    expect(restantAPayer({ ...credit, fin: '2026-03-01' }, '2026-06-10').nombre).toBe(0)
  })
})

describe('prévisions', () => {
  it('poste fixe : année complète au tarif actuel, hausse future comprise', () => {
    const v = { ...verisure, tarifs: avecTarif(verisure, { depuis: '2027-07-01', montant: 40 }) }
    const l = depensesPrevues(v, 2027, '2026-12-06')
    expect(l).toHaveLength(12)
    expect(total(l)).toBe(36 * 6 + 40 * 6)
  })
  it('crédit : rien après la fin', () => {
    const credit = { mode: 'fixe', frequence: 'mensuel', debut: '2026-01-05', fin: '2027-03-05', tarifs: [{ id: 'x', depuis: '2026-01-05', montant: 200 }] }
    expect(total(depensesPrevues(credit, 2027, '2026-12-06'))).toBe(600)
    expect(depensesPrevues(credit, 2028, '2026-12-06')).toHaveLength(0)
    expect(anneesFutures([credit], '2026-12-06')).toEqual([2027])
    expect(anneesFutures([{ ...credit, fin: '2029-01-01' }], '2026-12-06')).toEqual([2027, 2028, 2029])
  })
  it('poste variable : factures notées + coût mensuel reconduit sur les mois à venir', () => {
    const elec = { mode: 'variable', releves: [{ id: '1', date: '2026-10-28', montant: 100 }, { id: '2', date: '2026-11-28', montant: 140 }] }
    const l = depensesPrevues(elec, 2026, '2026-11-30')
    expect(l.filter((d) => d.prevu)).toHaveLength(1) // décembre
    expect(total(depensesPrevues(elec, 2027, '2026-11-30'))).toBe(12 * 120)
  })
})

describe('cohérence des affichages', () => {
  it('facture variable datée plus tard : « à venir », sans doublon de prévision, pas dans le payé', () => {
    const elec = { mode: 'variable', releves: [{ id: '1', date: '2026-11-28', montant: 100 }, { id: '2', date: '2026-12-20', montant: 130 }] }
    const l = depensesPrevues(elec, 2026, '2026-12-06')
    expect(total(l)).toBe(230)
    expect(l.filter((d) => d.prevu).map((d) => d.date)).toEqual(['2026-12-20'])
    expect(total(depenses(elec, '2026-12-06'))).toBe(100)
  })
  it('poste pas encore commencé : ne compte pas dans le coût mensuel actuel', () => {
    const futur = { mode: 'fixe', frequence: 'mensuel', debut: '2027-02-01', tarifs: [{ id: 'x', depuis: '2027-02-01', montant: 80 }] }
    expect(coutMensuelActuel(futur, '2026-12-06')).toBe(0)
    expect(coutMensuelActuel(futur, '2027-02-02')).toBe(80)
    expect(prochaineEcheance(futur, '2026-12-06').date).toBe('2027-02-01')
  })
  it('aperçu des échéances (crédit)', () => {
    const a = apercuEcheances({ frequence: 'mensuel', debut: '2024-09-05', fin: '2028-08-05', montant: 100 })
    expect(a).toMatchObject({ nombre: 48, premiere: '2024-09-05', derniere: '2028-08-05', total: 4800 })
    expect(apercuEcheances({ frequence: 'mensuel', debut: '2024-09-05', fin: '', montant: 100 }).nombre).toBeNull()
  })
  it('échéances fixes à venir de l\'année en cours marquées « prévu », échues non marquées', () => {
    const l = depensesPrevues(verisure, 2026, '2026-06-20')
    expect(l).toHaveLength(12)
    expect(l.filter((d) => d.prevu)).toHaveLength(6)
  })
  it('somme des mois = total de l\'année pour tout poste', () => {
    for (const p of [verisure, { mode: 'fixe', frequence: 'trimestriel', debut: '2025-01-31', tarifs: [{ id: 'x', depuis: '2025-01-31', montant: 90 }] }]) {
      const l = depensesPrevues(p, 2026, '2026-06-20')
      const parMois = grouper(l, true)
      expect(Math.round(Object.values(parMois).reduce((s, v) => s + v, 0) * 100) / 100).toBe(total(l))
    }
  })
})

describe('totalAnnee / montant lissé', () => {
  it('= année entière (payé + à venir), le lissé = total ÷ 12', () => {
    const poste = { id: 'l', nom: 'Loyer', mode: 'fixe', frequence: 'mensuel', debut: '2025-01-01', tarifs: [{ id: 'a', depuis: '2025-01-01', montant: 100 }, { id: 'b', depuis: '2026-07-01', montant: 160 }] }
    // aujourd'hui = 15 mars 2026 : 6 mois à 100 + 6 mois à 160 = 1560 sur l'année entière
    expect(totalAnnee(poste, 2026, '2026-03-15')).toBe(1560)
    expect(totalAnnee(poste, 2026, '2026-03-15') / 12).toBe(130)
    // même valeur quelle que soit la date d'aujourd'hui dans l'année
    expect(totalAnnee(poste, 2026, '2026-11-20')).toBe(1560)
  })
})

describe('liste par année (situationAnnee, prixPourAnnee)', () => {
  const telecomFin2026 = { id: 't', mode: 'fixe', frequence: 'mensuel', debut: '2024-02-10', fin: '2026-12-10', tarifs: [{ id: 'a', depuis: '2024-02-10', montant: 40 }] }
  const nouveau2027 = { id: 'n', mode: 'fixe', frequence: 'mensuel', debut: '2027-01-05', tarifs: [{ id: 'a', depuis: '2027-01-05', montant: 25 }] }
  const auj = '2026-12-16'

  it('un poste qui s’arrête en 2026 ne compte pas en 2027', () => {
    expect(situationAnnee(telecomFin2026, 2026)).toBe('annee')
    expect(situationAnnee(telecomFin2026, 2027)).toBe('termine')
    expect(totalAnnee(telecomFin2026, 2027, auj)).toBe(0)
  })

  it('un poste qui commence en 2027 compte en 2027, pas en 2026', () => {
    expect(situationAnnee(nouveau2027, 2026)).toBe('futur')
    expect(situationAnnee(nouveau2027, 2027)).toBe('annee')
    expect(totalAnnee(nouveau2027, 2027, auj)).toBe(300)
    expect(totalAnnee(nouveau2027, 2026, auj)).toBe(0)
  })

  it('variable : début = première facture si pas de date de début', () => {
    expect(situationAnnee({ mode: 'variable', releves: [{ date: '2028-02-01', montant: 10 }] }, 2027)).toBe('futur')
    expect(situationAnnee({ mode: 'variable', releves: [] }, 2027)).toBe('annee')
  })

  it('prix affiché = celui de l’année vue', () => {
    const hausse = { ...verisure, tarifs: [...verisure.tarifs, { id: 'c', depuis: '2027-04-01', montant: 40 }] }
    expect(prixPourAnnee(hausse, 2026, auj)).toBe(36)
    expect(prixPourAnnee(hausse, 2027, auj)).toBe(40)
    expect(prixPourAnnee(hausse, 2024, auj)).toBe(30)
  })

  it('dates dites par rapport à aujourd’hui', () => {
    expect(infoDates(telecomFin2026, auj)).toBe(' · arrêté en 12/2026')
    expect(infoDates(nouveau2027, auj)).toBe(' · dès le 5 janvier 2027')
  })
})

describe('prix affichés et changement de montant (primes)', () => {
  const auj = '2026-12-16'
  // prime annuelle versée le 1er décembre ; montant corrigé « aujourd'hui » (16/12)
  const prime = { id: 'p', mode: 'fixe', frequence: 'annuel', debut: '2025-12-01', tarifs: [{ id: 'a', depuis: '2025-12-01', montant: 1000 }, { id: 'b', depuis: auj, montant: 1200 }] }

  it('un montant daté après le versement ne touche pas ce versement', () => {
    expect(totalAnnee(prime, 2026, auj)).toBe(1000)
    expect(totalAnnee(prime, 2027, auj)).toBe(1200)
  })

  it('le formulaire signale le versement qui garde l’ancien montant', () => {
    const e = effetTarif(prime, auj)
    expect(e.avant.date).toBe('2026-12-01')
    expect(e.premier.date).toBe('2027-12-01')
    // « appliquer aussi à ce versement » = dater le montant du versement
    const corrigee = { ...prime, tarifs: [prime.tarifs[0], { id: 'b', depuis: '2026-12-01', montant: 1200 }] }
    expect(totalAnnee(corrigee, 2026, auj)).toBe(1200)
  })

  it('prix affiché ramené à la vie du poste', () => {
    const unique = { mode: 'fixe', frequence: 'ponctuel', debut: '2026-03-01', tarifs: [{ id: 'a', depuis: '2026-03-01', montant: 500 }, { id: 'b', depuis: '2026-12-16', montant: 700 }] }
    expect(prixAffiche(unique, auj)).toBe(500) // le seul versement, celui qui est compté
    const termine = { mode: 'fixe', frequence: 'mensuel', debut: '2024-01-01', fin: '2025-06-01', tarifs: [{ id: 'a', depuis: '2024-01-01', montant: 20 }, { id: 'b', depuis: '2026-01-01', montant: 25 }] }
    expect(prixAffiche(termine, auj)).toBe(20)
    expect(prixAffiche(prime, auj)).toBe(1200)
  })
})
