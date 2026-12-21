// Les 4 boutons de réponse (couleur + forme, comme des buzzers)
export const BOUTONS = [
  { couleur: '#f43f5e', fonce: '#be123c', nom: 'Rouge', forme: 'triangle' },
  { couleur: '#3b82f6', fonce: '#1d4ed8', nom: 'Bleu', forme: 'losange' },
  { couleur: '#f59e0b', fonce: '#b45309', nom: 'Jaune', forme: 'rond' },
  { couleur: '#10b981', fonce: '#047857', nom: 'Vert', forme: 'carre' },
]
export const VRAI_FAUX = [
  { couleur: '#10b981', fonce: '#047857', nom: 'Vrai', forme: 'coche' },
  { couleur: '#f43f5e', fonce: '#be123c', nom: 'Faux', forme: 'croix' },
]

export function Forme({ forme, taille = 40, couleur = '#fff' }) {
  const p = { width: taille, height: taille, viewBox: '0 0 40 40', fill: couleur, 'aria-hidden': true }
  if (forme === 'triangle') return <svg {...p}><path d="M20 4 37 34H3z" strokeLinejoin="round" /></svg>
  if (forme === 'losange') return <svg {...p}><path d="M20 2 38 20 20 38 2 20z" /></svg>
  if (forme === 'rond') return <svg {...p}><circle cx="20" cy="20" r="17" /></svg>
  if (forme === 'carre') return <svg {...p}><rect x="4" y="4" width="32" height="32" rx="5" /></svg>
  if (forme === 'coche') return <svg {...p} fill="none" stroke={couleur} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 21l9 9L33 11" /></svg>
  if (forme === 'croix') return <svg {...p} fill="none" stroke={couleur} strokeWidth="6" strokeLinecap="round"><path d="M9 9l22 22M31 9 9 31" /></svg>
  return null
}

export function boutonsDe(defi) {
  if (defi?.type === 'vraifaux') return VRAI_FAUX
  return BOUTONS.slice(0, defi?.choix?.length || 4)
}

export function Avatar({ joueur, taille = 64, anneau = false }) {
  if (!joueur) return null
  return (
    <span
      className="inline-flex items-center justify-center rounded-full shrink-0"
      style={{
        width: taille, height: taille, fontSize: taille * 0.56,
        background: `linear-gradient(145deg, #fff, ${joueur.couleur}33)`,
        boxShadow: anneau ? `0 0 0 ${Math.max(3, taille / 16)}px ${joueur.couleur}` : `0 0 0 2px ${joueur.couleur}55`,
      }}
    >
      {joueur.avatar}
    </span>
  )
}
