import { describe, it, expect } from 'vitest'
import { ajouterBlancs } from '../blancs.js'

// Page blanche synthétique : des « lettres » (barres) lues par l'OCR,
// suivies d'une ligne à compléter ou de pointillés qu'il n'a pas lus.
function page() {
  const largeur = 900
  const hauteur = 260
  const gris = new Uint8Array(largeur * hauteur).fill(240)
  const rect = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) gris[y * largeur + x] = 30
  }
  const mots = (x0, y0, n) => {
    for (let i = 0; i < n; i++) rect(x0 + i * 12, y0, x0 + i * 12 + 4, y0 + 22)
  }
  const ligne = (x0, x1, y0) => ({ poly: [[x0, y0], [x1, y0], [x1, y0 + 26], [x0, y0 + 26]], score: 0.98 })

  mots(20, 40, 6) // « Nom : »
  rect(110, 61, 420, 64) // ________
  mots(20, 120, 8) // « Classe : »
  for (let x = 130; x < 460; x += 9) rect(x, 140, x + 3, 143) // ........
  mots(20, 200, 10)

  const lignes = [
    { texte: 'Nom :', ...ligne(18, 92, 38) },
    { texte: 'Classe :', ...ligne(18, 116, 118) },
    { texte: 'Le chat dort', ...ligne(18, 140, 198) },
  ]
  return { image: { gris, largeur, hauteur }, ocr: { lignes } }
}

describe('ajouterBlancs', () => {
  it('rend la ligne à compléter et les pointillés que l’OCR ignore', () => {
    const { image, ocr } = page()
    const res = ajouterBlancs(image, ocr)
    const textes = res.lignes.map((l) => l.texte)
    expect(textes[0]).toMatch(/^Nom : _{3,}$/)
    expect(textes[1]).toMatch(/^Classe : \.{4,}$/)
    expect(textes[2]).toBe('Le chat dort')
  })

  it('ne change rien à une page sans blanc', () => {
    const { image, ocr } = page()
    image.gris.fill(240)
    const res = ajouterBlancs(image, { lignes: [] })
    expect(res.lignes).toEqual([])
    expect(ocr.lignes).toHaveLength(3)
  })
})
