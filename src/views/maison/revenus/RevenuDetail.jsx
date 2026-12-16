import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Pencil, Power, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import Modal from '../../../components/ui/Modal.jsx'
import { Barres, CourbePrix } from '../commun/graphiques.jsx'
import { BoutonPrincipal, BoutonSecondaire, Carte, Stat } from '../commun/composants.jsx'
import { FormulaireFin, FormulaireTarif } from '../depenses/formulaires.jsx'
import { FormulaireRevenu } from './formulaires.jsx'
import { estPonctuel, estUnique, personne, toutesRecettes } from './revenusCalc.js'
import {
  anneeDe, aujourdhui, aCommence, avecTarif, changements, dateLisible, depenses, estActif, euro, euroRond,
  grouper, moisEntre, nomFrequence, pointsPrix, pourcent, prochaineEcheance, prixAffiche, sansTarif, surcout, tarifsTries, total, variationTotale,
} from '../depenses/depensesCalc.js'

// =============================================================
//  Page d'un revenu : évolution du montant, total perçu, par an…
// =============================================================
function Variation({ pct }) {
  if (pct == null || Math.abs(pct) < 0.05) return null
  const hausse = pct > 0
  const Icone = hausse ? TrendingUp : TrendingDown
  // pour un revenu, une hausse est une bonne nouvelle
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${hausse ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
      <Icone size={13} />
      {pourcent(pct)}
    </span>
  )
}

export default function RevenuDetail({ revenu, modifier, supprimer, cheminListe, onRetour }) {
  const [fenetre, setFenetre] = useState(null) // 'revenu' | 'montant' | 'fin' | { montant }
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')
  const auj = aujourdhui()
  const qui = personne(revenu.quiGagne)
  const actif = estActif(revenu, auj)
  const commence = aCommence(revenu, auj)
  const prime = estPonctuel(revenu) // primes et divers (jamais lissé)
  const ponctuel = estUnique(revenu) // un seul versement

  const liste = depenses(revenu, auj)
  const totalPercu = total(liste)
  const parAnnee = grouper(liste)
  const annees = Object.keys(parAnnee).map(Number).sort((a, b) => a - b)
  const premiere = liste[0]?.date
  const moisSuivis = premiere ? moisEntre(premiere, revenu.fin && revenu.fin < auj ? revenu.fin : auj) + 1 : 0
  const parMois = moisSuivis > 0 ? totalPercu / moisSuivis : 0
  const anneeEntiere = total(toutesRecettes([revenu], anneeDe(auj), auj)) // perçu + à venir, année entière
  // ramené à la vie du revenu (rentrée unique → sa date ; terminé → dernier montant versé)
  const montant = prixAffiche(revenu, auj)
  const dernier = liste[liste.length - 1] // dernier versement reçu
  const variation = variationTotale(revenu, auj)
  const gain = surcout(revenu, auj)
  const evolution = changements(revenu)
  const prochain = prochaineEcheance(revenu, auj)
  const tarifs = tarifsTries(revenu)
  const lignes = tarifs
    .map((t, i) => ({ ...t, pct: i > 0 && tarifs[i - 1].montant ? ((t.montant - tarifs[i - 1].montant) / tarifs[i - 1].montant) * 100 : null, premier: i === 0 }))
    .reverse()

  async function lancer(action) {
    setEnCours(true)
    setErreur('')
    try {
      await action()
      setFenetre(null)
    } catch (e) {
      setErreur(e.message || 'Enregistrement impossible.')
    } finally {
      setEnCours(false)
    }
  }

  const enregistrerRevenu = (champs) =>
    lancer(() => {
      // le premier montant suit la date de début si on la déplace (sauf rentrée unique : son montant vient du formulaire)
      if (!champs.tarifs && champs.debut !== revenu.debut && tarifs[0]?.depuis === revenu.debut) champs.tarifs = tarifs.map((x, i) => (i === 0 ? { ...x, depuis: champs.debut } : x))
      return modifier(revenu.id, champs)
    })
  const enregistrerMontant = ({ id, depuis, montant: m }) =>
    lancer(() => modifier(revenu.id, { tarifs: avecTarif(id ? { ...revenu, tarifs: sansTarif(revenu, id) } : revenu, { depuis, montant: m }) }))
  const retirer = (t) => {
    if (!window.confirm(`Supprimer le montant de ${euro(t.montant)} (depuis le ${dateLisible(t.depuis)}) ?\nLes versements concernés reprendront le montant précédent.`)) return
    lancer(() => modifier(revenu.id, { tarifs: sansTarif(revenu, t.id) }))
  }
  const supprimerRevenu = () => {
    if (!window.confirm(`Supprimer « ${revenu.nom} » et tout son historique ?\nCette action est définitive.`)) return
    lancer(async () => {
      await supprimer(revenu.id)
      onRetour()
    })
  }

  const donneesAnnees = annees.map((a) => ({ cle: String(a), label: String(a), court: String(a), total: parAnnee[a], segments: [{ couleur: qui.couleur, nom: '', valeur: parAnnee[a] }] }))

  return (
    <div className="space-y-4">
      <div>
        <Link to={cheminListe} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft size={16} /> Revenus
        </Link>
        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: qui.couleur }} />
              {prime ? (ponctuel ? 'Rentrée ponctuelle · ' : 'Prime récurrente · ') : ''}{qui.id === 'couple' ? 'revenu du couple' : `${qui.nom} gagne`}
            </p>
            <h1 className="break-words text-2xl font-semibold tracking-tight text-slate-900">{revenu.nom}</h1>
          </div>
          <BoutonSecondaire onClick={() => setFenetre('revenu')} aria-label="Modifier le revenu" className="shrink-0 !px-3"><Pencil size={16} /></BoutonSecondaire>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {ponctuel ? (commence ? `Perçu le ${dateLisible(revenu.debut)}` : `À venir : le ${dateLisible(revenu.debut)}`) : (
            <>
              {nomFrequence(revenu.frequence)} ·{' '}
              {!actif ? `terminé le ${dateLisible(revenu.fin)}` : !commence ? `commence le ${dateLisible(revenu.debut)}` : `depuis le ${dateLisible(revenu.debut)}`}
              {revenu.fin && actif ? ` · jusqu’au ${dateLisible(revenu.fin)}` : ''}
            </>
          )}
          {revenu.note ? ` · ${revenu.note}` : ''}
        </p>
      </div>

      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:space-y-0">
        <div className="min-w-0 space-y-4">
          {ponctuel ? (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{commence ? 'Montant perçu' : 'Montant à venir'}</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">{euro(montant)}</p>
              <p className="mt-1 text-xs text-slate-400">Comptée dans les revenus du couple en {anneeDe(revenu.debut)}.</p>
            </div>
          ) : (
            <>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{actif ? 'Montant actuel' : 'Dernier montant'}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-3xl font-semibold tabular-nums text-slate-900">{euro(montant)}</span>
              <span className="text-sm text-slate-500">{revenu.frequence === 'ponctuel' ? '' : `/ ${nomFrequence(revenu.frequence).toLowerCase().replace('chaque ', '').replace('tous les ', '')}`}</span>
              <Variation pct={variation} />
            </p>
            {variation != null && <p className="mt-1 text-xs text-slate-400">depuis {euro(tarifs[0].montant)} en {anneeDe(tarifs[0].depuis)}</p>}
            {dernier && Math.abs(dernier.montant - montant) > 0.005 && <p className="mt-2 border-t border-slate-100 pt-2 text-sm text-slate-600">Dernier versement reçu : <strong className="text-slate-900">{dateLisible(dernier.date)}</strong> · {euro(dernier.montant)} <span className="text-xs text-slate-400">(avant le changement de montant)</span></p>}
            {prochain && <p className="mt-2 border-t border-slate-100 pt-2 text-sm text-slate-600">Prochain versement : <strong className="text-slate-900">{dateLisible(prochain.date)}</strong> · {euro(prochain.montant)}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total perçu depuis le début" valeur={euroRond(totalPercu)} detail={`${liste.length} versement${liste.length > 1 ? 's' : ''}`} />
            <Stat label={`Perçu en ${anneeDe(auj)}`} valeur={euroRond(parAnnee[anneeDe(auj)] || 0)} detail="depuis le 1er janvier" />
            {prime
            ? <Stat accent label="Primes et divers" valeur="Non lissé" detail="compté à part, quand il tombe" />
            : <Stat accent label="Lissé par mois" valeur={anneeEntiere > 0 ? euroRond(anneeEntiere / 12) : '—'} detail={`total ${anneeDe(auj)} ÷ 12`} />}
            <Stat label={`Total ${anneeDe(auj)}`} valeur={anneeEntiere > 0 ? euroRond(anneeEntiere) : '—'} detail="perçu + à venir, année entière" />
            {evolution.length > 0 && <Stat label="Gain des augmentations" valeur={euroRond(gain)} ton={gain > 0 ? 'text-green-700' : gain < 0 ? 'text-red-600' : undefined} detail="par rapport au montant de départ" />}
          </div>

          <Carte titre="Évolution du montant" aide="Chaque point = un changement de montant.">
            <CourbePrix points={pointsPrix(revenu, auj)} fin={actif ? auj : revenu.fin} escalier libelleDate={dateLisible} />
          </Carte>

          {donneesAnnees.length > 0 && (
            <Carte titre="Perçu année par année">
              <Barres donnees={donneesAnnees} titre="Touche une année pour voir le total" />
            </Carte>
          )}

            </>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          {!ponctuel && (
            <Carte titre="Historique des montants">
              <ul className="divide-y divide-slate-100">
                {lignes.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <button type="button" onClick={() => setFenetre({ montant: t })} className="min-w-0 flex-1 text-left">
                      <span className="block font-semibold tabular-nums text-slate-800">{euro(t.montant)}</span>
                      <span className="block text-xs text-slate-500">{t.premier ? 'Montant de départ' : 'À partir du'} {dateLisible(t.depuis)}</span>
                    </button>
                    <Variation pct={t.pct} />
                    {!t.premier && (
                      <button type="button" onClick={() => retirer(t)} aria-label="Supprimer ce montant" className="p-1.5 text-slate-300 hover:text-red-500"><Trash2 size={16} /></button>
                    )}
                  </li>
                ))}
              </ul>
              <BoutonPrincipal onClick={() => setFenetre('montant')} className="mt-3 w-full">
                <span className="inline-flex items-center justify-center gap-2"><TrendingUp size={18} /> Le montant a changé</span>
              </BoutonPrincipal>
            </Carte>
          )}

          {erreur && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}

          <div className="flex flex-wrap gap-2 pt-2">
            {ponctuel ? null : actif ? (
              <BoutonSecondaire onClick={() => setFenetre('fin')}><span className="inline-flex items-center gap-1.5"><Power size={15} /> Arrêter ce revenu</span></BoutonSecondaire>
            ) : (
              <BoutonSecondaire onClick={() => lancer(() => modifier(revenu.id, { fin: '' }))}><span className="inline-flex items-center gap-1.5"><Power size={15} /> Reprendre</span></BoutonSecondaire>
            )}
            <BoutonSecondaire onClick={supprimerRevenu} className="!text-red-600"><span className="inline-flex items-center gap-1.5"><Trash2 size={15} /> Supprimer</span></BoutonSecondaire>
          </div>
        </div>
      </div>

      <Modal open={fenetre === 'revenu'} onClose={() => setFenetre(null)} title={prime ? 'Modifier la rentrée' : 'Modifier le revenu'}>
        {fenetre === 'revenu' && <FormulaireRevenu revenu={revenu} onEnregistrer={enregistrerRevenu} enCours={enCours} />}
      </Modal>
      <Modal open={fenetre === 'montant' || !!fenetre?.montant} onClose={() => setFenetre(null)} title={fenetre?.montant ? 'Modifier le montant' : 'Le montant a changé'}>
        {(fenetre === 'montant' || fenetre?.montant) && <FormulaireTarif revenu poste={revenu} tarif={fenetre?.montant} onEnregistrer={enregistrerMontant} enCours={enCours} />}
      </Modal>
      <Modal open={fenetre === 'fin'} onClose={() => setFenetre(null)} title="Arrêter ce revenu">
        {fenetre === 'fin' && <FormulaireFin revenu enCours={enCours} onEnregistrer={(fin) => lancer(() => modifier(revenu.id, { fin }))} />}
      </Modal>
    </div>
  )
}
