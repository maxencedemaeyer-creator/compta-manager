// =============================================================
//  Banc d'essai OCR : compare les moteurs sur les photos de sortie/
//  node scripts/lecture/banc-ocr/evaluer.mjs [moteur1,moteur2] [filtre]
//  moteurs : appli (ocr.js complet), appliCote, appliEnvers, appliAutreCote (photo tournée), paddleBrut, lisMoi
// =============================================================
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { SORTIE, demarrer, pageBanc } from './outils.mjs'
import { mesurer } from './mesures.mjs'

const moteurs = (process.argv[2] || 'appli').split(',')
const filtre = new RegExp(process.argv[3] || '.')
const photos = readdirSync(SORTIE).filter((f) => f.endsWith('.jpg') && filtre.test(f)).sort()
const { adresse, contexte, fin } = await demarrer()
const banc = await pageBanc(contexte, adresse)
const resultats = []
for (const f of photos) {
  const [id, cond] = f.replace('.jpg', '').split('__')
  const verite = JSON.parse(readFileSync(`${SORTIE}${id}.json`, 'utf8'))
  const url = `data:image/jpeg;base64,${readFileSync(SORTIE + f).toString('base64')}`
  const ligne = { photo: f, id, cond }
  for (const m of moteurs) {
    try {
      const r = await banc.evaluate(([m, url]) => window.banc[m](url).then((x) => ({ texte: x.texte, ms: x.ms })), [m, url])
      ligne[m] = { ...mesurer(verite, r.texte), ms: Math.round(r.ms), texte: r.texte }
    } catch (e) {
      ligne[m] = { erreur: String(e.message || e).slice(0, 200) }
    }
  }
  resultats.push(ligne)
  console.log(
    f.padEnd(28),
    moteurs.map((m) => (ligne[m].erreur ? `${m}: ERREUR ${ligne[m].erreur}` : `${m}: err ${(ligne[m].cer * 100).toFixed(1).padStart(5)}% · lignes ${(ligne[m].identiques * 100).toFixed(0).padStart(3)}% · parasites ${ligne[m].parasitesRestants}/${ligne[m].parasitesTotal} · ${(ligne[m].ms / 1000).toFixed(1)}s`)).join('  |  ')
  )
}
writeFileSync(`${SORTIE}resultats-${moteurs.join('-')}.json`, JSON.stringify(resultats, null, 1))
console.log('\nMOYENNES')
for (const m of moteurs) {
  const ok = resultats.map((r) => r[m]).filter((x) => !x.erreur)
  const moy = (k) => ok.reduce((s, x) => s + x[k], 0) / (ok.length || 1)
  console.log(`${m.padEnd(12)} erreurs de lettres ${(moy('cer') * 100).toFixed(1)}% · lignes identiques ${(moy('identiques') * 100).toFixed(0)}% · parasites restants ${ok.reduce((s, x) => s + x.parasitesRestants, 0)}/${ok.reduce((s, x) => s + x.parasitesTotal, 0)} · ${(moy('ms') / 1000).toFixed(1)} s/photo · ${resultats.length - ok.length} échecs`)
  const parCond = {}
  for (const r of resultats) if (!r[m].erreur) (parCond[r.cond] ||= []).push(r[m].cer)
  console.log('   par condition :', Object.entries(parCond).map(([c, v]) => `${c} ${((v.reduce((a, b) => a + b, 0) / v.length) * 100).toFixed(1)}%`).join(' · '))
}
await fin()
