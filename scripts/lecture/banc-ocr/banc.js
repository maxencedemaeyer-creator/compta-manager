// Banc d'essai OCR (développement seulement) : expose les moteurs à Playwright
import { lirePaddle } from '/src/utils/ocrPaddle.js'
import { reconnaitreImage } from '/src/utils/ocr.js'

async function canvasDepuisUrl(url) {
  const img = await createImageBitmap(await (await fetch(url)).blob())
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  c.getContext('2d').drawImage(img, 0, 0)
  return c
}
// octets → base64 (pour les passer à Node)
function enBase64(g) {
  let s = ''
  for (let i = 0; i < g.length; i += 0x8000) s += String.fromCharCode(...g.subarray(i, i + 0x8000))
  return btoa(s)
}
window.banc = {
  canvasDepuisUrl,
  // l'appli telle quelle (ocr.js : PaddleOCR, redressement automatique, analyse ; Tesseract en
  // secours). tourner : photo prise de côté (1 = quart de tour, -1, 2 = à l'envers)
  async appli(url, { tourner = 0 } = {}) {
    let c = await canvasDepuisUrl(url)
    if (tourner) {
      const t = document.createElement('canvas')
      const cote = Math.abs(tourner) === 1
      t.width = cote ? c.height : c.width
      t.height = cote ? c.width : c.height
      const x = t.getContext('2d')
      x.translate(t.width / 2, t.height / 2)
      x.rotate((tourner * Math.PI) / 2)
      x.drawImage(c, -c.width / 2, -c.height / 2)
      c = t
    }
    const t0 = performance.now()
    const r = await reconnaitreImage(c)
    return { texte: r.texte.replace(/\u2028/g, '\n'), ms: performance.now() - t0, moteur: r.moteur, rotation: r.rotation, confiance: r.confiance, temps: r.temps }
  },
  async appliCote(url) {
    return window.banc.appli(url, { tourner: 1 })
  },
  async appliEnvers(url) {
    return window.banc.appli(url, { tourner: 2 })
  },
  async appliAutreCote(url) {
    return window.banc.appli(url, { tourner: -1 })
  },
  // PaddleOCR brut : lignes triées de haut en bas (gris = page aplatie, en base64)
  async paddleBrut(url, opts) {
    const t0 = performance.now()
    const r = await lirePaddle(await canvasDepuisUrl(url), opts)
    const lignes = r.lignes.map((l) => ({ ...l, y: Math.min(...l.poly.map((p) => p[1])), x: Math.min(...l.poly.map((p) => p[0])) }))
    lignes.sort((a, b) => a.y - b.y || a.x - b.x)
    return { texte: lignes.map((l) => l.texte).join('\n'), ms: performance.now() - t0, brut: { ...r, gris: enBase64(r.gris) } }
  },
}
window.bancPret = true

// nouveau pipeline complet de Lis-moi : PaddleOCR + analyse de la page
import { analyserPage } from '/src/utils/analysePage.js'
window.banc.lisMoi = async (url, opts) => {
  const t0 = performance.now()
  const ocr = await lirePaddle(await canvasDepuisUrl(url), opts)
  const r = analyserPage(ocr)
  return { texte: r.texte.replace(/\u2028/g, '\n'), ms: performance.now() - t0, retires: r.retires, page: r.page }
}
// même chose, à partir d'un résultat PaddleOCR déjà calculé (pour régler l'analyse vite)
window.banc.analyser = (ocr) => {
  const r = analyserPage(ocr)
  return { texte: r.texte.replace(/\u2028/g, '\n'), retires: r.retires }
}
