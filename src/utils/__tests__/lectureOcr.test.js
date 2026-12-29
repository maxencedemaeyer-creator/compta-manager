import { describe, expect, it } from 'vitest'
import { aplatir, decoder, lignesDeCarte, reprendreDecoupage, tourner } from '../lecteurOcr.js'
import { corrigerLecture, motProche } from '../corrigerLecture.js'
import { dictionnaire } from '../motsFrancais.js'
import { garderCaractere, motsFrancais } from '../../../scripts/lecture/modeles-ocr.mjs'

// carte de probabilité : une ligne de texte bombée (page de livre)
function carteCourbe(L, H, courbes) {
  const P = new Float32Array(L * H)
  for (const { x0, x1, y, fleche, ep } of courbes)
    for (let x = x0; x <= x1; x++) {
      const u = (2 * (x - x0)) / (x1 - x0) - 1
      const yc = y - fleche * (1 - u * u)
      for (let k = Math.round(yc - ep / 2); k <= yc + ep / 2; k++) P[k * L + x] = 0.9
    }
  return P
}

describe('lecteurOcr : lignes courbées', () => {
  it('garde une ligne très bombée (un rectangle la perdrait) et suit sa courbe', () => {
    const [l, ...reste] = lignesDeCarte(carteCourbe(400, 120, [{ x0: 20, x1: 380, y: 80, fleche: 40, ep: 8 }]), 400, 120)
    expect(reste).toHaveLength(0)
    expect(l.vertical).toBe(false)
    expect(l.score).toBeGreaterThan(0.85)
    const [c0, , c2] = l.c // sommet au milieu, retombée aux bouts
    expect(c0).toBeCloseTo(40.5, 0)
    expect(c2).toBeGreaterThan(35)
    expect(l.h).toBeLessThan(30) // pas la hauteur du rectangle (≈ 50)
  })
  it('sépare les lignes voisines et reconnaît une ligne verticale', () => {
    const P = carteCourbe(300, 200, [{ x0: 10, x1: 200, y: 40, fleche: 0, ep: 8 }, { x0: 10, x1: 200, y: 60, fleche: 0, ep: 8 }])
    for (let y = 20; y < 180; y++) for (let x = 250; x < 258; x++) P[y * 300 + x] = 0.9
    expect(lignesDeCarte(P, 300, 200).filter((l) => l.vertical)).toHaveLength(1)
    expect(lignesDeCarte(P, 300, 200)).toHaveLength(3)
  })
  it('aplatit une page bombée, et laisse tranquille une page déjà droite', () => {
    const l = 800
    const h = 600
    const img = { d: new Uint8ClampedArray(l * h * 4).fill(255), l, h }
    const page = (fleche) =>
      Array.from({ length: 10 }, (_, k) => ({
        vertical: false,
        h: 24,
        score: 1,
        pts: Array.from({ length: 25 }, (_, i) => [60 + i * 28, 80 + k * 45 - fleche * (1 - (i / 12 - 1) ** 2)]),
      }))
    expect(aplatir(img, page(0))).toBeNull()
    const r = aplatir(img, page(30))
    expect(r.deviation).toBeGreaterThan(0.8)
    expect([r.l, r.h]).toEqual([l, h])
  })
  it('tourne la photo d’un quart de tour', () => {
    const img = { d: new Uint8ClampedArray(new Uint32Array([1, 2, 3, 4, 5, 6]).buffer), l: 3, h: 2 }
    const lire = (i) => [...new Uint32Array(i.d.buffer)]
    expect(lire(tourner(img, 1))).toEqual([4, 1, 5, 2, 6, 3])
    expect(lire(tourner(img, 2))).toEqual([6, 5, 4, 3, 2, 1])
    expect(lire(tourner(tourner(img, 1), -1))).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('reprendreDecoupage', () => {
  const l = (x0, x1, y, h = 20) => ({ vertical: false, h, score: 1, pts: Array.from({ length: 25 }, (_, i) => [x0 + ((x1 - x0) * i) / 24, y]) })
  const bornes = (ls, y) => ls.filter((q) => q.pts[0][1] === y).map((q) => [q.pts[0][0], q.pts[q.pts.length - 1][0]].map(Math.round)).sort((a, b) => a[0] - b[0])
  it('coupe à la gouttière deux colonnes lues comme une seule ligne', () => {
    const page = [l(0, 680, 0), ...[25, 50, 75].flatMap((y) => [l(0, 330, y), l(355, 680, y)])]
    expect(bornes(reprendreDecoupage(page), 0)).toEqual([[0, 330], [355, 680]])
    // des lettres à cet endroit (chapeau au-dessus des colonnes) : on ne coupe pas
    expect(bornes(reprendreDecoupage(page, () => false), 0)).toEqual([[0, 680]])
  })
  it('recolle une ligne justifiée trouvée en deux morceaux, mais pas deux colonnes', () => {
    const page = [l(0, 400, 0), l(0, 150, 25), l(180, 400, 25), l(0, 400, 50)]
    expect(bornes(reprendreDecoupage(page), 25)).toEqual([[0, 400]])
    const colonnes = [0, 25, 50, 75].flatMap((y) => [l(0, 330, y), l(355, 680, y)])
    expect(reprendreDecoupage(colonnes)).toHaveLength(8)
  })
  it('un chiffre seul dans la marge n’est pas une ligne verticale', () => {
    const chiffre = { vertical: true, h: 12, score: 1, pts: Array.from({ length: 25 }, (_, i) => [-40, 15 + i]) }
    expect(reprendreDecoupage([l(0, 400, 0), l(0, 400, 25), l(0, 400, 50), chiffre]).some((q) => q.vertical)).toBe(false)
  })
})

describe('decoder', () => {
  it('fusionne les répétitions, garde les lettres doubles et les autres lectures', () => {
    const car = ['', 'e', 'l', 'é']
    const P = new Float32Array([0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0.6, 0, 0.4])
    const r = decoder(P, 0, 5, 4, car)
    expect(r.texte).toBe('lle')
    expect(r.lettres[2].alt[0][0]).toBe('é')
  })
})

describe('corrigerLecture', () => {
  const dico = new Set(['la', 'forêt', 'est', 'grande', 'et', 'sombre'])
  const ligne = (texte, doutes = {}) => ({ texte, score: 0.9, lettres: [...texte].map((c, i) => ({ c, p: doutes[i]?.p ?? 0.99, alt: doutes[i]?.alt })) })
  const lire = (...lignes) => corrigerLecture({ lignes }, dico).lignes.map((l) => l.texte)
  it('retrouve un accent quand la lettre est incertaine', () => {
    expect(lire(ligne('la foret est grande', { 6: { p: 0.6, alt: [['ê', 0.35]] } }))).toEqual(['la forêt est grande'])
  })
  it('ne touche ni une lettre sûre, ni un nom propre lu nettement', () => {
    expect(lire(ligne('la fores est grande et Zorba'))).toEqual(['la fores est grande et Zorba'])
  })
  it('rattrape les confusions du moteur : accent, œ, espace oubliée', () => {
    expect(lire(ligne('la forët est grande'))).toEqual(['la forêt est grande'])
    const d = new Set(['œuvres', 'écœuré', 'flûte', 'excessive', 'timidité', 'pêche', 'péché', 'actus', 'promenade'])
    expect(motProche('ceuvres', d)).toBe('œuvres')
    expect(motProche('écceuré', d)).toBe('écœuré')
    expect(motProche('flüte', d)).toBe('flûte')
    expect(motProche('peche', d)).toBeNull() // deux mots possibles
    expect(motProche('Flute', d)).toBeNull() // nom propre ?
    expect(motProche('fraicheur', new Set(['fraîcheur']))).toBeNull() // orthographe de 1990
    const xs = [...'excessivetimidité'].map((_, i) => i + (i >= 9 ? 0.5 : 0))
    expect(motProche('excessivetimidité', d, xs)).toBe('excessive timidité')
    expect(motProche('excessivetimidité', d, xs.map((_, i) => i))).toBeNull() // lettres serrées : un seul mot
  })
  it('ne touche pas aux deux bouts d’un mot coupé en fin de ligne', () => {
    expect(lire(ligne('la grande et sombre foret-'), ligne('foret est la'))).toEqual(['la grande et sombre foret-', 'foret est la'])
  })
  it('signale un mot resté incertain', () => {
    const [l] = corrigerLecture({ lignes: [ligne('la xqrt est grande', { 4: { p: 0.3, alt: [] } })] }, dico).lignes
    expect(l.incertains).toEqual(['xqrt'])
    expect(l.lettres).toBeUndefined()
  })
  it('laisse un texte anglais tranquille', () => {
    const t = 'the fores was dark and cold'
    expect(lire(ligne(t, { 7: { p: 0.5, alt: [['ê', 0.4]] } }))).toEqual([t])
  })
})

it('dictionnaire complet : trouve tous ses mots, et rien d’autre', () => {
  const texte = motsFrancais()
  const d = dictionnaire(texte)
  const mots = texte.split('\n')
  expect(mots.length).toBeGreaterThan(300000)
  expect(d.has(mots[0]) && d.has(mots.at(-1))).toBe(true)
  for (let i = 0; i < mots.length; i += 997) expect(d.has(mots[i]), mots[i]).toBe(true)
  for (const m of ['livre', 'cadre', 'œuvre', 'cœur', 'moelle', 'forêt', 'peut-être', 'à', 'y']) expect(d.has(m), m).toBe(true)
  for (const m of ['', 'foret-', 'flüte', 'zzz', 'aaa', 'oeuvre', 'livr']) expect(d.has(m), m).toBe(false)
})

it('modèle allégé : tous les caractères du français sont gardés, pas les idéogrammes', () => {
  for (const c of 'azAZ09éèêëàâîïôùûüçœŒæÉÀÇ«»’“”…—–•☐€°½') expect(garderCaractere(c), c).toBe(true)
  for (const c of '中あ한') expect(garderCaractere(c)).toBe(false)
})
