import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import './concerts.css'

// Une liste de goûts à corriger (utilisée aussi par « Mes goûts » de la Revue de presse)
export default function Categorie({ c, ajouter, retirer }) {
  const [texte, setTexte] = useState('')
  const envoyer = (e) => {
    e.preventDefault()
    if (!texte.trim()) return
    ajouter(c.id, texte)
    setTexte('')
  }
  return (
    <section className="mt-6">
      <h2 className="concerts-titre text-[17px] font-semibold text-black">{c.nom}</h2>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {c.elements.map((e) => (
          <li key={e} className={`flex min-h-10 items-center rounded-2xl border-2 border-neutral-200 pl-3 text-[14px] font-medium leading-snug text-black ${c.ferme ? 'pr-3' : ''}`}>
            {e}
            {!c.ferme && <button type="button" onClick={() => retirer(c.id, e)} aria-label={`Retirer ${e}`} className="flex h-10 w-9 shrink-0 items-center justify-center text-neutral-600 hover:text-black"><X className="h-4 w-4" /></button>}
          </li>
        ))}
      </ul>
      {!c.ferme && (
        <form onSubmit={envoyer} className="mt-2 flex gap-2">
          <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={60} placeholder={c.exemple} aria-label={`Ajouter dans ${c.nom}`} className="h-11 min-w-0 flex-1 rounded-xl border-2 border-neutral-200 px-3 text-base text-black placeholder:text-neutral-500" />
          <button type="submit" aria-label="Ajouter" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black text-white"><Plus className="h-5 w-5" /></button>
        </form>
      )}
    </section>
  )
}
