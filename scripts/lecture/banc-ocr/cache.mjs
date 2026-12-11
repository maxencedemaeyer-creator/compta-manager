// Banc d'essai OCR : lit toutes les photos avec PaddleOCR une fois et garde le résultat brut
// (sortie/<photo>.paddle.json) pour régler l'analyse de la page sans relancer le moteur.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { SORTIE, demarrer, pageBanc } from './outils.mjs'
const filtre = new RegExp(process.argv[2] || '.')
const force = process.argv.includes('--force')
const photos = readdirSync(SORTIE).filter((f) => f.endsWith('.jpg') && filtre.test(f)).sort()
const { adresse, contexte, fin } = await demarrer()
let banc = await pageBanc(contexte, adresse)
for (const f of photos) {
  const cible = `${SORTIE}${f}.paddle.json`
  if (existsSync(cible) && !force) continue
  const url = `data:image/jpeg;base64,${readFileSync(SORTIE + f).toString('base64')}`
  const t0 = Date.now()
  let r
  try {
    r = await banc.evaluate((url) => window.banc.paddleBrut(url).then((x) => x.brut), url)
  } catch {
    // page rechargée (fichier modifié pendant le calcul) : on recommence une fois
    banc = await pageBanc(contexte, adresse)
    r = await banc.evaluate((url) => window.banc.paddleBrut(url).then((x) => x.brut), url)
  }
  writeFileSync(cible, JSON.stringify(r))
  console.log(f, `${((Date.now() - t0) / 1000).toFixed(1)} s`, r.lignes.length, 'lignes')
}
await fin()
