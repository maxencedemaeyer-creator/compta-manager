// Banc d'essai OCR : serveur de développement + navigateur (Playwright)
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

export const RACINE = fileURLToPath(new URL('../../../', import.meta.url))
export const SORTIE = fileURLToPath(new URL('./sortie/', import.meta.url))
const { chromium } = createRequire(import.meta.url)('playwright')

export async function demarrer({ port = 5199 } = {}) {
  const serveur = await createServer({ root: RACINE, server: { port, strictPort: false, hmr: false, watch: null }, logLevel: 'error' })
  await serveur.listen()
  const adresse = `http://localhost:${serveur.config.server.port}`
  const navigateur = await chromium.launch()
  const contexte = await navigateur.newContext({ viewport: { width: 1300, height: 1800 } })
  // Tesseract (ancien moteur) télécharge ses fichiers sur cdn.jsdelivr.net : servis ici depuis le disque
  await contexte.route('https://cdn.jsdelivr.net/**', async (route) => {
    const url = new URL(route.request().url())
    let chemin = null
    let m
    if ((m = /^\/npm\/tesseract\.js@[^/]+\/(.+)$/.exec(url.pathname))) chemin = `${RACINE}node_modules/tesseract.js/${m[1]}`
    else if ((m = /^\/npm\/tesseract\.js-core@[^/]+\/(.+)$/.exec(url.pathname))) chemin = `${RACINE}node_modules/tesseract.js-core/${m[1]}`
    else if ((m = /^\/npm\/@tesseract\.js-data\/fra\/(.+)$/.exec(url.pathname))) chemin = `${process.env.TESSDATA || ''}/${m[1]}`
    if (!chemin || !existsSync(chemin)) return route.fulfill({ status: 404, body: 'absent : ' + url.pathname })
    const type = chemin.endsWith('.js') ? 'text/javascript' : chemin.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'
    return route.fulfill({ status: 200, body: readFileSync(chemin), headers: { 'content-type': type, 'access-control-allow-origin': '*' } })
  })
  const fin = async () => {
    await navigateur.close()
    await serveur.close()
  }
  return { adresse, navigateur, contexte, fin }
}

export async function pageBanc(contexte, adresse) {
  const p = await contexte.newPage()
  p.on('pageerror', (e) => console.log('[erreur page]', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text().slice(0, 300)))
  await p.goto(`${adresse}/scripts/lecture/banc-ocr/banc.html`)
  await p.waitForFunction(() => window.bancPret, null, { timeout: 120000 })
  return p
}
