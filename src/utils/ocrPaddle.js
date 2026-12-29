// =============================================================
//  Appli « Lis-moi » : moteur de lecture des photos (modèles PP-OCRv6 de PaddleOCR)
//  Open source (Apache-2.0), gratuit, sans compte. Il tourne sur la
//  tablette elle-même (rien n'est envoyé ailleurs), dans un « worker »
//  (calcul en arrière-plan : l'écran reste fluide) : ocrWorker.js, lecteurOcr.js.
//  Fichiers servis par le site (/lecture/ocr/v2/, voir scripts/lecture/modeles-ocr.mjs) :
//  téléchargés UNE fois (barre de progression), puis gardés sur la tablette
//  (stockage du navigateur « Cache Storage ») : ensuite, plus rien à télécharger.
//  Renvoie les LIGNES reconnues avec leur position exacte sur la page aplatie :
//  c'est ce qui permet de refaire la page à l'identique (analysePage.js).
// =============================================================
export const BASE_OCR = '/lecture/ocr/v2/'
const CACHE = 'lis-moi-ocr-v2'
const ANCIENS_CACHES = ['lis-moi-ocr-v1']
const FICHIERS = [
  { nom: 'det.onnx', taille: 9.9e6 },
  { nom: 'rec.onnx', taille: 12.4e6 },
  { nom: 'ort.wasm', taille: 12.4e6 },
  { nom: 'caracteres.json', taille: 1e5 },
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

/** Petit fichier de texte du lecteur (dictionnaire), gardé lui aussi sur la tablette. */
export const texteDuLecteur = (nom) => fichier(nom, () => {}).then((b) => b.text())

// ---------- Les workers ----------
function creerWorker() {
  const w = new Worker(new URL('./ocrWorker.js', import.meta.url), { type: 'module' })
  workers.push(w)
  const attentes = new Map()
  let n = 0
  const toutRejeter = (message) => {
    for (const a of attentes.values()) a.rejeter(new Error(message))
    attentes.clear()
  }
  w.onmessage = ({ data }) => {
    const a = attentes.get(data.id)
    if (!a) return
    if (data.avance !== undefined) return a.onAvance?.(data.avance)
    attentes.delete(data.id)
    if (data.erreur) a.rejeter(new Error(data.erreur))
    else a.resoudre(data.resultat)
  }
  w.onerror = (e) => toutRejeter(e.message || 'Le lecteur de texte ne démarre pas.')
  return {
    w,
    demander: (message, transfert = [], onAvance) =>
      new Promise((resoudre, rejeter) => {
        const id = ++n
        attentes.set(id, { resoudre, rejeter, onAvance })
        w.postMessage({ ...message, id }, transfert)
      }),
  }
}

// Un second worker double la vitesse, mais demande de la mémoire. Si la page s'est fermée toute
// seule pendant une lecture (vieille tablette), la marque reste : on n'utilise plus qu'un worker.
const MARQUE = 'lis-moi-ocr-en-cours'
const PRUDENT = 'lis-moi-ocr-prudent'
const memoire = {
  lire: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  ecrire: (k, v) => {
    try {
      if (v) localStorage.setItem(k, v)
      else localStorage.removeItem(k)
    } catch {
      /* navigation privée */
    }
  },
}
function deuxCoeurs() {
  if (memoire.lire(MARQUE)) {
    memoire.ecrire(PRUDENT, '1')
    memoire.ecrire(MARQUE, null)
  }
  return !memoire.lire(PRUDENT) && (navigator.hardwareConcurrency || 2) >= 4 && (navigator.deviceMemory || 4) >= 3
}

// Les modèles occupent de la mémoire : la tablette la récupère si plus rien n'est lu pendant deux
// minutes (la voix et le traducteur en ont besoin) ; les fichiers restent gardés, tout redémarre vite.
const REPOS_MS = 120000
let repos = null
let workers = []
let lectures = 0
function programmerRepos() {
  clearTimeout(repos)
  repos = setTimeout(() => {
    if (lectures) return
    workers.forEach((w) => w.terminate())
    workers = []
    moteur = null
    pret = false
  }, REPOS_MS)
}

function obtenirMoteur(onChargement) {
  if (onChargement && !pret) {
    ecouteurs.add(onChargement)
    if (avancement) onChargement(avancement)
  }
  if (!moteur) {
    let principal = null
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
      // l'ancien lecteur (55 Mo) ne sert plus : on libère la place
      for (const c of ANCIENS_CACHES) globalThis.caches?.delete(c).catch(() => {})
      const [oDet, oRec, wasm] = await Promise.all(blobs.slice(0, 3).map((b) => b.arrayBuffer()))
      const caracteres = JSON.parse(await blobs[3].text())
      const double = deuxCoeurs()
      const copies = double ? { rec: oRec.slice(0), wasm: wasm.slice(0) } : null
      principal = creerWorker()
      await principal.demander({ type: 'preparer', fichiers: { det: oDet, rec: oRec, wasm, caracteres } }, [oDet, oRec, wasm])
      if (copies) {
        // le second worker se prépare de son côté : la première lecture n'attend pas après lui
        const second = creerWorker()
        second
          .demander({ type: 'preparer', fichiers: copies }, [copies.rec, copies.wasm])
          .then(() => {
            const { port1, port2 } = new MessageChannel()
            second.w.postMessage({ type: 'servir' }, [port1])
            principal.w.postMessage({ type: 'aide' }, [port2])
          })
          .catch(() => second.w.terminate())
      }
      return principal
    })()
    moteur
      .then(() => {
        pret = true
        programmerRepos()
      })
      .catch(() => {
        principal?.w.terminate()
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
    return !!(await cache.match(new URL(BASE_OCR + 'rec.onnx', location.href).href))
  } catch {
    return false
  }
}

/**
 * Lit le texte d'une image (canvas). onAvance(0 → 1).
 * Renvoie { largeur, hauteur, gris, rotation, lignes: [{ texte, score, poly: [[x,y]×4], lettres }] }
 * dans le repère de la page remise à l'endroit et aplatie (une « ligne » = un morceau de ligne
 * continu : deux colonnes donnent deux lignes). Voir lecteurOcr.js.
 */
export async function lirePaddle(canvas, { onAvance, onChargement } = {}) {
  lectures++
  clearTimeout(repos)
  try {
    return await lire(canvas, await obtenirMoteur(onChargement), onAvance)
  } finally {
    lectures--
    programmerRepos()
  }
}
async function lire(canvas, { demander }, onAvance) {
  const { width: largeur, height: hauteur } = canvas
  const pixels = canvas.getContext('2d').getImageData(0, 0, largeur, hauteur).data.buffer
  memoire.ecrire(MARQUE, '1')
  try {
    return await demander({ type: 'lire', pixels, largeur, hauteur }, [pixels], onAvance)
  } finally {
    memoire.ecrire(MARQUE, null)
  }
}

// La page est fermée ou rechargée normalement pendant une lecture : ce n'est pas une panne
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => memoire.ecrire(MARQUE, null))
