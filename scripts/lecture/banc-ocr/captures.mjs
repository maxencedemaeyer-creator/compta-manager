// Captures d'écran de l'aperçu (tablette) : node scripts/lecture/banc-ocr/captures.mjs photo1,photo2 [params]
import { SORTIE, demarrer } from './outils.mjs'
const photos = (process.argv[2] || 'conte__photo.jpg').split(',')
const params = process.argv[3] || ''
const { adresse, navigateur, fin } = await demarrer()
const ctx = await navigateur.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 })
for (const ph of photos) {
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('[erreur]', e.message))
  await p.goto(`${adresse}/scripts/lecture/banc-ocr/apercu.html?photo=${ph}&${params}`)
  await p.waitForFunction(() => window.apercuPret, null, { timeout: 60000 })
  await p.waitForTimeout(2500)
  console.log(ph, JSON.stringify(await p.evaluate(() => ({ blocs: window.apercuInfo.blocs, exact: window.apercuInfo.exact }))))
  const nom = `${SORTIE}capture__${ph.replace('.jpg', '')}__${params.replace(/[^a-z0-9]+/gi, '_') || 'defaut'}.png`
  await p.screenshot({ path: nom, fullPage: true })
  console.log(nom)
  await p.close()
}
await fin()
