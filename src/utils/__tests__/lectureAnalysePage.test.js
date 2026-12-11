// Analyse de la page photographiée (Lis-moi) : résultats bruts de PaddleOCR gardés
// (photos simulées du banc d'essai scripts/lecture/banc-ocr) → texte propre + géométrie.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { analyserPage, LIGNE_PAPIER } from '../analysePage.js'
import { editionVersTexte, texteVersEdition } from '../lecture.js'

const ocr = (nom) => JSON.parse(readFileSync(new URL(`./fixtures/ocr_${nom}.json`, import.meta.url), 'utf8'))
const lignes = (texte) => texte.split(/\n|\u2028/).map((l) => l.trim()).filter(Boolean)

describe('analyserPage', () => {
  it('documentaire en 2 colonnes : ordre de lecture, titres, parasites retirés', () => {
    const r = analyserPage(ocr('documentaire__travers'))
    const l = lignes(r.texte)
    expect(l[0]).toBe('# Les abeilles')
    // colonne de gauche entière avant celle de droite
    const i = (debut) => l.findIndex((x) => x.startsWith(debut))
    expect(i('## La reine')).toBeLessThan(i('## Les ouvrières'))
    expect(i('fleurs pour récolter')).toBeLessThan(i('## Les faux bourdons'))
    expect(i('## Les faux bourdons')).toBeLessThan(i('Le savais-tu'))
    // pied de page et numéro de page partis
    expect(r.texte).not.toMatch(/Éditions|112/)
    expect(r.retires.length).toBeGreaterThanOrEqual(2)
    // fin de paragraphe courte gardée dans son bloc (même ligne du texte, ligne de feuille)
    expect(r.texte).toContain(`chassent de la${LIGNE_PAPIER}ruche.`)
  })

  it('géométrie : un bloc par paragraphe, une ligne par ligne de la feuille', () => {
    const r = analyserPage(ocr('documentaire__travers'))
    const blocs = r.texte.split('\n\n')
    expect(r.page.blocs).toHaveLength(blocs.length)
    blocs.forEach((b, k) => expect(r.page.blocs[k].lignes).toHaveLength(b.split(/\n|\u2028/).length))
    // titre plus grand que le texte, deux colonnes côte à côte
    expect(r.page.blocs[0].t).toBeGreaterThan(1.3)
    const xs = r.page.blocs.map((b) => b.x)
    expect(Math.max(...xs)).toBeGreaterThan(0.45)
  })

  it('page de livre : page voisine et numéros de ligne retirés, mots coupés recollés', () => {
    const r = analyserPage(ocr('conte__livre'))
    expect(r.texte).toMatch(/^# Le Petit Chaperon rouge/)
    expect(r.retires.some((x) => /voisine/.test(x.raison))).toBe(true)
    expect(r.texte).not.toMatch(/(^|\s)(5|10|15)\s/)
  })

  it('fiche : liste à puces, « Prénom : » n’est pas un titre', () => {
    const r = analyserPage(ocr('fiche__photo'))
    expect(r.texte).toContain('• l’évaporation')
    expect(r.texte).not.toMatch(/#+ Prénom/)
    expect(r.texte).toContain('# Le cycle de l’eau')
  })

  it('fable en vers : un vers par ligne, titre en capitales', () => {
    const r = analyserPage(ocr('fable__sombre'))
    expect(r.texte).toMatch(/^# LE CORBEAU ET LE RENARD/)
    expect(lignes(r.texte)).toContain('Maître Corbeau, sur un arbre perché,')
  })
})

describe('analyserPage — jeu de validation (pages jamais utilisées pour régler)', () => {
  it('journal en 3 colonnes serrées, reflet : colonne par colonne', () => {
    const l = lignes(analyserPage(ocr('v_journal__reflet')).texte)
    const i = (debut) => l.findIndex((x) => x.replace(/^#+ /, '').startsWith(debut))
    expect(i('Numéro 7')).toBe(1)
    expect(i('sanglier.')).toBeLessThan(i('Le potager'))
    expect(i('goûter du vendredi.')).toBeLessThan(i('Devinette'))
    expect(l).toContain('chouettes avant de nous')
  })

  it('tableau : lu rangée par rangée', () => {
    const l = lignes(analyserPage(ocr('v_tableau__nuit')).texte)
    const i = (t) => l.indexOf(t)
    expect(i('la vache')).toBeLessThan(i('le veau'))
    expect(i('le veau')).toBeLessThan(i('elle meugle'))
    expect(i('elle meugle')).toBeLessThan(i('le cheval'))
  })

  it('recette : sous-titres, puces retrouvées, étapes numérotées', () => {
    const t = analyserPage(ocr('v_recette__nuit')).texte
    expect(t).toContain('## Ingrédients')
    expect(t).toContain('## Préparation')
    expect(t).toContain('• 4 œufs')
    expect(t).toContain('• deux cuillères de sucre')
    expect(t).toContain('5. Fais cuire les crêpes dans une poêle bien chaude.')
  })

  it('livre : page voisine retirée jusqu’au pli, légende séparée du texte', () => {
    const r = analyserPage(ocr('v_image__livre'))
    expect(r.texte).not.toMatch(/Devinette|Agenda/)
    expect(lignes(r.texte)).toContain('méandres. Elle finit par se jeter dans un')
    expect(lignes(r.texte)).toContain('rejoindre le fleuve.')
  })
})

describe('édition du texte « comme la feuille »', () => {
  it('aller-retour sans changement : mêmes séparateurs', () => {
    const t = `Il était une fois${LIGNE_PAPIER}une petite fille.\nElle partit.`
    expect(editionVersTexte(texteVersEdition(t), t)).toBe(t)
  })
})
