import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Home, Plus, TrendingUp } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'
import { trouverProfil } from '../../config/profils.js'
import { useMaison } from './useMaison.js'
import { Barres, Classement } from './graphiques.jsx'
import { BoutonPrincipal, Carte, Pastille, Stat } from './composants.jsx'
import { FormulairePoste } from './formulaires.jsx'
import PosteDetail from './PosteDetail.jsx'
import {
  CATEGORIES, anneeDe, anneesCouvertes, anneesFutures, toutesDepensesPrevues, aujourdhui, beneficiairesConnus, categorie, categoriePrincipale, categoriesDe, restantAPayer, changementsRecents, coutMensuelActuel, dateLisible, estActif, euro,
  euroRond, grouper, moisDe, nomFrequence, pourcent, prixActuel, toutesDepenses, total, variationTotale,
} from './maisonCalc.js'

// =============================================================
//  Compta Maison : suivi des finances de la maison, partagé entre
//  Maxence et Julie (/maxence/maison, /julie/maison).
//  /<profil>/maison/<id du poste> = page dédiée à un poste.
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
  const [periode, setPeriode] = useState(String(anneeCourante)) // 'tout' ou une année
  const [tousPostes_, setTousPostes_] = useState(false) // classements : tout afficher
  const prevision = periode !== 'tout' && Number(periode) > anneeCourante

  const depenses = useMemo(() => toutesDepenses(postes, auj), [postes, auj])
  const prevues = useMemo(() => (prevision ? toutesDepensesPrevues(postes, Number(periode), auj) : []), [prevision, postes, periode, auj])
  const entiereCourante = useMemo(() => toutesDepensesPrevues(postes, anneeCourante, auj), [postes, anneeCourante, auj])
  const prevuAnneeCourante = total(entiereCourante)
  const parNom = useMemo(() => Object.fromEntries(postes.map((p) => [p.id, p])), [postes])
  const dansPeriode = prevision ? prevues : periode === 'tout' ? depenses : depenses.filter((d) => anneeDe(d.date) === Number(periode))
  const totalPeriode = total(dansPeriode)

  // Nombre de mois couverts par la période (pour la moyenne)
  const premiere = depenses.map((d) => d.date).sort()[0]
  let nbMois = 1
  if (prevision) nbMois = 12
  else if (premiere) {
    const debutA = periode === 'tout' ? anneeDe(premiere) : Number(periode)
    const debutM = debutA === anneeDe(premiere) ? moisDe(premiere) : 1
    const finA = periode === 'tout' ? anneeCourante : Number(periode)
    const finM = finA === anneeCourante ? moisDe(auj) : 12
    nbMois = Math.max(1, (finA - debutA) * 12 + (finM - debutM) + 1)
  }

  const mensuelActuel = postes.reduce((s, p) => s + coutMensuelActuel(p, auj), 0)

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
    // année en cours : on ajoute les échéances encore à venir pour que les mois futurs ne soient pas vides
    const source = prevision ? prevues : Number(periode) === anneeCourante ? entiereCourante : dansPeriode
    const parMois = grouper(source, true)
    return Array.from({ length: 12 }, (_, i) => {
      const cle = `${periode}-${String(i + 1).padStart(2, '0')}`
      const liste = source.filter((d) => d.date.startsWith(cle))
      return { cle, label: `${MOIS_LONGS[i]} ${periode}`, court: MOIS_COURTS[i], total: parMois[cle] || 0, segments: segmentsDe(liste) }
    })
  }, [periode, annees, depenses, dansPeriode, prevision, prevues, entiereCourante, anneeCourante])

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
  const totauxAnnees = [
    ...annees.map((a) => {
      const valeur = total(depenses.filter((d) => anneeDe(d.date) === a))
      return { annee: a, valeur, complet: a === anneeCourante ? prevuAnneeCourante : valeur }
    }),
    ...futures.map((a) => ({ annee: a, valeur: total(toutesDepensesPrevues(postes, a, auj)), prevu: true, complet: total(toutesDepensesPrevues(postes, a, auj)) })),
  ]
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

  // Liste des postes par catégorie
  const actifs = postes.filter((p) => estActif(p, auj))
  const termines = postes.filter((p) => !estActif(p, auj))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Période">
        {[...futures].reverse().concat([...annees].reverse()).map((a) => (
          <button key={a} type="button" onClick={() => setPeriode(String(a))} className={`rounded-md px-3 py-1.5 text-sm font-semibold ring-1 ${periode === String(a) ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}>{a}{a > anneeCourante && <span className="ml-1 text-[10px] font-medium uppercase opacity-70">prév.</span>}</button>
        ))}
        {annees.length > 1 && (
          <button type="button" onClick={() => setPeriode('tout')} className={`rounded-md px-3 py-1.5 text-sm font-semibold ring-1 ${periode === 'tout' ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}>Tout</button>
        )}
      </div>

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

      <div className="grid grid-cols-2 gap-3">
        <Stat
          label={periode === 'tout' ? 'Dépensé au total' : prevision ? `Prévu en ${periode}` : `Dépensé en ${periode}`}
          valeur={euroRond(totalPeriode)}
          detail={periode === String(anneeCourante) ? `depuis le 1er janvier · prévu sur l’année : ${euroRond(prevuAnneeCourante)}` : undefined}
        />
        <Stat label="Moyenne par mois" valeur={euroRond(totalPeriode / nbMois)} detail={`sur ${nbMois} mois`} />
        <Stat label="Coût mensuel actuel" valeur={euroRond(mensuelActuel)} detail="tous les postes en cours" />
        <Stat label="Coût annuel actuel" valeur={euroRond(mensuelActuel * 12)} detail="au rythme d’aujourd’hui" />
      </div>

      <Carte titre={periode === 'tout' ? 'Année par année' : `Mois par mois en ${periode}`} aide="Couleurs = catégories.">
        <Barres donnees={donneesGraphique} titre="Touche une barre pour voir le détail" />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {CATEGORIES.filter((c) => parCategorie.some((l) => l.cle === c.id)).map((c) => (
            <li key={c.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: c.couleur }} />{c.nom}
            </li>
          ))}
        </ul>
      </Carte>

      {parCategorie.length > 0 && (
        <Carte titre="Où va l’argent ?" aide={periode === 'tout' ? 'Depuis le début.' : `En ${periode}.`}>
          <Classement lignes={parCategorie} />
        </Carte>
      )}

      {aDesBeneficiaires && parBeneficiaire.length > 0 && (
        <Carte titre="À qui je paie" aide={periode === 'tout' ? 'Depuis le début.' : `En ${periode}.`}>
          <Classement lignes={tousPostes_ ? parBeneficiaire : parBeneficiaire.slice(0, 8)} />
          {parBeneficiaire.length > 8 && <VoirTout ouvert={tousPostes_} onClick={() => setTousPostes_((v) => !v)} reste={parBeneficiaire.length - 8} />}
        </Carte>
      )}

      {engagements.length > 0 && (
        <Carte titre="Crédits et engagements en cours" aide="Ce qu’il reste à payer jusqu’à la date de fin.">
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
        <Carte titre="Ce qui coûte le plus" aide="Touche un poste pour ouvrir sa page.">
          <Classement lignes={tousPostes_ ? classementPostes : classementPostes.slice(0, 8)} />
          {classementPostes.length > 8 && <VoirTout ouvert={tousPostes_} onClick={() => setTousPostes_((v) => !v)} reste={classementPostes.length - 8} />}
        </Carte>
      )}

      {totauxAnnees.length > 1 && (
        <Carte titre="Vue sur le long terme" aide="Les années à venir sont des prévisions (barres plus claires).">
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

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tous les postes</h2>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Par mois</span>
        </header>
        {CATEGORIES.map((c) => {
          const ici = actifs.filter((p) => categoriePrincipale(p) === c.id)
          if (!ici.length) return null
          const sousTotal = ici.reduce((s, p) => s + coutMensuelActuel(p, auj), 0)
          return (
            <div key={c.id}>
              <p className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5"><Pastille id={c.id} />{c.nom}</span>
                <span className="tabular-nums">{euroRond(sousTotal)}</span>
              </p>
              <ul className="divide-y divide-slate-100 border-b border-slate-200">
                {ici.map((p) => <LignePoste key={p.id} poste={p} auj={auj} onOuvrir={() => chemin.ouvrir(p.id)} />)}
              </ul>
            </div>
          )
        })}
        <p className="flex items-center justify-between bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
          <span>Total mensuel</span>
          <span className="tabular-nums">{euroRond(actifs.reduce((s, p) => s + coutMensuelActuel(p, auj), 0))}</span>
        </p>
        {termines.length > 0 && (
          <div>
            <p className="border-b border-t border-slate-200 bg-slate-50/60 px-4 py-1.5 text-xs font-semibold text-slate-500">Terminés</p>
            <ul className="divide-y divide-slate-100">
              {termines.map((p) => <LignePoste key={p.id} poste={p} auj={auj} onOuvrir={() => chemin.ouvrir(p.id)} />)}
            </ul>
          </div>
        )}
      </section>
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

function LignePoste({ poste, auj, onOuvrir }) {
  const fixe = poste.mode === 'fixe'
  const v = variationTotale(poste, auj)
  return (
    <li>
      <button type="button" onClick={onOuvrir} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 ${estActif(poste, auj) ? '' : 'opacity-60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{poste.nom}</span>
          <span className="block text-xs text-slate-500">
            {poste.beneficiaire ? `${poste.beneficiaire} · ` : ''}
            {fixe ? `${euro(prixActuel(poste, auj))} · ${nomFrequence(poste.frequence).toLowerCase()}` : 'Factures variables'}
            {poste.fin && estActif(poste, auj) ? ` · jusqu’en ${poste.fin.slice(5, 7)}/${poste.fin.slice(0, 4)}` : ''}
            {fixe && v != null && Math.abs(v) >= 0.05 && <span className={v > 0 ? ' text-red-600' : ' text-green-700'}> · {pourcent(v)} depuis le début</span>}
          </span>
        </span>
        {estActif(poste, auj) && <span className="shrink-0 text-sm tabular-nums text-slate-600">{euroRond(coutMensuelActuel(poste, auj))}</span>}
        <ChevronRight size={16} className="shrink-0 text-slate-300" />
      </button>
    </li>
  )
}

export default function MaisonView() {
  const { postes, chargement, erreur, profilId, ajouter, modifier, supprimer } = useMaison()
  const profil = trouverProfil(profilId)
  const { posteId } = useParams()
  const navigate = useNavigate()
  const [nouveau, setNouveau] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [erreurForm, setErreurForm] = useState('')

  const beneficiaires = useMemo(() => beneficiairesConnus(postes), [postes])
  const base = `/${profilId}/maison`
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        {posteId ? (
          chargement ? (
            <p className="text-slate-500">Chargement…</p>
          ) : poste ? (
            <PosteDetail key={poste.id} poste={poste} beneficiaires={beneficiaires} modifier={modifier} supprimer={supprimer} cheminListe={base} onRetour={() => navigate(base)} />
          ) : (
            <div>
              <Link to={base} className="inline-flex items-center gap-1.5 text-sm text-slate-500"><ArrowLeft size={16} /> Compta Maison</Link>
              <p className="mt-6 text-slate-600">Ce poste n’existe plus.</p>
            </div>
          )
        ) : (
          <>
            <Link to={`/${profilId}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900">
              <ArrowLeft size={16} />
              {profil?.nom}
            </Link>
            <header className="mb-4 mt-3 flex items-end justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Compta Maison</h1>
                <p className="mt-0.5 text-sm text-slate-500">
                  {chargement ? 'Chargement…' : postes.length ? `${postes.length} poste${postes.length > 1 ? 's' : ''} · Maxence & Julie` : 'Les finances de la maison, à deux.'}
                </p>
              </div>
              {postes.length > 0 && (
                <BoutonPrincipal onClick={() => setNouveau(true)} className="inline-flex shrink-0 items-center gap-1.5">
                  <Plus size={16} strokeWidth={2.5} /> Poste
                </BoutonPrincipal>
              )}
            </header>
            {erreur && <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
            {!chargement && postes.length === 0 ? (
              <div className="rounded-lg bg-white p-6 text-center border border-slate-200">
                <Home className="mx-auto text-slate-400" size={36} />
                <h2 className="mt-3 text-lg font-semibold text-slate-800">Commence par un premier poste</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  Un poste = une dépense régulière ou une facture : Verisure, électricité, assurance habitation, internet…
                  Quand un prix augmente, tu ajoutes le nouveau tarif et les années passées restent intactes.
                </p>
                <BoutonPrincipal onClick={() => setNouveau(true)} className="mt-4">Ajouter un poste</BoutonPrincipal>
              </div>
            ) : (
              !chargement && <Resume postes={postes} chemin={chemin} />
            )}
          </>
        )}
      </div>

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
