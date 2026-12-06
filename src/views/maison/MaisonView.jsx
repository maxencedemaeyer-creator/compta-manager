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
  CATEGORIES, anneeDe, anneesCouvertes, aujourdhui, beneficiairesConnus, categorie, categoriePrincipale, categoriesDe, restantAPayer, changementsRecents, coutMensuelActuel, dateLisible, estActif, euro,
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
  const [periode, setPeriode] = useState(String(anneeCourante)) // 'tout' ou une année

  const depenses = useMemo(() => toutesDepenses(postes, auj), [postes, auj])
  const parNom = useMemo(() => Object.fromEntries(postes.map((p) => [p.id, p])), [postes])
  const dansPeriode = periode === 'tout' ? depenses : depenses.filter((d) => anneeDe(d.date) === Number(periode))
  const totalPeriode = total(dansPeriode)

  // Nombre de mois couverts par la période (pour la moyenne)
  const premiere = depenses.map((d) => d.date).sort()[0]
  let nbMois = 1
  if (premiere) {
    const debutA = periode === 'tout' ? anneeDe(premiere) : Number(periode)
    const debutM = debutA === anneeDe(premiere) ? moisDe(premiere) : 1
    const finA = periode === 'tout' ? anneeCourante : Number(periode)
    const finM = finA === anneeCourante ? moisDe(auj) : 12
    nbMois = Math.max(1, (finA - debutA) * 12 + (finM - debutM) + 1)
  }

  const mensuelActuel = postes.reduce((s, p) => s + coutMensuelActuel(p, auj), 0)

  // Graphique : mois de l'année choisie, ou années si « Tout »
  const donneesGraphique = useMemo(() => {
    const segmentsDe = (liste) =>
      CATEGORIES.map((c) => ({ couleur: c.couleur, nom: c.nom, valeur: total(liste.filter((d) => d.categorie === c.id)) }))
    if (periode === 'tout') {
      return annees.map((a) => {
        const liste = depenses.filter((d) => anneeDe(d.date) === a)
        return { cle: String(a), label: String(a), court: String(a), total: total(liste), segments: segmentsDe(liste) }
      })
    }
    const parMois = grouper(dansPeriode, true)
    return Array.from({ length: 12 }, (_, i) => {
      const cle = `${periode}-${String(i + 1).padStart(2, '0')}`
      const liste = dansPeriode.filter((d) => d.date.startsWith(cle))
      return { cle, label: `${MOIS_LONGS[i]} ${periode}`, court: MOIS_COURTS[i], total: parMois[cle] || 0, segments: segmentsDe(liste) }
    })
  }, [periode, annees, depenses, dansPeriode])

  const parCategorie = CATEGORIES
    .map((c) => ({ cle: c.id, nom: c.nom, couleur: c.couleur, valeur: total(dansPeriode.filter((d) => d.categorie === c.id)) }))
    .filter((l) => l.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .map((l) => ({ ...l, detail: totalPeriode ? `${Math.round((l.valeur / totalPeriode) * 100)} %` : '' }))

  const classementPostes = postes
    .map((p) => ({ p, valeur: total(dansPeriode.filter((d) => d.poste === p.id)) }))
    .filter((x) => x.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .slice(0, 8)
    .map(({ p, valeur }) => ({ cle: p.id, nom: p.nom, valeur, couleur: categorie(categoriePrincipale(p)).couleur, onClick: () => chemin.ouvrir(p.id) }))

  // Année après année
  const totauxAnnees = annees.map((a) => ({ annee: a, valeur: total(depenses.filter((d) => anneeDe(d.date) === a)) }))
  const donneesAnnees = totauxAnnees.map((t) => ({ cle: String(t.annee), label: String(t.annee), court: String(t.annee), total: t.valeur, segments: [{ couleur: '#257de0', nom: '', valeur: t.valeur }] }))

  const parBeneficiaire = Object.entries(
    dansPeriode.reduce((acc, d) => {
      const nom = d.beneficiaire || 'Non précisé'
      acc[nom] = (acc[nom] || 0) + d.montant
      return acc
    }, {})
  )
    .map(([nom, valeur]) => ({ cle: nom, nom, valeur, couleur: nom === 'Non précisé' ? '#cbd5e1' : '#257de0', detail: totalPeriode ? `${Math.round((valeur / totalPeriode) * 100)} %` : '' }))
    .sort((a, b) => b.valeur - a.valeur)
    .slice(0, 8)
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
        {[...annees].reverse().map((a) => (
          <button key={a} type="button" onClick={() => setPeriode(String(a))} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ${periode === String(a) ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}>{a}</button>
        ))}
        {annees.length > 1 && (
          <button type="button" onClick={() => setPeriode('tout')} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ${periode === 'tout' ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}>Tout</button>
        )}
      </div>

      {categoriesUtilisees.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {[{ id: 'toutes', nom: 'Toutes les catégories', couleur: null }, ...categoriesUtilisees].map((c) => (
            <button key={c.id} type="button" onClick={() => setFiltre(c.id)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${filtre === c.id ? 'bg-emerald-600 text-white ring-emerald-600' : 'bg-white text-slate-600 ring-slate-200'}`}>
              {c.couleur && <span className="h-2 w-2 rounded-full" style={{ background: c.couleur }} />}{c.nom}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat label={periode === 'tout' ? 'Dépensé au total' : `Dépensé en ${periode}`} valeur={euroRond(totalPeriode)} detail={periode === String(anneeCourante) ? 'depuis le 1er janvier' : undefined} />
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
          <Classement lignes={parBeneficiaire} />
        </Carte>
      )}

      {engagements.length > 0 && (
        <Carte titre="Crédits et engagements en cours" aide="Ce qu’il reste à payer jusqu’à la date de fin.">
          <ul className="divide-y divide-slate-100">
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
          <Classement lignes={classementPostes} />
        </Carte>
      )}

      {annees.length > 1 && (
        <Carte titre="Vue sur le long terme">
          <Barres donnees={donneesAnnees} titre="Total payé chaque année" />
          <ul className="mt-2 space-y-1 text-sm">
            {totauxAnnees.map((t, i) => {
              const prec = i > 0 ? totauxAnnees[i - 1].valeur : 0
              const pct = prec ? ((t.valeur - prec) / prec) * 100 : null
              return (
                <li key={t.annee} className="flex items-center justify-between">
                  <span className="text-slate-600">{t.annee}{t.annee === anneeCourante ? ' (en cours)' : ''}</span>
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
          <ul className="divide-y divide-slate-100">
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

      <div>
        <h2 className="mb-2 mt-6 px-1 text-sm font-semibold text-slate-700">Tous mes postes</h2>
        {CATEGORIES.map((c) => {
          const ici = actifs.filter((p) => categoriePrincipale(p) === c.id)
          if (!ici.length) return null
          return (
            <div key={c.id} className="mb-3">
              <p className="mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400"><Pastille id={c.id} />{c.nom}</p>
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
                {ici.map((p) => <LignePoste key={p.id} poste={p} auj={auj} onOuvrir={() => chemin.ouvrir(p.id)} />)}
              </ul>
            </div>
          )
        })}
        {termines.length > 0 && (
          <div className="mb-3">
            <p className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Terminés</p>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              {termines.map((p) => <LignePoste key={p.id} poste={p} auj={auj} onOuvrir={() => chemin.ouvrir(p.id)} />)}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

function LignePoste({ poste, auj, onOuvrir }) {
  const fixe = poste.mode === 'fixe'
  const v = variationTotale(poste, auj)
  return (
    <li>
      <button type="button" onClick={onOuvrir} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 ${estActif(poste, auj) ? '' : 'opacity-60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-slate-800">{poste.nom}</span>
          <span className="block text-xs text-slate-500">
            {poste.beneficiaire ? `${poste.beneficiaire} · ` : ''}
            {fixe ? `${euro(prixActuel(poste, auj))} · ${nomFrequence(poste.frequence).toLowerCase()}` : 'Factures variables'}
            {poste.fin && estActif(poste, auj) ? ` · jusqu’en ${poste.fin.slice(5, 7)}/${poste.fin.slice(0, 4)}` : ''}
            {fixe && v != null && Math.abs(v) >= 0.05 && <span className={v > 0 ? ' text-red-600' : ' text-green-700'}> · {pourcent(v)} depuis le début</span>}
          </span>
        </span>
        {estActif(poste, auj) && <span className="shrink-0 text-sm tabular-nums text-slate-600">{euroRond(coutMensuelActuel(poste, auj))}<span className="text-xs text-slate-400"> /mois</span></span>}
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
    <div className="min-h-screen bg-creme text-emerald-950 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-pink-300/30 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
      <div className="pointer-events-none absolute bottom-0 -left-32 h-80 w-80 rounded-full bg-green-300/30 blur-3xl" />

      <div className="relative mx-auto max-w-2xl px-5 pb-32 pt-6 sm:px-8 sm:pt-10">
        {posteId ? (
          chargement ? (
            <p className="text-slate-500">Chargement…</p>
          ) : poste ? (
            <PosteDetail key={poste.id} poste={poste} beneficiaires={beneficiaires} modifier={modifier} supprimer={supprimer} cheminListe={base} onRetour={() => navigate(base)} />
          ) : (
            <div>
              <Link to={base} className="inline-flex items-center gap-1.5 text-sm text-emerald-900/60"><ArrowLeft size={16} /> Compta Maison</Link>
              <p className="mt-6 text-slate-600">Ce poste n’existe plus.</p>
            </div>
          )
        ) : (
          <>
            <Link to={`/${profilId}`} className="inline-flex items-center gap-1.5 text-sm text-emerald-900/60 transition-colors hover:text-emerald-900">
              <ArrowLeft size={16} />
              {profil?.nom}
            </Link>
            <header className="mb-5 mt-6">
              <h1 className="font-display text-5xl font-semibold tracking-tight text-slate-800 sm:text-6xl">
                Compta Maison<span className="text-pink-400">.</span>
              </h1>
              <p className="mt-2 font-medium text-slate-600">
                {chargement ? 'Chargement…' : postes.length ? `${postes.length} poste${postes.length > 1 ? 's' : ''} suivi${postes.length > 1 ? 's' : ''} · Maxence & Julie` : 'Les finances de la maison, à deux.'}
              </p>
            </header>
            {erreur && <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
            {!chargement && postes.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
                <Home className="mx-auto text-emerald-500" size={36} />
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

      {!posteId && postes.length > 0 && (
        <button
          type="button" onClick={() => setNouveau(true)} aria-label="Ajouter un poste"
          className="fixed bottom-6 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-pink-500 text-white shadow-xl transition-transform hover:scale-110 active:scale-95"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <Plus size={32} strokeWidth={3} />
        </button>
      )}

      <Modal open={nouveau} onClose={() => setNouveau(false)} title="Nouveau poste">
        {nouveau && (
          <>
            <FormulairePoste beneficiaires={beneficiaires} onEnregistrer={creer} enCours={enCours} />
            {erreurForm && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{erreurForm}</p>}
          </>
        )}
      </Modal>
    </div>
  )
}
