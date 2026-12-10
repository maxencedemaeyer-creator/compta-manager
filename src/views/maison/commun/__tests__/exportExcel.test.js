import { it, expect } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { construireFeuilles, donneesBrutes, fabriquerXlsx } from '../exportExcel.js'

const postes = [
  { id: 'a', nom: 'Assurance <auto>', beneficiaire: 'AXA', mode: 'fixe', categories: ['assurances'], frequence: 'mensuel', debut: '2025-01-10', tarifs: [{ id: 't', depuis: '2025-01-10', montant: 50 }, { id: 'u', depuis: '2026-03-10', montant: 60 }], creeLe: 'x' },
  { id: 'e', nom: 'Élec', mode: 'variable', categories: ['energie'], releves: [{ id: 'r', date: '2026-02-20', montant: 120 }] },
]
const revenus = [{ id: 's', nom: 'Salaire', mode: 'fixe', quiGagne: 'julie', frequence: 'mensuel', debut: '2025-01-25', tarifs: [{ id: 'a', depuis: '2025-01-25', montant: 2000 }] }]

it('export Excel : 9 feuilles lisibles, texte échappé', () => {
  const f = construireFeuilles(postes, revenus, '2026-12-10')
  expect(f.map((x) => x.nom)).toEqual(['Lisez-moi', 'Dépenses (postes)', 'Tarifs', 'Factures variables', 'Revenus', 'Historique revenus', 'Échéances', 'Mois par mois', 'Analyse'])
  // poste fixe : montant actuel, total 2026 (janv.-févr. à 50, puis 10 × 60)
  const auto = f[1].lignes.find((l) => l[0] === 'a')
  expect(auto[10]).toBe(60)
  expect(auto[12]).toBe(700)
  // échéances : 24 paiements de l'assurance en 2025-2026 + 12 prévus en 2027
  expect(f[6].lignes.filter((l) => l[8] === 'a')).toHaveLength(36)
  const z = unzipSync(fabriquerXlsx(f))
  expect(Object.keys(z)).toContain('xl/worksheets/sheet9.xml')
  expect(strFromU8(z['xl/worksheets/sheet2.xml'])).toContain('Assurance &lt;auto&gt;')
})

it('données brutes : sans les horodatages', () => {
  const d = donneesBrutes(postes, revenus, '2026-12-10')
  expect(d.postes[0].creeLe).toBeUndefined()
  expect(d.revenus).toHaveLength(1)
})
