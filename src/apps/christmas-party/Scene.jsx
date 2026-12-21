import { useEffect, useRef, useState } from 'react'

// Scène 1920 × 1080 mise à l'échelle de son conteneur : même rendu sur la télé et dans l'aperçu de la régie
export const LARGEUR = 1920
export const HAUTEUR = 1080

export default function Scene({ children, classe = '' }) {
  const boite = useRef(null)
  const [echelle, setEchelle] = useState(0.5)
  useEffect(() => {
    const el = boite.current
    if (!el) return
    const maj = () => setEchelle(Math.min(el.clientWidth / LARGEUR, el.clientHeight / HAUTEUR) || 0.5)
    maj()
    const ro = new ResizeObserver(maj)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={boite} className={`relative w-full h-full overflow-hidden flex items-center justify-center ${classe}`}>
      <div style={{ width: LARGEUR, height: HAUTEUR, transform: `scale(${echelle})`, transformOrigin: 'center', flex: 'none' }} className="relative">
        {children}
      </div>
    </div>
  )
}
