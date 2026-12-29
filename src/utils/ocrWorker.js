// =============================================================
//  Appli « Lis-moi » : lecture des photos en arrière-plan (« worker »)
//  Charge les deux modèles PP-OCRv6 et le moteur de calcul ONNX Runtime
//  (fichiers donnés par ocrPaddle.js, gardés sur la tablette), puis lit les
//  pages avec lecteurOcr.js. L'écran reste fluide pendant ce temps.
//  Un second worker « aide » (mêmes fichiers, lecture seulement) partage le
//  travail quand l'appareil a assez de cœurs : lecture presque 2× plus rapide.
// =============================================================
import * as ort from 'ort-paddle/wasm'
import { lirePage } from './lecteurOcr.js'

let det = null
let rec = null
let caracteres = null
let aide = null // port vers le second worker
let occupe = false
const attentes = new Map()
let numero = 0

async function session(octets) {
  return ort.InferenceSession.create(new Uint8Array(octets), { executionProviders: ['wasm'] })
}
async function lire(t, n, H, L) {
  const r = (await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', t, [n, 3, H, L]) }))[rec.outputNames[0]]
  return { P: r.data, T: r.dims[1], C: r.dims[2] }
}
function lireAvecAide(t, n, H, L) {
  return new Promise((resoudre, rejeter) => {
    const id = ++numero
    attentes.set(id, { resoudre, rejeter })
    aide.postMessage({ id, t, n, H, L }, [t.buffer])
  })
}

const moteur = {
  get caracteres() {
    return caracteres
  },
  get coeurs() {
    return aide ? 2 : 1
  },
  async detecter(t, H, L) {
    const r = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, H, L]) })
    return r[det.outputNames[0]].data
  },
  async lire(t, n, H, L) {
    if (aide && occupe) return lireAvecAide(t, n, H, L)
    occupe = true
    try {
      return await lire(t, n, H, L)
    } finally {
      occupe = false
    }
  },
}

self.onmessage = async ({ data: m, ports }) => {
  try {
    if (m.type === 'preparer') {
      ort.env.wasm.numThreads = 1
      ort.env.wasm.wasmBinary = m.fichiers.wasm
      ort.env.logLevel = 'error'
      if (m.fichiers.det) det = await session(m.fichiers.det)
      rec = await session(m.fichiers.rec)
      caracteres = m.fichiers.caracteres ? ['', ...m.fichiers.caracteres, ' '] : null
      self.postMessage({ id: m.id })
    } else if (m.type === 'aide') {
      // (worker principal) port vers le second worker
      aide = ports[0]
      aide.onmessage = ({ data }) => {
        const a = attentes.get(data.id)
        attentes.delete(data.id)
        if (data.erreur) a?.rejeter(new Error(data.erreur))
        else a?.resoudre(data)
      }
    } else if (m.type === 'servir') {
      // (second worker) répond aux demandes du principal
      const port = ports[0]
      port.onmessage = async ({ data }) => {
        try {
          const r = await lire(data.t, data.n, data.H, data.L)
          const P = r.P.slice()
          port.postMessage({ id: data.id, P, T: r.T, C: r.C }, [P.buffer])
        } catch (e) {
          port.postMessage({ id: data.id, erreur: String(e?.message || e) })
        }
      }
    } else if (m.type === 'lire') {
      const image = { d: new Uint8ClampedArray(m.pixels), l: m.largeur, h: m.hauteur }
      const r = await lirePage(moteur, image, (p) => self.postMessage({ id: m.id, avance: p }))
      self.postMessage({ id: m.id, resultat: r }, [r.gris.buffer])
    }
  } catch (e) {
    self.postMessage({ id: m.id, erreur: String(e?.message || e) })
  }
}
