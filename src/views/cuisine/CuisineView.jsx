import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Camera, Dices, ExternalLink, FileText, Link2, Paperclip, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'
import { trouverProfil } from '../../config/profils.js'
import { useCuisine, usePieces } from './useCuisine.js'
import { hoteDe, normaliserLien, preparerFichier, tailleLisible } from './piecesUtils.js'
import { TYPES, filtrer, tirer, trier, typeDe } from './cuisineUtils.js'
import { usePin } from '../../context/PinContext.jsx'

// =============================================================
//  Cuisine chez Maxence : mes idées de plats.
//  Quand je ne sais pas quoi manger, j'ouvre et je tire au sort.
// =============================================================

const champClass =
  'w-full rounded-2xl border border-orange-900/10 bg-white px-4 py-3 text-[15px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent'

// ---------- Pièces jointes : vignette et aperçu ----------
function Vignette({ piece, onOuvrir, onRetirer }) {
  return (
    <li className="relative">
      <button
        type="button"
        onClick={() => onOuvrir(piece)}
        className="flex h-20 w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200"
        title={piece.nom}
      >
        {piece.estImage ? (
          <img src={piece.data} alt={piece.nom} className="h-full w-full object-cover" />
        ) : (
          <>
            <FileText size={24} className="text-slate-400" />
            <span className="mt-1 w-full truncate px-1.5 text-[10px] text-slate-500">{piece.nom}</span>
          </>
        )}
      </button>
      <button
        type="button"
        onClick={onRetirer}
        aria-label="Retirer"
        className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-white shadow"
      >
        <X size={13} />
      </button>
    </li>
  )
}

function Apercu({ piece, onFermer }) {
  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/85 p-4" onClick={onFermer}>
      <button type="button" onClick={onFermer} aria-label="Fermer" className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white">
        <X size={22} />
      </button>
      {piece.estImage ? (
        <img src={piece.data} alt={piece.nom} className="max-h-[80dvh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
      ) : (
        <div className="rounded-2xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
          <FileText size={40} className="mx-auto text-slate-400" />
          <p className="mt-2 font-semibold text-slate-700 break-all">{piece.nom}</p>
          <p className="text-xs text-slate-400">{tailleLisible(piece.taille || 0)}</p>
        </div>
      )}
      <a
        href={piece.data}
        download={piece.nom}
        onClick={(e) => e.stopPropagation()}
        className="mt-4 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-800"
      >
        Télécharger
      </a>
    </div>
  )
}

function Formulaire({ initial, onEnregistrer, onSupprimer, onAnnuler }) {
  const { pieces: existantes } = usePieces(initial?.id)
  const [liens, setLiens] = useState(initial?.liens || [])
  const [lienSaisi, setLienSaisi] = useState('')
  const [ajoutees, setAjoutees] = useState([]) // pièces préparées, pas encore enregistrées
  const [retirees, setRetirees] = useState([]) // ids de pièces déjà enregistrées à supprimer
  const [lecture, setLecture] = useState(false)
  const [apercu, setApercu] = useState(null)
  const [nom, setNom] = useState(initial?.nom || '')
  const [type, setType] = useState(initial?.type || 'autre')
  const [note, setNote] = useState(initial?.note || '')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')

  function ajouterLien() {
    if (!lienSaisi.trim()) return true
    const url = normaliserLien(lienSaisi)
    if (!url) {
      setErreur('Ce lien ne ressemble pas à une adresse web (ex. marmiton.org/recette).')
      return false
    }
    setErreur('')
    if (!liens.some((l) => l.url === url)) setLiens((l) => [...l, { url }])
    setLienSaisi('')
    return true
  }

  async function choisirFichiers(e) {
    const fichiers = [...(e.target.files || [])]
    e.target.value = ''
    if (!fichiers.length) return
    setLecture(true)
    setErreur('')
    try {
      const pretes = []
      for (const f of fichiers) pretes.push({ ...(await preparerFichier(f)), cle: `${Date.now()}-${Math.random()}` })
      setAjoutees((a) => [...a, ...pretes])
    } catch (err) {
      setErreur(err.message || 'Impossible d’ajouter ce fichier.')
    }
    setLecture(false)
  }

  // Lien tapé mais pas encore validé avec « + » : on le prend aussi
  function liensFinaux() {
    const url = normaliserLien(lienSaisi)
    return url && !liens.some((l) => l.url === url) ? [...liens, { url }] : liens
  }

  async function envoyer(e) {
    e.preventDefault()
    if (!nom.trim()) {
      setErreur('Donne un nom au plat.')
      return
    }
    setEnvoi(true)
    setErreur('')
    try {
      await onEnregistrer({ nom: nom.trim(), type, note: note.trim(), liens: liensFinaux() }, { ajoutees, retirees })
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

      {/* Liens et pièces jointes */}
      <div className="rounded-2xl bg-slate-50 p-3.5 space-y-4">
        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 mb-2">
            <Link2 size={16} className="text-sky-500" /> Liens
          </span>
          {liens.length > 0 && (
            <ul className="mb-2 space-y-1.5">
              {liens.map((l) => (
                <li key={l.url} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-slate-200">
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sky-600 hover:underline">
                    {hoteDe(l.url)}
                  </a>
                  <button type="button" aria-label="Retirer le lien" onClick={() => setLiens((x) => x.filter((y) => y.url !== l.url))} className="text-slate-400 hover:text-red-500">
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              className={champClass}
              value={lienSaisi}
              onChange={(e) => setLienSaisi(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  ajouterLien()
                }
              }}
              placeholder="Coller une adresse web"
              inputMode="url"
              autoCapitalize="off"
            />
            <button type="button" onClick={ajouterLien} aria-label="Ajouter le lien" className="shrink-0 rounded-2xl bg-sky-500 text-white px-4 hover:bg-sky-600">
              <Plus size={20} />
            </button>
          </div>
        </div>

        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 mb-2">
            <Paperclip size={16} className="text-orange-500" /> Photos et fichiers
          </span>
          {(existantes.filter((p) => !retirees.includes(p.id)).length > 0 || ajoutees.length > 0) && (
            <ul className="mb-2 grid grid-cols-3 gap-2">
              {existantes.filter((p) => !retirees.includes(p.id)).map((p) => (
                <Vignette key={p.id} piece={p} onOuvrir={setApercu} onRetirer={() => setRetirees((r) => [...r, p.id])} />
              ))}
              {ajoutees.map((p) => (
                <Vignette key={p.cle} piece={p} onOuvrir={setApercu} onRetirer={() => setAjoutees((a) => a.filter((x) => x.cle !== p.cle))} />
              ))}
            </ul>
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-orange-50">
              <Camera size={17} className="text-orange-500" /> Photo
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={choisirFichiers} />
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-orange-50">
              <FileText size={17} className="text-orange-500" /> Fichier
              <input type="file" multiple className="hidden" onChange={choisirFichiers} />
            </label>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{lecture ? 'Préparation…' : `Photos réduites automatiquement · autres fichiers : ${tailleLisible(600000)} max`}</p>
        </div>
      </div>
      {apercu && <Apercu piece={apercu} onFermer={() => setApercu(null)} />}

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

  async function enregistrer(champs, { ajoutees, retirees }) {
    if (formulaire && formulaire !== 'nouveau') await modifier(formulaire.id, champs, { ajoutees, retirees, nbPiecesAvant: formulaire.nbPieces || 0 })
    else await ajouter(champs, ajoutees)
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
              {(tirage.liens?.length > 0 || tirage.nbPieces > 0) && (
                <button type="button" onClick={() => setFormulaire(tirage)} className="mt-2 text-sm font-semibold text-orange-600 hover:underline">
                  Voir la fiche ({[tirage.liens?.length ? `${tirage.liens.length} lien${tirage.liens.length > 1 ? 's' : ''}` : '', tirage.nbPieces ? `${tirage.nbPieces} pièce${tirage.nbPieces > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')})
                </button>
              )}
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
                  {p.liens?.length > 0 && (
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-sky-600"><ExternalLink size={12} />{p.liens.length}</span>
                  )}
                  {p.nbPieces > 0 && (
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-orange-600"><Paperclip size={12} />{p.nbPieces}</span>
                  )}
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
            key={formulaire === 'nouveau' ? 'new' : formulaire.id}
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
