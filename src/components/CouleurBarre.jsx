import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePin } from '../context/PinContext.jsx'
import { estSiteGalerie } from '../hooks/useCouture.js'

// =============================================================
//  Couleur de la barre d'état de l'iPhone (heure, batterie…)
//  et de la barre de Safari : elle prend la couleur du haut de
//  la page affichée, pour que le site paraisse plein écran.
// =============================================================
const CREME = { maxence: '#f4f1ea', julie: '#fcf5f7' }
const FOND_PIN = { maxence: '#047857', julie: '#f6aad2' }

function couleurPour(pathname, profilId, unlocked) {
  // Application Couture (galerie publique et atelier de Julie) : fond Vichy pastel
  if (estSiteGalerie() || pathname.startsWith('/couture') || (unlocked && pathname.startsWith('/julie/couture'))) return '#fffafc'
  if (unlocked && pathname.startsWith('/julie/patrons')) return '#f8fbff'
  if (unlocked && pathname.startsWith('/julie/diy')) return '#fffaf2'
  if (pathname.startsWith('/labo')) return '#070b16'
  if (pathname.startsWith('/lecture')) return '#fbf7f0'
  if (pathname.startsWith('/cours-francais/savoir-ecrire')) return unlocked ? '#f8fafc' : FOND_PIN.maxence
  if (pathname.startsWith('/cours-francais')) return '#14103a'
  if (unlocked && pathname.startsWith('/maxence/lecture')) return '#fbf7f0'
  if (!profilId) return CREME.maxence
  if (!unlocked) return FOND_PIN[profilId] || FOND_PIN.maxence
  if (pathname.includes('/jeux/motus')) return '#0d2236'
  if (pathname.includes('/jeux')) return '#07031a'
  if (/\/(genealogie|projection)/.test(pathname)) return '#020617'
  if (pathname.includes('/jardin')) return '#ecfdf5'
  if (pathname.includes('/coach')) return '#f0f9ff'
  if (pathname.includes('/compta')) return '#ffffff'
  return CREME[profilId] || CREME.maxence
}

export default function CouleurBarre() {
  const { pathname, search } = useLocation()
  const { profilId, unlocked } = usePin()

  useEffect(() => {
    // Patrons et DIY : la page d'ajout du menu Partager s'affiche sans code
    const sansCode = /^\/julie\/(patrons|diy)/.test(pathname) && search.includes('lien=')
    const couleur = couleurPour(pathname, profilId, unlocked || sansCode)
    let meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'theme-color'
      document.head.appendChild(meta)
    }
    meta.content = couleur
    // Même couleur quand on « tire » la page au-delà de ses bords
    document.documentElement.style.backgroundColor = couleur
  }, [pathname, search, profilId, unlocked])

  return null
}
