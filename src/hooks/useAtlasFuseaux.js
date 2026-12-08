import { useEffect, useState } from 'react'
import { couleursFuseaux } from '../utils/atlasFuseaux.js'

// Charge (à la première demande, une seule fois) les fuseaux horaires légaux : { monde, europe, couleur }
let enMemoire = null

export function useAtlasFuseaux(actif) {
  const [donnees, setDonnees] = useState(enMemoire)
  useEffect(() => {
    if (!actif || enMemoire) return
    let vivant = true
    import('../data/atlas-fuseaux.json').then((m) => {
      enMemoire = enMemoire || { monde: m.default.monde, europe: m.default.europe, couleur: couleursFuseaux(m.default.monde) }
      if (vivant) setDonnees(enMemoire)
    })
    return () => {
      vivant = false
    }
  }, [actif])
  return donnees
}
