import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Dices, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'
import { trouverProfil } from '../../config/profils.js'
import { useCuisine } from './useCuisine.js'
import { TYPES, filtrer, tirer, trier, typeDe } from './cuisineUtils.js'
import { usePin } from '../../context/PinContext.jsx'

// =============================================================
//  Cuisine chez Maxence : mes idées de plats.
//  Quand je ne sais pas quoi manger, j'ouvre et je tire au sort.
// =============================================================

const champClass =
  'w-full rounded-2xl border border-orange-900/10 bg-white px-4 py-3 text-[15px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent'

function Formulaire({ initial, onEnregistrer, onSupprimer, onAnnuler }) {
  const [nom, setNom] = useState(initial?.nom || '')
  const [type, setType] = useState(initial?.type || 'autre')
  const [note, setNote] = useState(initial?.note || '')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')

  async function envoyer(e) {
    e.preventDefault()
    if (!nom.trim()) {
      setErreur('Donne un nom au plat.')
      return
    }
    setEnvoi(true)
    setErreur('')
    try {
      await onEnregistrer({ nom: nom.trim(), type, note: note.trim() })
    } catch (err) {
      setErreur(err.message || 'Le plat n’a pas pu être enregistré.')
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4">
      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">Quel plat ?</span>
        <input className={champClass} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Gratin de chicons" maxLength={80} autoFocus />
      </label>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">Type</span>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold transition-all ${
                type === t.id ? 'bg-orange-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.emoji} {t.nom}
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Un petit mot <span className="text-slate-400 font-normal">(facultatif)</span>
        </span>
        <textarea className={`${champClass} min-h-[5rem] resize-y`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Une astuce, d’où vient l’idée…" />
      </label>

      {erreur && <p className="rounded-2xl bg-red-50 text-red-600 text-sm p-3">{erreur}</p>}

      <div className="flex items-center gap-2 pt-1">
        {onSupprimer && (
          <button type="button" onClick={onSupprimer} className="p-3 rounded-2xl text-red-500 bg-red-50 hover:bg-red-100" aria-label="Supprimer">
            <Trash2 size={18} />
          </button>
        )}
        <button type="button" onClick={onAnnuler} className="ml-auto rounded-2xl px-4 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100">
          Annuler
        </button>
        <button type="submit" disabled={envoi} className="rounded-2xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-orange-600 disabled:opacity-60">
          {envoi ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

export default function CuisineView() {
  const { profilId } = usePin()
  const profil = trouverProfil(profilId)
  const { plats, chargement, erreur, ajouter, modifier, supprimer } = useCuisine()
  const [type, setType] = useState('tous')
  const [recherche, setRecherche] = useState('')
  const [formulaire, setFormulaire] = useState(null) // null | 'nouveau' | plat
  const [tirage, setTirage] = useState(null)

  const visibles = useMemo(() => trier(filtrer(plats, type, recherche)), [plats, type, recherche])
  const nbPar = (id) => (id === 'tous' ? plats.length : plats.filter((p) => (p.type || 'autre') === id).length)

  function surprendre() {
    // On tire parmi ce qui est affiché : le filtre de type sert de « ce soir j'ai envie de… »
    setTirage(tirer(visibles, tirage?.id))
  }

  async function enregistrer(champs) {
    if (formulaire && formulaire !== 'nouveau') await modifier(formulaire.id, champs)
    else await ajouter(champs)
    setFormulaire(null)
  }

  async function retirer() {
    if (!window.confirm(`Supprimer « ${formulaire.nom} » ?`)) return
    await supprimer(formulaire.id)
    if (tirage?.id === formulaire.id) setTirage(null)
    setFormulaire(null)
  }

  const t = tirage ? typeDe(tirage.type) : null

  return (
    <div className="relative min-h-screen min-h-[100dvh] overflow-hidden bg-gradient-to-b from-orange-50 via-amber-50 to-rose-50">
      <div className="pointer-events-none absolute -top-32 -right-24 w-80 h-80 rounded-full bg-orange-300/35 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -left-32 w-80 h-80 rounded-full bg-rose-300/30 blur-3xl" />

      <div className="relative max-w-2xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-32">
        <Link to={`/${profilId}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft size={16} />
          {profil?.nom}
        </Link>

        <header className="mt-6 mb-6">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-slate-800">
            Cuisine chez Maxence<span className="text-orange-500">.</span> <span className="text-3xl align-middle">🍳</span>
          </h1>
          <p className="mt-2 text-slate-600 font-medium">
            {chargement ? 'Chargement…' : plats.length === 0 ? 'Ma liste d’idées de plats' : `${plats.length} idée${plats.length > 1 ? 's' : ''} de plat${plats.length > 1 ? 's' : ''}`}
          </p>
        </header>

        {/* Je ne sais pas quoi manger */}
        <section className="rounded-3xl bg-white/80 ring-1 ring-black/5 shadow-sm p-5 mb-6 text-center">
          {tirage ? (
            <div key={tirage.id}>
              <div className="text-5xl mb-2">{t.emoji}</div>
              <p className="text-2xl font-bold text-slate-800">{tirage.nom}</p>
              {tirage.note && <p className="mt-1 text-sm text-slate-500 whitespace-pre-line">{tirage.note}</p>}
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Pas d’idée pour ce soir ? Je tire un plat au sort{type !== 'tous' ? ` parmi « ${typeDe(type).nom} »` : ''}.</p>
          )}
          <button
            type="button"
            onClick={surprendre}
            disabled={visibles.length === 0}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 px-6 py-3 text-base font-bold text-white shadow-lg hover:scale-[1.03] active:scale-95 transition-transform disabled:opacity-40 disabled:hover:scale-100"
          >
            <Dices size={20} />
            {tirage ? 'Une autre idée' : 'Surprends-moi !'}
          </button>
        </section>

        {/* Recherche + types */}
        <div className="relative mb-3">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${champClass} pl-10`} value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Chercher un plat…" />
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-5">
          {[{ id: 'tous', nom: 'Tout', emoji: '★' }, ...TYPES].map((f) => {
            const actif = type === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setType(f.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
                  actif ? 'bg-slate-800 text-white shadow-md' : 'bg-white/80 text-slate-600 hover:bg-white'
                }`}
              >
                {f.emoji} {f.nom} <span className={actif ? 'text-white/60' : 'text-slate-400'}>{nbPar(f.id)}</span>
              </button>
            )
          })}
        </div>

        {erreur && <p className="rounded-2xl bg-red-50 text-red-600 text-sm p-4 mb-4">{erreur}</p>}

        {!chargement && visibles.length === 0 && (
          <div className="rounded-3xl bg-white/70 p-10 text-center ring-1 ring-black/5">
            <div className="text-6xl mb-3">{plats.length === 0 ? '🥘' : '🔍'}</div>
            <p className="font-semibold text-slate-700">{plats.length === 0 ? 'Aucune idée pour le moment' : 'Aucun plat ne correspond'}</p>
            {plats.length === 0 && <p className="text-sm text-slate-500 mt-1">Touche le gros bouton + pour noter ta première idée.</p>}
          </div>
        )}

        <ul className="space-y-2.5">
          {visibles.map((p) => {
            const tp = typeDe(p.type)
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setFormulaire(p)}
                  className="w-full flex items-center gap-3 rounded-2xl bg-white/85 ring-1 ring-black/5 px-4 py-3 text-left shadow-sm hover:bg-white transition-colors"
                >
                  <span className="text-2xl shrink-0">{tp.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-800 truncate">{p.nom}</span>
                    {p.note && <span className="block text-xs text-slate-500 truncate">{p.note}</span>}
                  </span>
                  <Pencil size={15} className="shrink-0 text-slate-300" />
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => setFormulaire('nouveau')}
        aria-label="Ajouter un plat"
        className="fixed right-5 bottom-6 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={30} />
      </button>

      <Modal open={!!formulaire} onClose={() => setFormulaire(null)} title={formulaire === 'nouveau' ? 'Nouvelle idée de plat' : 'Modifier le plat'}>
        {formulaire && (
          <Formulaire
            initial={formulaire === 'nouveau' ? null : formulaire}
            onEnregistrer={enregistrer}
            onSupprimer={formulaire === 'nouveau' ? null : retirer}
            onAnnuler={() => setFormulaire(null)}
          />
        )}
      </Modal>
    </div>
  )
}
