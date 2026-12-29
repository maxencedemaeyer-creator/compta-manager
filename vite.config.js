import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { INSTALLABLES } from './src/config/installables.js'
import { fichiersOcr } from './scripts/lecture/modeles-ocr.mjs'
import { MODELES_MOZILLA, fichiersTraduction } from './scripts/lecture/fichiers-traduction.mjs'

// =============================================================
//  Numéro de version du site
//  À chaque déploiement Vercel, un numéro unique est créé.
//  - il est "gravé" dans le code du site (__APP_VERSION__)
//  - il est aussi publié dans le fichier /version.json
//  Le site compare les deux : s'ils diffèrent, une nouvelle
//  version est en ligne → il se recharge tout seul.
// =============================================================
const VERSION = String(Date.now())

function fichierVersion() {
  return {
    name: 'fichier-version',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: VERSION }),
      })
    },
  }
}

// Recopie la liste des applis installables (src/config/installables.js) dans le petit script
// de index.html, qui choisit l'icône et le nom avant que le site se charge.
function applisInstallables() {
  const liste = INSTALLABLES.map(({ id, chemin, nom, theme, julie }) => ({ id, chemin, nom, theme, julie: !!julie }))
  return {
    name: 'applis-installables',
    transformIndexHtml(html) {
      return html.replace('/*APPLIS_INSTALLABLES*/[]', JSON.stringify(liste))
    },
  }
}

// Lis-moi : modèles du moteur de lecture des photos (PaddleOCR), servis par le site sous /lecture/ocr/,
// et moteur du traducteur, sous /lecture/traduction/v1/
// (fabriqués à partir des paquets npm : rien de lourd dans Git ; voir scripts/lecture/modeles-ocr.mjs)
function modelesOcr() {
  const fichiers = { ...fichiersOcr(), ...fichiersTraduction() }
  const memoire = new Map()
  const contenu = (nom) => {
    if (!memoire.has(nom)) memoire.set(nom, fichiers[nom]())
    return memoire.get(nom)
  }
  const types = { onnx: 'application/octet-stream', json: 'application/json', txt: 'text/plain; charset=utf-8', js: 'text/javascript', wasm: 'application/wasm' }
  return {
    name: 'modeles-ocr',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const nom = decodeURIComponent((req.url || '').split('?')[0]).replace(/^\//, '')
        if (!fichiers[nom]) return next()
        res.setHeader('Content-Type', types[nom.split('.').pop()] || 'application/octet-stream')
        res.end(contenu(nom))
      })
    },
    generateBundle(_options, paquet) {
      // (Vite recopie de lui-même le moteur de calcul, 12 Mo : déjà servi sous /lecture/ocr/)
      for (const nom of Object.keys(paquet)) if (/ort-wasm-simd-threaded-[^/]+\.wasm$/.test(nom)) delete paquet[nom]
      for (const nom of Object.keys(fichiers)) this.emitFile({ type: 'asset', fileName: nom, source: contenu(nom) })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), fichierVersion(), applisInstallables(), modelesOcr()],
  // Lis-moi, traducteur : les modèles viennent de chez Mozilla (même règle dans vercel.json)
  server: {
    proxy: {
      '/lecture/traduction/modeles': { target: new URL(MODELES_MOZILLA).origin, changeOrigin: true, rewrite: (c) => new URL(MODELES_MOZILLA).pathname + c.replace('/lecture/traduction/modeles', '') },
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(VERSION),
  },
  // Les « workers » (calculs en arrière-plan, ex. la voix Piper de Lis-moi)
  // chargent des morceaux à la demande : format ES obligatoire.
  worker: { format: 'es' },
  // Lis-moi : moteur de calcul de la lecture des photos (chargé dans un « worker »)
  optimizeDeps: { exclude: ['ort-paddle'] },
})
