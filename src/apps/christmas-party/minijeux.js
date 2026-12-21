// =============================================================
//  CHRISTMAS PARTY : moteur déterministe de « Pluie de cadeaux ».
//  Le téléphone et l'écran tirent les mêmes objets avec la même graine :
//  le téléphone décide des prises (pas de décalage), l'écran les dessine.
// =============================================================
export const CHUTE_MS = 2300      // temps de chute du haut vers le bas
export const LARGEUR_TRAINEAU = 0.26
export const VITESSE = 0.0011     // déplacement du traîneau par ms (0..1)

export function alea(graine) {
  let a = graine >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// [{ id, t (apparition ms), x (0..1), sorte: 'cadeau' | 'etoile' | 'charbon', points }]
export function objets(graine, dureeMs) {
  const r = alea(graine)
  const out = []
  let t = 600
  let id = 0
  while (t < dureeMs - CHUTE_MS) {
    const p = r()
    const sorte = p < 0.62 ? 'cadeau' : p < 0.72 ? 'etoile' : 'charbon'
    out.push({ id: id++, t, x: 0.08 + r() * 0.84, sorte, points: sorte === 'cadeau' ? 1 : sorte === 'etoile' ? 3 : -2 })
    // ça s'accélère au fil du jeu
    t += 420 + r() * 520 - Math.min(250, t / 120)
  }
  return out
}

export const EMOJI_OBJET = { cadeau: '🎁', etoile: '⭐', charbon: '🪨' }

export function attrape(objet, x) {
  return Math.abs(objet.x - x) <= LARGEUR_TRAINEAU / 2 + 0.03
}

// Réflexe : moment où l'écran devient vert (même valeur pour tous, tirée de la graine)
export function delaiReflexe(defi) {
  return 1800 + ((defi?.graine || 0) % 4200)
}
