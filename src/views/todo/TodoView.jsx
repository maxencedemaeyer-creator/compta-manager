import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Download, ExternalLink, FileText, Link2, Paperclip, Pencil, Plus, Trash2, X } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'
import { trouverProfil } from '../../config/profils.js'
import { usePieces, useTodo } from './useTodo.js'
import { hoteDe, normaliserLien, preparerFichier, tailleLisible } from './piecesUtils.js'
import {
  QUI,
  aujourdhui,
  correspond,
  dateCourte,
  etatFenetre,
  etiquetteEcheance,
  messageBravo,
  texteFenetre,
  trierAFaire,
} from './todoUtils.js'

// =============================================================
//  À faire : la to-do list partagée de Maxence et Julie
//  (/maxence/todo, /julie/todo) — mêmes tâches pour les deux.
// =============================================================

const champClass =
  'w-full rounded-2xl border border-emerald-900/10 bg-white px-4 py-3 text-[15px] text-emerald-950 placeholder:text-emerald-900/30 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:border-transparent'

// ---------- Petit logo « qui » : M vert, J rose, ou moitié-moitié pour les deux ----------
function Pastille({ qui, taille = 'w-9 h-9 text-sm' }) {
  const base = `${taille} shrink-0 rounded-full flex items-center justify-center font-extrabold text-white shadow-sm`
  if (qui === 'maxence') return <span className={`${base} bg-green-500`} title="Maxence">M</span>
  if (qui === 'julie') return <span className={`${base} bg-pink-400`} title="Julie">J</span>
  return (
    <span
      className={base}
      title="Les deux"
      style={{ background: 'linear-gradient(135deg, #22c55e 50%, #f472b6 50%)' }}
    >
      ♥
    </span>
  )
}

const TONS = {
  retard: 'bg-red-50 text-red-600 ring-red-200',
  aujourdhui: 'bg-amber-100 text-amber-700 ring-amber-200',
  bientot: 'bg-sky-50 text-sky-700 ring-sky-200',
  calme: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const FENETRES = {
  avant: { nom: 'Pas encore ouvert', classe: 'bg-slate-100 text-slate-600 ring-slate-200' },
  ouverte: { nom: 'À prendre maintenant', classe: 'bg-violet-100 text-violet-700 ring-violet-200' },
  'derniers-jours': { nom: 'Plus que quelques jours !', classe: 'bg-amber-100 text-amber-700 ring-amber-200' },
  passee: { nom: 'Fenêtre dépassée', classe: 'bg-red-50 text-red-600 ring-red-200' },
}

// ---------- Confettis (CSS) ----------
const COULEURS_CONFETTIS = ['#22c55e', '#f472b6', '#fbbf24', '#60a5fa', '#a78bfa']
function Confettis({ rafale }) {
  if (!rafale) return null
  return (
    <div key={rafale.id} className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2
        const dist = 90 + ((i * 37) % 130)
        return (
          <span
            key={i}
            className="todo-confetti absolute rounded-sm"
            style={{
              left: rafale.x,
              top: rafale.y,
              width: 7 + (i % 3) * 3,
              height: 10 + (i % 4) * 2,
              background: COULEURS_CONFETTIS[i % COULEURS_CONFETTIS.length],
              '--dx': `${Math.cos(angle) * dist}px`,
              '--dy': `${Math.sin(angle) * dist - 60}px`,
              '--rot': `${(i * 83) % 540}deg`,
              animationDelay: `${(i % 6) * 15}ms`,
            }}
          />
        )
      })}
    </div>
  )
}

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

// Visionneuse intégrée : photos, PDF, texte, audio/vidéo ; flèches pour passer d'une pièce à l'autre
function useUrlObjet(piece) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!piece || piece.estImage) {
      setUrl('')
      return
    }
    let actif = true
    let cree = ''
    fetch(piece.data)
      .then((r) => r.blob())
      .then((blob) => {
        cree = URL.createObjectURL(blob)
        if (actif) setUrl(cree)
        else URL.revokeObjectURL(cree)
      })
      .catch(() => {})
    return () => {
      actif = false
      if (cree) URL.revokeObjectURL(cree)
    }
  }, [piece])
  return url
}

function CorpsPiece({ piece }) {
  const url = useUrlObjet(piece)
  const [texte, setTexte] = useState('')
  const estTexte = !piece.estImage && (piece.type?.startsWith('text/') || piece.type === 'application/json')
  useEffect(() => {
    setTexte('')
    if (!estTexte || !piece.data) return
    fetch(piece.data).then((r) => r.text()).then((t) => setTexte(t.slice(0, 20000))).catch(() => {})
  }, [piece, estTexte])

  if (piece.estImage) return <img src={piece.data} alt={piece.nom} className="max-h-full max-w-full rounded-xl object-contain" />
  if (piece.type === 'application/pdf') {
    return url ? <iframe title={piece.nom} src={url} className="h-full w-full rounded-xl bg-white" /> : <p className="text-white/70 text-sm">Chargement…</p>
  }
  if (estTexte) return <pre className="h-full w-full overflow-auto rounded-xl bg-white p-4 text-left text-xs text-slate-700 whitespace-pre-wrap">{texte}</pre>
  if (piece.type?.startsWith('video/') && url) return <video src={url} controls className="max-h-full max-w-full rounded-xl" />
  if (piece.type?.startsWith('audio/') && url) return <audio src={url} controls />
  return (
    <div className="rounded-2xl bg-white p-6 text-center">
      <FileText size={44} className="mx-auto text-slate-400" />
      <p className="mt-2 font-semibold text-slate-700 break-all">{piece.nom}</p>
      <p className="text-xs text-slate-400">{tailleLisible(piece.taille || 0)} · pas d’aperçu pour ce type de fichier</p>
    </div>
  )
}

function Visionneuse({ pieces, index, onChange, onFermer }) {
  const piece = pieces[index]
  const precedent = () => onChange((index - 1 + pieces.length) % pieces.length)
  const suivant = () => onChange((index + 1) % pieces.length)
  useEffect(() => {
    function touche(e) {
      if (e.key === 'Escape') onFermer()
      else if (e.key === 'ArrowLeft' && pieces.length > 1) onChange((index - 1 + pieces.length) % pieces.length)
      else if (e.key === 'ArrowRight' && pieces.length > 1) onChange((index + 1) % pieces.length)
    }
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  })
  if (!piece) return null
  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black/90">
      <div className="flex items-center gap-3 px-4 py-3 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{piece.nom}</p>
        {pieces.length > 1 && <span className="text-xs text-white/60">{index + 1} / {pieces.length}</span>}
        <a href={piece.data} download={piece.nom} aria-label="Télécharger" className="rounded-full bg-white/15 p-2 hover:bg-white/25">
          <Download size={18} />
        </a>
        <button type="button" onClick={onFermer} aria-label="Fermer" className="rounded-full bg-white/15 p-2 hover:bg-white/25">
          <X size={18} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6" onClick={onFermer}>
        <div className="flex h-full w-full max-w-3xl items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <CorpsPiece piece={piece} />
        </div>
        {pieces.length > 1 && (
          <>
            <button type="button" onClick={(e) => { e.stopPropagation(); precedent() }} aria-label="Précédent" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2.5 text-white hover:bg-white/30">
              <ChevronLeft size={22} />
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); suivant() }} aria-label="Suivant" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2.5 text-white hover:bg-white/30">
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ---------- Fiche d'une tâche (vue en lecture) ----------
function Fiche({ tache, onFermer, onModifier, onCoche }) {
  const { pieces } = usePieces(tache.id)
  const [ouvert, setOuvert] = useState(null) // index de la pièce dans la visionneuse
  const bouton = useRef(null)
  const ech = etiquetteEcheance(tache.echeance)
  const fenetre = tache.rdv ? texteFenetre(tache.rdvDebut, tache.rdvFin) : ''
  const etat = tache.rdv && !tache.fait ? FENETRES[etatFenetre(tache.rdvDebut, tache.rdvFin)] : null
  const nomQui = QUI.find((q) => q.id === tache.qui)?.nom || 'Les deux'
  const faitPar = tache.fait && tache.faitPar ? trouverProfil(tache.faitPar)?.nom : ''
  const photos = pieces.filter((p) => p.estImage)
  const documents = pieces.filter((p) => !p.estImage)

  useEffect(() => {
    if (ouvert !== null) return
    const touche = (e) => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', touche)
      document.body.style.overflow = ''
    }
  }, [onFermer, ouvert])

  const bandeau = tache.qui === 'maxence' ? 'from-green-400 to-emerald-500' : tache.qui === 'julie' ? 'from-pink-400 to-rose-400' : 'from-green-400 to-pink-400'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onFermer} />
      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-soft max-h-[92dvh] overflow-y-auto overscroll-contain safe-bottom">
        <div className={`relative bg-gradient-to-br ${bandeau} px-5 pt-5 pb-8 text-white rounded-t-3xl sm:rounded-t-3xl`}>
          <div className="flex items-center justify-between">
            <button type="button" onClick={onFermer} aria-label="Fermer" className="rounded-full bg-white/25 p-2 hover:bg-white/35">
              <X size={18} />
            </button>
            <button type="button" onClick={onModifier} className="flex items-center gap-1.5 rounded-full bg-white/25 px-3.5 py-2 text-sm font-semibold hover:bg-white/35">
              <Pencil size={15} /> Modifier
            </button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="rounded-full bg-white p-1"><Pastille qui={tache.qui} taille="w-12 h-12 text-lg" /></span>
            <p className="text-sm font-semibold text-white/90">{tache.fait ? '✅ Fait' : 'À faire'} · {nomQui}</p>
          </div>
          <h2 className={`mt-3 font-display text-3xl font-semibold leading-tight ${tache.fait ? 'line-through opacity-80' : ''}`}>{tache.titre}</h2>
        </div>

        <div className="-mt-4 rounded-t-3xl bg-white px-5 pt-5 pb-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {tache.echeance && (
              <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${tache.fait ? 'bg-slate-100 text-slate-500 ring-slate-200' : TONS[ech.ton]}`}>
                ⏰ {tache.fait ? dateCourte(tache.echeance) : ech.texte}
              </span>
            )}
            {tache.fait && faitPar && <span className="rounded-full bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-700 ring-1 ring-green-200">Fait par {faitPar} 🎉</span>}
            {!tache.echeance && !tache.rdv && <span className="text-sm text-slate-400">Pas d’échéance</span>}
          </div>

          {tache.rdv && (
            <div className="rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-200">
              <p className="text-sm font-bold text-violet-700">📅 Rendez-vous à prendre</p>
              <p className="mt-0.5 text-sm text-violet-900/80">{fenetre ? `Fenêtre : ${fenetre}` : 'Pas de date précisée'}</p>
              {etat && <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${etat.classe}`}>{etat.nom}</span>}
            </div>
          )}

          {tache.description && <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{tache.description}</p>}

          {tache.liens?.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400"><Link2 size={14} /> Liens</p>
              <ul className="space-y-2">
                {tache.liens.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3 ring-1 ring-sky-100 transition-colors hover:bg-sky-100">
                      <img src={`https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(l.url)}`} alt="" className="h-8 w-8 shrink-0 rounded-lg bg-white p-1" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-sky-800">{hoteDe(l.url)}</span>
                        <span className="block truncate text-xs text-sky-700/60">{l.url}</span>
                      </span>
                      <ExternalLink size={16} className="shrink-0 text-sky-500" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {photos.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400"><Camera size={14} /> Photos</p>
              <div className="grid grid-cols-3 gap-2">
                {photos.map((p) => (
                  <button key={p.id} type="button" onClick={() => setOuvert(pieces.indexOf(p))} className="aspect-square overflow-hidden rounded-2xl ring-1 ring-black/5 hover:opacity-90">
                    <img src={p.data} alt={p.nom} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {documents.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400"><Paperclip size={14} /> Documents</p>
              <ul className="space-y-2">
                {documents.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setOuvert(pieces.indexOf(p))} className="flex w-full items-center gap-3 rounded-2xl bg-pink-50 p-3 text-left ring-1 ring-pink-100 hover:bg-pink-100">
                      <FileText size={22} className="shrink-0 text-pink-500" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-700">{p.nom}</span>
                        <span className="block text-xs text-slate-400">{tailleLisible(p.taille || 0)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            ref={bouton}
            type="button"
            onClick={() => onCoche(tache, bouton.current)}
            className={`w-full rounded-2xl py-3.5 text-sm font-bold transition-transform active:scale-95 ${
              tache.fait ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-gradient-to-r from-green-500 to-pink-400 text-white hover:brightness-105'
            }`}
          >
            {tache.fait ? 'Remettre à faire' : '✓ C’est fait !'}
          </button>
        </div>
      </div>
      {ouvert !== null && <Visionneuse pieces={pieces} index={ouvert} onChange={setOuvert} onFermer={() => setOuvert(null)} />}
    </div>
  )
}

// ---------- Formulaire ----------
function Formulaire({ initial, profilId, onEnregistrer, onAnnuler }) {
  const { pieces: existantes } = usePieces(initial?.id)
  const [liens, setLiens] = useState(initial?.liens || [])
  const [lienSaisi, setLienSaisi] = useState('')
  const [ajoutees, setAjoutees] = useState([]) // pièces préparées, pas encore enregistrées
  const [retirees, setRetirees] = useState([]) // ids de pièces déjà enregistrées à supprimer
  const [lecture, setLecture] = useState(false)
  const [apercu, setApercu] = useState(null)
  const [titre, setTitre] = useState(initial?.titre || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [qui, setQui] = useState(initial?.qui || (profilId === 'julie' ? 'julie' : profilId === 'maxence' ? 'maxence' : 'les-deux'))
  const [echeance, setEcheance] = useState(initial?.echeance || '')
  const [rdv, setRdv] = useState(!!initial?.rdv)
  const [rdvDebut, setRdvDebut] = useState(initial?.rdvDebut || '')
  const [rdvFin, setRdvFin] = useState(initial?.rdvFin || '')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')

  function ajouterLien() {
    if (!lienSaisi.trim()) return true
    const url = normaliserLien(lienSaisi)
    if (!url) {
      setErreur('Ce lien ne ressemble pas à une adresse web (ex. monsite.be/page).')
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
    if (lienSaisi.trim() && !normaliserLien(lienSaisi)) {
      setErreur('Ce lien ne ressemble pas à une adresse web (ex. monsite.be/page).')
      return
    }
    if (!titre.trim()) {
      setErreur('Donne un nom à la tâche.')
      return
    }
    if (rdv && rdvDebut && rdvFin && rdvFin < rdvDebut) {
      setErreur('La fin de la fenêtre doit être après le début.')
      return
    }
    setEnvoi(true)
    setErreur('')
    try {
      await onEnregistrer({
        titre: titre.trim(),
        description: description.trim(),
        qui,
        echeance,
        rdv,
        rdvDebut: rdv ? rdvDebut : '',
        rdvFin: rdv ? rdvFin || rdvDebut : '',
        liens: liensFinaux(),
      }, { ajoutees, retirees })
    } catch (err) {
      setErreur(err.message || 'La tâche n’a pas pu être enregistrée.')
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4">
      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">Quoi ?</span>
        <input
          className={champClass}
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder="Ex. Appeler le plombier"
          maxLength={100}
          autoFocus
        />
      </label>

      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Un petit mot <span className="text-slate-400 font-normal">(facultatif)</span>
        </span>
        <textarea
          className={`${champClass} min-h-[5rem] resize-y`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Détails, numéro de téléphone, idée…"
        />
      </label>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">Qui s’en occupe ?</span>
        <div className="grid grid-cols-3 gap-2">
          {QUI.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setQui(q.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-3 text-sm font-semibold transition-all ${
                qui === q.id ? 'bg-pink-50 ring-2 ring-pink-400 scale-[1.03]' : 'bg-slate-50 ring-1 ring-slate-200 hover:bg-white'
              }`}
            >
              <Pastille qui={q.id} />
              <span className="text-slate-700">{q.nom}</span>
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Pour quand ? <span className="text-slate-400 font-normal">(échéance)</span>
        </span>
        <input type="date" className={champClass} value={echeance} onChange={(e) => setEcheance(e.target.value)} />
      </label>

      <div className={`rounded-2xl p-3.5 transition-colors ${rdv ? 'bg-violet-50 ring-1 ring-violet-200' : 'bg-slate-50'}`}>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={rdv}
            onChange={(e) => setRdv(e.target.checked)}
            className="w-5 h-5 rounded accent-violet-500"
          />
          <span className="text-sm font-semibold text-slate-700">📅 C’est « prendre un rendez-vous »</span>
        </label>
        {rdv && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-slate-500">À quelle période faut-il prendre le rendez-vous ? (une seule date : remplis juste la première)</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-xs text-slate-500 mb-1">À partir du</span>
                <input type="date" className={champClass} value={rdvDebut} onChange={(e) => setRdvDebut(e.target.value)} />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-500 mb-1">Jusqu’au</span>
                <input type="date" className={champClass} value={rdvFin} min={rdvDebut} onChange={(e) => setRdvFin(e.target.value)} />
              </label>
            </div>
          </div>
        )}
      </div>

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
            <Paperclip size={16} className="text-pink-500" /> Photos et fichiers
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
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-pink-50">
              <Camera size={17} className="text-pink-500" /> Photo
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={choisirFichiers} />
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-pink-50">
              <FileText size={17} className="text-pink-500" /> Fichier
              <input type="file" multiple className="hidden" onChange={choisirFichiers} />
            </label>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{lecture ? 'Préparation…' : `Photos réduites automatiquement · autres fichiers : ${tailleLisible(600000)} max`}</p>
        </div>
      </div>
      {apercu && <Visionneuse pieces={[apercu]} index={0} onChange={() => {}} onFermer={() => setApercu(null)} />}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onAnnuler} className="flex-1 rounded-2xl py-3 text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200">
          Annuler
        </button>
        <button
          type="submit"
          disabled={envoi || lecture}
          className="flex-[2] rounded-2xl py-3 text-sm font-bold text-white bg-gradient-to-r from-green-500 to-pink-400 hover:brightness-105 disabled:opacity-50"
        >
          {envoi ? 'Enregistrement…' : initial ? 'Enregistrer' : 'Ajouter à la liste'}
        </button>
      </div>
    </form>
  )
}

// ---------- Une tâche ----------
function Tache({ tache, onCoche, onOuvrir }) {
  const bouton = useRef(null)
  const ech = !tache.fait ? etiquetteEcheance(tache.echeance) : null
  const fenetre = tache.rdv ? texteFenetre(tache.rdvDebut, tache.rdvFin) : ''
  const etat = tache.rdv && !tache.fait ? FENETRES[etatFenetre(tache.rdvDebut, tache.rdvFin)] : null
  const faitPar = tache.fait && tache.faitPar ? trouverProfil(tache.faitPar)?.nom : ''

  return (
    <li
      className={`group flex items-start gap-3 rounded-3xl bg-white/90 p-3.5 shadow-soft ring-1 ring-black/5 transition-all ${
        tache.fait ? 'opacity-60' : 'hover:-translate-y-0.5 hover:shadow-md'
      }`}
    >
      <button
        ref={bouton}
        type="button"
        onClick={() => onCoche(tache, bouton.current)}
        aria-label={tache.fait ? 'Remettre à faire' : 'Marquer comme fait'}
        className={`mt-0.5 w-8 h-8 shrink-0 rounded-full border-2 flex items-center justify-center transition-all active:scale-90 ${
          tache.fait ? 'bg-green-500 border-green-500 text-white' : 'border-pink-300 text-transparent hover:bg-pink-50 hover:text-pink-300'
        }`}
      >
        <Check size={18} strokeWidth={3} />
      </button>

      <button type="button" onClick={() => onOuvrir(tache)} className="min-w-0 flex-1 text-left">
        <p className={`font-semibold text-[15px] leading-snug ${tache.fait ? 'line-through text-slate-400' : 'text-slate-800'}`}>
          {tache.titre}
        </p>
        {tache.description && <p className="mt-0.5 text-sm text-slate-500 line-clamp-2">{tache.description}</p>}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {ech && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${TONS[ech.ton]}`}>⏰ {ech.texte}</span>}
          {tache.fait && faitPar && <span className="text-xs text-slate-400">fait par {faitPar} 🎉</span>}
          {tache.rdv && fenetre && (
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${etat ? etat.classe : 'bg-slate-100 text-slate-500 ring-slate-200'}`}>
              📅 Rdv {fenetre}
              {etat && <span className="font-normal"> · {etat.nom}</span>}
            </span>
          )}
          {tache.liens?.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
              <ExternalLink size={12} /> {tache.liens.length}
            </span>
          )}
          {tache.nbPieces > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-1 text-xs font-semibold text-pink-600 ring-1 ring-pink-200">
              <Paperclip size={12} /> {tache.nbPieces}
            </span>
          )}
          {tache.rdv && !fenetre && (
            <span className="rounded-full px-2.5 py-1 text-xs font-semibold ring-1 bg-violet-100 text-violet-700 ring-violet-200">📅 Rendez-vous à prendre</span>
          )}
        </div>
      </button>

      <Pastille qui={tache.qui} />
    </li>
  )
}

// ---------- Page ----------
export default function TodoView() {
  const { taches, chargement, erreur, profilId, ajouter, modifier, basculerFait, supprimer } = useTodo()
  const profil = trouverProfil(profilId)
  const [filtre, setFiltre] = useState('tous')
  const [formulaire, setFormulaire] = useState(null) // null | 'nouvelle' | tâche
  const [ficheId, setFicheId] = useState(null) // tâche affichée en lecture
  const [voirFaites, setVoirFaites] = useState(false)
  const [confettis, setConfettis] = useState(null)
  const [bravo, setBravo] = useState('')
  const [confirmer, setConfirmer] = useState(false)

  const visibles = useMemo(() => taches.filter((t) => correspond(t, filtre)), [taches, filtre])
  const aFaire = useMemo(() => trierAFaire(visibles.filter((t) => !t.fait)), [visibles])
  const faites = useMemo(
    () => visibles.filter((t) => t.fait).sort((a, b) => (b.faitLe?.toMillis?.() || 0) - (a.faitLe?.toMillis?.() || 0)),
    [visibles]
  )
  const ficheTache = ficheId ? taches.find((t) => t.id === ficheId) : null
  const total = visibles.length
  const pct = total ? Math.round((faites.length / total) * 100) : 0
  const enRetard = aFaire.filter((t) => t.echeance && t.echeance < aujourdhui()).length
  const nbPar = (id) => taches.filter((t) => !t.fait && correspond(t, id)).length

  async function cocher(tache, bouton) {
    if (!tache.fait && bouton) {
      const r = bouton.getBoundingClientRect()
      setConfettis({ id: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 })
      setBravo(messageBravo())
      setTimeout(() => setBravo(''), 2200)
      setTimeout(() => setConfettis(null), 1400)
    }
    try {
      await basculerFait(tache)
    } catch (err) {
      setBravo(err.message || 'Oups, ça n’a pas marché.')
      setTimeout(() => setBravo(''), 3000)
    }
  }

  const fermer = () => {
    setFormulaire(null)
    setConfirmer(false)
  }

  const titreEntete =
    aFaire.length === 0 && total > 0
      ? 'Tout est fait, bravo ! 🏆'
      : aFaire.length === 0
        ? 'Rien à faire… pour l’instant 😌'
        : `${aFaire.length} chose${aFaire.length > 1 ? 's' : ''} à faire${enRetard ? ` · ${enRetard} en retard` : ''}`

  return (
    <div className="min-h-screen bg-creme text-emerald-950 relative overflow-hidden">
      <style>{`
        @keyframes todo-pop { 0% { transform: translate(0,0) rotate(0) scale(1); opacity: 1 }
          100% { transform: translate(var(--dx), calc(var(--dy) + 160px)) rotate(var(--rot)) scale(.6); opacity: 0 } }
        .todo-confetti { animation: todo-pop 1.1s cubic-bezier(.15,.7,.4,1) forwards }
        @keyframes todo-toast { 0% { transform: translate(-50%, 20px); opacity: 0 } 15%,80% { transform: translate(-50%, 0); opacity: 1 } 100% { transform: translate(-50%, -8px); opacity: 0 } }
        .todo-toast { animation: todo-toast 2.2s ease forwards }
        @keyframes todo-wiggle { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-8deg) } 75% { transform: rotate(8deg) } }
        .todo-wiggle { animation: todo-wiggle 2.4s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) { .todo-confetti, .todo-toast, .todo-wiggle { animation: none } }
      `}</style>
      <div className="blob pointer-events-none absolute -top-32 -right-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full bg-pink-300/35 blur-3xl" />
      <div className="blob pointer-events-none absolute bottom-0 -left-32 w-80 h-80 rounded-full bg-green-300/35 blur-3xl" />

      <div className="relative max-w-2xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-32">
        <Link to={`/${profilId}`} className="inline-flex items-center gap-1.5 text-sm text-emerald-900/60 hover:text-emerald-900 transition-colors">
          <ArrowLeft size={16} />
          {profil?.nom}
        </Link>

        <header className="mt-6 mb-6">
          <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-tight text-slate-800">
            À faire<span className="text-pink-400">.</span>
            <span className="todo-wiggle inline-block ml-2 text-4xl align-middle">✅</span>
          </h1>
          <p className="mt-2 text-slate-600 font-medium">{chargement ? 'Chargement…' : titreEntete}</p>

          {total > 0 && (
            <div className="mt-4">
              <div className="h-3 rounded-full bg-white/80 ring-1 ring-black/5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-green-400 to-pink-400 transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {faites.length} / {total} faites · {pct} %
              </p>
            </div>
          )}
        </header>

        {/* Qui ? */}
        <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-5">
          {[{ id: 'tous', nom: 'Tout' }, ...QUI.map((q) => ({ id: q.id, nom: q.id === 'les-deux' ? 'Ensemble' : q.nom }))].map((f) => {
            const actif = filtre === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltre(f.id)}
                className={`shrink-0 flex items-center gap-2 rounded-full pl-2 pr-4 py-1.5 text-sm font-semibold transition-all ${
                  actif ? 'bg-slate-800 text-white shadow-md scale-105' : 'bg-white/80 text-slate-600 hover:bg-white'
                }`}
              >
                {f.id === 'tous' ? <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs">★</span> : <Pastille qui={f.id} taille="w-7 h-7 text-xs" />}
                {f.nom}
                <span className={actif ? 'text-white/60' : 'text-slate-400'}>{nbPar(f.id)}</span>
              </button>
            )
          })}
        </div>

        {erreur && <p className="rounded-2xl bg-red-50 text-red-600 text-sm p-4 mb-4">{erreur}</p>}

        {!chargement && aFaire.length === 0 && (
          <div className="rounded-3xl bg-white/70 p-10 text-center ring-1 ring-black/5">
            <div className="text-6xl mb-3">{total > 0 ? '🎉' : '🌱'}</div>
            <p className="font-semibold text-slate-700">{total > 0 ? 'La liste est vide, profitez-en !' : 'Aucune tâche pour le moment'}</p>
            <p className="text-sm text-slate-500 mt-1">Touche le gros bouton + pour en ajouter une.</p>
          </div>
        )}

        <ul className="space-y-3">
          {aFaire.map((t) => (
            <Tache key={t.id} tache={t} onCoche={cocher} onOuvrir={(x) => setFicheId(x.id)} />
          ))}
        </ul>

        {faites.length > 0 && (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => setVoirFaites((v) => !v)}
              className="flex w-full items-center justify-between rounded-2xl bg-white/60 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-white/90"
            >
              <span className="flex items-center gap-2">
                <CalendarCheck size={17} className="text-green-500" />
                Déjà fait ({faites.length})
              </span>
              <ChevronDown size={18} className={`transition-transform ${voirFaites ? 'rotate-180' : ''}`} />
            </button>
            {voirFaites && (
              <ul className="mt-3 space-y-3">
                {faites.map((t) => (
                  <Tache key={t.id} tache={t} onCoche={cocher} onOuvrir={(x) => setFicheId(x.id)} />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Bouton d'ajout */}
      <button
        type="button"
        onClick={() => setFormulaire('nouvelle')}
        aria-label="Ajouter une tâche"
        className="fixed right-5 bottom-6 z-40 w-16 h-16 rounded-full text-white shadow-xl flex items-center justify-center bg-gradient-to-br from-green-400 to-pink-500 hover:scale-110 active:scale-95 transition-transform"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={32} strokeWidth={3} />
      </button>

      <Confettis rafale={confettis} />
      {bravo && (
        <div className="todo-toast fixed left-1/2 bottom-28 z-[70] rounded-full bg-slate-800 text-white px-5 py-3 text-sm font-semibold shadow-xl whitespace-nowrap max-w-[90vw]">
          {bravo}
        </div>
      )}

      {ficheTache && !formulaire && (
        <Fiche
          tache={ficheTache}
          onFermer={() => setFicheId(null)}
          onCoche={cocher}
          onModifier={() => setFormulaire(ficheTache)}
        />
      )}

      <Modal
        open={!!formulaire}
        onClose={fermer}
        title={formulaire && formulaire !== 'nouvelle' ? 'Modifier la tâche' : 'Nouvelle tâche'}
      >
        {formulaire && (
          <>
            <Formulaire
              key={formulaire === 'nouvelle' ? 'new' : formulaire.id}
              initial={formulaire === 'nouvelle' ? null : formulaire}
              profilId={profilId}
              onAnnuler={fermer}
              onEnregistrer={async (champs, { ajoutees, retirees }) => {
                if (formulaire === 'nouvelle') await ajouter(champs, ajoutees)
                else await modifier(formulaire.id, champs, { ajoutees, retirees, nbPiecesAvant: formulaire.nbPieces || 0 })
                fermer()
              }}
            />
            {formulaire !== 'nouvelle' && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                {confirmer ? (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setConfirmer(false)} className="flex-1 rounded-2xl py-2.5 text-sm font-semibold bg-slate-100 text-slate-700">
                      Non, garder
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supprimer(formulaire.id)
                        setFicheId(null)
                        fermer()
                      }}
                      className="flex-1 rounded-2xl py-2.5 text-sm font-semibold bg-red-500 text-white"
                    >
                      Oui, supprimer
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmer(true)} className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600">
                    <Trash2 size={16} /> Supprimer cette tâche
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  )
}
