// =============================================================
//  Appli « Lis-moi » : moteur de lecture des photos PaddleOCR (PP-OCRv6)
//  Open source (Apache-2.0), gratuit, sans compte. Il tourne sur la
//  tablette elle-même (rien n'est envoyé ailleurs), dans un « worker »
//  (calcul en arrière-plan : l'écran reste fluide).
//  Fichiers servis par le site (/lecture/ocr/v1/, voir scripts/lecture/modeles-ocr.mjs) :
//  téléchargés UNE fois (barre de progression), puis gardés sur la tablette
//  (stockage du navigateur « Cache Storage ») : ensuite, plus rien à télécharger.
//  Renvoie les LIGNES reconnues avec leur position exacte sur la photo :
//  c'est ce qui permet de refaire la page à l'identique (analysePage.js).
// =============================================================
export const BASE_OCR = '/lecture/ocr/v1/'
const CACHE = 'lis-moi-ocr-v1'
const FICHIERS = [
  { nom: 'det.tar', taille: 9.9e6 },
  { nom: 'rec.tar', taille: 21.3e6 },
  { nom: 'ort/ort-wasm-simd-threaded.jsep.wasm', taille: 25e6 },
  { nom: 'ort/ort-wasm-simd-threaded.jsep.mjs', taille: 5e4 },
]

let moteur = null
// qui suit le téléchargement (le préchargement a pu le lancer avant que la photo soit prise)
const ecouteurs = new Set()
let avancement = 0
let pret = false

// Un fichier, depuis le stockage de la tablette, sinon téléchargé (et rangé) ; onOctets(n) au fil de l'eau
async function fichier(nom, onOctets) {
  const url = new URL(BASE_OCR + nom, location.href).href
  let cache = null
  try {
    cache = await caches.open(CACHE)
    const garde = await cache.match(url)
    if (garde) {
      const b = await garde.blob()
      onOctets(b.size)
      return b
    }
  } catch {
    cache = null // navigation privée, vieux navigateur : on télécharge simplement
  }
  const rep = await fetch(url)
  if (!rep.ok) throw new Error(`Téléchargement impossible (${rep.status}) : ${nom}`)
  let blob
  if (rep.body?.getReader) {
    const lecteur = rep.body.getReader()
    const morceaux = []
    for (;;) {
      const { done, value } = await lecteur.read()
      if (done) break
      morceaux.push(value)
      onOctets(value.length)
    }
    blob = new Blob(morceaux, { type: rep.headers.get('content-type') || '' })
  } else {
    blob = await rep.blob()
    onOctets(blob.size)
  }
  if (cache) cache.put(url, new Response(blob, { headers: { 'content-type': blob.type } })).catch(() => {})
  return blob
}

function obtenirMoteur(onChargement) {
  if (onChargement && !pret) {
    ecouteurs.add(onChargement)
    if (avancement) onChargement(avancement)
  }
  if (!moteur) {
    moteur = (async () => {
      const total = FICHIERS.reduce((t, f) => t + f.taille, 0)
      let recus = 0
      const blobs = await Promise.all(
        FICHIERS.map((f) =>
          fichier(f.nom, (n) => {
            recus += n
            avancement = Math.min(0.99, recus / total)
            for (const e of ecouteurs) e(avancement)
          })
        )
      )
      const urls = Object.fromEntries(FICHIERS.map((f, i) => [f.nom, URL.createObjectURL(blobs[i])]))
      const { PaddleOCR } = await import('@paddleocr/paddleocr-js')
      const creer = (wasmPaths) =>
        PaddleOCR.create({
          worker: true,
          textDetectionModelName: 'PP-OCRv6_small_det',
          textDetectionModelAsset: { url: urls['det.tar'] },
          textRecognitionModelName: 'PP-OCRv6_small_rec',
          textRecognitionModelAsset: { url: urls['rec.tar'] },
          textRecognitionBatchSize: 8,
          ortOptions: {
            backend: 'wasm',
            wasmPaths,
            numThreads: globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1,
          },
        })
      try {
        // moteur de calcul depuis la tablette (fichiers gardés)
        return await creer({ mjs: urls['ort/ort-wasm-simd-threaded.jsep.mjs'], wasm: urls['ort/ort-wasm-simd-threaded.jsep.wasm'] })
      } catch (e) {
        console.warn('PaddleOCR : moteur depuis le site', e)
        return await creer(new URL(`${BASE_OCR}ort/`, location.href).href)
      }
    })()
    moteur
      .then(() => {
        pret = true
      })
      .catch(() => {
        moteur = null
      })
      .finally(() => {
        ecouteurs.clear()
        avancement = 0
      })
  }
  return moteur
}

/** Charge le moteur (téléchargement la première fois) ; erreur s'il ne peut pas démarrer. */
export function chargerPaddle(onChargement) {
  return obtenirMoteur(onChargement)
}

/** Prépare le moteur à l'avance (ex. dès que l'élève ouvre l'appareil photo). */
export function prechargerPaddle(onChargement) {
  return obtenirMoteur(onChargement).then(
    () => true,
    () => false
  )
}

/** Le moteur est-il déjà gardé sur la tablette ? (pour prévenir du premier téléchargement) */
export async function paddleDejaGarde() {
  try {
    const cache = await caches.open(CACHE)
    return !!(await cache.match(new URL(BASE_OCR + 'rec.tar', location.href).href))
  } catch {
    return false
  }
}

/**
 * Lit le texte d'une image (canvas).
 * Renvoie { largeur, hauteur, lignes: [{ texte, score, poly: [[x,y]×4] }] }
 * (une « ligne » = un morceau de ligne continu : deux colonnes donnent deux lignes).
 */
export async function lirePaddle(canvas, { coteDetection = 1600, onChargement } = {}) {
  const ocr = await obtenirMoteur(onChargement)
  const bitmap = typeof createImageBitmap === 'function' ? await createImageBitmap(canvas) : canvas
  const [res] = await ocr.predict(bitmap, {
    // grande taille pour la détection : les petites lettres d'une page entière restent visibles
    textDetLimitSideLen: coteDetection,
    textDetLimitType: 'max',
    textDetThresh: 0.25,
    textDetBoxThresh: 0.5,
    textDetUnclipRatio: 1.6,
  })
  return {
    largeur: res.image.width,
    hauteur: res.image.height,
    lignes: res.items
      .filter((it) => it.text && it.text.trim())
      .map((it) => ({ texte: it.text, score: it.score, poly: it.poly.map((p) => (Array.isArray(p) ? p : [p.x, p.y])) })),
    duree: res.metrics?.totalMs,
  }
}
