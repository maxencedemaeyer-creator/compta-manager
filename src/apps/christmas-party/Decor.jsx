import { useMemo } from 'react'

// Fond clair animé : grandes taches de couleur floues (aurore) + neige très discrète
export default function Decor({ flocons = 36, intensite = 1 }) {
  const neige = useMemo(() => Array.from({ length: flocons }, (_, k) => ({
    left: `${(k * 37.7) % 100}%`,
    taille: 3 + ((k * 7) % 6),
    duree: 9 + ((k * 13) % 11),
    delai: -((k * 17) % 20),
    dx: `${((k * 29) % 80) - 40}px`,
    opacite: 0.35 + ((k * 11) % 5) / 10,
  })), [flocons])
  return (
    <div className="party-fond" aria-hidden>
      <div className="tache" style={{ width: '55%', height: '60%', left: '-12%', top: '-18%', background: '#fda4af', opacity: 0.5 * intensite }} />
      <div className="tache" style={{ width: '50%', height: '55%', right: '-10%', top: '-10%', background: '#bae6fd', animationDelay: '-6s', opacity: 0.6 * intensite }} />
      <div className="tache" style={{ width: '45%', height: '50%', left: '20%', bottom: '-25%', background: '#a7f3d0', animationDelay: '-11s', opacity: 0.5 * intensite }} />
      <div className="tache" style={{ width: '30%', height: '35%', right: '8%', bottom: '-5%', background: '#fde68a', animationDelay: '-3s', opacity: 0.55 * intensite }} />
      <div className="party-grain" />
      {neige.map((f, k) => (
        <span
          key={k}
          className="party-flocon"
          style={{ left: f.left, width: f.taille, height: f.taille, opacity: f.opacite, animationDuration: `${f.duree}s`, animationDelay: `${f.delai}s`, '--dx': f.dx }}
        />
      ))}
    </div>
  )
}

// Pluie de confettis (podium, bonnes réponses)
export function Confettis({ nombre = 90 }) {
  const liste = useMemo(() => Array.from({ length: nombre }, (_, k) => ({
    left: `${Math.random() * 100}%`,
    couleur: ['#e11d48', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#f472b6'][k % 6],
    duree: 2.6 + Math.random() * 2.4,
    delai: Math.random() * 1.2,
    dx: `${Math.random() * 300 - 150}px`,
    r: `${Math.random() * 1080 - 540}deg`,
  })), [nombre])
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {liste.map((c, k) => (
        <span key={k} className="party-confetti" style={{ left: c.left, background: c.couleur, animationDuration: `${c.duree}s`, animationDelay: `${c.delai}s`, '--dx': c.dx, '--r': c.r }} />
      ))}
    </div>
  )
}
