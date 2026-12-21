// =============================================================
//  Petits sons synthétisés (aucun fichier) : joués par l'écran de projection.
//  Les navigateurs exigent un premier geste (bouton « Activer le son »).
// =============================================================
let ctx = null
let actif = false

export function activerSon() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    ctx.resume()
    actif = true
  } catch { actif = false }
  return actif
}
export const sonActif = () => actif

function note(freq, debut, duree, { type = 'sine', volume = 0.18 } = {}) {
  if (!actif || !ctx) return
  const t = ctx.currentTime + debut
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + duree + 0.05)
}

// Clochette : fondamentale + harmoniques
function cloche(freq, debut, volume = 0.12) {
  note(freq, debut, 1.2, { volume })
  note(freq * 2.76, debut, 0.6, { volume: volume * 0.4 })
  note(freq * 5.4, debut, 0.3, { volume: volume * 0.15 })
}

export const sons = {
  tic: () => note(1200, 0, 0.06, { type: 'square', volume: 0.04 }),
  dernier: () => note(880, 0, 0.12, { type: 'triangle', volume: 0.12 }),
  rejoint: () => { cloche(1318.5, 0, 0.08); cloche(1975.5, 0.08, 0.06) },
  annonce: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => cloche(f, k * 0.09, 0.09)),
  revele: () => { note(392, 0, 0.18, { type: 'triangle' }); note(587.33, 0.12, 0.4, { type: 'triangle' }) },
  fin: () => note(196, 0, 0.5, { type: 'sawtooth', volume: 0.06 }),
  fanfare: () => [523.25, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, k) => { note(f, k * 0.14, 0.35, { type: 'triangle', volume: 0.14 }); cloche(f * 2, k * 0.14, 0.03) }),
  go: () => { note(659.25, 0, 0.15, { type: 'square', volume: 0.06 }); note(1318.5, 0.15, 0.3, { type: 'square', volume: 0.07 }) },
}
