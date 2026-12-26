import { describe, expect, it, vi } from 'vitest'
import { RUBRIQUES } from '../reglages.js'
import { decalerJour, hier, jourDe } from '../dates.js'
import { fusionner, lireFlux } from '../serveur/flux.js'
import { condenseTitres, lireReponse } from '../serveur/condense.js'
import { decoderChamps, encoderChamps } from '../serveur/base.js'
import { choisirUne } from '../selection.js'
import { preparer } from '../serveur/edition.js'

const art = (n, rubrique = 'trail', paru = '2026-12-25T10:00:00.000Z') => ({ titre: `Titre ${n}`, resume: '', lien: `https://x.be/${n}`, media: `M${n}`, rubrique, paru })
const maintenant = new Date('2026-12-26T05:00:00Z')

function fausseBase(depart = {}) {
  const docs = { ...depart }
  return { docs, lire: async (c, id) => docs[`${c}/${id}`] || null, ecrire: async (c, id, d) => void (docs[`${c}/${id}`] = d) }
}

describe('dates (heure belge)', () => {
  it('change de jour à minuit en Belgique, pas en UTC', () => {
    expect(jourDe(new Date('2026-12-25T23:30:00Z'))).toBe('2026-12-26')
    expect(jourDe(new Date('2026-07-01T21:59:00Z'))).toBe('2026-07-01')
    expect(hier(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31')
    expect(decalerJour('2027-01-01', -1)).toBe('2026-12-31')
  })
})

describe('flux', () => {
  it('lit le RSS : CDATA, entités, balises', () => {
    const xml = `<rss><channel><title>X</title><item><title><![CDATA[L'été &amp; l&#233;quipe]]></title><link>https://a.be/1</link><description>&lt;p&gt;Bon&lt;/p&gt; jour</description><pubDate>Fri, 25 Dec 2026 10:00:00 +0100</pubDate></item><item><title>Sans date</title><link>https://a.be/2</link></item></channel></rss>`
    expect(lireFlux(xml, { nom: 'A', rubrique: 'sport' })).toEqual([{ titre: "L'été & léquipe", resume: 'Bon jour', lien: 'https://a.be/1', media: 'A', rubrique: 'sport', paru: '2026-12-25T09:00:00.000Z', image: '' }])
  })
  it('lit Atom et refuse les liens non http', () => {
    const e = (l) => `<entry><title>T</title><link rel="self" href="https://a.be/self"/><link href="${l}"/><published>2026-12-25T10:00:00Z</published></entry>`
    expect(lireFlux(e('https://a.be/3'), { nom: 'A' })[0].lien).toBe('https://a.be/3')
    expect(lireFlux(e('javascript:alert(1)'), { nom: 'A' })).toEqual([])
  })
  it('Google : retrouve le média et retire son nom du titre', () => {
    const xml = '<item><title>Jornet gagne - Ouest-France</title><link>https://news.google.com/a</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate><source url="https://of.fr">Ouest-France</source></item>'
    expect(lireFlux(xml, { nom: 'Google', google: true })[0]).toMatchObject({ titre: 'Jornet gagne', media: 'Ouest-France' })
  })
  it('garde la photo, pas le logo répété', () => {
    const i = (n, img) => `<item><title>T${n}</title><link>https://a.be/${n}</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate><enclosure url="${img}" type="image/jpeg"/></item>`
    const xml = i(1, 'https://a.be/p.jpg?a=1&amp;b=2') + [2, 3, 4].map((n) => i(n, 'https://a.be/logo.png')).join('') + i(5, 'http://a.be/x.jpg')
    expect(lireFlux(xml, { nom: 'A' }).map((a) => a.image)).toEqual(['https://a.be/p.jpg?a=1&b=2', '', '', '', ''])
  })
  it('le doublon apporte photo et lien direct', () => {
    const direct = { ...art(1), lien: 'https://media.be/1', image: 'https://media.be/1.jpg' }
    expect(fusionner([art(1)], [direct])).toEqual([direct])
  })
  it('fusionne sans doublon', () => {
    expect(fusionner([art(1)], [art(1), { ...art(1), lien: 'https://x.be/bis' }, art(2)])).toHaveLength(2)
  })
})

describe('condensé', () => {
  it('écarte les infos sans vrai article et range le reste', () => {
    const r = lireReponse({ infos: [
      { rubrique: 'trail', phrase: 'Jornet gagne.', importance: 1, articles: [1, 2] },
      { rubrique: 'inconnue', phrase: 'Autre.', importance: 3, rumeur: true, articles: ['3'] },
      { rubrique: 'sport', phrase: 'Inventée.', articles: [99] },
      { rubrique: 'sport', phrase: 'Déjà pris.', articles: [1] },
      null,
    ] }, [art(1), art(2), art(3), art(4)])
    expect(r.infos.map((i) => i.phrase)).toEqual(['Autre.', 'Jornet gagne.'])
    expect(r.infos[0]).toMatchObject({ rubrique: 'trail', rumeur: true })
    expect(r.infos[1].sources).toHaveLength(2)
    expect(r.reste.map((a) => a.titre)).toEqual(['Titre 4'])
  })
  it('titres bruts : respecte le maximum par rubrique', () => {
    const max = RUBRIQUES.find((x) => x.id === 'trail').max
    const r = condenseTitres(Array.from({ length: max + 4 }, (_, i) => art(i)))
    expect([r.infos.length, r.reste.length]).toEqual([max, 4])
  })
})

it('Firestore : aller-retour', () => {
  const o = { a: 1, b: 1.5, c: 'x', d: [true, { e: null }], f: [], g: {} }
  expect(decoderChamps(JSON.parse(JSON.stringify(encoderChamps(o))))).toEqual(o)
})

describe('préparation', () => {
  const lire = async () => ({ articles: [art(1), art(2, 'sport', '2026-12-26T04:00:00.000Z'), art(3, 'sport', '2026-12-20T04:00:00.000Z')], pannes: ['rtbf'] })
  it('ne garde que la veille et complète ce qui était déjà ramassé', async () => {
    const base = fausseBase({ 'presseCollecte/2026-12-25': { articles: [art(9)] } })
    const demander = vi.fn(async () => ({ infos: [{ rubrique: 'trail', phrase: 'P.', importance: 2, articles: [1] }] }))
    expect(await preparer(base, { maintenant, lire, avecIa: true, demander })).toMatchObject({ etat: 'faite', mode: 'ia', pannes: ['rtbf'] })
    expect(base.docs['presseEditions/2026-12-25']).toMatchObject({ nbArticles: 2, mode: 'ia' })
    expect(base.docs['presseCollecte/2026-12-26'].articles).toHaveLength(1)
    expect((await preparer(base, { maintenant, lire, avecIa: true, demander })).etat).toBe('deja-prete')
    expect((await preparer(base, { tache: true, maintenant, lire, avecIa: true, demander })).etat).toBe('ramassage')
    expect(demander).toHaveBeenCalledTimes(1)
  })
  it('IA en panne : titres bruts, puis nouvel essai après 10 minutes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const base = fausseBase()
    const panne = async () => { throw new Error('HTTP 429') }
    expect((await preparer(base, { maintenant, lire, avecIa: true, demander: panne })).mode).toBe('titres')
    const plusTard = (min) => new Date(maintenant.getTime() + min * 60000)
    expect((await preparer(base, { maintenant: plusTard(5), lire, avecIa: true, demander: panne })).etat).toBe('deja-prete')
    expect((await preparer(base, { maintenant: plusTard(11), lire, avecIa: true, demander: async () => ({ infos: [{ phrase: 'Ok.', articles: [1] }] }) })).mode).toBe('ia')
  })
})

it('à la une : importance, alternance, photo', () => {
  const i = (id, rubrique, importance = 1, image = '') => ({ id, rubrique, importance, image })
  const une = choisirUne([i(1, 'belgique'), i(2, 'belgique', 1, 'x'), i(3, 'belgique'), i(4, 'sport'), i(5, 'sport'), i(6, 'trail', 3)])
  expect(une.map((x) => x.id)).toEqual([6, 2, 4, 1, 5])
})
