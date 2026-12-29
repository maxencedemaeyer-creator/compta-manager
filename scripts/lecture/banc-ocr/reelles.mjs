// =============================================================
//  Banc d'essai OCR : passe de VRAIES photos dans l'appli (ocr.js complet)
//  node scripts/lecture/banc-ocr/reelles.mjs <dossier> [filtre] [moteur]
//  À côté de chaque photo, « nom.txt » = texte attendu (facultatif) → erreurs de lettres.
//  Les textes lus vont dans <dossier>/lus/ (les photos ne sont pas dans Git : droits d'auteur).
// =============================================================
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { demarrer, pageBanc } from './outils.mjs'
import { distance, normaliser } from './mesures.mjs'

const dossier = process.argv[2]
const filtre = new RegExp(process.argv[3] || '.')
const moteur = process.argv[4] || 'appli'
const photos = readdirSync(dossier).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && filtre.test(f)).sort()
mkdirSync(join(dossier, 'lus'), { recursive: true })
const { adresse, contexte, fin } = await demarrer()
const banc = await pageBanc(contexte, adresse)
const erreurs = []
for (const f of photos) {
  const type = /png$/i.test(f) ? 'png' : /webp$/i.test(f) ? 'webp' : 'jpeg'
  const url = `data:image/${type};base64,${readFileSync(join(dossier, f)).toString('base64')}`
  let r
  try {
    r = await banc.evaluate(([m, url]) => window.banc[m](url), [moteur, url])
  } catch (e) {
    console.log(f, 'ERREUR', String(e.message || e).slice(0, 200))
    continue
  }
  const base = f.replace(/\.\w+$/, '')
  writeFileSync(join(dossier, 'lus', `${base}.${moteur}.txt`), r.texte)
  const verite = join(dossier, `${base}.txt`)
  let note = ''
  if (existsSync(verite)) {
    const attendu = normaliser(readFileSync(verite, 'utf8'))
    const cer = distance(attendu, normaliser(r.texte)) / attendu.length
    erreurs.push(cer)
    note = `erreurs ${(cer * 100).toFixed(1)} %`
  }
  console.log(f.padEnd(28), `${(r.ms / 1000).toFixed(1)} s`, r.moteur || '', `rotation ${r.rotation ?? '-'}`, r.confiance ? `confiance ${r.confiance.toFixed(0)}` : '', `${r.texte.length} car.`, note, JSON.stringify(r.temps ?? null))
}
if (erreurs.length) console.log(`MOYENNE ${((erreurs.reduce((a, b) => a + b, 0) / erreurs.length) * 100).toFixed(2)} % (${erreurs.length} photos)`)
await fin()
