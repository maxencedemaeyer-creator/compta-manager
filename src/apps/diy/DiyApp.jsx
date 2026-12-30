import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Images, Link2, Loader2, Plus, Search, Tags, X } from 'lucide-react'
import { Pastille, StylesDiy, boutonOrange, champ } from './Habillage.jsx'
import ChoixAffichage, { GRILLES, useAffichage } from './Affichage.jsx'
import Ajout from './Ajout.jsx'
import Categories from './Categories.jsx'
import Fiche from './Fiche.jsx'
import Visuel from './Visuel.jsx'
import { ajouterLiens, useApercus, useCategories, useProjets } from './acces.js'
import { extraireLiens, lienPartage, titreAffiche } from './liens.js'

const simplifier = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function Carte({ projet, categories, cherche, taille, onOuvrir }) {
  const grand = taille === 'grand'
  const petit = taille === 'petit'
  const siennes = categories.filter((c) => projet.categories?.includes(c.id))
  return (
    <button
      onClick={onOuvrir}
      aria-label={petit ? `${titreAffiche(projet)}${projet.valide ? ' (validé)' : ''}` : undefined}
      className={`flex flex-col text-left min-w-0 ${grand ? 'rounded-[1.4rem] p-1.5' : petit ? 'rounded-2xl p-1' : 'rounded-[1.2rem] p-1'} bg-white shadow-[0_10px_30px_-22px_rgba(67,20,7,0.6)] active:scale-[0.98] transition ${
        projet.valide ? 'ring-2 ring-green-600' : 'ring-1 ring-orange-100'
      }`}
    >
      <div className={`relative w-full overflow-hidden bg-orange-50 ${grand ? 'aspect-[4/5] rounded-[1.1rem]' : petit ? 'aspect-square rounded-xl' : 'aspect-[4/5] rounded-2xl'}`}>
        <Visuel projet={projet} cherche={cherche} taille={taille} />
        {projet.valide && !grand && (
          <span className="absolute top-1 left-1 rounded-full bg-green-700 p-0.5 text-white shadow ring-2 ring-white">
            <BadgeCheck size={petit ? 14 : 18} aria-label="Validé" />
          </span>
        )}
        {projet.valide && grand && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-green-700 pl-1.5 pr-3 py-1 text-sm font-bold text-white shadow-lg ring-2 ring-white">
            <BadgeCheck size={20} /> Validé
          </span>
        )}
      </div>
      {!petit && (
        <div className={grand ? 'px-1.5 pt-2 pb-1' : 'px-1 pt-1.5 pb-0.5'}>
          <p className={`font-semibold ${grand ? 'text-sm' : 'text-xs'} leading-snug text-orange-950 line-clamp-2 [overflow-wrap:anywhere]`}>{titreAffiche(projet)}</p>
          {siennes.length > 0 ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-orange-950/70">
              <span className="flex -space-x-1">{siennes.map((c) => <Pastille key={c.id} couleur={c.couleur} taille={16} />)}</span>
              <span className="truncate">{siennes.map((c) => c.nom).join(', ')}</span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-orange-950/60 truncate">{projet.site}</p>
          )}
        </div>
      )}
    </button>
  )
}

// =============================================================
//  Idées DIY — la réserve de liens de Julie.
//  Barre du bas : « Mes projets » · bouton + · « Validés ».
//  base = adresse de l'appli, retour = adresse de la flèche.
// =============================================================
export default function DiyApp({ base, retour }) {
  const valides = useParams()['*'] === 'valides'
  const navigate = useNavigate()
  const { liste: projets, chargement, erreur } = useProjets()
  const { liste: categories } = useCategories()
  const enCours = useApercus(projets)
  const [taille, choisirTaille] = useAffichage()
  const [fenetre, setFenetre] = useState(null) // null | { type: 'ajout' | 'categories' | 'fiche', id?, nouveau? }
  const [filtre, setFiltre] = useState(null)
  const [recherche, setRecherche] = useState('')
  const [message, setMessage] = useState('')
  const fermer = useCallback(() => setFenetre(null), [])

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(t)
  }, [message])

  const categorieActive = categories.find((c) => c.id === filtre)
  const mots = simplifier(recherche).split(/\s+/).filter(Boolean)
  const base1 = valides ? projets.filter((p) => p.valide) : projets
  const visibles = base1.filter((p) => {
    if (categorieActive && !p.categories?.includes(categorieActive.id)) return false
    if (!mots.length) return true
    const noms = categories.filter((c) => p.categories?.includes(c.id)).map((c) => c.nom)
    const texte = simplifier([titreAffiche(p), p.site, p.note, ...noms].join(' '))
    return mots.every((m) => texte.includes(m))
  })
  const ouvert = fenetre?.type === 'fiche' ? projets.find((p) => p.id === fenetre.id) : null

  async function ajouter(urls) {
    const { ajoutes, existant } = await ajouterLiens(urls, projets)
    setFiltre(null)
    setRecherche('')
    if (valides) navigate(base, { replace: true })
    if (existant) {
      setMessage(urls.length > 1 ? 'Tu les avais déjà tous !' : 'Tu l’avais déjà, le voici !')
      setFenetre(urls.length > 1 ? null : { type: 'fiche', id: existant.id })
    } else if (ajoutes.length === 1) {
      setFenetre({ type: 'fiche', id: ajoutes[0], nouveau: true })
    } else {
      setMessage(`${ajoutes.length} projets ajoutés 🎉`)
      setFenetre(null)
    }
    window.scrollTo({ top: 0 })
  }

  // Ouvert depuis le menu Partager de l'iPhone : le lien est ajouté tout seul,
  // une fois la réserve chargée (pour reconnaître un lien déjà là)
  const { search, hash } = useLocation()
  const partage = lienPartage(search, hash)
  const partageTraite = useRef('')
  useEffect(() => {
    if (!partage || chargement || erreur || partageTraite.current === partage) return
    partageTraite.current = partage
    navigate(base, { replace: true }) // recharger la page ne l'ajoute pas une 2e fois
    const urls = extraireLiens(partage)
    const aLaMain = (probleme) => setFenetre({ type: 'ajout', texte: partage, probleme })
    if (!urls.length) return aLaMain('Je n’ai pas trouvé de lien dans ce partage.')
    setMessage('J’ajoute ton projet…')
    ajouter(urls)
      .then(() => setMessage((m) => (m === 'J’ajoute ton projet…' ? '' : m)))
      .catch((err) => {
        setMessage('')
        aLaMain(err.message || "L'ajout n'a pas marché. Réessaie.")
      })
  })

  const aller = (versValides) => {
    navigate(versValides ? `${base}/valides` : base, { replace: true })
    window.scrollTo({ top: 0 })
  }
  const puce = (actif) =>
    `shrink-0 inline-flex items-center gap-2 rounded-full px-4 h-11 text-sm font-semibold ${
      actif ? 'bg-orange-950 text-white' : 'bg-white text-orange-950 ring-1 ring-orange-100'
    }`

  return (
    <div className="diy-app min-h-dvh diy-fond text-orange-950">
      <StylesDiy />
      <main className="max-w-3xl mx-auto px-4 sm:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(8rem+env(safe-area-inset-bottom))]">
        <div className="py-2 flex items-center justify-between">
          <Link to={retour} className="w-11 h-11 rounded-full bg-white ring-1 ring-orange-100 shadow-sm flex items-center justify-center text-orange-800" aria-label="Retour à l'accueil">
            <ArrowLeft size={20} />
          </Link>
          {projets.length > 0 && <ChoixAffichage taille={taille} onChoisir={choisirTaille} />}
        </div>
        <h1 className="diy-titre mt-2 text-[2.75rem] leading-none">{valides ? 'Mes projets validés' : 'Idées DIY'}</h1>

        {!valides && (
          <button onClick={() => setFenetre({ type: 'ajout' })} className={`${boutonOrange} w-full mt-4`}>
            <Link2 size={20} /> Ajouter un lien
          </button>
        )}

        {projets.length > 0 && (
          <>
            <div className="diy-ligne -mx-4 px-4 sm:mx-0 sm:px-0 mt-4 py-1 flex gap-2 overflow-x-auto">
              {categories.length > 0 && (
                <button onClick={() => setFiltre(null)} aria-pressed={!categorieActive} className={puce(!categorieActive)}>Tout</button>
              )}
              {categories.map((c) => (
                <button key={c.id} onClick={() => setFiltre(filtre === c.id ? null : c.id)} aria-pressed={filtre === c.id} className={puce(filtre === c.id)}>
                  <Pastille couleur={c.couleur} taille={18} /> {c.nom}
                </button>
              ))}
              <button onClick={() => setFenetre({ type: 'categories' })} className="shrink-0 inline-flex items-center gap-2 rounded-full border-2 border-dashed border-orange-300 bg-white px-4 h-11 text-sm font-semibold text-orange-800">
                <Tags size={16} /> {categories.length ? 'Mes catégories' : 'Créer des catégories'}
              </button>
            </div>
            {projets.length > 6 && (
              <div className="relative mt-3">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-700" />
                <input className={`${champ} pl-11 pr-12`} value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Chercher un projet…" aria-label="Chercher un projet" />
                {recherche && (
                  <button onClick={() => setRecherche('')} className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-orange-700" aria-label="Effacer la recherche">
                    <X size={18} />
                  </button>
                )}
              </div>
            )}
          </>
        )}

        <div className="mt-4">
          {erreur ? (
            <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{erreur}</p>
          ) : chargement ? (
            <div className="py-16 flex justify-center text-orange-600"><Loader2 className="animate-spin" /></div>
          ) : projets.length === 0 ? (
            <button onClick={() => setFenetre({ type: 'ajout' })} className="w-full py-12 text-center">
              <span className="mx-auto w-16 h-16 rounded-full bg-white ring-1 ring-orange-100 flex items-center justify-center text-orange-700"><Link2 size={26} /></span>
              <span className="mt-3 block diy-titre text-3xl">Ta réserve est vide</span>
              <span className="mt-1 block text-sm text-orange-950/70">Copie le lien d’un projet et colle-le ici ✨</span>
            </button>
          ) : visibles.length === 0 ? (
            <p className="mx-auto max-w-xs py-12 text-center text-orange-950/70">
              {mots.length
                ? 'Aucun projet trouvé avec ces mots.'
                : categorieActive
                  ? `Aucun projet ${valides ? 'validé ' : ''}dans « ${categorieActive.nom} ».`
                  : 'Pas encore de projet validé. Ouvre un projet que tu as réussi et touche « Valider ce projet ».'}
            </p>
          ) : (
            <div className={`grid ${GRILLES[taille]}`}>
              {visibles.map((p) => (
                <Carte key={p.id} projet={p} categories={categories} cherche={enCours.has(p.id)} taille={taille} onOuvrir={() => setFenetre({ type: 'fiche', id: p.id })} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Barre du bas (zone du pouce sur iPhone) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md relative flex items-center rounded-[1.75rem] bg-white ring-1 ring-orange-100 shadow-[0_12px_40px_-12px_rgba(67,20,7,0.4)] h-16 px-2">
          <button onClick={() => aller(false)} aria-current={!valides ? 'page' : undefined} className={`flex-1 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${!valides ? 'text-orange-700' : 'text-orange-950/60'}`}>
            <Images size={21} /> Mes projets
          </button>
          <button
            onClick={() => setFenetre({ type: 'ajout' })}
            className="-mt-9 w-[4.25rem] h-[4.25rem] shrink-0 rounded-full bg-orange-700 text-white flex items-center justify-center shadow-lg shadow-orange-700/40 ring-[5px] ring-[#fffaf2] active:scale-95 transition"
            aria-label="Ajouter un lien (bouton rond)"
          >
            <Plus size={34} />
          </button>
          <button onClick={() => aller(true)} aria-current={valides ? 'page' : undefined} className={`flex-1 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${valides ? 'text-green-700' : 'text-orange-950/60'}`}>
            <BadgeCheck size={21} /> Validés
          </button>
        </div>
      </nav>

      {fenetre?.type === 'ajout' && <Ajout onClose={fermer} onAjouter={ajouter} texteInitial={fenetre.texte} erreurInitiale={fenetre.probleme} />}
      {fenetre?.type === 'categories' && <Categories onClose={fermer} categories={categories} projets={projets} />}
      {ouvert && (
        <Fiche
          key={ouvert.id}
          projet={ouvert}
          categories={categories}
          cherche={enCours.has(ouvert.id)}
          nouveau={fenetre.nouveau}
          onClose={fermer}
          onSupprime={() => {
            fermer()
            setMessage('Projet supprimé')
          }}
        />
      )}
      {message && (
        <div role="status" className="diy-apparait fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4 pointer-events-none">
          <span className="rounded-full bg-orange-950 px-5 py-3 text-sm font-semibold text-white shadow-xl">{message}</span>
        </div>
      )}
    </div>
  )
}
