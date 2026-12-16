import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Copy, Pencil, Plus, Power, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import Modal from '../../../components/ui/Modal.jsx'
import { Barres, CourbePrix } from '../commun/graphiques.jsx'
import {BoutonPrincipal, BoutonSecondaire, Carte, Stat} from '../commun/composants.jsx'
import { Pastille } from './Pastille.jsx'
import { FormulaireFin, FormulairePoste, FormulaireReleve, FormulaireTarif } from './formulaires.jsx'
import {
  anneeDe, aujourdhui, avecReleve, avecTarif, categorie, categoriesDe, categoriePrincipale, restantAPayer, changements, totalAnnee, dateLisible, depenses,
  estActif, estEnCours, aCommence, prochaineEcheance, euro, euroRond, grouper, moisEntre, nomFrequence, pointsPrix, pourcent, prixAffiche, sansReleve, sansTarif, surcout, tarifsTries,
  total, variationTotale,
} from './depensesCalc.js'

// =============================================================
//  Page dédiée à un poste : évolution des prix, coût total,
//  coût par an, historique des tarifs ou des factures.
// =============================================================

function Variation({ pct }) {
  if (pct == null || Math.abs(pct) < 0.05) return null
  const hausse = pct > 0
  const Icone = hausse ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${hausse ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
      <Icone size={13} />
      {pourcent(pct)}
    </span>
  )
}

export default function PosteDetail({ poste, beneficiaires, modifier, supprimer, dupliquer, cheminListe, onRetour }) {
  const [fenetre, setFenetre] = useState(null) // 'poste' | 'copie' | 'tarif' | 'releve' | 'fin' | { tarif } | { releve }
  const [enCours, setEnCours] = useState(false)
  const [toutesFactures, setToutesFactures] = useState(false)
  const [erreur, setErreur] = useState('')
  const auj = aujourdhui()
  const fixe = poste.mode === 'fixe'
  const cat = categorie(categoriePrincipale(poste))
  const reste = restantAPayer(poste, auj)
  const actif = estActif(poste, auj)
  const commence = aCommence(poste, auj)
  const prochaine = prochaineEcheance(poste, auj)

  const liste = depenses(poste, auj)
  const totalPaye = total(liste)
  const parAnnee = grouper(liste)
  const annees = Object.keys(parAnnee).map(Number).sort((a, b) => a - b)
  const premiere = liste[0]?.date
  const moisSuivis = premiere ? moisEntre(premiere, poste.fin && poste.fin < auj ? poste.fin : auj) + 1 : 0
  const parMois = moisSuivis > 0 ? totalPaye / moisSuivis : 0
  const variation = variationTotale(poste, auj)
  const extra = surcout(poste, auj)
  const evolution = changements(poste)
  const prix = prixAffiche(poste, auj) // ramené à la vie du poste (terminé → dernier tarif payé)
  const points = pointsPrix(poste, auj)
  const anneeCourante = anneeDe(auj)
  const anneeEntiere = totalAnnee(poste, anneeCourante, auj) // payé + à venir, année entière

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

  const enregistrerPoste = (champs) =>
    lancer(() => {
      // le premier tarif suit la date de début si on la déplace
      if (fixe && champs.debut !== poste.debut) {
        const t = tarifsTries(poste)
        if (t[0] && t[0].depuis === poste.debut) champs.tarifs = t.map((x, i) => (i === 0 ? { ...x, depuis: champs.debut } : x))
      }
      return modifier(poste.id, champs)
    })

  const enregistrerTarif = ({ id, depuis, montant }) =>
    lancer(() => {
      const base = id ? { ...poste, tarifs: sansTarif(poste, id) } : poste
      return modifier(poste.id, { tarifs: avecTarif(base, { depuis, montant }) })
    })

  const enregistrerReleve = ({ id, ...champs }) =>
    lancer(() => {
      const base = id ? { ...poste, releves: sansReleve(poste, id) } : poste
      return modifier(poste.id, { releves: avecReleve(base, champs) })
    })

  function retirerTarif(t) {
    if (!window.confirm(`Supprimer le tarif de ${euro(t.montant)} (depuis le ${dateLisible(t.depuis)}) ?\nLes paiements concernés reprendront le tarif précédent.`)) return
    lancer(() => modifier(poste.id, { tarifs: sansTarif(poste, t.id) }))
  }
  function retirerReleve(r) {
    if (!window.confirm(`Supprimer la facture de ${euro(r.montant)} du ${dateLisible(r.date)} ?`)) return
    lancer(() => modifier(poste.id, { releves: sansReleve(poste, r.id) }))
  }
  function supprimerPoste() {
    if (!window.confirm(`Supprimer « ${poste.nom} » et tout son historique ?\nCette action est définitive.`)) return
    lancer(async () => {
      await supprimer(poste.id)
      onRetour()
    })
  }

  const donneesAnnees = annees.map((a) => ({
    cle: String(a), label: String(a), court: String(a), total: parAnnee[a],
    segments: [{ couleur: cat.couleur, nom: '', valeur: parAnnee[a] }],
  }))

  // Historique à afficher, du plus récent au plus ancien
  const tarifs = tarifsTries(poste)
  const lignesTarifs = tarifs.map((t, i) => ({ ...t, pct: i > 0 && tarifs[i - 1].montant ? ((t.montant - tarifs[i - 1].montant) / tarifs[i - 1].montant) * 100 : null, premier: i === 0 })).reverse()
  const releves = [...(poste.releves || [])].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="space-y-4">
      <div>
        <Link to={cheminListe} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft size={16} /> Dépenses et frais
        </Link>
        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-slate-500">
              {categoriesDe(poste).map((c) => <Pastille key={c} id={c} avecNom />)}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 break-words">{poste.nom}</h1>
          </div>
          <BoutonSecondaire onClick={() => setFenetre('poste')} aria-label="Modifier le poste" className="shrink-0 !px-3">
            <Pencil size={16} />
          </BoutonSecondaire>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {fixe ? `${nomFrequence(poste.frequence)} · ` : 'Factures variables · '}
          {poste.beneficiaire ? `${poste.beneficiaire} · ` : ''}
          {!actif
            ? `terminé le ${dateLisible(poste.fin)}`
            : !commence
              ? `commence le ${dateLisible(poste.debut)}${poste.fin ? ` · jusqu’au ${dateLisible(poste.fin)}` : ''}`
              : fixe
                ? `depuis le ${dateLisible(poste.debut)}${poste.fin ? ` · jusqu’au ${dateLisible(poste.fin)}` : ''}`
                : `${releves.length ? `depuis la facture du ${dateLisible(releves[releves.length - 1].date)}` : 'aucune facture notée'}${poste.fin ? ` · jusqu’au ${dateLisible(poste.fin)}` : ''}`}
          {poste.note ? ` · ${poste.note}` : ''}
        </p>
      </div>

      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:space-y-0">
        <div className="min-w-0 space-y-4">
          {fixe && (
            <div className="rounded-lg bg-white p-4 border border-slate-200">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{actif ? 'Prix actuel' : 'Dernier prix'}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-3xl font-semibold tabular-nums text-slate-900">{euro(prix)}</span>
                <span className="text-sm text-slate-500">{poste.frequence === 'ponctuel' ? '' : `/ ${nomFrequence(poste.frequence).toLowerCase().replace('chaque ', '').replace('tous les ', '')}`}</span>
                <Variation pct={variation} />
              </p>
              {variation != null && <p className="mt-1 text-xs text-slate-400">depuis {euro(tarifs[0].montant)} en {anneeDe(tarifs[0].depuis)}</p>}
              {liste.length > 0 && Math.abs(liste[liste.length - 1].montant - prix) > 0.005 && <p className="mt-2 border-t border-slate-100 pt-2 text-sm text-slate-600">Dernier paiement : <strong className="text-slate-900">{dateLisible(liste[liste.length - 1].date)}</strong> · {euro(liste[liste.length - 1].montant)} <span className="text-xs text-slate-400">(avant le changement de prix)</span></p>}
              {prochaine && <p className="mt-2 border-t border-slate-100 pt-2 text-sm text-slate-600">Prochain paiement : <strong className="text-slate-900">{dateLisible(prochaine.date)}</strong> · {euro(prochaine.montant)}</p>}
            </div>
          )}

          {reste.nombre > 0 && (
            <div className="rounded-lg border border-slate-200 border-l-4 border-l-amber-500 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Il reste à payer jusqu’au {dateLisible(poste.fin)}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{euro(reste.montant)}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {reste.nombre} paiement{reste.nombre > 1 ? 's' : ''} · au total sur toute la durée : {euro(totalPaye + reste.montant)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total payé depuis le début" valeur={euroRond(totalPaye)} detail={`${liste.length} ${poste.mode === 'variable' ? 'facture' : 'paiement'}${liste.length > 1 ? 's' : ''}`} />
            <Stat label={`Payé en ${anneeCourante}`} valeur={euroRond(parAnnee[anneeCourante] || 0)} detail="depuis le 1er janvier" />
            <Stat accent label="Lissé par mois" valeur={anneeEntiere > 0 ? euroRond(anneeEntiere / 12) : '—'} detail={`total ${anneeCourante} ÷ 12`} />
            <Stat label={`Total ${anneeCourante}`} valeur={anneeEntiere > 0 ? euroRond(anneeEntiere) : '—'} detail="payé + à venir, année entière" />
            {fixe && poste.frequence !== 'ponctuel' && evolution.length > 0 ? (
              <Stat
                label="Surcoût des hausses" valeur={euroRond(extra)}
                ton={extra > 0 ? 'text-red-600' : extra < 0 ? 'text-green-700' : undefined}
                detail="par rapport au prix de départ"
              />
            ) : (
              <Stat label="Moyenne par mois suivi" valeur={euroRond(parMois)} detail={`sur ${moisSuivis} mois`} />
            )}
          </div>

          {points.length > 0 && (
            <Carte titre={fixe ? 'Évolution du prix' : 'Montant des factures'} aide={fixe ? 'Chaque point = un changement de tarif.' : 'Chaque point = une facture.'}>
              {points.length > 1 || fixe ? (
                <CourbePrix points={points} fin={actif ? auj : poste.fin} escalier={fixe} libelleDate={dateLisible} />
              ) : null}
            </Carte>
          )}

          {donneesAnnees.length > 0 && (
            <Carte titre="Coût année par année" aide="Le total réellement payé, année par année (inchangé quand le prix évolue).">
              <Barres donnees={donneesAnnees} titre="Touche une année pour voir le total" />
            </Carte>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          {fixe ? (
            <Carte titre="Historique des tarifs">
              <ul className="divide-y divide-slate-200">
                {lignesTarifs.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <button type="button" onClick={() => setFenetre({ tarif: t })} className="min-w-0 flex-1 text-left">
                      <span className="block font-semibold tabular-nums text-slate-800">{euro(t.montant)}</span>
                      <span className="block text-xs text-slate-500">{t.premier ? 'Tarif de départ' : 'À partir du'} {dateLisible(t.depuis)}</span>
                    </button>
                    <Variation pct={t.pct} />
                    {!t.premier && (
                      <button type="button" onClick={() => retirerTarif(t)} aria-label="Supprimer ce tarif" className="p-1.5 text-slate-300 hover:text-red-500">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <BoutonPrincipal onClick={() => setFenetre('tarif')} className="mt-3 w-full">
                <span className="inline-flex items-center justify-center gap-2"><TrendingUp size={18} /> Le prix a changé</span>
              </BoutonPrincipal>
            </Carte>
          ) : (
            <Carte titre="Factures">
              {releves.length === 0 && <p className="text-sm text-slate-500">Aucune facture notée pour l’instant.</p>}
              <ul className="divide-y divide-slate-200">
                {(toutesFactures ? releves : releves.slice(0, 12)).map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-2.5">
                    <button type="button" onClick={() => setFenetre({ releve: r })} className="min-w-0 flex-1 text-left">
                      <span className="block font-semibold tabular-nums text-slate-800">{euro(r.montant)}</span>
                      <span className="block truncate text-xs text-slate-500">{dateLisible(r.date)}{r.date > auj ? ' · à venir' : ''}{r.note ? ` · ${r.note}` : ''}</span>
                    </button>
                    <button type="button" onClick={() => retirerReleve(r)} aria-label="Supprimer cette facture" className="p-1.5 text-slate-300 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
              {releves.length > 12 && (
                <button type="button" onClick={() => setToutesFactures((v) => !v)} className="mt-2 w-full py-2 text-sm font-semibold text-blue-700">
                  {toutesFactures ? 'Réduire' : `Voir les ${releves.length - 12} factures plus anciennes`}
                </button>
              )}
              <BoutonPrincipal onClick={() => setFenetre('releve')} className="mt-3 w-full">
                <span className="inline-flex items-center justify-center gap-2"><Plus size={18} /> Ajouter une facture</span>
              </BoutonPrincipal>
            </Carte>
          )}

          {erreur && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}

          <div className="flex flex-wrap gap-2 pt-2">
            {actif ? (
              <BoutonSecondaire onClick={() => setFenetre('fin')}><span className="inline-flex items-center gap-1.5"><Power size={15} /> Arrêter ce poste</span></BoutonSecondaire>
            ) : (
              <BoutonSecondaire onClick={() => lancer(() => modifier(poste.id, { fin: '' }))}><span className="inline-flex items-center gap-1.5"><Power size={15} /> Reprendre</span></BoutonSecondaire>
            )}
            <BoutonSecondaire onClick={() => setFenetre('copie')}><span className="inline-flex items-center gap-1.5"><Copy size={15} /> Dupliquer le poste</span></BoutonSecondaire>
            <BoutonSecondaire onClick={supprimerPoste} className="!text-red-600"><span className="inline-flex items-center gap-1.5"><Trash2 size={15} /> Supprimer</span></BoutonSecondaire>
          </div>
        </div>
      </div>

      <Modal open={fenetre === 'poste'} onClose={() => setFenetre(null)} title="Modifier le poste">
        {fenetre === 'poste' && <FormulairePoste poste={poste} beneficiaires={beneficiaires} onEnregistrer={enregistrerPoste} enCours={enCours} />}
      </Modal>
      <Modal open={fenetre === 'copie'} onClose={() => setFenetre(null)} title="Dupliquer le poste">
        {fenetre === 'copie' && (
          <>
            <p className="mb-4 text-sm text-slate-500">Un nouveau poste, pré-rempli à partir de « {poste.nom} ». Modifie ce qui change{fixe ? ' ; il démarre avec le prix indiqué (sans l’historique des tarifs)' : ' ; les factures ne sont pas recopiées'}.</p>
            <FormulairePoste modele={poste} prixModele={fixe ? prix : null} beneficiaires={beneficiaires} onEnregistrer={(champs) => lancer(() => dupliquer(champs))} enCours={enCours} />
          </>
        )}
      </Modal>
      <Modal open={fenetre === 'tarif' || !!fenetre?.tarif} onClose={() => setFenetre(null)} title={fenetre?.tarif ? 'Modifier le tarif' : 'Le prix a changé'}>
        {(fenetre === 'tarif' || fenetre?.tarif) && <FormulaireTarif poste={poste} tarif={fenetre?.tarif} onEnregistrer={enregistrerTarif} enCours={enCours} />}
      </Modal>
      <Modal open={fenetre === 'releve' || !!fenetre?.releve} onClose={() => setFenetre(null)} title={fenetre?.releve ? 'Modifier la facture' : 'Nouvelle facture'}>
        {(fenetre === 'releve' || fenetre?.releve) && <FormulaireReleve releve={fenetre?.releve} onEnregistrer={enregistrerReleve} enCours={enCours} />}
      </Modal>
      <Modal open={fenetre === 'fin'} onClose={() => setFenetre(null)} title="Arrêter ce poste">
        {fenetre === 'fin' && <FormulaireFin enCours={enCours} onEnregistrer={(fin) => lancer(() => modifier(poste.id, { fin }))} />}
      </Modal>
    </div>
  )
}
