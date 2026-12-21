// =============================================================
//  CHRISTMAS PARTY : sons et musiques, synthétisés (aucun fichier).
//  Musiques : mélodies traditionnelles du domaine public (Jingle Bells, We Wish You a Merry Christmas)
//  + boucles d'ambiance originales. Joués par l'écran de projection.
//  Les navigateurs exigent un premier geste (un clic sur l'écran) avant tout son.
// =============================================================
let ctx = null
let actif = false
let sortie = null // gain général
let bruit = null // tampon de bruit blanc (grelots, tambour)

export function activerSon() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      sortie = ctx.createGain()
      sortie.gain.value = 0.9
      const comp = ctx.createDynamicsCompressor()
      sortie.connect(comp).connect(ctx.destination)
      bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const d = bruit.getChannelData(0)
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1
    }
    ctx.resume()
    actif = true
  } catch {
    actif = false
  }
  return actif
}
export const sonActif = () => actif

// ---------- Notes ----------
const DEMI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }
export function freq(nom) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(nom)
  if (!m) return 440
  const n = DEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12
  return 440 * 2 ** (n / 12)
}

function osc(dest, f, debut, duree, { type = 'sine', volume = 0.2, attaque = 0.008, glisse = null } = {}) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, debut)
  if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, debut + duree)
  g.gain.setValueAtTime(0.0001, debut)
  g.gain.linearRampToValueAtTime(volume, debut + attaque)
  g.gain.exponentialRampToValueAtTime(0.0001, debut + duree)
  o.connect(g).connect(dest)
  o.start(debut)
  o.stop(debut + duree + 0.05)
}

function souffle(dest, debut, duree, { volume = 0.1, passeHaut = 6000, passeBas = null } = {}) {
  const s = ctx.createBufferSource()
  s.buffer = bruit
  const f = ctx.createBiquadFilter()
  f.type = passeBas ? 'lowpass' : 'highpass'
  f.frequency.value = passeBas || passeHaut
  const g = ctx.createGain()
  g.gain.setValueAtTime(volume, debut)
  g.gain.exponentialRampToValueAtTime(0.0001, debut + duree)
  s.connect(f).connect(g).connect(dest)
  s.start(debut, Math.random() * 0.5)
  s.stop(debut + duree + 0.05)
}

// Instruments
const INSTR = {
  cloche: (d, f, t, du, v = 1) => {
    osc(d, f, t, Math.max(0.5, du * 1.6), { volume: 0.16 * v })
    osc(d, f * 2, t, 0.5, { volume: 0.05 * v })
    osc(d, f * 3.01, t, 0.25, { volume: 0.03 * v })
  },
  boite: (d, f, t, du, v = 1) => { // boîte à musique
    osc(d, f * 2, t, Math.max(0.4, du * 1.2), { volume: 0.09 * v, type: 'triangle' })
    osc(d, f * 4, t, 0.18, { volume: 0.025 * v })
  },
  pluck: (d, f, t, du, v = 1) => osc(d, f, t, Math.min(0.45, du * 0.9), { type: 'triangle', volume: 0.11 * v }),
  basse: (d, f, t, du, v = 1) => osc(d, f, t, Math.min(0.5, du * 0.8), { type: 'triangle', volume: 0.2 * v, attaque: 0.004 }),
  grelots: (d, _f, t, _du, v = 1) => souffle(d, t, 0.09, { volume: 0.05 * v, passeHaut: 7000 }),
  tic: (d, _f, t, _du, v = 1) => souffle(d, t, 0.03, { volume: 0.035 * v, passeHaut: 9000 }),
  grosse: (d, _f, t, _du, v = 1) => osc(d, 120, t, 0.18, { volume: 0.25 * v, glisse: 45, attaque: 0.002 }),
}

// ---------- Partitions ----------
// [note, temps] ; 'R' = silence. Toutes les voix d'un morceau ont la même longueur.
const seq = (liste, instr, v = 1) => ({ liste, instr, v })
const rep = (motif, n) => Array.from({ length: n }, () => motif).flat()

const JB_A = [
  ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
]
const JINGLE = [
  ...JB_A, ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
  ...JB_A, ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
]
const oompa = (racine, quinte) => [[racine, 1], [quinte, 1], [racine, 1], [quinte, 1]]
const JINGLE_BASSE = [
  ...oompa('C3', 'G3'), ...oompa('C3', 'G3'), ...oompa('C3', 'G3'), ...oompa('C3', 'G3'),
  ...oompa('F2', 'C3'), ...oompa('C3', 'G3'), ...oompa('G2', 'D3'), ...oompa('G2', 'D3'),
  ...oompa('C3', 'G3'), ...oompa('C3', 'G3'), ...oompa('C3', 'G3'), ...oompa('C3', 'G3'),
  ...oompa('F2', 'C3'), ...oompa('C3', 'G3'), ...oompa('G2', 'D3'), ...oompa('C3', 'G3'),
]

// We Wish You a Merry Christmas (3/4)
const WISH = [
  ['D5', 1], ['G5', 1], ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5], ['E5', 1], ['E5', 1], ['E5', 1],
  ['A5', 1], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 1], ['D5', 1], ['D5', 1],
  ['B5', 1], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1], ['D5', 0.5], ['D5', 0.5],
  ['E5', 1], ['A5', 1], ['F#5', 1], ['G5', 2],
]
const valse = (r, q) => [[r, 1], [q, 1], [q, 1]]
const WISH_BASSE = [
  ['R', 1], ...valse('G2', 'D3'), ...valse('C3', 'G3'), ...valse('A2', 'E3'), ...valse('D3', 'A3'),
  ...valse('B2', 'F#3'), ...valse('E3', 'B3'), ...valse('C3', 'G3'), ...valse('D3', 'A3'), ['G2', 2],
]

// Ambiance « réflexion » (originale) : arpèges doux Am – F – C – G
const arpege = (n) => n.map((x) => [x, 0.5])
const REFLEXION = [
  ...arpege(['A3', 'C4', 'E4', 'A4', 'E4', 'C4', 'E4', 'C4']), ...arpege(['F3', 'A3', 'C4', 'F4', 'C4', 'A3', 'C4', 'A3']),
  ...arpege(['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'G4', 'E4']), ...arpege(['G3', 'B3', 'D4', 'G4', 'D4', 'B3', 'D4', 'B3']),
]
const REFLEXION_CLOCHE = [['E5', 4], ['C5', 4], ['G5', 4], ['D5', 4]]
const TICS = rep([['x', 1]], 16)

// Ambiance « action » (originale) pour les mini-jeux
const ACTION_BASSE = rep([['A2', 0.5], ['A2', 0.5], ['A3', 0.5], ['A2', 0.5], ['G2', 0.5], ['G2', 0.5], ['G3', 0.5], ['E2', 0.5]], 2)
  .concat(rep([['F2', 0.5], ['F2', 0.5], ['F3', 0.5], ['F2', 0.5], ['G2', 0.5], ['G2', 0.5], ['G3', 0.5], ['G2', 0.5]], 2))
const ACTION_HAUT = [['E5', 1], ['R', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 1], ['E5', 1], ['R', 0.5], ['G5', 0.5], ['E5', 2],
  ['F5', 1], ['R', 0.5], ['F5', 0.5], ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1], ['B4', 2]]
const ACTION_GROSSE = rep([['x', 1]], 16)

const MORCEAUX = {
  fete: { bpm: 152, voix: [seq(JINGLE, 'cloche'), seq(JINGLE_BASSE, 'basse', 0.8), seq(rep([['R', 1], ['x', 1]], 32), 'grelots')] },
  reflexion: { bpm: 96, voix: [seq(REFLEXION, 'pluck', 0.8), seq(REFLEXION_CLOCHE, 'boite', 0.7), seq(TICS, 'tic', 0.8)] },
  action: { bpm: 150, voix: [seq(ACTION_BASSE, 'basse', 0.9), seq(ACTION_HAUT, 'boite', 0.8), seq(ACTION_GROSSE, 'grosse', 0.7), seq(rep([['R', 0.5], ['x', 0.5]], 16), 'grelots')] },
  podium: { bpm: 150, unique: true, voix: [seq(WISH, 'cloche', 1.1), seq(WISH_BASSE, 'basse', 0.9), seq(rep([['x', 1]], 28), 'grelots')] },
}

function compiler(m) {
  const ev = []
  let longueur = 0
  for (const v of m.voix) {
    let t = 0
    for (const [n, d] of v.liste) {
      if (n !== 'R') ev.push({ t, n, d, instr: v.instr, v: v.v })
      t += d
    }
    longueur = Math.max(longueur, t)
  }
  ev.sort((a, b) => a.t - b.t)
  return { ...m, ev, longueur }
}
const COMPILES = Object.fromEntries(Object.entries(MORCEAUX).map(([k, m]) => [k, compiler(m)]))

// ---------- Lecteur de musique ----------
let volumeMusique = 0.55
let lecture = null // { nom, gain, t0, k, tour, m }
let minuterie = null

function planifier() {
  if (!lecture || !ctx) return
  const { m, gain } = lecture
  const s = 60 / m.bpm
  const horizon = ctx.currentTime + 0.25
  for (;;) {
    const e = m.ev[lecture.k]
    const t = lecture.t0 + (lecture.tour * m.longueur + e.t) * s
    if (t > horizon) break
    if (t >= ctx.currentTime - 0.05) INSTR[e.instr](gain, e.n === 'x' ? 0 : freq(e.n), t, e.d * s, e.v)
    lecture.k++
    if (lecture.k >= m.ev.length) {
      lecture.k = 0
      lecture.tour++
      if (m.unique) {
        const suite = lecture.t0 + lecture.tour * m.longueur * s
        lecture = null
        setTimeout(() => musique.jouer('fete', true), Math.max(0, (suite - ctx.currentTime) * 1000 + 600))
        return
      }
    }
  }
}

export const musique = {
  courante: () => lecture?.nom || null,
  jouer(nom, force = false) {
    if (!actif || !ctx) return
    if (!force && lecture?.nom === nom) return
    musique.arreter()
    if (!nom || !COMPILES[nom]) return
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(volumeMusique, ctx.currentTime + 0.6)
    gain.connect(sortie)
    lecture = { nom, gain, m: COMPILES[nom], t0: ctx.currentTime + 0.12, k: 0, tour: 0 }
    clearInterval(minuterie)
    minuterie = setInterval(planifier, 40)
    planifier()
  },
  arreter(fondu = 0.5) {
    if (lecture && ctx) {
      const g = lecture.gain
      g.gain.cancelScheduledValues(ctx.currentTime)
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime)
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fondu)
      setTimeout(() => g.disconnect(), fondu * 1000 + 300)
    }
    lecture = null
  },
  // baisse un instant la musique (pendant un effet)
  baisser(ms = 1500) {
    if (!lecture || !ctx) return
    const g = lecture.gain.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(volumeMusique * 0.25, ctx.currentTime + 0.15)
    g.linearRampToValueAtTime(volumeMusique, ctx.currentTime + ms / 1000)
  },
  volume(v) { volumeMusique = v; if (lecture && ctx) lecture.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.2) },
}

// ---------- Effets ----------
const maintenant = () => ctx.currentTime + 0.01
const fx = (f) => () => { if (actif && ctx) f(maintenant()) }
const cloche = (n, t, v = 1) => INSTR.cloche(sortie, freq(n), t, 0.6, v)

export const sons = {
  tic: fx((t) => osc(sortie, 1400, t, 0.05, { type: 'square', volume: 0.035 })),
  dernier: fx((t) => osc(sortie, 880, t, 0.14, { type: 'triangle', volume: 0.14 })),
  rejoint: fx((t) => { cloche('E6', t, 0.8); cloche('B6', t + 0.08, 0.6); souffle(sortie, t, 0.25, { volume: 0.05 }) }),
  annonce: fx((t) => ['C5', 'E5', 'G5', 'C6'].forEach((n, k) => cloche(n, t + k * 0.08, 0.9))),
  tousOnt: fx((t) => { osc(sortie, 660, t, 0.12, { type: 'triangle', volume: 0.15 }); osc(sortie, 990, t + 0.09, 0.2, { type: 'triangle', volume: 0.15 }) }),
  // roulement de tambour (suspense) puis coup de cymbale
  roulement: fx((t) => {
    musique.baisser(2600)
    for (let k = 0; k < 26; k++) souffle(sortie, t + k * 0.06, 0.07, { volume: 0.04 + k * 0.004, passeBas: 900 })
    souffle(sortie, t + 1.6, 1.2, { volume: 0.12, passeHaut: 4000 })
    osc(sortie, 90, t + 1.6, 0.4, { volume: 0.3, glisse: 40 })
  }),
  bonne: fx((t) => ['G5', 'C6', 'E6', 'G6'].forEach((n, k) => cloche(n, t + k * 0.07, 0.9))),
  rate: fx((t) => { osc(sortie, 330, t, 0.25, { type: 'sawtooth', volume: 0.05, glisse: 200 }); osc(sortie, 247, t + 0.2, 0.4, { type: 'sawtooth', volume: 0.05, glisse: 150 }) }),
  go: fx((t) => { osc(sortie, 660, t, 0.15, { type: 'square', volume: 0.06 }); osc(sortie, 1320, t + 0.15, 0.35, { type: 'square', volume: 0.07 }) }),
  bip: fx((t) => osc(sortie, 660, t, 0.15, { type: 'square', volume: 0.05 })),
  fanfare: fx((t) => {
    musique.baisser(2200)
    ;[['C5', 0], ['C5', 0.14], ['E5', 0.28], ['G5', 0.42], ['E5', 0.62], ['G5', 0.76], ['C6', 0.9]].forEach(([n, d]) => {
      osc(sortie, freq(n), t + d, 0.35, { type: 'triangle', volume: 0.14 }); cloche(n, t + d, 0.4)
    })
  }),
}
