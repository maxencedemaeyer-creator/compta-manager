import { useEffect } from 'react'

// Piano Tab tient dans un seul fichier HTML (public/piano-tab/piano-tab.html), le même que celui
// qu'on ouvre par double-clic. La tuile du site ouvre simplement ce fichier, avec un bouton de retour.
export default function PianoTabApp({ retour }) {
  useEffect(() => {
    window.location.replace(`/piano-tab/piano-tab.html?retour=${encodeURIComponent(retour)}`)
  }, [retour])
  return null
}
