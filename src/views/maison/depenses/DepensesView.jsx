import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Home, Plus, TrendingUp } from 'lucide-react'
import Modal from '../../../components/ui/Modal.jsx'
import { useDepenses } from './useDepenses.js'
import { Barres, Classement } from '../commun/graphiques.jsx'
import { BoutonPrincipal, Carte, MiseEnPage, PlusDAnalyses, SelecteurPeriode, Stat, StatsAnnee } from '../commun/composants.jsx'
import { Pastille } from './Pastille.jsx'
import { FormulairePoste } from './formulaires.jsx'
import PosteDetail from './PosteDetail.jsx'
import { MoisEnGrand, extremes } from '../commun/MoisEnGrand.jsx'
import {
  CATEGORIES, anneeDe, anneesCouvertes, anneesFutures, toutesDepensesPrevues, aujourdhui, beneficiairesConnus, categorie, categoriePrincipale, categoriesDe, restantAPayer, changementsRecents, totalAnnee, dateLisible, situationAnnee, prixPourAnnee, infoDates, euro,
  euroRond, grouper, moisDe, nomFrequence, pourcent, toutesDepenses, total, variationTotale,
} from './depensesCalc.js'

// =============================================================
//  Compta Maison › Dépenses et frais (volet « Dépenses »).
//  /<profil>/maison/depenses             = résumé et liste des postes
//  /<profil>/maison/depenses/<id poste>  = page dédiée à un poste
// =============================================================

const MOIS_COURTS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MOIS_LONGS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

function Resume({ postes: tousPostes, chemin }) {
  const auj = aujourdhui()
  const anneeCourante = anneeDe(auj)
  const [filtre, setFiltre] = useState('toutes') // catégorie (même secondaire) qui filtre tout le résumé
  const categoriesUtilisees = CATEGORIES.filter((c) => tousPostes.some((p) => categoriesDe(p).includes(c.id)))
  const postes = filtre === 'toutes' ? tousPostes : tousPostes.filter((p) => categoriesDe(p).includes(filtre))
  const annees = useMemo(() => anneesCouvertes(tousPostes, auj), [tousPostes, auj])
  const futures = useMemo(() => anneesFutures(tousPostes, auj), [tousPostes, auj])
  const [periode, setPeriodeBrut] = useState(String(anneeCourante)) // 'tout' ou une année
  const [anneeGraph, setAnneeGraph] = useState(null) // année du graphique mensuel (swipe) ; null = celle de la période
  const setPeriode = (v) => { setPeriodeBrut(v); setAnneeGraph(null) }
  const [tousPostes_, setTousPostes_] = useState(false) // classements : tout afficher
  const anneeVue = periode === 'tout' ? null : Number(periode)
  const prevision = anneeVue !== null && anneeVue > anneeCourante

  // Une année est toujours vue ENTIÈRE : déjà payé + à venir. Montant lissé = ce total ÷ 12.
  const depenses = useMemo(() => toutesDepenses(postes, auj), [postes, auj]) // payé jusqu'à aujourd'hui (vue « Tout »)
  const entiereVue = useMemo(() => (anneeVue ? toutesDepensesPrevues(postes, anneeVue, auj) : []), [postes, anneeVue, auj])
  const dansPeriode = anneeVue ? entiereVue : depenses
  // Graphique mensuel swipable : année précédente, année en cours, puis les années à venir
  const anneeG = anneeVue ? (anneeGraph ?? anneeVue) : null
  const anneesGraph = useMemo(
    () => [...new Set([anneeCourante - 1, anneeCourante, ...futures, ...(anneeVue ? [anneeVue] : [])])].sort((a, b) => a - b),
    [anneeCourante, futures, anneeVue]
  )
  const idxG = anneesGraph.indexOf(anneeG)
  const entiereGraph = useMemo(() => (anneeG ? toutesDepensesPrevues(postes, anneeG, auj) : []), [postes, anneeG, auj])
  const totalGraph = total(entiereGraph)
  const allerAnnee = (delta) => {
    const a = anneesGraph[idxG + delta]
    if (a != null) setAnneeGraph(a)
  }
  const [toucheX, setToucheX] = useState(null)
  const finTouche = (e) => {
    if (toucheX == null) return
    const dx = e.changedTouches[0].clientX - toucheX
    setToucheX(null)
    if (Math.abs(dx) > 50) allerAnnee(dx < 0 ? 1 : -1)
  }
  const totalPeriode = total(dansPeriode)
  const [enGrand, setEnGrand] = useState(false) // « Mois par mois » en grand (fenêtre)
  const dejaPaye = total(entiereVue.filter((d) => !d.prevu))
  const anneeListe = anneeVue || anneeCourante // année du montant lissé affiché dans la liste des postes

  // Graphique : mois de l'année choisie, ou années si « Tout »
  const donneesGraphique = useMemo(() => {
    // pour chaque catégorie : la part déjà payée, puis la part à venir (barre plus claire)
    const segmentsDe = (liste) =>
      CATEGORIES.flatMap((c) => [
        { couleur: c.couleur, nom: c.nom, valeur: total(liste.filter((d) => d.categorie === c.id && !d.prevu)) },
        { couleur: c.couleur, nom: c.nom, prevu: true, valeur: total(liste.filter((d) => d.categorie === c.id && d.prevu)) },
      ])
    if (periode === 'tout') {
      return annees.map((a) => {
        const liste = depenses.filter((d) => anneeDe(d.date) === a)
        return { cle: String(a), label: String(a), court: String(a), total: total(liste), segments: segmentsDe(liste) }
      })
    }
    // année entière (payé + à venir) : les mois futurs ne sont pas vides
    const source = entiereGraph
    const parMois = grouper(source, true)
    return Array.from({ length: 12 }, (_, i) => {
      const cle = `${anneeG}-${String(i + 1).padStart(2, '0')}`
      const liste = source.filter((d) => d.date.startsWith(cle))
      return { cle, label: `${MOIS_LONGS[i]} ${anneeG}`, court: MOIS_COURTS[i], total: parMois[cle] || 0, segments: segmentsDe(liste) }
    })
  }, [periode, annees, depenses, entiereGraph, anneeG])

  const parCategorie = CATEGORIES
    .map((c) => ({ cle: c.id, nom: c.nom, couleur: c.couleur, valeur: total(dansPeriode.filter((d) => d.categorie === c.id)) }))
    .filter((l) => l.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .map((l) => ({ ...l, detail: totalPeriode ? `${Math.round((l.valeur / totalPeriode) * 100)} %` : '' }))

  const classementPostes = postes
    .map((p) => ({ p, valeur: total(dansPeriode.filter((d) => d.poste === p.id)) }))
    .filter((x) => x.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .map(({ p, valeur }) => ({ cle: p.id, nom: p.nom, valeur, couleur: categorie(categoriePrincipale(p)).couleur, onClick: () => chemin.ouvrir(p.id) }))

  // Année après année
  const totauxAnnees = [...annees, ...futures].map((a) => {
    const valeur = total(toutesDepensesPrevues(postes, a, auj))
    return { annee: a, valeur, complet: valeur, prevu: a > anneeCourante }
  })
  const donneesAnnees = totauxAnnees.map((t) => ({
    cle: String(t.annee), label: t.prevu ? `${t.annee} (prévision)` : String(t.annee), court: String(t.annee), total: t.valeur, prevu: t.prevu,
    segments: [{ couleur: '#257de0', nom: '', valeur: t.valeur }],
  }))

  const parBeneficiaire = Object.entries(
    dansPeriode.reduce((acc, d) => {
      const nom = d.beneficiaire || 'Non précisé'
      acc[nom] = (acc[nom] || 0) + d.montant
      return acc
    }, {})
  )
    .map(([nom, valeur]) => ({ cle: nom, nom, valeur, couleur: nom === 'Non précisé' ? '#cbd5e1' : '#257de0', detail: totalPeriode ? `${Math.round((valeur / totalPeriode) * 100)} %` : '' }))
    .sort((a, b) => b.valeur - a.valeur)
  const aDesBeneficiaires = postes.some((p) => (p.beneficiaire || '').trim())

  const engagements = postes
    .map((p) => ({ p, ...restantAPayer(p, auj) }))
    .filter((e) => e.nombre > 0)
    .sort((a, b) => a.p.fin.localeCompare(b.p.fin))

  const hausses = changementsRecents(postes, 12, auj)

  // Montant lissé d'un poste : son total de l'année entière ÷ 12 (même règle que partout)
  const lisse = (p) => totalAnnee(p, anneeListe, auj) / 12

  // Liste des postes par catégorie, selon l'ANNÉE affichée (pas selon aujourd'hui) :
  // un poste qui s'arrête en 2026 n'apparaît plus dans les catégories de 2027, un poste qui
  // commence en 2027 y apparaît. Les postes hors de l'année sont listés à part, sans montant.
  const actifs = postes.filter((p) => situationAnnee(p, anneeListe) === 'annee')
  const aVenir = postes.filter((p) => situationAnnee(p, anneeListe) === 'futur')
  const termines = postes.filter((p) => situationAnnee(p, anneeListe) === 'termine')

  // ---- « Mois par mois » en grand : chaque mois, ce qui est payé / à venir, et chaque paiement
  const nomsPostes = Object.fromEntries(postes.map((p) => [p.id, p]))
  const lisseGraph = totalGraph / 12
  const moisGrand = donneesGraphique.length === 12 && anneeG ? donneesGraphique.map((d, i) => {
    const liste = entiereGraph.filter((x) => x.date.startsWith(d.cle))
    const paye = total(liste.filter((x) => !x.prevu))
    const tot = total(liste)
    return {
      cle: d.cle, label: MOIS_LONGS[i], prevu: liste.length > 0 && liste.every((x) => x.prevu),
      valeurs: { paye, aVenir: tot - paye, total: tot, ecart: lisseGraph - tot },
      elements: [...liste].sort((a, b) => a.date.localeCompare(b.date) || b.montant - a.montant).map((x, k) => ({
        cle: `${x.poste}-${x.date}-${k}`, date: x.date, montant: x.montant, prevu: x.prevu,
        nom: nomsPostes[x.poste]?.nom || 'Poste', couleur: categorie(x.categorie).couleur,
        sous: [categorie(x.categorie).nom, x.beneficiaire].filter(Boolean).join(' · '),
      })),
    }
  }) : []
  const ext = extremes(moisGrand, 'total')

  return (
    <div className="space-y-4">
      <SelecteurPeriode
        courante={anneeCourante}
        passees={annees.filter((a) => a < anneeCourante)}
        futures={futures}
        valeur={periode}
        onChange={setPeriode}
        avecTout={annees.length > 1}
      />

      {categoriesUtilisees.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {[{ id: 'toutes', nom: 'Toutes les catégories', couleur: null }, ...categoriesUtilisees].map((c) => (
            <button key={c.id} type="button" onClick={() => setFiltre(c.id)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold ring-1 ${filtre === c.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200'}`}>
              {c.couleur && <span className="h-2 w-2 rounded-full" style={{ background: c.couleur }} />}{c.nom}
            </button>
          ))}
        </div>
      )}

      {prevision && (
        <p className="rounded-lg border border-slate-200 border-l-4 border-l-blue-500 bg-white px-4 py-2.5 text-sm text-slate-600">
          <strong className="text-slate-900">Prévision {periode}.</strong> Tarifs actuels reconduits, hausses déjà datées et fins de crédit comprises. Les postes à factures variables gardent leur moyenne actuelle.
        </p>
      )}

      {anneeVue ? (
        <StatsAnnee
          annee={anneeVue} anneeCourante={anneeCourante} totalAnnee={totalPeriode} fait={dejaPaye}
          explication={`Montant lissé = total de l’année ${anneeVue} ÷ 12. Si tu mets ce montant chaque mois sur ton compte factures pendant l’année, tout est couvert.`}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Dépensé depuis le début" valeur={euroRond(totalPeriode)} detail="tout ce qui est déjà payé" />
        </div>
      )}

      <MiseEnPage
        principal={<>
    <Carte onAgrandir={anneeVue ? () => setEnGrand(true) : null} titre={periode === 'tout' ? 'Année par année' : `Mois par mois en ${anneeG}`} aide={anneeVue ? 'Glisse le graphique pour changer d’année. Barres claires = à venir. Ligne = montant lissé par mois.' : 'Couleurs = catégories.'}>
            {anneeVue && (
              <div className="mb-2 flex items-center justify-between">
                <button type="button" onClick={() => allerAnnee(-1)} disabled={idxG <= 0} aria-label="Année précédente" className="rounded-md p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-30"><ChevronLeft size={18} /></button>
                <span className="text-sm font-semibold text-slate-800">{anneeG}{anneeG === anneeCourante ? ' (en cours)' : anneeG > anneeCourante ? ' (prévision)' : ''}</span>
                <button type="button" onClick={() => allerAnnee(1)} disabled={idxG >= anneesGraph.length - 1} aria-label="Année suivante" className="rounded-md p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-30"><ChevronRight size={18} /></button>
              </div>
            )}
            <div style={{ touchAction: 'pan-y' }} onTouchStart={anneeVue ? (e) => setToucheX(e.touches[0].clientX) : undefined} onTouchEnd={anneeVue ? finTouche : undefined}>
              <Barres key={anneeG || 'tout'} donnees={donneesGraphique} titre="Touche une barre pour voir le détail" reference={anneeVue ? totalGraph / 12 : null} libelleReference="Lissé" />
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {CATEGORIES.filter((c) => parCategorie.some((l) => l.cle === c.id)).map((c) => (
                <li key={c.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: c.couleur }} />{c.nom}
                </li>
              ))}
            </ul>
          </Carte>
        </>}
        liste={<>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <header className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tous les postes</h2>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Lissé par mois · {anneeListe}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">Chaque ligne = total {anneeListe} du poste ÷ 12 (un poste qui commence ou s’arrête en cours d’année ne compte que ses paiements de {anneeListe}). Le total en bas est le montant à mettre de côté. Les postes « hors {anneeListe} » plus bas ne comptent pas.</p>
            </header>
            {CATEGORIES.map((c) => {
              const ici = actifs.filter((p) => categoriePrincipale(p) === c.id)
              if (!ici.length) return null
              return (
                <div key={c.id}>
                  <p className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><Pastille id={c.id} />{c.nom}</span>
                    <span className="tabular-nums">{euroRond(ici.reduce((s, p) => s + lisse(p), 0))}</span>
                  </p>
                  <ul className="divide-y divide-slate-100 border-b border-slate-200">
                    {ici.map((p) => <LignePoste key={p.id} poste={p} auj={auj} annee={anneeListe} lisse={lisse(p)} onOuvrir={() => chemin.ouvrir(p.id)} />)}
                  </ul>
                </div>
              )
            })}
            {aVenir.length > 0 && (
              <div>
                <p className="border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Commencent après {anneeListe} · pas comptés</p>
                <ul className="divide-y divide-slate-100 border-b border-slate-200">
                  {aVenir.map((p) => <LignePoste key={p.id} poste={p} auj={auj} annee={anneeListe} horsAnnee onOuvrir={() => chemin.ouvrir(p.id)} />)}
                </ul>
              </div>
            )}
            {termines.length > 0 && (
              <div>
                <p className="border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Terminés avant {anneeListe} · pas comptés</p>
                <ul className="divide-y divide-slate-100 border-b border-slate-200">
                  {termines.map((p) => <LignePoste key={p.id} poste={p} auj={auj} annee={anneeListe} horsAnnee onOuvrir={() => chemin.ouvrir(p.id)} />)}
                </ul>
              </div>
            )}
            <p className="flex items-center justify-between bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
              <span>À mettre de côté par mois ({anneeListe})</span>
              <span className="tabular-nums">{euroRond(actifs.reduce((s, p) => s + lisse(p), 0))}</span>
            </p>
          </section>
        </>}
        analyses={<PlusDAnalyses>
    {parCategorie.length > 0 && (
            <Carte titre="Où va l’argent ?" aide={periode === 'tout' ? 'Depuis le début.' : `En ${periode}${anneeVue >= anneeCourante ? ' (payé + à venir)' : ''}.`}>
              <Classement lignes={parCategorie} />
            </Carte>
          )}

          {aDesBeneficiaires && parBeneficiaire.length > 0 && (
            <Carte repliable titre="À qui je paie" aide={periode === 'tout' ? 'Depuis le début.' : `En ${periode}${anneeVue >= anneeCourante ? ' (payé + à venir)' : ''}.`}>
              <Classement lignes={tousPostes_ ? parBeneficiaire : parBeneficiaire.slice(0, 8)} />
              {parBeneficiaire.length > 8 && <VoirTout ouvert={tousPostes_} onClick={() => setTousPostes_((v) => !v)} reste={parBeneficiaire.length - 8} />}
            </Carte>
          )}

          {engagements.length > 0 && (
            <Carte repliable titre="Crédits et engagements en cours" aide="Ce qu’il reste à payer jusqu’à la date de fin.">
              <ul className="divide-y divide-slate-200">
                {engagements.map((e) => (
                  <li key={e.p.id}>
                    <button type="button" onClick={() => chemin.ouvrir(e.p.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-800">{e.p.nom}</span>
                        <span className="block text-xs text-slate-500">{e.nombre} paiement{e.nombre > 1 ? 's' : ''} · jusqu’au {dateLisible(e.p.fin)}</span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-800">{euroRond(e.montant)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-semibold text-slate-700">
                <span>Total restant</span><span className="tabular-nums">{euroRond(engagements.reduce((s, e) => s + e.montant, 0))}</span>
              </p>
            </Carte>
          )}

          {classementPostes.length > 0 && (
            <Carte repliable titre="Ce qui coûte le plus" aide="Touche un poste pour ouvrir sa page.">
              <Classement lignes={tousPostes_ ? classementPostes : classementPostes.slice(0, 8)} />
              {classementPostes.length > 8 && <VoirTout ouvert={tousPostes_} onClick={() => setTousPostes_((v) => !v)} reste={classementPostes.length - 8} />}
            </Carte>
          )}

          {totauxAnnees.length > 1 && (
            <Carte repliable titre="Vue sur le long terme" aide="Les années à venir sont des prévisions (barres plus claires).">
              <Barres donnees={donneesAnnees} titre="Total payé chaque année" />
              <ul className="mt-2 space-y-1 text-sm">
                {totauxAnnees.map((t, i) => {
                  const prec = i > 0 ? totauxAnnees[i - 1].complet : 0
                  const pct = prec ? ((t.valeur - prec) / prec) * 100 : null
                  return (
                    <li key={t.annee} className="flex items-center justify-between">
                      <span className="text-slate-600">{t.annee}{t.annee === anneeCourante ? ' (en cours)' : t.prevu ? ' (prévision)' : ''}</span>
                      <span className="tabular-nums text-slate-800">
                        {euroRond(t.valeur)}
                        {pct != null && t.annee !== anneeCourante && <span className={`ml-2 text-xs font-semibold ${pct > 0 ? 'text-red-600' : 'text-green-700'}`}>{pourcent(pct)}</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Carte>
          )}

          {hausses.length > 0 && (
            <Carte titre="Changements de prix récents" aide="Sur les 12 derniers mois.">
              <ul className="divide-y divide-slate-200">
                {hausses.map((h) => (
                  <li key={h.id}>
                    <button type="button" onClick={() => chemin.ouvrir(h.poste.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-800">{h.poste.nom}</span>
                        <span className="block text-xs text-slate-500">{euro(h.avant)} → {euro(h.apres)} · {dateLisible(h.depuis)}</span>
                      </span>
                      <span className={`text-sm font-semibold ${h.pct > 0 ? 'text-red-600' : 'text-green-700'}`}>{pourcent(h.pct)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </PlusDAnalyses>}
      />

      {anneeVue && (
        <MoisEnGrand
          ouvert={enGrand} onFermer={() => setEnGrand(false)}
          titre={`Dépenses mois par mois · ${anneeG}`}
          sousTitre={`${anneeG === anneeCourante ? 'Payé + à venir' : anneeG > anneeCourante ? 'Prévision' : 'Réel'}${filtre !== 'toutes' ? ` · catégorie ${categorie(filtre).nom}` : ''} · ligne pointillée = lissé par mois`}
          entete={(
            <span className="inline-flex items-center gap-1">
              <button type="button" onClick={() => allerAnnee(-1)} disabled={idxG <= 0} aria-label="Année précédente" className="rounded-md p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-30"><ChevronLeft size={18} /></button>
              <button type="button" onClick={() => allerAnnee(1)} disabled={idxG >= anneesGraph.length - 1} aria-label="Année suivante" className="rounded-md p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-30"><ChevronRight size={18} /></button>
            </span>
          )}
          graphique={({ choix, onChoisir }) => (
            <>
              <Barres key={anneeG} donnees={donneesGraphique} hauteur={320} valeurs choix={choix} onChoisir={onChoisir} titre="Touche une barre : le mois s’ouvre dans le tableau" reference={lisseGraph} libelleReference="Lissé" />
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {CATEGORIES.filter((c) => entiereGraph.some((x) => x.categorie === c.id)).map((c) => (
                  <li key={c.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: c.couleur }} />{c.nom}</li>
                ))}
              </ul>
            </>
          )}
          resume={[
            { label: `Total ${anneeG}`, valeur: euroRond(totalGraph), detail: anneeG === anneeCourante ? `${euroRond(total(entiereGraph.filter((x) => !x.prevu)))} déjà payé` : undefined },
            { label: 'Lissé par mois', valeur: euroRond(lisseGraph), detail: 'à mettre de côté' },
            { label: 'Mois le plus lourd', valeur: ext.haut ? euroRond(ext.haut.valeurs.total) : '—', detail: ext.haut?.label, ton: 'text-red-600' },
            { label: 'Mois le plus léger', valeur: ext.bas ? euroRond(ext.bas.valeurs.total) : '—', detail: ext.bas?.label, ton: 'text-green-700' },
          ]}
          colonnes={[
            { id: 'paye', nom: 'Payé' },
            { id: 'aVenir', nom: 'À venir' },
            { id: 'total', nom: 'Total' },
            { id: 'ecart', nom: 'Vs lissé', signe: true },
          ]}
          mois={moisGrand}
          pied={{ paye: total(entiereGraph.filter((x) => !x.prevu)), aVenir: total(entiereGraph.filter((x) => x.prevu)), total: totalGraph, ecart: null }}
          aide="Vs lissé : vert = mois plus léger que le lissé (l’argent mis de côté s’accumule), rouge = mois plus lourd (on puise dans la réserve). Touche un mois pour voir chaque paiement."
        />
      )}
    </div>
  )
}

function VoirTout({ ouvert, onClick, reste }) {
  return (
    <button type="button" onClick={onClick} className="mt-3 w-full rounded-md border border-slate-200 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
      {ouvert ? 'Réduire' : `Voir les ${reste} autres`}
    </button>
  )
}

function LignePoste({ poste, auj, annee, lisse, horsAnnee = false, onOuvrir }) {
  const fixe = poste.mode === 'fixe'
  const v = variationTotale(poste, auj)
  const compte = !horsAnnee && lisse > 0.005
  return (
    <li>
      <button type="button" onClick={onOuvrir} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 ${compte ? '' : 'opacity-60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{poste.nom}</span>
          <span className="block text-xs text-slate-500">
            {poste.beneficiaire ? `${poste.beneficiaire} · ` : ''}
            {fixe ? `${euro(prixPourAnnee(poste, annee, auj))} · ${nomFrequence(poste.frequence).toLowerCase()}` : 'Factures variables'}
            {infoDates(poste, auj)}
            {fixe && v != null && Math.abs(v) >= 0.05 && <span className={v > 0 ? ' text-red-600' : ' text-green-700'}> · {pourcent(v)} depuis le début</span>}
          </span>
        </span>
        <span className="shrink-0 text-sm tabular-nums text-slate-600">{compte ? euroRond(lisse) : '—'}</span>
        <ChevronRight size={16} className="shrink-0 text-slate-300" />
      </button>
    </li>
  )
}

export default function DepensesView({ posteId }) {
  const { postes, chargement, erreur, profilId, ajouter, modifier, supprimer } = useDepenses()
  const navigate = useNavigate()
  const [nouveau, setNouveau] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [erreurForm, setErreurForm] = useState('')

  const beneficiaires = useMemo(() => beneficiairesConnus(postes), [postes])
  const base = `/${profilId}/maison/depenses`
  const poste = posteId ? postes.find((p) => p.id === posteId) : null
  const chemin = { ouvrir: (id) => navigate(`${base}/${id}`) }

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
    if (poste) return <PosteDetail key={poste.id} poste={poste} beneficiaires={beneficiaires} modifier={modifier} supprimer={supprimer} dupliquer={async (champs) => navigate(`${base}/${await ajouter(champs)}`)} cheminListe={base} onRetour={() => navigate(base)} />
    return (
      <div>
        <Link to={base} className="inline-flex items-center gap-1.5 text-sm text-slate-500"><ArrowLeft size={16} /> Dépenses et frais</Link>
        <p className="mt-6 text-slate-600">Ce poste n’existe plus.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Dépenses et frais</h2>
          <p className="text-sm text-slate-500">
            {chargement ? 'Chargement…' : postes.length ? `${postes.length} poste${postes.length > 1 ? 's' : ''} suivi${postes.length > 1 ? 's' : ''}` : 'Factures, abonnements, crédits…'}
          </p>
        </div>
        {postes.length > 0 && (
          <BoutonPrincipal onClick={() => setNouveau(true)} className="inline-flex shrink-0 items-center gap-1.5">
            <Plus size={16} strokeWidth={2.5} /> Poste
          </BoutonPrincipal>
        )}
      </div>
      {erreur && <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
      {!chargement && postes.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center">
          <Home className="mx-auto text-slate-400" size={36} />
          <h3 className="mt-3 text-lg font-semibold text-slate-800">Commence par un premier poste</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Un poste = une dépense régulière ou une facture : Verisure, électricité, assurance habitation, internet…
            Quand un prix augmente, tu ajoutes le nouveau tarif et les années passées restent intactes.
          </p>
          <BoutonPrincipal onClick={() => setNouveau(true)} className="mt-4">Ajouter un poste</BoutonPrincipal>
        </div>
      ) : (
        !chargement && <Resume postes={postes} chemin={chemin} />
      )}

      <Modal open={nouveau} onClose={() => setNouveau(false)} title="Nouveau poste">
        {nouveau && (
          <>
            <FormulairePoste beneficiaires={beneficiaires} onEnregistrer={creer} enCours={enCours} />
            {erreurForm && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreurForm}</p>}
          </>
        )}
      </Modal>
    </div>
  )
}
