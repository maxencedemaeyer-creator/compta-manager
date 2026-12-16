import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ChevronRight, Plus, Wallet } from 'lucide-react'
import Modal from '../../../components/ui/Modal.jsx'
import { Barres, Classement } from '../commun/graphiques.jsx'
import { BoutonPrincipal, Carte, SelecteurPeriode, Stat, StatsAnnee, MiseEnPage, PlusDAnalyses } from '../commun/composants.jsx'
import { useRevenus } from './useRevenus.js'
import { FormulaireRevenu } from './formulaires.jsx'
import RevenuDetail from './RevenuDetail.jsx'
import { MoisEnGrand, extremes } from '../commun/MoisEnGrand.jsx'
import { PERSONNES, estPonctuel, estUnique, personne, recettesPercues, toutesRecettes } from './revenusCalc.js'
import {
  anneeDe, anneesFutures, aujourdhui, dateLisible, euro, euroRond, grouper, infoDates, nomFrequence,
  pourcent, prixPourAnnee, situationAnnee, total, variationTotale,
} from '../depenses/depensesCalc.js'

// =============================================================
//  Volet « Revenus » : qui gagne quoi, avec l'historique des augmentations.
//  /<profil>/maison/revenus             = résumé et liste des revenus
//  /<profil>/maison/revenus/<id revenu> = page d'un revenu
// =============================================================
const COULEUR_PONCTUEL = '#f59e0b' // primes et divers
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
  // Les rentrées ponctuelles (primes, impôts récupérés…) sont mises à part : jamais lissées sur 12 mois
  const idsPonctuels = useMemo(() => new Set(revenus.filter(estPonctuel).map((r) => r.id)), [revenus])
  const reguliersAnnee = entiere.filter((d) => !idsPonctuels.has(d.revenu))
  const ponctuelsLignes = entiere.filter((d) => idsPonctuels.has(d.revenu))
  const percuAnnee = total(reguliersAnnee.filter((d) => !d.prevu))
  const totalAnnee = total(reguliersAnnee) // revenus réguliers : base du lissé
  const ponctuelsAnnee = total(ponctuelsLignes)
  const ponctuelsPercus = total(ponctuelsLignes.filter((d) => !d.prevu))
  const lisseRevenu = (r) => total(toutesRecettes([r], annee, auj)) / 12 // total de l'année entière ÷ 12

  const donnees = useMemo(() => {
    const seg = (liste) => [
      ...PERSONNES.flatMap((p) => [
        { couleur: p.couleur, nom: p.nom, valeur: total(liste.filter((d) => d.personne === p.id && !d.prevu && !idsPonctuels.has(d.revenu))) },
        { couleur: p.couleur, nom: p.nom, prevu: true, valeur: total(liste.filter((d) => d.personne === p.id && d.prevu && !idsPonctuels.has(d.revenu))) },
      ]),
      { couleur: COULEUR_PONCTUEL, nom: 'Primes et divers', valeur: total(liste.filter((d) => idsPonctuels.has(d.revenu) && !d.prevu)) },
      { couleur: COULEUR_PONCTUEL, nom: 'Primes et divers', prevu: true, valeur: total(liste.filter((d) => idsPonctuels.has(d.revenu) && d.prevu)) },
    ]
    const parMois = grouper(entiere, true)
    return Array.from({ length: 12 }, (_, i) => {
      const cle = `${periode}-${String(i + 1).padStart(2, '0')}`
      return { cle, label: `${MOIS_LONGS[i]} ${periode}`, court: MOIS_COURTS[i], total: parMois[cle] || 0, segments: seg(entiere.filter((d) => d.date.startsWith(cle))) }
    })
  }, [entiere, periode, idsPonctuels])

  const parPersonne = PERSONNES.map((p) => ({ cle: p.id, nom: p.nom, couleur: p.couleur, valeur: total(reguliersAnnee.filter((d) => d.personne === p.id)) }))
    .filter((l) => l.valeur > 0)
    .map((l) => ({ ...l, detail: totalAnnee ? `${Math.round((l.valeur / totalAnnee) * 100)} %` : '' }))

  // années à la suite
  const totaux = [...passees, anneeCourante, ...futures].map((a) => {
    const liste = toutesRecettes(revenus, a, auj)
    return { annee: a, valeur: total(liste.filter((d) => !idsPonctuels.has(d.revenu))), ponctuel: total(liste.filter((d) => idsPonctuels.has(d.revenu))), prevu: a > anneeCourante }
  })

  // revenus réguliers (salaires…) d'un côté, rentrées ponctuelles (primes…) de l'autre
  const reguliers = revenus.filter((r) => !estPonctuel(r))
  // primes et divers ayant au moins un versement dans l'année (uniques ou récurrentes)
  const ponctuels = revenus
    .filter(estPonctuel)
    .map((r) => ({ r, lignes: ponctuelsLignes.filter((d) => d.revenu === r.id) }))
    .filter((x) => x.lignes.length)
    .sort((a, b) => b.lignes[0].date.localeCompare(a.lignes[0].date))
  // selon l'ANNÉE affichée : un revenu qui commence ou s'arrête en cours d'année compte dans cette année
  const enCours = reguliers.filter((r) => situationAnnee(r, annee) === 'annee')
  const aVenir = reguliers.filter((r) => situationAnnee(r, annee) === 'futur')
  const termines = reguliers.filter((r) => situationAnnee(r, annee) === 'termine')
  // ---- « Mois par mois » en grand
  const [enGrand, setEnGrand] = useState(false)
  const nomsRevenus = Object.fromEntries(revenus.map((r) => [r.id, r]))
  const personnesAnnee = PERSONNES.filter((p) => reguliersAnnee.some((d) => d.personne === p.id))
  const moisGrand = donnees.map((d, i) => {
    const liste = entiere.filter((x) => x.date.startsWith(d.cle))
    const valeurs = { primes: total(liste.filter((x) => idsPonctuels.has(x.revenu))), total: total(liste) }
    for (const p of personnesAnnee) valeurs[p.id] = total(liste.filter((x) => x.personne === p.id && !idsPonctuels.has(x.revenu)))
    return {
      cle: d.cle, label: MOIS_LONGS[i], prevu: liste.length > 0 && liste.every((x) => x.prevu), valeurs,
      elements: [...liste].sort((a, b) => a.date.localeCompare(b.date) || b.montant - a.montant).map((x, k) => {
        const prime = idsPonctuels.has(x.revenu)
        const p = personne(x.personne)
        return {
          cle: `${x.revenu}-${x.date}-${k}`, date: x.date, montant: x.montant, prevu: x.prevu,
          nom: nomsRevenus[x.revenu]?.nom || 'Revenu', couleur: prime ? COULEUR_PONCTUEL : p.couleur,
          sous: `${p.id === 'couple' ? 'Couple' : p.nom}${prime ? ' · prime / divers' : ''}`,
        }
      }),
    }
  })
  const extR = extremes(moisGrand, 'total')

  const groupes = [...PERSONNES, ...[...new Set(enCours.map((r) => r.quiGagne))].filter((id) => !PERSONNES.some((p) => p.id === id)).map(personne)]

  return (
    <div className="space-y-4">
      <SelecteurPeriode courante={anneeCourante} passees={passees} futures={futures} valeur={periode} onChange={setPeriode} />

      {prevision && (
        <p className="rounded-lg border border-slate-200 border-l-4 border-l-blue-500 bg-white px-4 py-2.5 text-sm text-slate-600">
          <strong className="text-slate-900">Prévision {periode}.</strong> Montants actuels reconduits, augmentations déjà datées et fins de contrat comprises.
        </p>
      )}

      <StatsAnnee
        annee={annee} anneeCourante={anneeCourante} totalAnnee={totalAnnee} fait={percuAnnee}
        nom="Revenus" lisseLabel="Revenu lissé par mois" verbeFait="perçu" resteLabel="Reste à percevoir"
        explication={`Revenu lissé = total des revenus réguliers ${annee} (perçu + à venir) ÷ 12. Les rentrées ponctuelles ne sont jamais lissées : elles sont à part.`}
      />

      {ponctuelsAnnee > 0 && (
        <button
          type="button"
          onClick={() => document.getElementById('rentrees-ponctuelles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 border-l-4 bg-white px-4 py-3 text-left hover:bg-slate-50"
          style={{ borderLeftColor: COULEUR_PONCTUEL }}
        >
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">Primes et divers {annee}</span>
            <span className="block text-xs text-slate-500">En plus des revenus réguliers · non lissé · {euroRond(ponctuelsPercus)} déjà perçu</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-lg font-semibold tabular-nums text-slate-900">+ {euroRond(ponctuelsAnnee)}<ChevronDown size={16} className="text-slate-400" /></span>
        </button>
      )}

      <MiseEnPage
        principal={<>
    <Carte onAgrandir={() => setEnGrand(true)} titre={`Mois par mois en ${periode}`} aide="Couleurs = qui gagne (+ primes et divers). Barres claires = à venir. Ligne = lissé des revenus réguliers.">
            <Barres donnees={donnees} titre="Touche une barre pour voir le détail" reference={totalAnnee / 12} libelleReference="Lissé" />
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {PERSONNES.map((p) => (
                <li key={p.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />{p.nom}</li>
              ))}
              {ponctuelsAnnee > 0 && <li className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COULEUR_PONCTUEL }} />Primes et divers</li>}
            </ul>
          </Carte>

          {parPersonne.length > 0 && (
            <Carte titre="Qui gagne" aide={`Sur l’année ${periode}${annee >= anneeCourante ? ' (perçu + à venir)' : ''}. Les revenus à retenir sont ceux du couple : Maxence + Julie + Couple.`}>
              <Classement lignes={parPersonne} />
              <p className="mt-3 flex justify-between border-t border-slate-100 pt-2 text-sm font-semibold text-slate-700">
                <span>Revenus réguliers du couple</span><span className="tabular-nums">{euroRond(totalAnnee)}</span>
              </p>
              {ponctuelsAnnee > 0 && <p className="mt-1 text-xs text-slate-500">+ {euroRond(ponctuelsAnnee)} de primes et divers (hors lissé) = {euroRond(totalAnnee + ponctuelsAnnee)} sur l’année</p>}
            </Carte>
          )}
        </>}
        liste={<>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Revenus réguliers</h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Lissé par mois · {annee}</span>
            </header>
            {groupes.map((p) => {
              const ici = enCours.filter((r) => (r.quiGagne || '') === p.id || (!r.quiGagne && p.id === 'autre'))
              if (!ici.length) return null
              return (
                <div key={p.id}>
                  <p className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />{p.nom}</span>
                    <span className="tabular-nums">{euroRond(ici.reduce((s, r) => s + lisseRevenu(r), 0))}</span>
                  </p>
                  <ul className="divide-y divide-slate-100 border-b border-slate-200">
                    {ici.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} annee={annee} lisse={lisseRevenu(r)} onOuvrir={() => ouvrir(r.id)} />)}
                  </ul>
                </div>
              )
            })}
            <p className="flex items-center justify-between bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
              <span>Total lissé par mois ({annee}, hors ponctuels)</span>
              <span className="tabular-nums">{euroRond(totalAnnee / 12)}</span>
            </p>
            {aVenir.length > 0 && (
              <div>
                <p className="border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Commencent après {annee} · pas comptés</p>
                <ul className="divide-y divide-slate-100 border-b border-slate-200">{aVenir.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} annee={annee} onOuvrir={() => ouvrir(r.id)} />)}</ul>
              </div>
            )}
            {termines.length > 0 && (
              <div>
                <p className="border-b border-t border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Terminés avant {annee} · pas comptés</p>
                <ul className="divide-y divide-slate-100">{termines.map((r) => <LigneRevenu key={r.id} revenu={r} auj={auj} annee={annee} onOuvrir={() => ouvrir(r.id)} />)}</ul>
              </div>
            )}
          </section>

          {ponctuels.length > 0 && (
            <section id="rentrees-ponctuelles" className="scroll-mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white">
              <header className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Primes et divers · {annee}</h2>
                <p className="mt-0.5 text-xs text-slate-500">Primes, impôts récupérés, remboursements… Jamais lissés sur l’année.</p>
              </header>
              <ul className="divide-y divide-slate-100">
                {ponctuels.map(({ r, lignes }) => {
                  const p = personne(r.quiGagne)
                  const avenir = lignes.every((d) => d.prevu)
                  const dates = lignes.map((d) => dateLisible(d.date)).join(', ')
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => ouvrir(r.id)} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 ${avenir ? 'opacity-70' : ''}`}>
                        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.couleur }} title={p.nom} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-900">{r.nom}</span>
                          <span className="block text-xs text-slate-500">{p.id === 'couple' ? 'Couple' : p.nom} · {estUnique(r) ? dates : `${nomFrequence(r.frequence).toLowerCase()} · ${dates}`}{avenir ? ' · à venir' : ''}</span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">{euro(total(lignes))}</span>
                        <ChevronRight size={16} className="shrink-0 text-slate-300" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </>}
        analyses={<PlusDAnalyses>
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
                        {euroRond(t.valeur)}{t.ponctuel > 0 && <span className="ml-1 text-xs text-slate-500">+ {euroRond(t.ponctuel)} ponctuel</span>}
                        {pct != null && Math.abs(pct) >= 0.05 && <span className={`ml-2 text-xs font-semibold ${pct > 0 ? 'text-green-700' : 'text-red-600'}`}>{pourcent(pct)}</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Carte>
          )}
        </PlusDAnalyses>}
      />

      <MoisEnGrand
        ouvert={enGrand} onFermer={() => setEnGrand(false)}
        titre={`Revenus mois par mois · ${annee}`}
        sousTitre={`${annee === anneeCourante ? 'Perçu + à venir' : prevision ? 'Prévision' : 'Réel'} · ligne pointillée = lissé des revenus réguliers`}
        graphique={({ choix, onChoisir }) => (
          <>
            <Barres donnees={donnees} hauteur={320} valeurs choix={choix} onChoisir={onChoisir} titre="Touche une barre : le mois s’ouvre dans le tableau" reference={totalAnnee / 12} libelleReference="Lissé" />
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {personnesAnnee.map((p) => (
                <li key={p.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />{p.nom}</li>
              ))}
              {ponctuelsAnnee > 0 && <li className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COULEUR_PONCTUEL }} />Primes et divers</li>}
            </ul>
          </>
        )}
        resume={[
          { label: `Total ${annee}`, valeur: euroRond(totalAnnee + ponctuelsAnnee), detail: ponctuelsAnnee > 0 ? `dont ${euroRond(ponctuelsAnnee)} de primes` : 'revenus réguliers' },
          { label: 'Lissé par mois', valeur: euroRond(totalAnnee / 12), detail: 'revenus réguliers ÷ 12' },
          { label: 'Meilleur mois', valeur: extR.haut ? euroRond(extR.haut.valeurs.total) : '—', detail: extR.haut?.label, ton: 'text-green-700' },
          { label: 'Mois le plus bas', valeur: extR.bas ? euroRond(extR.bas.valeurs.total) : '—', detail: extR.bas?.label },
        ]}
        colonnes={[
          ...personnesAnnee.map((p) => ({ id: p.id, nom: p.nom, couleur: p.couleur })),
          ...(ponctuelsAnnee > 0 ? [{ id: 'primes', nom: 'Primes', couleur: COULEUR_PONCTUEL }] : []),
          { id: 'total', nom: 'Total' },
        ]}
        mois={moisGrand}
        pied={{
          ...Object.fromEntries(personnesAnnee.map((p) => [p.id, total(reguliersAnnee.filter((x) => x.personne === p.id))])),
          primes: ponctuelsAnnee, total: totalAnnee + ponctuelsAnnee,
        }}
        aide="Touche un mois pour voir chaque versement (salaires, primes…). En gris : à venir."
      />
    </div>
  )
}

function LigneRevenu({ revenu, auj, annee, lisse, onOuvrir }) {
  const v = variationTotale(revenu, auj)
  const en = lisse != null && lisse > 0.005
  return (
    <li>
      <button type="button" onClick={onOuvrir} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 ${en ? '' : 'opacity-60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{revenu.nom}</span>
          <span className="block text-xs text-slate-500">
            {euro(prixPourAnnee(revenu, annee, auj))} · {nomFrequence(revenu.frequence).toLowerCase()}
            {v != null && Math.abs(v) >= 0.05 && <span className={v > 0 ? ' text-green-700' : ' text-red-600'}> · {pourcent(v)} depuis le début</span>}
            {infoDates(revenu, auj)}
          </span>
        </span>
        {en && lisse != null && <span className="shrink-0 text-sm tabular-nums text-slate-600">{euroRond(lisse)}</span>}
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
