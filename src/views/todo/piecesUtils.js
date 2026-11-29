// =============================================================
//  À faire : pièces jointes (photos, fichiers) et liens.
//  Stockage dans Firestore (pas de Firebase Storage sur ce site) :
//  une photo est réduite, un fichier est limité en taille.
// =============================================================
export const LIMITE_CARACTERES = 850000 // sous la limite de 1 Mo d'un document Firestore
export const LIMITE_FICHIER_OCTETS = 600000 // ≈ 800 000 caractères en base64

// Adresse web saisie à la main → URL propre, ou null si invalide
export function normaliserLien(saisie) {
  const texte = String(saisie || '').trim()
  if (!texte) return null
  const avecProtocole = /^[a-z][a-z0-9+.-]*:\/\//i.test(texte) ? texte : `https://${texte}`
  try {
    const u = new URL(avecProtocole)
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null
    return u.href
  } catch {
    return null
  }
}

export function hoteDe(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function tailleLisible(octets) {
  if (octets < 1024) return `${octets} o`
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`
  return `${(octets / 1024 / 1024).toFixed(1)} Mo`
}

function lireCommeTexte(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error(`Impossible de lire « ${file.name} ».`))
    r.readAsDataURL(file)
  })
}

async function chargerImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* méthode classique ci-dessous */
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Impossible de lire la photo « ${file.name} ».`))
    }
    img.src = url
  })
}

// Réduit une photo (1400 px max) en JPEG, en baissant la qualité jusqu'à tenir dans Firestore
async function reduirePhoto(file) {
  const img = await chargerImage(file)
  const echelle = Math.min(1, 1400 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * echelle)
  canvas.height = Math.round(img.height * echelle)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  for (const q of [0.8, 0.65, 0.5, 0.4]) {
    const data = canvas.toDataURL('image/jpeg', q)
    if (data.length <= LIMITE_CARACTERES) return data
  }
  throw new Error(`La photo « ${file.name} » est trop lourde.`)
}

// Prépare un fichier choisi par l'utilisateur : { nom, type, estImage, data, taille }
export async function preparerFichier(file) {
  if (file.type.startsWith('image/') && file.type !== 'image/svg+xml' && file.type !== 'image/gif') {
    const data = await reduirePhoto(file)
    return { nom: file.name || 'photo.jpg', type: 'image/jpeg', estImage: true, data, taille: Math.round(data.length * 0.75) }
  }
  if (file.size > LIMITE_FICHIER_OCTETS) {
    throw new Error(`« ${file.name} » est trop gros (${tailleLisible(file.size)}). Maximum : ${tailleLisible(LIMITE_FICHIER_OCTETS)}.`)
  }
  const data = await lireCommeTexte(file)
  return { nom: file.name, type: file.type || 'application/octet-stream', estImage: false, data, taille: file.size }
}
