import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Plus, Wallet } from 'lucide-react'
import Modal from '../../../components/ui/Modal.jsx'
import { Barres, Classement } from '../commun/graphiques.jsx'
import { BoutonPrincipal, Carte, SelecteurPeriode, Stat } from '../commun/composants.jsx'
import { useRevenus } from './useRevenus.js'
import { FormulaireRevenu } from './formulaires.jsx'
import RevenuDetail from './RevenuDetail.jsx'
import { PERSONNES, personne, recettesPercues, toutesRecettes } from './revenusCalc.js'
import {
  aCommence, anneeDe, anneesFutures, aujourdhui, coutMensuelActuel, dateLisible, estActif, estEnCours, euro, euroRond, grouper, moisDe, nomFrequence,
  pourcent, prixActuel, total, variationTotale,
} from '../depenses/depensesCalc.js'

// =============================================================
//  Volet « Revenus » : qui gagne quoi, avec l'historique des augmentations.
//  /<profil>/maison/revenus             = résumé et liste des revenus
//  /<profil>/maison/revenus/<id revenu> = page d'un revenu
// =============================================================
const MOIS_COURTS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MOIS_LONGS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

function Resume({ revenus, ouvrir }) {
  const auj = aujourdhui()
  const anneeCourante = anneeDe(auj)
  const [periode, setPeriode] = useState(String(anneeCourante))
  const annee = Number(periode)
  const prevision = annee > anneeCourante

  const percues = useMemo(() => recettesPercues(revenus, auj), [revenus, auj])
  const premiereAnnee = percues.length ? Math.min(...percues.map((d) => anneeDe(d.date))) : anneeCourante
  const passees = Array.from({ length: anneeCourante - premiereAnnee }, (_, i) => premiereAnnee + i)
  const futures = useMemo(() => anneesFutures(revenus, auj), [revenus, auj])

  // année entière : perçu + à venir
  const entiere = useMemo(() => toutesRecettes(revenus, annee, auj), [revenus, annee, auj])
  const percuAnnee = total(entiere.filter((d) => !d.prevu))
  const totalAnnee = total(entiere)
  const base = annee === anneeCourante || annee < anneeCourante ? percuAnnee : totalAnnee
  let nbMois = 12
  if (annee === anneeCourante) nbMois = moisDe(auj)
  const mensuelActuel = revenus.reduce((s, r) => s + coutMensuelActuel(r, auj), 0)

  const donnees = useMemo(() => {
    const seg = (liste) =>
      PERSONNES.flatMap((p) => [
        { couleur: p.couleur, nom: p.nom, valeur: total(liste.filter((d) => d.personne === p.id && !d.prevu)) },
        { couleur: p.couleur, nom: p.nom, prevu: true, valeur: total(liste.filter((d) => d.personne === p.id && d.prevu)) },
      ])
    const parMois = grouper(entiere, true)
    return Array.from({ length: 12 }, (_, i) => {
      const cle = `${periode}-${String(i + 1).padStart(2, '0')}`
      return { cle, label: `${MOIS_LONGS[i]} ${periode}`, court: MOIS_COURTS[i], total: parMois[cle] || 0, segments: seg(entiere.filter((d) => d.date.startsWith(cle))) }
    })
  }, [entiere, periode])

  const parPersonne = PERSONNES.map((p) => ({ cle: p.id, nom: p.nom, couleur: p.couleur, valeur: total(entiere.filter((d) => d.personne === p.id)) }))
    .filter((l) => l.valeur > 0)
    .map((l) => ({ ...l, detail: totalAnnee ? `${Math.round((l.valeur / totalAnnee) * 100)} %` : '' }))

  // années à la suite
  const totaux = [...passees, anneeCourante, ...futures].map((a) => {
    const liste = toutesRecettes(revenus, a, auj)
    return { annee: a, valeur: total(liste), prevu: a > anneeCourante }
  })

  const enCours = revenus.filter((r) => estEnCours(r, auj))
  const aVenir = revenus.filter((r) => estActif(r, auj) && !aCommence(r, auj))
  const termines = revenus.filter((r) => !estActif(r, auj))
  const groupes = [...PERSONNES, ...[...new Set(enCours.map((r) => r.quiGagne))].filter((id) => !PERSONNES.some((p) => p.id === id)).map(personne)]

  return (
    <div className="space-y-4">
      <SelecteurPeriode courante={anneeCourante} passees={passees} futures={futures} valeur={periode} onChange={setPeriode} />

      {prevision && (
        <p className="rounded-lg border border-slate-200 border-l-4 border-l-blue-500 bg-white px-4 py-2.5 text-sm text-slate-600">
          <strong className="text-slate-900">Prévision {periode}.</strong> Montants actuels reconduits, augmentations déjà datées et fins de contrat comprises.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat
          label={prevision ? `Prévu en ${periode}` : annee === anneeCourante ? `Perçu en ${periode}` : `Perçu en ${periode}`}
          valeur={euroRond(prevision ? totalAnnee : percuAnnee)}
          detail={annee === anneeCourante ? `depuis le 1er janvier · prévu sur l’année : ${euroRond(totalAnnee)}` : undefined}
        />
        <Stat label="Moyenne par mois" valeur={euroRond((prevision ? totalAnnee : base) / nbMois)} detail={`sur ${nbMois} mois`} />
        <Stat label="Revenu mensuel actuel" valeur={euroRond(mensuelActuel)} detail="tous les revenus en cours" />
        <Stat label="Revenu annuel actuel" valeur={euroRond(mensuelActuel * 12)} detail="au rythme d’aujourd’hui" />
      </div>

      <Carte titre={`Mois par mois en ${periode}`} aide="Couleurs = qui gagne. Barres claires = à venir.">
        <Barres donnees={donnees} titre="Touche une barre pour voir le détail" />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {PERSONNES.map((p) => (
            <li key={p.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />{p.nom}</li>
          ))}
        </ul>
      </Carte>

      {parPersonne.length > 0 && (
        <Carte titre="Qui gagne" aide={`Sur l’année ${periode}${annee >= anneeCourante ? ' (perçu + à venir)' : ''}.`}>
          <Classement lignes={parPersonne} />
        </Carte>
      )}

      {totaux.length > 1 && (
        <Carte titre="Vue sur le long terme" aide="Les années à venir sont des prévisions.">
          <ul className="space-y-1 text-sm">
            {totaux.map((t, i) => {
              const prec = i > 0 ? totaux[i - 1].valeur : 0
              const pct = prec ? ((t.valeur - prec) / prec) * 100 : null
              return (
                <li key={t.annee} className="flex items-center justify-between">
                  <span className="text-slate-600">{t.annee}{t.annee === anneeCourante ? ' (perçu + à venir)' : t.prevu ? ' (prévision)' : ''}</span>
                  <span className="tabular-nums text-slate-800">
                    {euroRond(t.valeur)}
                    {pct != null && Math.abs(pct) >= 0.05 && <span className={`ml-2 text-xs font-semibold ${pct > 0 ? 'text-green-700' : 'text-red-600'}`}>{pourcent(pct)}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
        </Carte>
      )}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tous les revenus</h2>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Par mois</span>
        </header>
        {groupes.map((p) => {
          const ici = enCours.filter((r) => (r.quiGagne || '') === p.id || (!r.quiGagne && p.id === 'autre'))
          if (!ici.length) return null
          return (
            <div key={p.id}>
              <p className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />{p.nom}</span>
                <span className="tabular-nums">{euroRond(ici.reduce((s, r) => s + coutMensuelActuel(r, auj), 0))}</span>
              </p>
              <ul className="divide-y divide-slate-100 border-b border-slate-200">
                {ici.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} onOuvrir={() => ouvrir(r.id)} />)}
              </ul>
            </div>
          )
        })}
        <p className="flex items-center justify-between bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
          <span>Total mensuel</span>
          <span className="tabular-nums">{euroRond(mensuelActuel)}</span>
        </p>
        {aVenir.length > 0 && (
          <div>
            <p className="border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Pas encore commencés</p>
            <ul className="divide-y divide-slate-100 border-b border-slate-200">{aVenir.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} onOuvrir={() => ouvrir(r.id)} />)}</ul>
          </div>
        )}
        {termines.length > 0 && (
          <div>
            <p className="border-b border-t border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Terminés</p>
            <ul className="divide-y divide-slate-100">{termines.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} onOuvrir={() => ouvrir(r.id)} />)}</ul>
          </div>
        )}
      </section>
    </div>
  )
}

function LigneRevenu({ revenu, auj, onOuvrir }) {
  const v = variationTotale(revenu, auj)
  const en = estEnCours(revenu, auj)
  return (
    <li>
      <button type="button" onClick={onOuvrir} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 ${en ? '' : 'opacity-60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{revenu.nom}</span>
          <span className="block text-xs text-slate-500">
            {euro(prixActuel(revenu, auj))} · {nomFrequence(revenu.frequence).toLowerCase()}
            {v != null && Math.abs(v) >= 0.05 && <span className={v > 0 ? ' text-green-700' : ' text-red-600'}> · {pourcent(v)} depuis le début</span>}
            {!aCommence(revenu, auj) ? ` · dès le ${dateLisible(revenu.debut)}` : revenu.fin && estActif(revenu, auj) ? ` · jusqu’en ${revenu.fin.slice(5, 7)}/${revenu.fin.slice(0, 4)}` : ''}
          </span>
        </span>
        {en && <span className="shrink-0 text-sm tabular-nums text-slate-600">{euroRond(coutMensuelActuel(revenu, auj))}</span>}
        <ChevronRight size={16} className="shrink-0 text-slate-300" />
      </button>
    </li>
  )
}

export default function RevenusView({ posteId }) {
  const { revenus, chargement, erreur, profilId, ajouter, modifier, supprimer } = useRevenus()
  const navigate = useNavigate()
  const [nouveau, setNouveau] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [erreurForm, setErreurForm] = useState('')
  const base = `/${profilId}/maison/revenus`
  const revenu = posteId ? revenus.find((r) => r.id === posteId) : null

  async function creer(champs) {
    setEnCours(true)
    setErreurForm('')
    try {
      const id = await ajouter(champs)
      setNouveau(false)
      navigate(`${base}/${id}`)
    } catch (e) {
      setErreurForm(e.message || 'Enregistrement impossible.')
    } finally {
      setEnCours(false)
    }
  }

  if (posteId) {
    if (chargement) return <p className="text-slate-500">Chargement…</p>
    if (revenu) return <RevenuDetail key={revenu.id} revenu={revenu} modifier={modifier} supprimer={supprimer} cheminListe={base} onRetour={() => navigate(base)} />
    return (
      <div>
        <Link to={base} className="inline-flex items-center gap-1.5 text-sm text-slate-500"><ArrowLeft size={16} /> Revenus</Link>
        <p className="mt-6 text-slate-600">Ce revenu n’existe plus.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Revenus</h2>
          <p className="text-sm text-slate-500">
            {chargement ? 'Chargement…' : revenus.length ? `${revenus.length} revenu${revenus.length > 1 ? 's' : ''} · qui gagne quoi` : 'Salaires, allocations, indemnités…'}
          </p>
        </div>
        {revenus.length > 0 && (
          <BoutonPrincipal onClick={() => setNouveau(true)} className="inline-flex shrink-0 items-center gap-1.5">
            <Plus size={16} strokeWidth={2.5} /> Revenu
          </BoutonPrincipal>
        )}
      </div>
      {erreur && <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
      {!chargement && revenus.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center">
          <Wallet className="mx-auto text-slate-400" size={36} />
          <h3 className="mt-3 text-lg font-semibold text-slate-800">Ajoute un premier revenu</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Un revenu = ce que quelqu’un gagne de façon régulière : un salaire, une pension, une allocation… Tu indiques <strong>qui gagne</strong>,
            et quand le montant augmente tu ajoutes le nouveau montant : les années passées restent intactes.
          </p>
          <BoutonPrincipal onClick={() => setNouveau(true)} className="mt-4">Ajouter un revenu</BoutonPrincipal>
        </div>
      ) : (
        !chargement && <Resume revenus={revenus} ouvrir={(id) => navigate(`${base}/${id}`)} />
      )}
      <Modal open={nouveau} onClose={() => setNouveau(false)} title="Nouveau revenu">
        {nouveau && (
          <>
            <FormulaireRevenu onEnregistrer={creer} enCours={enCours} />
            {erreurForm && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreurForm}</p>}
          </>
        )}
      </Modal>
    </div>
  )
}
