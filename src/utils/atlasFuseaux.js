// =============================================================
//  ATLAS · fuseaux horaires légaux (séries Monde et Europe)
//  Données : src/data/atlas-fuseaux.json, fabriqué par scripts/atlas/generer-atlas-fuseaux.py
//  (timezone-boundary-builder, © contributeurs d'OpenStreetMap, ODbL). Heure standard : sans l'heure d'été.
// =============================================================
export const PALETTE_FUSEAUX = ['#fca5a5', '#fcd34d', '#86efac', '#7dd3fc', '#c4b5fd', '#f9a8d4']

// « UTC+1 », « UTC+5:30 », « UTC−3:30 », « UTC±0 » (le signe moins est le vrai −, comme ailleurs dans l'ATLAS)
export function nomDecalage(z) {
  if (z === 0) return 'UTC±0'
  const abs = Math.abs(z)
  const h = Math.floor(abs)
  const m = Math.round((abs - h) * 60)
  return `UTC${z < 0 ? '−' : '+'}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`
}

// Heure locale quand il est `heureGreenwich` h à Greenwich → { texte: '17h30', jour: -1 | 0 | 1 }
export function heureLocale(heureGreenwich, z) {
  const brut = heureGreenwich + z
  const jour = brut >= 24 ? 1 : brut < 0 ? -1 : 0
  const total = ((brut % 24) + 24) % 24
  const h = Math.floor(total)
  const m = Math.round((total - h) * 60)
  return { texte: m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`, jour }
}
export const marqueJour = (jour) => (jour > 0 ? '+1j' : jour < 0 ? '−1j' : '')

export const geoFuseau = (p) => ({ type: 'MultiPolygon', coordinates: p })

// Une couleur par fuseau, en tournant dans la palette : deux fuseaux voisins ont presque toujours des décalages voisins, donc des couleurs différentes
export function couleursFuseaux(zones) {
  return Object.fromEntries([...zones].sort((a, b) => a.z - b.z).map((f, i) => [f.z, PALETTE_FUSEAUX[i % PALETTE_FUSEAUX.length]]))
}
