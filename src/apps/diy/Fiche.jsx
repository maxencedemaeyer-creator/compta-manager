import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, Camera, Check, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
import { Erreur, Feuille, Pastille, boutonBlanc, boutonOrange, champ, hexCouleur } from './Habillage.jsx'
import { FormCategorie } from './Categories.jsx'
import Visuel from './Visuel.jsx'
import { mettrePhoto, modifierProjet, supprimerProjet } from './acces.js'
import { titreAffiche } from './liens.js'

// =============================================================
//  Fiche d'un projet : voir le projet, le valider, le ranger par
//  catégorie, le renommer, noter un truc, le supprimer.
//  Tout s'enregistre tout seul (pas de bouton « Enregistrer »).
// =============================================================
export default function Fiche({ projet, categories, cherche, nouveau, onClose, onSupprime }) {
  const [titre, setTitre] = useState(titreAffiche(projet))
  const [note, setNote] = useState(projet.note || '')
  const [nouvelleCategorie, setNouvelleCategorie] = useState(false)
  const [confirme, setConfirme] = useState(false)
  const [photo, setPhoto] = useState(false)
  const [erreur, setErreur] = useState('')
  const titreTouche = useRef(false)
  const choixPhoto = useRef(null)

  // Le titre du site arrive quelques secondes après l'ajout
  const titreActuel = titreAffiche(projet)
  useEffect(() => {
    if (!titreTouche.current) setTitre(titreActuel)
  }, [titreActuel])

  const garder = (champs) => {
    setErreur('')
    return modifierProjet(projet.id, champs).catch((err) => setErreur(err.message || "Ça n'a pas été enregistré. Réessaie."))
  }

  // Textes : enregistrés une demi-seconde après la dernière lettre, et à la fermeture
  const attente = useRef({})
  const minuteur = useRef(null)
  const vider = () => {
    clearTimeout(minuteur.current)
    const champs = attente.current
    attente.current = {}
    if (Object.keys(champs).length) garder(champs)
  }
  const viderRef = useRef(vider)
  viderRef.current = vider
  useEffect(() => {
    const cachee = () => viderRef.current()
    document.addEventListener('visibilitychange', cachee)
    return () => {
      document.removeEventListener('visibilitychange', cachee)
      viderRef.current()
    }
  }, [])
  const garderTexte = (champs) => {
    Object.assign(attente.current, champs)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => viderRef.current(), 500)
  }

  const choisies = projet.categories || []
  const basculer = (id) => garder({ categories: choisies.includes(id) ? choisies.filter((c) => c !== id) : [...choisies, id] })

  async function changerPhoto(fichier) {
    if (!fichier) return
    setPhoto(true)
    setErreur('')
    try {
      await mettrePhoto(projet.id, fichier)
    } catch (err) {
      setErreur(err.message)
    } finally {
      setPhoto(false)
    }
  }

  function supprimer() {
    clearTimeout(minuteur.current)
    attente.current = {}
    supprimerProjet(projet.id).catch(() => {})
    onSupprime()
  }

  return (
    <Feuille onClose={onClose} titre={nouveau ? 'C’est ajouté ! 🎉' : titreActuel}>
      <div className="relative rounded-3xl bg-white p-1.5 ring-1 ring-orange-100 shadow-sm">
        <a href={projet.url} target="_blank" rel="noreferrer" aria-label="Voir le projet" className="block h-56 rounded-[1.25rem] overflow-hidden bg-orange-50">
          <Visuel projet={projet} cherche={cherche || photo} />
        </a>
        <button onClick={() => choixPhoto.current?.click()} className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 h-10 text-xs font-semibold text-orange-800 shadow-md">
          <Camera size={15} /> {projet.image ? 'Changer la photo' : 'Mettre une photo'}
        </button>
        <input ref={choixPhoto} type="file" accept="image/*" className="hidden" onChange={(e) => { changerPhoto(e.target.files?.[0]); e.target.value = '' }} />
      </div>

      <a href={projet.url} target="_blank" rel="noreferrer" className={`${boutonOrange} w-full mt-3 py-4 text-lg`}>
        <ExternalLink size={20} /> Voir le projet
      </a>

      {/* Fait et fonctionnel : le gros bouton vert */}
      <button
        onClick={() => {
          garder({ valide: !projet.valide })
          if (!projet.valide) navigator.vibrate?.(30)
        }}
        aria-pressed={!!projet.valide}
        className={`mt-3 w-full flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition active:scale-[0.98] ${
          projet.valide ? 'bg-green-700 text-white shadow-lg shadow-green-700/25' : 'bg-white text-green-800 border-2 border-dashed border-green-600'
        }`}
      >
        <BadgeCheck key={String(!!projet.valide)} size={36} className={`shrink-0 ${projet.valide ? 'diy-tampon' : ''}`} />
        <span>
          <span className="block text-lg font-bold leading-tight">{projet.valide ? 'Projet validé !' : 'Valider ce projet'}</span>
          <span className={`block text-sm ${projet.valide ? 'text-white/90' : 'text-green-900/75'}`}>
            {projet.valide ? 'Touche encore pour annuler' : 'Je l’ai fait et il fonctionne bien'}
          </span>
        </span>
      </button>
      <Erreur>{erreur}</Erreur>

      <h3 className="mt-6 mb-2 font-semibold text-orange-950">Catégories</h3>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => {
          const oui = choisies.includes(c.id)
          return (
            <button
              key={c.id}
              onClick={() => basculer(c.id)}
              aria-pressed={oui}
              className="inline-flex items-center gap-2 rounded-full bg-white pl-2.5 pr-4 h-11 text-sm font-semibold text-orange-950 max-w-full"
              style={{ boxShadow: oui ? `0 0 0 3px ${hexCouleur(c.couleur)}` : '0 0 0 1px #ffedd5' }}
            >
              {oui ? (
                <span className="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: hexCouleur(c.couleur) }}>
                  <Check size={15} strokeWidth={3.5} />
                </span>
              ) : (
                <Pastille couleur={c.couleur} taille={22} />
              )}
              <span className="truncate">{c.nom}</span>
            </button>
          )
        })}
        {!nouvelleCategorie && (
          <button onClick={() => setNouvelleCategorie(true)} className="inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-orange-300 bg-white px-4 h-11 text-sm font-semibold text-orange-800">
            <Plus size={16} /> Nouvelle
          </button>
        )}
      </div>
      {nouvelleCategorie && (
        <div className="mt-3">
          <FormCategorie
            categories={categories}
            onAnnuler={() => setNouvelleCategorie(false)}
            onFini={(id) => {
              setNouvelleCategorie(false)
              garder({ categories: [...choisies, id] })
            }}
          />
        </div>
      )}

      <label className="block mt-6">
        <span className="block mb-1.5 font-semibold text-orange-950">Nom du projet</span>
        <input
          className={champ}
          value={titre}
          maxLength={150}
          onChange={(e) => {
            titreTouche.current = true
            setTitre(e.target.value)
            garderTexte({ titre: e.target.value.trim() })
          }}
        />
      </label>
      <label className="block mt-4">
        <span className="block mb-1.5 font-semibold text-orange-950">Mes notes</span>
        <textarea
          className={`${champ} min-h-[84px] resize-none`}
          value={note}
          maxLength={2000}
          placeholder="Matériel, dimensions, astuces…"
          onChange={(e) => {
            setNote(e.target.value)
            garderTexte({ note: e.target.value })
          }}
        />
      </label>

      <button onClick={onClose} className={`${boutonOrange} w-full mt-5`}>
        <Check size={20} /> C’est bon
      </button>

      {confirme ? (
        <div className="mt-3 rounded-2xl bg-red-50 p-3 text-sm text-red-800">
          <p>Supprimer ce projet de ta réserve ?</p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setConfirme(false)} className={`${boutonBlanc} flex-1`}>Non, garder</button>
            <button onClick={supprimer} className="flex-1 rounded-2xl bg-red-600 px-4 py-3 font-semibold text-white">Oui, supprimer</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setConfirme(true)} className="mt-2 w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-600">
          <Trash2 size={16} /> Pas terrible, supprimer
        </button>
      )}
    </Feuille>
  )
}
