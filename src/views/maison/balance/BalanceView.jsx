import { useMemo } from 'react'
import { Carte, Stat } from '../commun/composants.jsx'
import { useDepenses } from '../depenses/useDepenses.js'
import { aujourdhui, coutMensuelActuel, euroRond } from '../depenses/depensesCalc.js'

// =============================================================
//  Volet « Balance / équilibre » : revenus − dépenses.
//  Lit les volets Dépenses (et, plus tard, Revenus) : c'est ici
//  qu'ils se rejoignent. Seul le côté dépenses est branché pour
//  l'instant ; le côté revenus s'ajoutera avec le volet Revenus.
// =============================================================
export default function BalanceView() {
  const { postes, chargement } = useDepenses()
  const auj = aujourdhui()
  const depensesMensuelles = useMemo(() => postes.reduce((s, p) => s + coutMensuelActuel(p, auj), 0), [postes, auj])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Revenus par mois" valeur="—" detail="volet Revenus à venir" />
        <Stat label="Dépenses par mois" valeur={chargement ? '…' : euroRond(depensesMensuelles)} detail="au rythme actuel" />
        <Stat label="Solde par mois" valeur="—" detail="revenus − dépenses" />
        <Stat label="Dépenses par an" valeur={chargement ? '…' : euroRond(depensesMensuelles * 12)} detail="au rythme actuel" />
      </div>
      <Carte titre="Équilibre" aide="Revenus et dépenses mis face à face.">
        <p className="text-sm text-slate-600">
          Quand les revenus seront encodés, tu verras ici le solde mois par mois et année par année, et quelle part des revenus
          part dans chaque catégorie de dépenses. Les dépenses sont déjà prises en compte.
        </p>
      </Carte>
    </div>
  )
}
