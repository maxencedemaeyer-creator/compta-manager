// =============================================================
//  Appli « Lis-moi » : fichiers du traducteur
//  Le moteur est celui de Firefox (Bergamot, logiciel libre MPL-2.0), pris dans le paquet npm
//  @browsermt/bergamot-translator et servi par le site sous /lecture/traduction/v1/.
//  Les modèles (français ↔ anglais, ≈ 26 Mo par sens) restent chez Mozilla : la tablette les
//  demande à notre site, qui les fait suivre (vercel.json en ligne, vite.config.js en
//  développement). Ils ne prennent donc aucune place dans les déploiements Vercel.
// =============================================================
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const paquet = fileURLToPath(new URL('../../node_modules/@browsermt/bergamot-translator/worker/', import.meta.url))
export const MODELES_MOZILLA = 'https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/models'

export function fichiersTraduction() {
  return Object.fromEntries(
    ['translator-worker.js', 'bergamot-translator-worker.js', 'bergamot-translator-worker.wasm'].map((f) => [`lecture/traduction/v1/${f}`, () => readFileSync(paquet + f)])
  )
}
