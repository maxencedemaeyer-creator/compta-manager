import { useEffect, useRef, useState } from 'react'

// Plein écran de la page d'une carte de l'ATLAS : `racine` va sur l'élément de la page
export function usePleinEcran() {
  const racine = useRef(null)
  const [pleinEcran, setPleinEcran] = useState(false)
  useEffect(() => {
    const maj = () => setPleinEcran(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', maj)
    return () => document.removeEventListener('fullscreenchange', maj)
  }, [])
  function basculer() {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else racine.current?.requestFullscreen?.().catch(() => {})
  }
  return { racine, pleinEcran, basculer }
}
