import { useState } from 'react'
import { Check, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { COULEURS, Erreur, Feuille, Pastille, boutonBlanc, boutonOrange, champ } from './Habillage.jsx'
import { enregistrerCategorie, supprimerCategorie } from './acces.js'

// Création / modification d'une catégorie : un nom et une couleur
export function FormCategorie({ categorie = null, categories, onFini, onAnnuler }) {
  const [nom, setNom] = useState(categorie?.nom || '')
  // Par défaut : la première couleur pas encore utilisée
  const [couleur, setCouleur] = useState(
    () => categorie?.couleur || (COULEURS.find((c) => !categories.some((k) => k.couleur === c.id)) || COULEURS[0]).id
  )
  const [envoi, setEnvoi] = useState(false)
  const [confirme, setConfirme] = useState(false)
  const [erreur, setErreur] = useState('')

  async function faire(action) {
    setEnvoi(true)
    setErreur('')
    try {
      onFini(await action())
    } catch (err) {
      setErreur(err.message || "Ça n'a pas marché. Réessaie.")
      setEnvoi(false)
    }
  }

  function enregistrer(e) {
    e.preventDefault()
    if (!nom.trim()) return setErreur('Écris un nom, par exemple « Décoration ».')
    if (categories.some((c) => c.id !== categorie?.id && c.nom.toLowerCase() === nom.trim().toLowerCase())) {
      return setErreur('Tu as déjà une catégorie avec ce nom.')
    }
    faire(() => enregistrerCategorie({ id: categorie?.id, nom, couleur }))
  }

  return (
    <form onSubmit={enregistrer} className="rounded-3xl bg-white p-4 ring-1 ring-orange-100">
      <input className={champ} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Déco, jardin, cadeaux…" aria-label="Nom de la catégorie" maxLength={40} />
      <div className="mt-4 grid grid-cols-5 gap-3 justify-items-center">
        {COULEURS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCouleur(c.id)}
            aria-label={c.nom}
            aria-pressed={couleur === c.id}
            className={`w-11 h-11 rounded-full flex items-center justify-center text-white transition ${couleur === c.id ? 'ring-[3px] ring-offset-2 ring-orange-950' : ''}`}
            style={{ backgroundColor: c.hex }}
          >
            {couleur === c.id && <Check size={22} strokeWidth={3} />}
          </button>
        ))}
      </div>
      <Erreur>{erreur}</Erreur>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onAnnuler} disabled={envoi} className={boutonBlanc}>Annuler</button>
        <button type="submit" disabled={envoi} className={`${boutonOrange} flex-1`}>
          {envoi && <Loader2 size={18} className="animate-spin" />} {categorie ? 'Enregistrer' : 'Créer'}
        </button>
      </div>
      {categorie && !confirme && (
        <button type="button" onClick={() => setConfirme(true)} className="mt-2 w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-600">
          <Trash2 size={16} /> Supprimer cette catégorie
        </button>
      )}
      {confirme && (
        <div className="mt-3 rounded-2xl bg-red-50 p-3 text-sm text-red-800">
          <p>Supprimer « {categorie.nom} » ? Tes projets sont gardés.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => setConfirme(false)} className={`${boutonBlanc} flex-1`}>Non</button>
            <button type="button" disabled={envoi} onClick={() => faire(() => supprimerCategorie(categorie.id))} className="flex-1 rounded-2xl bg-red-600 px-4 py-3 font-semibold text-white">
              Supprimer
            </button>
          </div>
        </div>
      )}
    </form>
  )
}

export default function Categories({ onClose, categories, projets }) {
  const [edition, setEdition] = useState(categories.length ? null : 'nouvelle') // null | 'nouvelle' | id
  const fermerForm = () => setEdition(null)
  return (
    <Feuille onClose={onClose} titre="Mes catégories">
      <div className="space-y-2">
        {categories.map((c) =>
          edition === c.id ? (
            <FormCategorie key={c.id} categorie={c} categories={categories} onFini={fermerForm} onAnnuler={fermerForm} />
          ) : (
            <button key={c.id} onClick={() => setEdition(c.id)} className="w-full flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-left ring-1 ring-orange-100">
              <Pastille couleur={c.couleur} taille={24} />
              <span className="flex-1 min-w-0 truncate font-semibold text-orange-950">{c.nom}</span>
              <span className="text-sm text-orange-950/60">{projets.filter((p) => p.categories?.includes(c.id)).length}</span>
              <Pencil size={16} className="text-orange-700" aria-label="Modifier" />
            </button>
          )
        )}
        {edition === 'nouvelle' ? (
          <FormCategorie categories={categories} onFini={fermerForm} onAnnuler={categories.length ? fermerForm : onClose} />
        ) : (
          <button onClick={() => setEdition('nouvelle')} className={`${boutonOrange} w-full`}>
            <Plus size={20} /> Nouvelle catégorie
          </button>
        )}
      </div>
    </Feuille>
  )
}
