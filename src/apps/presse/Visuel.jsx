import { useState } from 'react'

// =============================================================
//  Visuel néon d'une info : dégradé vif de la rubrique, avec la
//  photo du média traitée dans ces couleurs ou, sans photo, un
//  dessin en tube néon (Google Actualités ne donne pas de photo).
// =============================================================
export const NEONS = {
  belgique: ['#ffe600', '#ff8a00', '#ff3d6e'],
  monde: ['#00e5ff', '#3d5bff', '#a020ff'],
  sciences: ['#00ffc2', '#7a3dff', '#ff2ee6'],
  cinema: ['#ffd500', '#ff1f5a', '#8a00ff'],
  trail: ['#c8ff00', '#00e676', '#00c2d1'],
  sport: ['#ff2e93', '#ff4d2e', '#ffb300'],
  insolite: ['#ff9d00', '#ff2e93', '#00d5ff'],
  // Calendrier
  velo: ['#ffe600', '#ff8a00', '#ff3d6e'],
  cyclocross: ['#ff2e93', '#d01fff', '#6a3dff'],
  foot: ['#00e5ff', '#3d5bff', '#a020ff'],
  darts: ['#c8ff00', '#00c853', '#ff1744'],
  boxe: ['#ff1744', '#ff0080', '#7a00ff'],
  tennis: ['#eaff00', '#7dff00', '#00c853'],
  nba: ['#ffb300', '#ff6a00', '#ff2e2e'],
  nfl: ['#00c2ff', '#0050ff', '#ff1744'],
  padel: ['#00ffd0', '#00b8ff', '#0066ff'],
  f1: ['#ff1e00', '#ff0066', '#ff9d00'],
  concert: ['#ff2ee6', '#7a3dff', '#00e5ff'],
  autre: ['#ffb300', '#ff4d2e', '#ff2e93'],
}
export const neon = (rubrique) => NEONS[rubrique] || NEONS.monde
export const degrade = (rubrique) => `linear-gradient(120deg, ${neon(rubrique).join(', ')})`

const DESSINS = {
  // Sommets et soleil
  trail: <><path d="M8 78 38 32l14 20 12-17 28 43z" /><path d="m30 44 8 7 7-8" /><circle cx="76" cy="24" r="8" /></>,
  // Point d'interrogation
  insolite: <><path d="M34 36c0-22 34-22 34 0 0 14-17 13-17 29" /><circle cx="51" cy="80" r="3" /></>,
  // Clap
  cinema: <><path d="M16 42h68v40H16z" /><path d="m16 40-3-13 66-15 3 13z" /><path d="m30 23 9 12M48 19l9 12M66 15l9 12" /><path d="m44 53 16 9-16 9z" /></>,
  // Atome
  sciences: <><circle cx="50" cy="50" r="6" />{[0, 60, 120].map((r) => <ellipse key={r} cx="50" cy="50" rx="38" ry="14" transform={`rotate(${r} 50 50)`} />)}</>,
  // Éclair
  sport: <><path d="M56 12 26 54h20l-6 34 34-46H52z" /><path d="M12 34h14M8 50h10M12 66h16" /></>,
  // Globe
  monde: <><circle cx="50" cy="50" r="34" /><ellipse cx="50" cy="50" rx="14" ry="34" /><path d="M16 50h68M21 32h58M21 68h58" /></>,
  // Atomium
  belgique: <><path d="M50 21v22M50 57v22M31 30l13 14M56 56l13 14M69 30 56 44M44 56 31 70M25 38v24M75 38v24M32 27l11-7M57 20l11 7M32 73l11 7M57 80l11-7" />{[[50, 14], [75, 31], [75, 69], [50, 86], [25, 69], [25, 31], [50, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" />)}</>,
}

// Nombre stable tiré du texte : deux infos de la même rubrique n'ont pas le même fond
const graine = (texte) => [...String(texte)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7)

function fondNeon(rubrique, cle) {
  const [a, b, c] = neon(rubrique)
  const g = graine(cle)
  const x = g % 100
  const y = (g * 7) % 100
  return `radial-gradient(circle at ${x}% ${y}%, ${a} 0%, transparent 55%), radial-gradient(circle at ${100 - x}% ${100 - y}%, ${c} 0%, transparent 60%), ${b}`
}

export default function Visuel({ image, rubrique, cle = '', className = '', prioritaire = false }) {
  const [enPanne, setEnPanne] = useState(null)
  return (
    <div className={`relative isolate overflow-hidden ${className}`} style={{ background: fondNeon(rubrique, cle) }} aria-hidden="true">
      {image && enPanne !== image ? (
        <img src={image} alt="" loading={prioritaire ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setEnPanne(image)} className="h-full w-full object-cover mix-blend-luminosity" />
      ) : (
        <svg viewBox="0 0 100 100" className="presse-tube absolute inset-0 m-auto h-[72%] w-[72%]" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{DESSINS[rubrique] || DESSINS.monde}</svg>
      )}
    </div>
  )
}
