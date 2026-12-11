// =============================================================
//  Banc d'essai OCR : fabrique les photos de test + le texte attendu
//  node scripts/lecture/banc-ocr/generer.mjs
//  → sortie/<page>__<condition>.jpg et sortie/<page>.json (texte attendu)
// =============================================================
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as principal from './pages.mjs'
import * as conditions from './conditions.mjs'
import * as validation from './validation.mjs'
// --validation : jeu de pages et de conditions jamais utilisé pour régler l'analyse
const jeu = process.argv.includes('--validation') ? validation : { PAGES: principal.PAGES, CONDITIONS: conditions.CONDITIONS }
// --pages=exercices,fiche : ne refaire que ces pages (les autres gardent leurs photos)
const seules = process.argv.find((a) => a.startsWith('--pages='))?.slice(8).split(',')
const { CONDITIONS } = jeu
const PAGES_TOUTES = jeu.PAGES
const PAGES = seules ? PAGES_TOUTES.filter((p) => seules.includes(p.id)) : PAGES_TOUTES
import { SORTIE, demarrer, pageBanc } from './outils.mjs'

mkdirSync(SORTIE, { recursive: true })
const { adresse, contexte, fin } = await demarrer()

// 1) Chaque page : rendu, numéros de ligne dans la marge, texte attendu, image parfaite
const rendu = await contexte.newPage()
await rendu.setViewportSize({ width: 1240, height: 1754 })
const images = {}
for (const pg of PAGES) {
  await rendu.setContent(pg.html, { waitUntil: 'load' })
  await rendu.evaluate(() => document.fonts.ready)
  const verite = await rendu.evaluate(() => {
    const page = document.querySelector('.page')
    const P = page.getBoundingClientRect()
    // lignes d'un élément : mots groupés par hauteur
    const lignesDe = (el) => {
      const mots = []
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let n
      while ((n = w.nextNode())) {
        if (n.parentElement.closest('[data-parasite]') && !el.hasAttribute('data-parasite')) continue
        const re = /\S+/g
        let m
        while ((m = re.exec(n.nodeValue))) {
          const r = document.createRange()
          r.setStart(n, m.index)
          r.setEnd(n, m.index + m[0].length)
          const rects = [...r.getClientRects()].filter((q) => q.width > 0)
          if (!rects.length) continue
          mots.push({ t: m[0].replace(/­/g, ''), x: rects[0].left - P.left, y: rects[0].top - P.top, h: rects[0].height, x1: rects[0].right - P.left, coupe: rects.length > 1 })
        }
      }
      const lignes = []
      for (const mot of mots) {
        const der = lignes[lignes.length - 1]
        if (der && Math.abs(der.y - mot.y) < mot.h * 0.5 && mot.x > der.x1 - 2) {
          der.mots.push(mot.t)
          der.x1 = mot.x1
        } else lignes.push({ y: mot.y, x0: mot.x, x1: mot.x1, h: mot.h, mots: [mot.t] })
      }
      return lignes.map((l) => ({ texte: l.mots.join(' '), x0: Math.round(l.x0), x1: Math.round(l.x1), y: Math.round(l.y), h: Math.round(l.h) }))
    }
    // numéros de ligne dans la marge (5, 10, 15…)
    for (const el of document.querySelectorAll('[data-numeros-lignes]')) {
      const lignes = lignesDe(el)
      lignes.forEach((l, i) => {
        if ((i + 1) % 5) return
        const d = document.createElement('div')
        d.textContent = String(i + 1)
        d.dataset.parasite = 'marge'
        Object.assign(d.style, { position: 'absolute', left: '95px', top: `${l.y + 4}px`, fontSize: '19px', color: '#555', fontFamily: 'Liberation Sans' })
        page.appendChild(d)
      })
    }
    // data-apres : bloc qu'on peut lire après le reste (légende d'image placée à côté du texte)
    const tous = [...document.querySelectorAll('[data-bloc]')]
    const blocs = [...tous.filter((el) => !el.hasAttribute('data-apres')), ...tous.filter((el) => el.hasAttribute('data-apres'))].map((el) => {
      const lignes = lignesDe(el)
      // liste numérotée (<ol>) : les numéros sont sur la feuille mais pas dans le texte du HTML
      if (el.tagName === 'OL') {
        let n = 0
        for (const li of el.children) {
          const y = Math.round(li.getBoundingClientRect().top - P.top)
          const l = lignes.find((x) => Math.abs(x.y - y) < 8)
          n++
          if (l) l.texte = `${n}. ${l.texte}`
        }
      }
      return { lignes }
    })
    const parasites = [...document.querySelectorAll('[data-parasite]')].map((el) => ({ type: el.dataset.parasite, lignes: lignesDe(el) }))
    return { blocs, parasites }
  })
  writeFileSync(`${SORTIE}${pg.id}.json`, JSON.stringify(verite, null, 1))
  const png = await rendu.locator('.page').screenshot({ type: 'png' })
  writeFileSync(`${SORTIE}${pg.id}__parfaite.png`, png)
  images[pg.id] = `data:image/png;base64,${png.toString('base64')}`
}

// page voisine déjà rendue lors d'un passage précédent (avec --pages=…)
const imageDe = (id) => `data:image/png;base64,${readFileSync(`${SORTIE}${id}__parfaite.png`).toString('base64')}`

// 2) Les « photos » : chaque page dans chaque condition
const banc = await pageBanc(contexte, adresse)
const ids = PAGES_TOUTES.map((p) => p.id)
for (const pg of PAGES) {
  const k = ids.indexOf(pg.id)
  for (const cond of CONDITIONS) {
    const voisine = cond.voisine ? images[ids[(k + 1) % ids.length]] ?? imageDe(ids[(k + 1) % ids.length]) : null
    const jpeg = await banc.evaluate(
      async ([url, p, v]) => (await import('/scripts/lecture/banc-ocr/photo.js')).simulerPhoto(url, p, v),
      [images[pg.id], { ...cond.params, graine: k * 31 + 7 }, voisine]
    )
    writeFileSync(`${SORTIE}${pg.id}__${cond.id}.jpg`, Buffer.from(jpeg.split(',')[1], 'base64'))
    process.stdout.write('.')
  }
}
console.log(`\n${PAGES.length * CONDITIONS.length} photos dans ${SORTIE}`)
await fin()
