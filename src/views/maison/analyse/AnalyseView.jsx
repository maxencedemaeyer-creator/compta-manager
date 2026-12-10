import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ChevronRight, Lightbulb, PartyPopper, Sparkles } from 'lucide-react'
import { usePin } from '../../../context/PinContext.jsx'
import { useDepenses } from '../depenses/useDepenses.js'
import { useRevenus } from '../revenus/useRevenus.js'
import { aujourdhui, categoriePrincipale, euroRond, totalAnnee } from '../depenses/depensesCalc.js'
import {
  INFLATION_LONG_TERME, INFLATION_PREVUE, NIVEAUX_VIE, SEUILS_CHARGES, SOURCE_INFLATION, analyseComplete, tauxInflation, vieQuotidienne,
} from './analyseCalc.js'
import {
  Anneau, BarreEvolution, BarrePartage, BarresSolde, COULEUR_DEPENSES, COULEUR_REVENUS, Fenetre, Jauge, LignesAnnees, couleurScore,
} from './visuels.jsx'

// =============================================================
//  Volet « Analyse » : le conseiller financier de la maison.
//  Page uniquement CONSULTATIVE (rien à encoder) : tout est déduit
//  des dépenses et des revenus. Une seule page qui tient à l'écran ;
//  chaque bloc s'ouvre dans une fenêtre pour le détail.
// =============================================================

const pc = (x, signe = true) => (x === null || x === undefined || !Number.isFinite(x) ? '—' : `${signe && x > 0 ? '+' : ''}${x.toLocaleString('fr-BE', { maximumFractionDigits: 1 })} %`)
const dateFr = (d) => (d ? d.split('-').reverse().join('/') : '')
const nomMoisLong = (cle) => new Date(`${cle}-01T00:00:00`).toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' })

// Conseils par catégorie (fenêtre « Où part l'argent »)
const CONSEILS = {
  logement: ['Crédit : comparer le taux avec les offres actuelles ; une renégociation ou un rachat peut valoir la peine si l’écart est important.', 'Loyer / charges : vérifier le décompte annuel des charges.'],
  energie: ['Comparer les fournisseurs une fois par an (contrat variable vs fixe).', 'Ajuster l’acompte au plus juste pour éviter une grosse régularisation.', 'Chauffage : 1 °C de moins ≈ 7 % de consommation en moins.'],
  assurances: ['Regrouper les contrats chez un même assureur pour obtenir une remise, ou au contraire comparer chaque contrat seul.', 'Payer annuellement plutôt que mensuellement (frais de fractionnement).', 'Vérifier les doublons de garanties (assistance, protection juridique déjà incluse ailleurs).'],
  abonnements: ['Passer en revue chaque abonnement : utilisé ce mois-ci ?', 'GSM / internet : les offres changent vite, comparer tous les 12 à 18 mois.'],
  transport: ['Comparer l’assurance auto à chaque échéance annuelle.', 'Entretien : regrouper les interventions, demander deux devis.'],
  sante: ['Vérifier l’intervention de la mutuelle et de l’assurance hospitalisation.'],
  taxes: ['Vérifier les réductions d’impôt possibles (épargne-pension, titres-services, dons).'],
  enfant: ['Vérifier les allocations, primes et interventions de la mutuelle (stages, sport).'],
  animaux: ['Comparer l’assurance animaux au coût réel des soins des dernières années.'],
  autre: ['Classer ces postes dans une catégorie précise pour mieux les suivre.'],
}

function Tuile({ titre, sous, onOuvrir, children, className = '', action = 'Détails' }) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white ${className}`}>
      <header className="flex items-baseline justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-slate-900">{titre}</h2>
          {sous && <p className="text-xs leading-snug text-slate-500">{sous}</p>}
        </div>
        {onOuvrir && (
          <button type="button" onClick={onOuvrir} className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold text-violet-700 hover:bg-violet-50">
            {action}<ChevronRight size={14} />
          </button>
        )}
      </header>
      <div className="min-h-0 flex-1 px-4 pb-3 pt-2">{children}</div>
    </section>
  )
}

function Indicateur({ label, valeur, detail, ton = 'text-white', onClick }) {
  return (
    <button type="button" onClick={onClick} className="group rounded-lg bg-white/[0.06] px-3 py-2.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.12]">
      <p className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-white/55">
        {label}<ChevronRight size={12} className="opacity-0 transition group-hover:opacity-100" />
      </p>
      <p className={`mt-0.5 font-display text-2xl font-semibold tabular-nums ${ton}`}>{valeur}</p>
      {detail && <p className="mt-0.5 text-[11px] leading-snug text-white/55">{detail}</p>}
    </button>
  )
}

const TON_PISTE = {
  alerte: { icone: AlertTriangle, classe: 'text-red-600 bg-red-50' },
  conseil: { icone: Lightbulb, classe: 'text-amber-600 bg-amber-50' },
  bonne: { icone: PartyPopper, classe: 'text-green-700 bg-green-50' },
}

function LignePiste({ p, onClick }) {
  const { icone: Icone, classe } = TON_PISTE[p.ton]
  return (
    <button type="button" onClick={onClick} className="flex w-full items-start gap-2.5 rounded-lg px-1.5 py-1.5 text-left hover:bg-slate-50">
      <span className={`mt-0.5 rounded-md p-1 ${classe}`}><Icone size={14} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-800" title={p.titre}>{p.titre}</span>
        <span className="block truncate text-xs text-slate-500">{p.resume}</span>
      </span>
      {p.gainAnnuel > 0 && <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-violet-700">{euroRond(p.gainAnnuel)}/an</span>}
    </button>
  )
}

const Paragraphe = ({ children }) => <p className="text-sm leading-relaxed text-slate-600">{children}</p>
const SousTitre = ({ children }) => <h3 className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 first:mt-0">{children}</h3>

export default function AnalyseView() {
  const { profilId } = usePin()
  const { postes, chargement: chD } = useDepenses()
  const { revenus, chargement: chR } = useRevenus()
  const auj = aujourdhui()
  const [hyp, setHyp] = useState({ scenario: 'plan', indexation: true, niveau: 'moyen' })
  const [fen, setFen] = useState(null) // { type, id? }
  const fermer = useCallback(() => setFen(null), [])

  const a = useMemo(() => analyseComplete(postes, revenus, auj, { ...hyp, annees: 5 }), [postes, revenus, auj, hyp])

  if (chD || chR) return <p className="text-slate-500">Analyse en cours…</p>
  if (!postes.length && !revenus.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
        <Sparkles className="mx-auto text-violet-500" />
        <p className="mt-2 font-display text-lg text-slate-900">Le conseiller attend des données</p>
        <p className="mt-1 text-sm text-slate-500">Ajoute des dépenses et des revenus : l’analyse se construit toute seule.</p>
      </div>
    )
  }

  const { bilan, sante, inflation, pistes, serie, lourds, prospective, repartition, revenus: rv } = a
  const tc = bilan.tauxCharges // factures + vie quotidienne estimée, en % des revenus
  const repInf = tauxInflation(bilan.annee) // inflation belge de l'année (Bureau du Plan)
  const te = bilan.tauxEpargne
  const nomScenario = hyp.scenario === 'plan' ? 'prévisions du Bureau du Plan' : `inflation ${hyp.scenario} %/an`
  const nomNiveau = NIVEAUX_VIE.find((n) => n.id === hyp.niveau)?.nom.toLowerCase()
  const ouvrirCategorie = (id) => setFen(id === 'vie' ? { type: 'vie' } : { type: 'categorie', id })
  const tonCharges = tc === null ? 'text-white' : tc <= SEUILS_CHARGES.sain ? 'text-green-400' : tc <= SEUILS_CHARGES.tendu ? 'text-amber-300' : 'text-red-400'
  const tonInflation = inflation.pct === null ? 'text-white' : inflation.pct > repInf ? 'text-red-400' : 'text-green-400'
  const finProspective = prospective[prospective.length - 1]
  const aVenir = serie.filter((m) => m.prevu)
  const epargne12 = aVenir.reduce((s, m) => s + m.solde, 0)
  const lienPoste = (p) => `/${profilId}/maison/depenses/${p.id}`

  // Phrase du conseiller : le message principal en une ligne
  const message = (() => {
    if (!bilan.totalRev) return 'Encode vos revenus pour que je puisse juger l’équilibre du budget.'
    if (bilan.epargne < 0) return `Budget complet dans le rouge en ${bilan.annee} : ${euroRond(bilan.epargne)} une fois la vie quotidienne (estimée) comptée.`
    if (te < 10) return `Il resterait environ ${euroRond(bilan.epargneMensuelle)} par mois après factures et vie quotidienne : peu de marge.`
    if (a.gainPotentiel > 0) return `Après factures et vie quotidienne, il resterait ≈ ${euroRond(bilan.epargneMensuelle)} par mois. ${euroRond(a.gainPotentiel)}/an d’économies repérées.`
    return `Après factures et vie quotidienne, il resterait ≈ ${euroRond(bilan.epargneMensuelle)} par mois à épargner.`
  })()

  const categorieChoisie = fen?.type === 'categorie' ? repartition.find((c) => c.id === fen.id) : null
  const pisteChoisie = fen?.type === 'piste' ? pistes.find((p) => p.id === fen.id) : null

  return (
    <div className="space-y-3 lg:space-y-4">
      {/* ================= Bandeau du conseiller ================= */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950 p-4 text-white shadow-soft sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <button type="button" onClick={() => setFen({ type: 'score' })} className="flex shrink-0 items-center gap-4 rounded-xl text-left transition hover:bg-white/5 lg:pr-3">
            <Jauge score={sante.score} />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">Santé financière</p>
              <p className="font-display text-2xl font-semibold italic" style={{ color: couleurScore(sante.score) }}>{sante.verdict}</p>
              <p className="mt-1 max-w-xs text-sm text-white/75">{message}</p>
            </div>
          </button>
          <div className="grid flex-1 grid-cols-2 gap-2 lg:grid-cols-4">
            <Indicateur label="Dépenses totales" valeur={tc === null ? '—' : `${Math.round(tc)} %`} ton={tonCharges} detail={`des revenus (factures + vie) · idéal ≤ ${SEUILS_CHARGES.sain} %`} onClick={() => setFen({ type: 'charges' })} />
            <Indicateur label="Vie quotidienne" valeur={euroRond(bilan.vie.mensuel)} detail={`par mois · estimée, niveau ${nomNiveau}`} onClick={() => setFen({ type: 'vie' })} />
            <Indicateur label="Inflation perso" valeur={pc(inflation.pct)} ton={tonInflation} detail={`vos factures · Belgique ${repInf.toLocaleString('fr-BE')} %`} onClick={() => setFen({ type: 'inflation' })} />
            <Indicateur label={`Épargne estimée ${bilan.annee}`} valeur={`${bilan.epargne > 0 ? '+' : ''}${euroRond(bilan.epargne)}`} ton={bilan.epargne >= 0 ? 'text-green-400' : 'text-red-400'} detail={te === null ? '' : `${Math.round(te)} % des revenus · ≈ ${euroRond(bilan.epargneMensuelle)}/mois`} onClick={() => setFen({ type: 'solde' })} />
          </div>
        </div>
      </section>

      {/* ================= Grille des analyses ================= */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12 lg:gap-4">
        <Tuile className="lg:col-span-4" titre="Trajectoire" sous={`Revenus − factures − vie quotidienne · ${epargne12 >= 0 ? '+' : ''}${euroRond(epargne12)} d’ici un an`} onOuvrir={() => setFen({ type: 'trajectoire' })}>
          <BarresSolde mois={serie} lourds={lourds} hauteur={140} onChoisir={() => setFen({ type: 'trajectoire' })} />
          {lourds.length > 0 && (
            <p className="mt-1 text-xs text-slate-600">
              <span className="font-semibold text-orange-600">{lourds.length} mois lourd{lourds.length > 1 ? 's' : ''}</span> à venir ({lourds.slice(0, 3).map((m) => nomMoisLong(m.cle).split(' ')[0]).join(', ')}{lourds.length > 3 ? '…' : ''}) : mettre {euroRond(bilan.depMensuel)} de côté chaque mois les absorbe.
            </p>
          )}
        </Tuile>

        <Tuile className="lg:col-span-4" titre="Où part l’argent" sous={`Dépenses ${bilan.annee} en % des revenus (vie quotidienne estimée)`} onOuvrir={() => setFen({ type: 'categories' })}>
          <div className="flex items-center gap-3">
            <Anneau parts={repartition} centre={euroRond(bilan.depensesTotales)} sousCentre="dépenses / an" taille={132} onChoisir={ouvrirCategorie} />
            <ul className="min-w-0 flex-1 space-y-1">
              {repartition.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => ouvrirCategorie(c.id)} className="flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left text-xs hover:bg-slate-50">
                    <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: c.couleur }} />
                    <span className="min-w-0 flex-1 truncate text-slate-700">{c.nom}</span>
                    <span className={`tabular-nums ${c.depasse ? 'font-semibold text-red-600' : 'text-slate-500'}`}>{c.part === null ? euroRond(c.valeur) : `${Math.round(c.part)} %`}</span>
                    {c.depasse && <AlertTriangle size={11} className="text-red-500" />}
                  </button>
                </li>
              ))}
              {repartition.length > 5 && <li className="px-1 text-[11px] text-slate-400">+ {repartition.length - 5} autres</li>}
            </ul>
          </div>
        </Tuile>

        <Tuile className="md:col-span-2 lg:col-span-4" titre="Pistes d’économie" sous={a.gainPotentiel > 0 ? `${euroRond(a.gainPotentiel)}/an chiffrés · ${pistes.length} piste${pistes.length > 1 ? 's' : ''}` : `${pistes.length} piste${pistes.length > 1 ? 's' : ''} à examiner`} onOuvrir={pistes.length ? () => setFen({ type: 'pistes' }) : null} action="Toutes">
          {pistes.length ? (
            <div className="-mx-1.5 space-y-0.5">
              {pistes.slice(0, 3).map((p) => <LignePiste key={p.id} p={p} onClick={() => setFen({ type: 'piste', id: p.id })} />)}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Rien à signaler : pas de hausse anormale ni de contrat oublié. 👌</p>
          )}
        </Tuile>

        <Tuile className="lg:col-span-4" titre="Coût de la vie" sous="Inflation belge (Bureau du Plan) et vos factures sur 12 mois" onOuvrir={() => setFen({ type: 'inflation' })}>
          <div className="mb-2 grid grid-cols-3 gap-1.5 text-center">
            {[bilan.annee, bilan.annee + 1, bilan.annee + 2].map((an) => (
              <div key={an} className="rounded-lg bg-slate-50 px-1.5 py-1">
                <p className="text-[10px] font-semibold text-slate-500">{an}</p>
                <p className="text-sm font-semibold tabular-nums text-slate-800">{tauxInflation(an).toLocaleString('fr-BE')} %</p>
                <p className="text-[10px] tabular-nums text-slate-500">vie {euroRond(vieQuotidienne(an, hyp).mensuel)}/m</p>
              </div>
            ))}
          </div>
          {inflation.parCategorie.length ? (
            <ul className="space-y-1.5">
              {inflation.parCategorie.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="truncate text-slate-700">{c.nom}</span>
                    <span className={`tabular-nums font-semibold ${c.pct > repInf ? 'text-red-600' : c.pct < 0 ? 'text-green-700' : 'text-slate-600'}`}>{pc(c.pct)}{c.effetAnnuel !== 0 && <span className="ml-1 font-normal text-slate-400">({c.effetAnnuel > 0 ? '+' : ''}{euroRond(c.effetAnnuel)}/an)</span>}</span>
                  </div>
                  <div className="mt-1"><BarreEvolution valeur={c.pct} repere={repInf} /></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Il faut au moins 12 mois d’historique pour mesurer l’évolution de vos factures.</p>
          )}
        </Tuile>

        <Tuile className="lg:col-span-5" titre="Prospective" sous={`${nomScenario[0].toUpperCase()}${nomScenario.slice(1)} · salaires ${hyp.indexation ? 'indexés' : 'figés'} · épargne cumulée fin ${finProspective.annee} : ${finProspective.cumul >= 0 ? '+' : ''}${euroRond(finProspective.cumul)}`} onOuvrir={() => setFen({ type: 'prospective' })} action="Scénarios">
          <LignesAnnees annees={prospective} hauteur={140} />
          <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: COULEUR_REVENUS }} />Revenus</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: COULEUR_DEPENSES }} />Factures + vie quotidienne</span>
            {prospective.some((p) => p.fins.length) && <span className="inline-flex items-center gap-1 text-green-700">● fin d’un engagement</span>}
          </div>
        </Tuile>

        <Tuile className="lg:col-span-3" titre="Revenus" sous={`Qui fait vivre la maison en ${bilan.annee}`} onOuvrir={() => setFen({ type: 'revenus' })}>
          {rv.parPersonne.length ? (
            <>
              <BarrePartage parts={rv.parPersonne} />
              <ul className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-slate-600">
                {rv.parPersonne.map((p) => <li key={p.id} className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: p.couleur }} />{p.nom} {Math.round(p.part)} %</li>)}
              </ul>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Revenus 12 m</p>
                  <p className="flex items-center justify-center gap-0.5 text-sm font-semibold tabular-nums text-slate-800">{rv.evolutionRevenus !== null && (rv.evolutionRevenus >= 0 ? <ArrowUpRight size={14} className="text-green-600" /> : <ArrowDownRight size={14} className="text-red-600" />)}{pc(rv.evolutionRevenus)}</p>
                </div>
                <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Factures 12 m</p>
                  <p className="flex items-center justify-center gap-0.5 text-sm font-semibold tabular-nums text-slate-800">{rv.evolutionDepenses !== null && (rv.evolutionDepenses > 0 ? <ArrowUpRight size={14} className="text-red-600" /> : <ArrowDownRight size={14} className="text-green-600" />)}{pc(rv.evolutionDepenses)}</p>
                </div>
              </div>
              {rv.evolutionRevenus !== null && rv.evolutionDepenses !== null && (
                <p className={`mt-1.5 text-xs ${rv.evolutionDepenses > rv.evolutionRevenus ? 'text-red-600' : 'text-green-700'}`}>
                  {rv.evolutionDepenses > rv.evolutionRevenus ? 'Effet ciseau : les factures montent plus vite que les revenus.' : 'Les revenus suivent : la marge se maintient.'}
                </p>
              )}
            </>
          ) : <p className="text-sm text-slate-500">Aucun revenu encodé.</p>}
        </Tuile>
      </div>

      <p className="text-center text-[11px] text-slate-400">Page consultative : tout est calculé à partir des dépenses et des revenus encodés. Les repères sont indicatifs, ce n’est pas un conseil financier professionnel.</p>

      {/* ================= Fenêtres ================= */}
      <Fenetre ouvert={fen?.type === 'score'} onFermer={fermer} titre={`Santé financière : ${sante.score}/100`} sousTitre={sante.verdict}>
        <Paragraphe>Le score résume sept critères, vie quotidienne (estimée) comprise. Chaque barre montre les points obtenus sur le maximum possible.</Paragraphe>
        <ul className="mt-3 space-y-3">
          {sante.parts.map((p) => (
            <li key={p.id}>
              <div className="flex justify-between text-sm"><span className="font-medium text-slate-800">{p.nom}</span><span className="tabular-nums text-slate-600">{p.points} / {p.max}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${(p.points / p.max) * 100}%`, background: couleurScore((p.points / p.max) * 100) }} /></div>
              <p className="mt-0.5 text-xs text-slate-500">{p.explication}</p>
            </li>
          ))}
        </ul>
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'charges'} onFermer={fermer} titre="Dépenses totales" sousTitre={`(Factures + vie quotidienne estimée) ÷ revenus, année ${bilan.annee} entière`}>
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Bloc label="Revenus" valeur={euroRond(bilan.totalRev)} />
          <Bloc label="Factures suivies" valeur={euroRond(bilan.totalDep)} />
          <Bloc label="Vie quotidienne" valeur={euroRond(bilan.vie.annuel)} />
          <Bloc label="Poids" valeur={tc === null ? '—' : `${Math.round(tc)} %`} />
        </div>
        <SousTitre>Les repères</SousTitre>
        <Paragraphe>Règle 50/30/20 : 50 % des revenus pour les besoins, 30 % pour les envies, 20 % pour l’épargne. Des dépenses totales sous {SEUILS_CHARGES.sain} % laissent donc au moins 20 % d’épargne ; au-delà de {SEUILS_CHARGES.tendu} %, le moindre imprévu se ressent.</Paragraphe>
        <SousTitre>Factures suivies : essentielles et modulables</SousTitre>
        <Paragraphe>
          Les factures seules pèsent <strong>{bilan.tauxFactures === null ? '—' : `${Math.round(bilan.tauxFactures)} %`}</strong> des revenus.
          Essentielles (logement, énergie, assurances, taxes, santé, enfant) : {euroRond(bilan.essentielles)}. Modulables (abonnements, voiture, animaux, autre) : {euroRond(bilan.totalDep - bilan.essentielles)}.
        </Paragraphe>
        {bilan.tauxChargesReguliers !== null && bilan.primes > 0 && (
          <Paragraphe>Sans compter les primes, les dépenses totales pèsent <strong>{Math.round(bilan.tauxChargesReguliers)} %</strong> des revenus réguliers.</Paragraphe>
        )}
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'vie'} onFermer={fermer} titre="Vie quotidienne (estimation)" sousTitre={`Ce que l’appli ne suit pas · ${euroRond(bilan.vie.mensuel)} par mois en ${bilan.annee}, soit ${euroRond(bilan.vie.annuel)} par an`}>
        <Paragraphe>Aucune facture n’est encodée pour ces dépenses : ce sont des montants de référence pour un couple avec un jeune enfant en périphérie bruxelloise. Les deux premiers viennent de toi ; les autres sont estimés et suivent le niveau de vie choisi. Rien n’est enregistré.</Paragraphe>
        <SousTitre>Niveau de vie</SousTitre>
        <div className="flex flex-wrap gap-1.5">
          {NIVEAUX_VIE.map((n) => (
            <button key={n.id} type="button" onClick={() => setHyp((h) => ({ ...h, niveau: n.id }))} className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${hyp.niveau === n.id ? 'bg-violet-700 text-white ring-violet-700' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>{n.nom}{n.facteur !== 1 ? ` (${n.facteur > 1 ? '+' : '−'}${Math.round(Math.abs(n.facteur - 1) * 100)} %)` : ''}</button>
          ))}
        </div>
        <ul className="mt-3 divide-y divide-slate-100">
          {bilan.vie.lignes.map((v) => (
            <li key={v.id} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
              <span className="min-w-0">
                <span className="text-slate-800">{v.nom}</span>
                <span className={`ml-1.5 rounded px-1 py-px text-[10px] font-semibold ${v.indique ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>{v.indique ? 'indiqué' : 'estimé'}</span>
                {v.detail && <span className="block text-xs text-slate-400">{v.detail}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-slate-700">{euroRond(v.mensuel)}/mois</span>
            </li>
          ))}
          <li className="flex justify-between py-2 text-sm font-semibold text-slate-900"><span>Total</span><span className="tabular-nums">{euroRond(bilan.vie.mensuel)}/mois · {euroRond(bilan.vie.annuel)}/an</span></li>
        </ul>
        <SousTitre>Avec l’inflation belge</SousTitre>
        <ul className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((k) => bilan.annee + k).map((an) => (
            <li key={an} className="rounded-lg bg-slate-50 px-2 py-1.5">
              <p className="text-[10px] font-semibold text-slate-500">{an} · {tauxInflation(an, hyp.scenario).toLocaleString('fr-BE')} %</p>
              <p className="text-sm font-semibold tabular-nums text-slate-800">{euroRond(vieQuotidienne(an, hyp).mensuel)}</p>
            </li>
          ))}
        </ul>
        <SousTitre>Le mois type</SousTitre>
        <Paragraphe>
          Revenus réguliers {euroRond(bilan.revMensuel)} − factures lissées {euroRond(bilan.depMensuel)} − vie quotidienne {euroRond(bilan.vie.mensuel)} ={' '}
          <strong className={bilan.epargneSansPrimes >= 0 ? 'text-green-700' : 'text-red-600'}>{euroRond(bilan.epargneSansPrimes / 12)}</strong> par mois, avant les primes ({euroRond(bilan.primes)} sur l’année).
        </Paragraphe>
        <Paragraphe>Envie d’un chiffre plus juste ? Dis-moi tes vrais montants : je les mets à jour dans l’appli.</Paragraphe>
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'inflation'} onFermer={fermer} titre="Coût de la vie : votre inflation" sousTitre={`Mêmes factures, aujourd’hui vs il y a 12 mois · ${pc(inflation.pct)} · ${inflation.effetAnnuel >= 0 ? '+' : ''}${euroRond(inflation.effetAnnuel)}/an`}>
        <Paragraphe>Pour chaque facture en cours depuis au moins un an : le tarif d’aujourd’hui comparé à celui d’il y a 12 mois (factures variables : moyenne des 12 derniers mois vs les 12 précédents). Le trait noir marque l’inflation belge de {bilan.annee} ({repInf.toLocaleString('fr-BE')} %).</Paragraphe>
        <SousTitre>Inflation en Belgique</SousTitre>
        <Paragraphe>
          {Object.entries(INFLATION_PREVUE).map(([an, v]) => `${an} : ${v.toLocaleString('fr-BE')} %`).join(' · ')} · ensuite : {INFLATION_LONG_TERME} % (objectif BCE, hypothèse). Source : {SOURCE_INFLATION}.
          Il n’existe pas d’indice propre à la périphérie bruxelloise : c’est l’indice national qui s’applique, y compris pour l’indexation des salaires.
        </Paragraphe>
        <SousTitre>Vos factures, une par une</SousTitre>
        {inflation.lignes.length ? (
          <ul className="mt-3 divide-y divide-slate-100">
            {inflation.lignes.map((l) => (
              <li key={l.poste.id} className="py-2">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <Link to={lienPoste(l.poste)} className="truncate font-medium text-slate-800 hover:underline">{l.poste.nom}</Link>
                  <span className="shrink-0 tabular-nums text-slate-600">{euroRond(l.avant)} → {euroRond(l.apres)}/mois · <span className={l.pct > repInf ? 'font-semibold text-red-600' : l.pct < 0 ? 'font-semibold text-green-700' : ''}>{pc(l.pct)}</span></span>
                </div>
                <div className="mt-1"><BarreEvolution valeur={l.pct} repere={repInf} /></div>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-slate-500">Pas encore assez d’historique.</p>}
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'solde'} onFermer={fermer} titre={`Épargne estimée ${bilan.annee}`} sousTitre="Année entière : déjà passé + prévu, vie quotidienne estimée">
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
          <Bloc label="Revenus réguliers" valeur={euroRond(bilan.reguliers)} />
          <Bloc label="Primes et divers" valeur={euroRond(bilan.primes)} />
          <Bloc label="Factures suivies" valeur={`− ${euroRond(bilan.totalDep)}`} />
          <Bloc label="Vie quotidienne (estim.)" valeur={`− ${euroRond(bilan.vie.annuel)}`} />
          <Bloc label="Épargne estimée" valeur={`${bilan.epargne > 0 ? '+' : ''}${euroRond(bilan.epargne)}`} ton={bilan.epargne >= 0 ? 'text-green-700' : 'text-red-600'} />
          <Bloc label="Taux d’épargne" valeur={te === null ? '—' : `${Math.round(te)} %`} ton={te >= 20 ? 'text-green-700' : te >= 10 ? 'text-amber-600' : 'text-red-600'} />
        </div>
        <SousTitre>Lecture</SousTitre>
        <Paragraphe>Repère courant : épargner 10 à 20 % des revenus. Ici, l’objectif de 20 % représenterait {euroRond(bilan.totalRev * 0.2)} sur l’année, soit {euroRond((bilan.totalRev * 0.2) / 12)} par mois.</Paragraphe>
        <Paragraphe>Après les factures seules (sans la vie quotidienne), il reste {euroRond(bilan.solde)} : c’est le plafond, jamais atteint en pratique.</Paragraphe>
        <SousTitre>Coussin de sécurité conseillé</SousTitre>
        <Paragraphe>3 à 6 mois de dépenses totales, soit <strong>{euroRond(a.coussin.min)} à {euroRond(a.coussin.max)}</strong>, sur un compte d’épargne disponible à tout moment.</Paragraphe>
        <SousTitre>Virement automatique</SousTitre>
        <Paragraphe>Virer {euroRond(bilan.depMensuel)} par mois sur le compte « factures » couvre toutes les échéances de l’année, même les mois lourds.</Paragraphe>
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'trajectoire'} onFermer={fermer} titre="Trajectoire mois par mois" sousTitre="Revenus − factures − vie quotidienne estimée ; à partir de ce mois-ci, l’épargne cumulée prévue">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="py-1.5 text-left font-semibold">Mois</th><th className="text-right font-semibold">Revenus</th><th className="text-right font-semibold">Factures</th><th className="text-right font-semibold">Solde</th><th className="text-right font-semibold">Cumul</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {serie.map((m) => (
              <tr key={m.cle} className={`${m.prevu ? 'text-slate-500' : 'text-slate-800'} ${m.courant ? 'bg-blue-50' : ''}`}>
                <td className="py-1 capitalize">{nomMoisLong(m.cle)}{lourds.some((l) => l.cle === m.cle) && <span className="ml-1 text-orange-500" title="mois lourd">▲</span>}</td>
                <td className="text-right">{euroRond(m.rev)}</td>
                <td className="text-right">{euroRond(m.dep)}</td>
                <td className={`text-right font-semibold ${m.solde >= 0 ? 'text-green-700' : 'text-red-600'}`}>{m.solde > 0 ? '+' : ''}{euroRond(m.solde)}</td>
                <td className="text-right">{m.cumul === null ? '' : euroRond(m.cumul)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {lourds.length > 0 && (
          <>
            <SousTitre>Mois lourds à venir (▲)</SousTitre>
            <ul className="space-y-1 text-sm text-slate-600">
              {lourds.map((m) => <li key={m.cle}><span className="capitalize">{nomMoisLong(m.cle)}</span> : {euroRond(m.dep)} de factures, soit {euroRond(m.depassement)} de plus que le lissé.</li>)}
            </ul>
            <Paragraphe>Le virement lissé de {euroRond(bilan.depMensuel)} par mois sur le compte « factures » absorbe ces pics sans toucher au reste à vivre.</Paragraphe>
          </>
        )}
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'categories'} onFermer={fermer} titre="Où part l’argent" sousTitre={`Factures ${bilan.annee} par catégorie, en % des revenus`}>
        <ul className="space-y-2.5">
          {repartition.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => ouvrirCategorie(c.id)} className="block w-full text-left">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">{c.nom} <span className="text-xs font-normal text-slate-400">{c.estimee ? 'estimation' : c.essentielle ? 'essentiel' : 'modulable'}</span></span>
                  <span className="tabular-nums text-slate-700">{euroRond(c.valeur)} <span className={`text-xs ${c.depasse ? 'font-semibold text-red-600' : 'text-slate-400'}`}>{c.part === null ? '' : `${Math.round(c.part)} %`}{c.repere ? ` (repère ≤ ${c.repere} %)` : ''}</span></span>
                </div>
                <div className="relative mt-1 h-2 rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.part ?? 0) * 2)}%`, background: c.couleur }} />
                  {c.repere && <div className="absolute -top-0.5 h-3 w-0.5 bg-slate-900" style={{ left: `${Math.min(100, c.repere * 2)}%` }} />}
                </div>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-400">Échelle : la barre entière = 50 % des revenus. Le trait noir = repère indicatif.</p>
      </Fenetre>

      <Fenetre ouvert={!!categorieChoisie} onFermer={fermer} titre={categorieChoisie?.nom || ''} sousTitre={categorieChoisie ? `${euroRond(categorieChoisie.valeur)} en ${bilan.annee}${categorieChoisie.part !== null ? ` · ${Math.round(categorieChoisie.part)} % des revenus` : ''}${categorieChoisie.repere ? ` · repère ≤ ${categorieChoisie.repere} %` : ''}` : ''}>
        {categorieChoisie && (
          <>
            <SousTitre>Les postes</SousTitre>
            <ul className="divide-y divide-slate-100">
              {postes.filter((p) => categoriePrincipale(p) === categorieChoisie.id)
                .map((p) => ({ p, v: totalAnnee(p, bilan.annee, auj) }))
                .filter((x) => x.v > 0)
                .sort((x, y) => y.v - x.v)
                .map(({ p, v }) => (
                  <li key={p.id}>
                    <Link to={lienPoste(p)} className="flex items-baseline justify-between gap-2 py-1.5 text-sm hover:bg-slate-50">
                      <span className="truncate text-slate-800">{p.nom}{p.beneficiaire && <span className="ml-1 text-xs text-slate-400">· {p.beneficiaire}</span>}</span>
                      <span className="shrink-0 tabular-nums text-slate-600">{euroRond(v)}/an · {euroRond(v / 12)}/mois</span>
                    </Link>
                  </li>
                ))}
            </ul>
            {pistes.filter((p) => p.poste && categoriePrincipale(p.poste) === categorieChoisie.id).length > 0 && (
              <>
                <SousTitre>Pistes repérées</SousTitre>
                <div className="-mx-1.5">{pistes.filter((p) => p.poste && categoriePrincipale(p.poste) === categorieChoisie.id).map((p) => <LignePiste key={p.id} p={p} onClick={() => setFen({ type: 'piste', id: p.id })} />)}</div>
              </>
            )}
            <SousTitre>Conseils</SousTitre>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{(CONSEILS[categorieChoisie.id] || []).map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'pistes'} onFermer={fermer} titre="Pistes d’économie" sousTitre={a.gainPotentiel > 0 ? `${euroRond(a.gainPotentiel)} par an chiffrés, plus les pistes à évaluer` : 'À examiner'}>
        <div className="-mx-1.5 space-y-0.5">{pistes.map((p) => <LignePiste key={p.id} p={p} onClick={() => setFen({ type: 'piste', id: p.id, retour: 'pistes' })} />)}</div>
        <p className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><AlertTriangle size={12} className="text-red-600" />fuite (ça coûte déjà)</span>
          <span className="inline-flex items-center gap-1"><Lightbulb size={12} className="text-amber-600" />optimisation possible</span>
          <span className="inline-flex items-center gap-1"><PartyPopper size={12} className="text-green-700" />bonne nouvelle à anticiper</span>
        </p>
      </Fenetre>

      <Fenetre ouvert={!!pisteChoisie} onFermer={() => (fen?.retour ? setFen({ type: fen.retour }) : fermer())} titre={pisteChoisie?.titre || ''} sousTitre={pisteChoisie?.resume}>
        {pisteChoisie && (
          <>
            {pisteChoisie.gainAnnuel > 0 && <p className="mb-3 inline-block rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-700">Enjeu : {euroRond(pisteChoisie.gainAnnuel)} par an</p>}
            <SousTitre>Constat</SousTitre>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{pisteChoisie.details.map((t) => <li key={t}>{t}</li>)}</ul>
            <SousTitre>Que faire</SousTitre>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{pisteChoisie.actions.map((t) => <li key={t}>{t}</li>)}</ol>
            {pisteChoisie.poste && <Link to={lienPoste(pisteChoisie.poste)} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline">Ouvrir le poste « {pisteChoisie.poste.nom} »<ChevronRight size={14} /></Link>}
          </>
        )}
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'prospective'} onFermer={fermer} titre="Prospective" sousTitre="Et si… ? Les hypothèses ne sont pas enregistrées : elles servent juste à explorer.">
        <SousTitre>Inflation</SousTitre>
        <div className="flex flex-wrap gap-1.5">
          {['plan', 0, 2, 3, 5].map((v) => (
            <button key={v} type="button" onClick={() => setHyp((h) => ({ ...h, scenario: v }))} className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${hyp.scenario === v ? 'bg-violet-700 text-white ring-violet-700' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>{v === 'plan' ? 'Bureau du Plan' : `${v} %/an`}</button>
          ))}
        </div>
        <SousTitre>Revenus réguliers</SousTitre>
        <div className="flex flex-wrap gap-1.5">
          {[[true, 'Indexés (suivent l’inflation)'], [false, 'Figés']].map(([v, t]) => (
            <button key={t} type="button" onClick={() => setHyp((h) => ({ ...h, indexation: v }))} className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${hyp.indexation === v ? 'bg-violet-700 text-white ring-violet-700' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>{t}</button>
          ))}
        </div>
        <SousTitre>Niveau de vie quotidienne</SousTitre>
        <div className="flex flex-wrap gap-1.5">
          {NIVEAUX_VIE.map((n) => (
            <button key={n.id} type="button" onClick={() => setHyp((h) => ({ ...h, niveau: n.id }))} className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${hyp.niveau === n.id ? 'bg-violet-700 text-white ring-violet-700' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>{n.nom}{n.facteur !== 1 ? ` (${n.facteur > 1 ? '+' : '−'}${Math.round(Math.abs(n.facteur - 1) * 100)} %)` : ''}</button>
          ))}
        </div>
        <div className="mt-4"><LignesAnnees annees={prospective} hauteur={170} /></div>
        <table className="mt-2 w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="py-1.5 text-left font-semibold">Année</th><th className="text-right font-semibold">Revenus</th><th className="text-right font-semibold">Factures</th><th className="text-right font-semibold">Vie quot.</th><th className="text-right font-semibold">Épargne</th><th className="text-right font-semibold">Cumul</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {prospective.map((p) => (
              <tr key={p.annee}>
                <td className="py-1">{p.annee} <span className="text-xs text-slate-400">{p.inflation.toLocaleString('fr-BE')} %</span>{p.fins.length > 0 && <span className="ml-1 text-xs text-green-700">● {p.fins.map((f) => `fin ${f.nom} (−${euroRond(f.mensuel)}/mois)`).join(', ')}</span>}</td>
                <td className="text-right">{euroRond(p.totalRev)}</td>
                <td className="text-right">{euroRond(p.totalFactures)}</td>
                <td className="text-right">{euroRond(p.vie)}</td>
                <td className={`text-right font-semibold ${p.solde >= 0 ? 'text-green-700' : 'text-red-600'}`}>{p.solde > 0 ? '+' : ''}{euroRond(p.solde)}</td>
                <td className="text-right">{euroRond(p.cumul)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <SousTitre>Comment c’est calculé</SousTitre>
        <Paragraphe>Point de départ : les factures et revenus connus (tarifs, hausses déjà datées, fins de crédits, primes récurrentes). Au-delà de {a.annee}, les factures sont augmentées de l’inflation choisie (par défaut : prévisions du Bureau fédéral du Plan, puis {INFLATION_LONG_TERME} %), tout comme la vie quotidienne estimée ; les revenus réguliers aussi s’ils sont indexés (en Belgique, la plupart des salaires suivent l’index, avec un léger décalage). Le cumul est l’épargne estimée, vie quotidienne déduite.</Paragraphe>
      </Fenetre>

      <Fenetre ouvert={fen?.type === 'revenus'} onFermer={fermer} titre="Revenus" sousTitre={`${euroRond(rv.totalRev)} en ${bilan.annee} (perçu + à venir)`}>
        <BarrePartage parts={rv.parPersonne} />
        <ul className="mt-2 divide-y divide-slate-100">
          {rv.parPersonne.map((p) => (
            <li key={p.id} className="flex justify-between py-1.5 text-sm"><span className="inline-flex items-center gap-1.5 text-slate-800"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.couleur }} />{p.nom}</span><span className="tabular-nums text-slate-600">{euroRond(p.valeur)} · {Math.round(p.part)} %</span></li>
          ))}
        </ul>
        <SousTitre>Primes et divers</SousTitre>
        <Paragraphe>{euroRond(bilan.primes)}, soit {Math.round(bilan.partPrimes)} % des revenus. {bilan.partPrimes > 15 ? 'C’est une part importante : mieux vaut que les factures n’en dépendent pas.' : 'Une part raisonnable : le budget ne repose pas dessus.'}</Paragraphe>
        <SousTitre>Effet ciseau (12 derniers mois vs 12 précédents)</SousTitre>
        {rv.evolutionRevenus !== null ? (
          <Paragraphe>
            Revenus perçus : {euroRond(rv.revAvant)} → {euroRond(rv.revRecent)} ({pc(rv.evolutionRevenus)}). Factures payées : {euroRond(rv.depAvant)} → {euroRond(rv.depRecent)} ({pc(rv.evolutionDepenses)}).{' '}
            {rv.evolutionDepenses > rv.evolutionRevenus ? 'Les factures progressent plus vite : la marge se réduit d’année en année si rien ne change.' : 'Les revenus progressent au moins aussi vite que les factures.'}
          </Paragraphe>
        ) : <Paragraphe>Il faut deux années d’historique pour comparer.</Paragraphe>}
      </Fenetre>
    </div>
  )
}

function Bloc({ label, valeur, ton = 'text-slate-900' }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-0.5 font-display text-lg font-semibold tabular-nums ${ton}`}>{valeur}</p>
    </div>
  )
}
