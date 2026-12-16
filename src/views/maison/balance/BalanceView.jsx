import { useMemo, useState } from 'react'
import { BarresDuo, Classement } from '../commun/graphiques.jsx'
import { Carte, MiseEnPage, PlusDAnalyses, SelecteurPeriode, Stat } from '../commun/composants.jsx'
import { MoisEnGrand, Signe } from '../commun/MoisEnGrand.jsx'
import { useDepenses } from '../depenses/useDepenses.js'
import { useRevenus } from '../revenus/useRevenus.js'
import { estPonctuel, recettesPercues, toutesRecettes } from '../revenus/revenusCalc.js'
import {
  CATEGORIES, anneeDe, categorie, anneesCouvertes, anneesFutures, aujourdhui, euroRond, grouper, pourcent, toutesDepensesPrevues, total,
} from '../depenses/depensesCalc.js'

// =============================================================
//  Volet « Balance / équilibre » : revenus − dépenses.
//  C'est ici que les volets Dépenses et Revenus se rejoignent.
//  Année en cours et années à venir : perçu/payé + à venir (c'est
//  l'équilibre de l'année entière qui compte). Années passées : réel.
// =============================================================
const MOIS_COURTS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MOIS_LONGS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const COULEUR_REVENUS = '#257de0'
const COULEUR_DEPENSES = '#f47230'

const Solde = ({ v }) => (
  <span className={`font-semibold tabular-nums ${v > 0.005 ? 'text-green-700' : v < -0.005 ? 'text-red-600' : 'text-slate-500'}`}>{v > 0.005 ? '+' : ''}{euroRond(v)}</span>
)

export default function BalanceView() {
  const { postes, chargement: chargementD } = useDepenses()
  const { revenus, chargement: chargementR } = useRevenus()
  const auj = aujourdhui()
  const anneeCourante = anneeDe(auj)
  const [periode, setPeriode] = useState(String(anneeCourante))
  const [enGrand, setEnGrand] = useState(false) // « Mois par mois » en grand
  const annee = Number(periode)

  const { passees, futures } = useMemo(() => {
    const debuts = [...anneesCouvertes(postes, auj).slice(0, 1), ...recettesPercues(revenus, auj).map((d) => anneeDe(d.date))]
    const premiere = revenus.length || postes.length ? Math.min(...debuts, anneeCourante) : anneeCourante
    const fut = [...new Set([...anneesFutures(postes, auj), ...anneesFutures(revenus, auj)])].sort()
    return { passees: Array.from({ length: anneeCourante - premiere }, (_, i) => premiere + i), futures: fut }
  }, [postes, revenus, auj, anneeCourante])

  const bilanAnnee = (a) => {
    const rev = toutesRecettes(revenus, a, auj)
    const dep = toutesDepensesPrevues(postes, a, auj)
    return { rev, dep, totalRev: total(rev), totalDep: total(dep) }
  }
  const { rev, dep, totalRev, totalDep } = useMemo(() => bilanAnnee(annee), [revenus, postes, annee, auj]) // eslint-disable-line react-hooks/exhaustive-deps
  const soldeAnnee = totalRev - totalDep
  const idsPonctuels = new Set(revenus.filter(estPonctuel).map((r) => r.id))
  const ponctuelsAnnee = total(rev.filter((d) => idsPonctuels.has(d.revenu)))
  const sansRevenus = totalRev === 0 // aucun revenu encodé cette année-là : un solde négatif serait trompeur
  const aVenir = annee >= anneeCourante

  const parMoisRev = grouper(rev, true)
  const parMoisDep = grouper(dep, true)
  const mois = Array.from({ length: 12 }, (_, i) => {
    const cle = `${periode}-${String(i + 1).padStart(2, '0')}`
    return { cle, label: `${MOIS_LONGS[i]} ${periode}`, court: MOIS_COURTS[i], a: parMoisRev[cle] || 0, b: parMoisDep[cle] || 0, prevu: cle > auj.slice(0, 7) }
  })

  // ---- « Mois par mois » en grand : revenus, dépenses, ce qui reste en poche, cumul depuis janvier
  const noms = Object.fromEntries([...postes, ...revenus].map((x) => [x.id, x.nom]))
  let cumul = 0
  const moisGrand = mois.map((m, i) => {
    const solde = m.a - m.b
    cumul += solde
    const r = rev.filter((x) => x.date.startsWith(m.cle))
    const d = dep.filter((x) => x.date.startsWith(m.cle))
    return {
      cle: m.cle, label: MOIS_LONGS[i], prevu: m.prevu,
      valeurs: { rev: m.a, dep: m.b, solde, cumul },
      elements: [
        ...r.map((x, k) => ({ cle: `r${k}`, date: x.date, montant: x.montant, prevu: x.prevu, signe: true, nom: noms[x.revenu] || 'Revenu', couleur: COULEUR_REVENUS, sous: idsPonctuels.has(x.revenu) ? 'prime / divers' : 'revenu' })),
        ...d.map((x, k) => ({ cle: `d${k}`, date: x.date, montant: -x.montant, prevu: x.prevu, signe: true, nom: noms[x.poste] || 'Dépense', couleur: categorie(x.categorie).couleur, sous: categorie(x.categorie).nom })),
      ].sort((a, b) => a.date.localeCompare(b.date) || b.montant - a.montant),
    }
  })
  const moisPositifs = moisGrand.filter((m) => m.valeurs.solde > 0.005).length
  const triSolde = [...moisGrand].sort((a, b) => b.valeurs.solde - a.valeurs.solde)

  const parCategorie = CATEGORIES.map((c) => ({ cle: c.id, nom: c.nom, couleur: c.couleur, valeur: total(dep.filter((d) => d.categorie === c.id)) }))
    .filter((l) => l.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .map((l) => ({ ...l, detail: totalRev ? `${Math.round((l.valeur / totalRev) * 100)} % des revenus` : '' }))

  const annees = [...passees, anneeCourante, ...futures]
  const lignesAnnees = annees.map((a) => ({ annee: a, ...bilanAnnee(a), prevu: a >= anneeCourante }))
  const donneesAnnees = lignesAnnees.map((l) => ({ cle: String(l.annee), label: String(l.annee), court: String(l.annee), a: l.totalRev, b: l.totalDep, prevu: l.prevu }))

  if (chargementD || chargementR) return <p className="text-slate-500">Chargement…</p>
  const vide = !revenus.length && !postes.length

  return (
    <div className="space-y-4">
      {vide && (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Rien à comparer pour l’instant : ajoute des <strong>dépenses</strong> et des <strong>revenus</strong>, la balance se remplit toute seule.
        </p>
      )}
      <SelecteurPeriode courante={anneeCourante} passees={passees} futures={futures} valeur={periode} onChange={setPeriode} />

      {aVenir && (
        <p className="rounded-lg border border-slate-200 border-l-4 border-l-blue-500 bg-white px-4 py-2.5 text-sm text-slate-600">
          <strong className="text-slate-900">{annee === anneeCourante ? `Année ${periode} entière` : `Prévision ${periode}`}.</strong> Ce qui est déjà passé plus ce qui est prévu (barres claires).
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Revenus du couple" valeur={euroRond(totalRev)} detail={`${euroRond((totalRev - ponctuelsAnnee) / 12)} lissé par mois (réguliers)${ponctuelsAnnee > 0 ? ` · + ${euroRond(ponctuelsAnnee)} primes et divers, non lissés` : ''}`} />
        <Stat label="Dépenses" valeur={euroRond(totalDep)} detail={`${euroRond(totalDep / 12)} lissé par mois (à mettre de côté)`} />
        <Stat
          label="Solde"
          valeur={sansRevenus ? '—' : `${soldeAnnee > 0.005 ? '+' : ''}${euroRond(soldeAnnee)}`}
          ton={sansRevenus ? undefined : soldeAnnee > 0.005 ? 'text-green-700' : soldeAnnee < -0.005 ? 'text-red-600' : undefined}
          detail={sansRevenus ? 'aucun revenu encodé cette année-là' : `${euroRond(soldeAnnee / 12)} lissé par mois`}
        />
        <Stat label="Dépenses / revenus" valeur={totalRev ? `${Math.round((totalDep / totalRev) * 100)} %` : '—'} detail={totalRev ? (soldeAnnee >= 0 ? 'des revenus est dépensé' : 'on dépense plus qu’on ne gagne') : 'pas de revenu encodé'} />
      </div>

      <MiseEnPage
        principal={<>
    <Carte onAgrandir={() => setEnGrand(true)} titre={`Mois par mois en ${periode}`} aide="Revenus face aux dépenses. Points = ce qui reste en poche (ou manque) chaque mois.">
            <BarresDuo donnees={mois} ligneSolde={!sansRevenus} nomSolde="En poche" nomA="Revenus" nomB="Dépenses" couleurA={COULEUR_REVENUS} couleurB={COULEUR_DEPENSES} titre="Touche un mois pour voir le solde" />
          </Carte>
        </>}
        liste={<>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <header className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Détail mensuel {periode}</h2>
            </header>
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2 text-left font-semibold">Mois</th>
                  <th className="px-2 py-2 text-right font-semibold">Revenus</th>
                  <th className="px-2 py-2 text-right font-semibold">Dépenses</th>
                  <th className="px-4 py-2 text-right font-semibold">Solde</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mois.map((m, i) => (
                  <tr key={m.cle} className={m.prevu ? 'text-slate-400' : 'text-slate-800'}>
                    <td className="px-4 py-1.5 capitalize">{MOIS_LONGS[i].toLowerCase().slice(0, 4)}.</td>
                    <td className="px-2 py-1.5 text-right">{euroRond(m.a)}</td>
                    <td className="px-2 py-1.5 text-right">{euroRond(m.b)}</td>
                    <td className="px-4 py-1.5 text-right">{sansRevenus ? '—' : <Solde v={m.a - m.b} />}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 bg-slate-900 text-white">
                  <td className="px-4 py-2 font-semibold">Total</td>
                  <td className="px-2 py-2 text-right font-semibold">{euroRond(totalRev)}</td>
                  <td className="px-2 py-2 text-right font-semibold">{euroRond(totalDep)}</td>
                  <td className="px-4 py-2 text-right font-semibold">{sansRevenus ? '—' : `${soldeAnnee > 0.005 ? '+' : ''}${euroRond(soldeAnnee)}`}</td>
                </tr>
              </tfoot>
            </table>
          </section>
        </>}
        analyses={<PlusDAnalyses>
    {parCategorie.length > 0 && (
            <Carte titre="Où part l’argent" aide={`Chaque catégorie de dépenses en % des revenus de ${periode}.`}>
              <Classement lignes={parCategorie} />
              {totalRev > 0 && (
                <p className="mt-3 flex justify-between border-t border-slate-100 pt-2 text-sm font-semibold text-slate-700">
                  <span>{soldeAnnee >= 0 ? 'Reste (épargne)' : 'Manque'}</span>
                  <span className="tabular-nums">{euroRond(Math.abs(soldeAnnee))} · {Math.round((Math.abs(soldeAnnee) / totalRev) * 100)} % des revenus</span>
                </p>
              )}
            </Carte>
          )}

          {annees.length > 1 && (
            <Carte titre="Année après année" aide="L’année en cours et les prévisions : perçu/payé + à venir.">
              <BarresDuo donnees={donneesAnnees} ligneSolde nomSolde="En poche" nomA="Revenus" nomB="Dépenses" couleurA={COULEUR_REVENUS} couleurB={COULEUR_DEPENSES} titre="Touche une année pour voir le solde" />
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {lignesAnnees.map((l) => (
                  <li key={l.annee} className="flex items-center justify-between py-1.5">
                    <span className="text-slate-600">{l.annee}{l.annee === anneeCourante ? ' (en cours)' : l.annee > anneeCourante ? ' (prévision)' : ''}</span>
                    <span className="tabular-nums text-slate-700">
                      {l.totalRev === 0 ? <>pas de revenu encodé · dépenses {euroRond(l.totalDep)}</> : <>{euroRond(l.totalRev)} − {euroRond(l.totalDep)} = <Solde v={l.totalRev - l.totalDep} /></>}
                    </span>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </PlusDAnalyses>}
      />

      <MoisEnGrand
        ouvert={enGrand} onFermer={() => setEnGrand(false)}
        titre={`Balance mois par mois · ${periode}`}
        sousTitre={`${annee === anneeCourante ? 'Passé + prévu' : annee > anneeCourante ? 'Prévision' : 'Réel'} · points = revenus − dépenses du mois`}
        graphique={({ choix, onChoisir }) => (
          <BarresDuo
            donnees={mois} ligneSolde={!sansRevenus} nomSolde="En poche" valeurs hauteur={340} choix={choix} onChoisir={onChoisir}
            nomA="Revenus" nomB="Dépenses" couleurA={COULEUR_REVENUS} couleurB={COULEUR_DEPENSES} titre="Touche un mois : il s’ouvre dans le tableau"
          />
        )}
        resume={sansRevenus ? [] : [
          { label: `Solde ${periode}`, valeur: <Signe v={soldeAnnee} />, detail: `${euroRond(totalRev)} − ${euroRond(totalDep)}` },
          { label: 'En moyenne / mois', valeur: <Signe v={soldeAnnee / 12} />, detail: soldeAnnee >= 0 ? 'mis de côté' : 'qui manque' },
          { label: 'Mois dans le vert', valeur: `${moisPositifs} / 12`, detail: 'revenus > dépenses' },
          { label: 'Mois le plus serré', valeur: triSolde.length ? <Signe v={triSolde[triSolde.length - 1].valeurs.solde} /> : '—', detail: triSolde[triSolde.length - 1]?.label },
        ]}
        colonnes={[
          { id: 'rev', nom: 'Revenus', couleur: COULEUR_REVENUS },
          { id: 'dep', nom: 'Dépenses', couleur: COULEUR_DEPENSES },
          { id: 'solde', nom: 'En poche', signe: true },
          { id: 'cumul', nom: 'Cumul', signe: true },
        ]}
        mois={moisGrand}
        pied={{ rev: totalRev, dep: totalDep, solde: soldeAnnee, cumul: null }}
        aide="En poche = revenus − dépenses du mois. Cumul = depuis le 1er janvier (ce qui s’accumule sur le compte). Touche un mois pour voir chaque rentrée (+) et dépense (−)."
      />
    </div>
  )
}
