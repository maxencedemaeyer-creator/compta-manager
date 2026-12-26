// =============================================================
//  Firestore côté serveur (API REST), avec la même connexion
//  anonyme que le site. Variables Vercel déjà en place :
//  VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID.
// =============================================================
const racine = () => `https://firestore.googleapis.com/v1/projects/${process.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents`

export function encoder(v) {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (typeof v === 'string') return { stringValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encoder) } }
  return { mapValue: { fields: encoderChamps(v) } }
}
export const encoderChamps = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encoder(v)]))

export function decoder(v) {
  if ('integerValue' in v) return Number(v.integerValue)
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decoder)
  if ('mapValue' in v) return decoderChamps(v.mapValue.fields)
  return Object.values(v)[0]
}
export const decoderChamps = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decoder(v)]))

let jeton = null
async function lireJeton(origine) {
  if (jeton && jeton.expire > Date.now()) return jeton.valeur
  const cle = process.env.VITE_FIREBASE_API_KEY
  if (!cle || !process.env.VITE_FIREBASE_PROJECT_ID) throw new Error('Variables Firebase manquantes')
  const rep = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${cle}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: origine },
    body: '{"returnSecureToken":true}',
    signal: AbortSignal.timeout(8000),
  })
  if (!rep.ok) throw new Error(`Connexion Firebase : HTTP ${rep.status}`)
  jeton = { valeur: (await rep.json()).idToken, expire: Date.now() + 50 * 60000 }
  return jeton.valeur
}

export function ouvrirBase(origine) {
  async function appel(chemin, options = {}) {
    return fetch(`${racine()}/${chemin}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await lireJeton(origine)}` },
      signal: AbortSignal.timeout(8000),
    })
  }
  return {
    async lire(collection, id) {
      const rep = await appel(`${collection}/${id}`)
      if (rep.status === 404) return null
      if (!rep.ok) throw new Error(`Lecture Firestore : HTTP ${rep.status}`)
      return decoderChamps((await rep.json()).fields)
    },
    async ecrire(collection, id, donnees) {
      const rep = await appel(`${collection}/${id}`, { method: 'PATCH', body: JSON.stringify({ fields: encoderChamps(donnees) }) })
      if (!rep.ok) throw new Error(`Écriture Firestore : HTTP ${rep.status}`)
    },
  }
}
