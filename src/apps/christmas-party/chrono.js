import { useEffect, useRef, useState } from 'react'

// =============================================================
//  Chrono partagé. La régie écrit { v, enCours, resteMs, dureeMs } ;
//  chaque appareil repart de son horloge à chaque nouvelle version `v`
//  (pas de souci d'heures différentes entre la télé et les téléphones).
// =============================================================
export function lireReste(chrono, depart, maintenant = performance.now()) {
  if (!chrono) return 0
  if (!chrono.enCours) return Math.max(0, chrono.resteMs || 0)
  return Math.max(0, (chrono.resteMs || 0) - (maintenant - depart))
}

export function useChrono(chrono, pas = 100) {
  const depart = useRef(performance.now())
  const version = useRef(null)
  if (chrono?.v !== version.current) {
    version.current = chrono?.v
    depart.current = performance.now()
  }
  const [, setTic] = useState(0)
  useEffect(() => {
    if (!chrono?.enCours) return
    const id = setInterval(() => setTic((x) => x + 1), pas)
    return () => clearInterval(id)
  }, [chrono?.v, chrono?.enCours, pas])
  const reste = lireReste(chrono, depart.current)
  const duree = chrono?.dureeMs || 1
  return {
    reste,
    ecoule: Math.max(0, duree - reste),
    duree,
    fini: !!chrono && reste <= 0,
    enCours: !!chrono?.enCours,
    // pour les animations fines (requestAnimationFrame)
    lire: () => lireReste(chrono, depart.current),
  }
}
