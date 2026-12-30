import { useRef, useState } from 'react'
import { ClipboardPaste, Loader2, Plus } from 'lucide-react'
import { Erreur, Feuille, boutonOrange, champ } from './Habillage.jsx'
import { extraireLiens } from './liens.js'

// =============================================================
//  « Ajouter un lien » : un gros bouton qui colle le lien copié et
//  l'ajoute tout de suite. Plan B : coller à la main dans le champ.
//  Marche aussi avec plusieurs messages WhatsApp collés d'un coup.
// =============================================================
export default function Ajout({ onClose, onAjouter, texteInitial = '', erreurInitiale = '' }) {
  const [texte, setTexte] = useState(texteInitial)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState(erreurInitiale)
  const zone = useRef(null)
  const liens = extraireLiens(texte)

  async function ajouter(urls) {
    setEnvoi(true)
    setErreur('')
    try {
      await onAjouter(urls)
    } catch (err) {
      setErreur(err.message || "L'ajout n'a pas marché. Réessaie.")
      setEnvoi(false)
    }
  }

  async function coller() {
    setErreur('')
    let contenu = ''
    try {
      contenu = await navigator.clipboard.readText()
    } catch {
      zone.current?.focus()
      return setErreur('Appuie longtemps dans le cadre blanc ci-dessous, puis touche « Coller ».')
    }
    const trouves = extraireLiens(contenu)
    if (!trouves.length) return setErreur("Il n'y a pas de lien copié. Retourne sur le site, copie le lien, puis reviens ici.")
    if (trouves.length === 1) return ajouter(trouves)
    setTexte(contenu) // plusieurs liens : on montre combien avant d'ajouter
  }

  return (
    <Feuille onClose={onClose} titre="Ajouter un lien">
      {liens.length === 0 && (
        <>
          <button onClick={coller} disabled={envoi} className={`${boutonOrange} w-full py-6 text-xl`}>
            {envoi ? <Loader2 size={26} className="animate-spin" /> : <ClipboardPaste size={26} />}
            {envoi ? 'Un instant…' : 'Coller mon lien'}
          </button>
          <p className="mt-3 text-center text-sm text-orange-950/70">Copie d’abord le lien du projet, puis touche ce bouton.</p>
        </>
      )}
      <Erreur>{erreur}</Erreur>
      <label className="block mt-5">
        <span className="block mb-1.5 text-sm font-medium text-orange-950/70">Ou colle ici, un ou plusieurs liens :</span>
        <textarea
          ref={zone}
          className={`${champ} min-h-[84px] max-h-44 resize-none`}
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value)
            setErreur('')
          }}
          placeholder="https://…"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </label>
      {liens.length > 0 && (
        <button onClick={() => ajouter(liens)} disabled={envoi} className={`${boutonOrange} w-full mt-4 py-5 text-lg`}>
          {envoi ? <Loader2 size={22} className="animate-spin" /> : <Plus size={22} />}
          {liens.length === 1 ? 'Ajouter ce projet' : `Ajouter les ${liens.length} projets`}
        </button>
      )}
      {texte.trim() && !liens.length && <p className="mt-3 text-sm text-orange-950/70">Je ne vois pas encore de lien dans ce texte.</p>}
    </Feuille>
  )
}
