import { Carte } from '../commun/composants.jsx'

// =============================================================
//  Volet « Revenus » : à construire (même principe que les dépenses).
//  Chaque revenu indiquera « Qui gagne » (Maxence, Julie…).
//  Voir README.md (section « Revenus ») pour le plan.
// =============================================================
export default function RevenusView() {
  return (
    <Carte titre="Revenus" aide="Bientôt : salaires, allocations, indemnités…">
      <p className="text-sm text-slate-600">
        Ce volet n’est pas encore construit. Chaque revenu indiquera <strong>qui gagne</strong> (Maxence, Julie…), avec son
        historique et ses hausses, comme pour les dépenses. Il alimentera ensuite la balance.
      </p>
    </Carte>
  )
}
