import { afterEach, describe, expect, it, vi } from 'vitest'
import { LANGUES, cibleDepuis, langueDe, lignesATraduire, traduireMot, traduireTexte } from '../traducteur.js'
import { DESCRIPTIONS, defautDe, traduireTextes, verifierDemande } from '../../../api/_traduction.js'
import { lexiquePour } from '../../../api/_lexique.js'
import handler from '../../../api/traduire.js'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
const service = (f) => vi.stubGlobal('fetch', vi.fn(async (url, o) => f(url, o)))
const json = (corps, status = 200) => new Response(JSON.stringify(corps), { status })

describe('traducteur', () => {
  it('reconnaît la langue du texte', () => {
    const textes = {
      fr: ['Le petit chat dort sur la chaise près du feu.', 'Souligne les verbes et entoure les noms.', ''],
      en: ['The harbour office opens at seven and closes when the last boat is tied up.', 'My brother likes playing football with his friends.'],
      nl: ['De kleine kat slaapt op de stoel bij het vuur.', 'Mijn broer gaat elke dag met de fiets naar school.'],
      es: ['El gato pequeño duerme en la silla cerca del fuego.', 'Mi hermano va a la escuela en bicicleta todos los días.'],
      pt: ['O gatinho dorme na cadeira perto do fogo.', 'O meu irmão não vai à escola de bicicleta.'],
      ro: ['Pisica mică doarme pe scaun lângă foc.', 'Fratele meu merge la școală cu bicicleta în fiecare zi.'],
      pl: ['Mały kot śpi na krześle przy ogniu.', 'Mój brat codziennie jeździ do szkoły na rowerze.'],
      ar: ['تنام القطة الصغيرة على الكرسي بالقرب من النار.'],
    }
    for (const [l, ts] of Object.entries(textes)) for (const t of ts) expect([t, langueDe(t)]).toEqual([t, l])
  })
  it('a les mêmes langues sur le site et côté serveur', () => {
    expect(Object.keys(DESCRIPTIONS).sort()).toEqual(Object.keys(LANGUES).sort())
  })
  it('donne au service les mots d’école présents dans le texte, et seulement ceux-là', () => {
    expect(lexiquePour('Soulignez les noms. Il range ses trousses.', 'fr', 'pt-br')).toEqual(['trousse (school) = estojo', 'souligne (instruction) = sublinhe', 'nom (grammar) = substantivo'])
    expect(lexiquePour('Il se retrousse les manches au nombre de deux.', 'fr', 'en')).toEqual([])
    expect(lexiquePour('Perdi a minha borracha.', 'pt', 'fr')).toEqual(['borracha = gomme'])
    expect(lexiquePour('أين الممحاة؟', 'ar', 'fr')).toEqual(['ممحاة = gomme'])
    for (const l of Object.keys(LANGUES)) if (l !== 'fr') expect(lexiquePour('avocat', 'fr', l).join()).not.toMatch(/undefined/)
  })
  it('ne traduit jamais vers la langue du texte', () => {
    expect([cibleDepuis('fr', 'pl'), cibleDepuis('pl', 'pl'), cibleDepuis('fr', 'fr')]).toEqual(['pl', 'fr', 'en'])
  })
  it('traduit par lots, recopie les blancs et garde en mémoire', async () => {
    service((_u, o) => json({ traductions: JSON.parse(o.body).textes.map((t) => `ro:${t}`) }))
    const texte = Array.from({ length: 30 }, (_, i) => `ligne numéro ${i}`).join('\n') + '\n______'
    const l = await traduireTexte(texte, 'fr', 'ro')
    expect([l[0].cible, l[29].cible, l[30].cible]).toEqual(['ro:ligne numéro 0', 'ro:ligne numéro 29', '______'])
    expect(fetch).toHaveBeenCalledTimes(3)
    await traduireTexte(texte, 'fr', 'ro')
    expect(fetch).toHaveBeenCalledTimes(3)
  })
  it('traduit un mot dans sa phrase, et un mot seul sans phrase', async () => {
    service((_u, o) => {
      const c = JSON.parse(o.body)
      return json(c.mot ? { mot: `${c.avant}|${c.mot}|${c.apres}`, phrase: 'x' } : { traductions: ['avocado / lawyer'] })
    })
    const t = '• Je mange un **avocat**.'
    expect((await traduireMot(t, 16, 22, { debut: 0, fin: t.length }, 'fr', 'en')).mot).toBe('Je mange un |avocat|.')
    expect(await traduireMot('avocat', 0, 6, { debut: 0, fin: 6 }, 'fr', 'en')).toEqual({ mot: 'avocado / lawyer', phrase: null })
  })
  it('affiche l’erreur du serveur', async () => {
    service(() => json({ erreur: 'Limite atteinte' }, 429))
    await expect(traduireTexte('une phrase jamais vue', 'fr', 'ar')).rejects.toThrow('Limite atteinte')
  })
  it('garde la mise en page, sans les marques', () => {
    const l = lignesATraduire('# Le **loup**\n\nIl était une\u2028fois un loup.\n• premier\n1. __Souligne__ : ______')
    expect(l.map((x) => [x.type, x.puce, x.source])).toEqual([
      ['titre', '', 'Le loup'],
      ['texte', '', 'Il était une fois un loup.'],
      ['liste', '•', 'premier'],
      ['liste', '1.', 'Souligne : ______'],
    ])
  })
})

describe('api/traduire', () => {
  const appeler = async (body, headers = { origin: 'http://localhost:5173' }, method = 'POST') => {
    const res = { setHeader() {}, status: (s) => ((res.statut = s), res), json: (c) => ((res.corps = c), res) }
    await handler({ method, headers, body, socket: {} }, res)
    return [res.statut, res.corps]
  }
  const ok = { textes: ['Bonjour'], de: 'fr', vers: 'pt-br' }

  it('refuse les autres sites et les demandes incorrectes', async () => {
    expect((await appeler(ok, {}))[0]).toBe(403)
    expect((await appeler(ok, { origin: 'https://ailleurs.example' }))[0]).toBe(403)
    expect((await appeler(ok, undefined, 'GET'))[0]).toBe(405)
    for (const c of [null, '{', { ...ok, vers: 'fr' }, { ...ok, vers: 'constructor' }, { ...ok, textes: [] }, { ...ok, textes: [''] }, { ...ok, textes: ['a'.repeat(6001)] }]) expect((await appeler(c))[0]).toBe(400)
    expect(verifierDemande(ok).caracteres).toBe(7)
  })
  it('dit quand la clé manque', async () => {
    vi.stubEnv('MISTRAL_API_KEY', '')
    expect((await appeler(ok))[0]).toBe(500)
  })
  const reponse = (o, status) => json({ choices: [{ message: { content: JSON.stringify(o) } }] }, status)
  it('demande une clé par ligne et le bon portugais', async () => {
    vi.stubEnv('MISTRAL_API_KEY', 'cle-de-test')
    service(() => reponse({ t1: 'Olá' }))
    expect(await appeler(ok)).toEqual([200, { traductions: ['Olá'] }])
    const c = JSON.parse(fetch.mock.calls[0][1].body)
    expect(c.response_format.json_schema.schema.required).toEqual(['t1'])
    expect(c.messages[0].content).toContain('into Brazilian Portuguese')
    expect(c.messages[0].content).not.toContain('into European')
  })
  it('traduit un mot marqué dans sa phrase', async () => {
    vi.stubEnv('MISTRAL_API_KEY', 'cle-de-test')
    service(() => reponse({ phrase: 'I am eating an [[avocado]].', mot: '[[avocado]]' }))
    expect(await appeler({ mot: 'avocat', avant: 'Je mange un ', apres: '.', de: 'fr', vers: 'en' })).toEqual([200, { mot: 'avocado', phrase: 'I am eating an avocado.' }])
  })
  it('passe au modèle suivant si le premier est refusé', async () => {
    vi.stubEnv('MISTRAL_API_KEY', 'cle-de-test')
    vi.stubEnv('MISTRAL_MODEL_TRADUCTION', '')
    service((_u, o) => (JSON.parse(o.body).model === 'mistral-large-4-0' ? json({}, 403) : reponse({ t1: 'Olá' })))
    expect(await traduireTextes(['Bonjour'], 'fr', 'pt')).toEqual(['Olá'])
  })
  it('repère une traduction abîmée et la redemande', async () => {
    expect(defautDe('Marie ______ une pomme. (manger)', 'Maria je jabłko. (jeść)')).toMatch('blank')
    expect(defautDe('Je suis fatiguée, dit Marie.', 'I’m tired,')).toMatch('end')
    expect(defautDe('Je suis fatiguée, dit Marie.', 'I’m tired,” said Marie.')).toMatch('quotation')
    expect(defautDe('La règle', '**Linijka**')).toMatch('formatting')
    expect(defautDe('Je suis fatiguée, dit Marie.', '„Jestem zmęczona” – mówi Marie.')).toBe(null)
    vi.stubEnv('MISTRAL_API_KEY', 'cle-de-test')
    service((_u, o) => reponse({ t1: /previous attempt/.test(o.body) ? 'Marie ______ an apple.' : 'Marie eats an apple.' }))
    expect(await traduireTextes(['Marie ______ une pomme.'], 'fr', 'en')).toEqual(['Marie ______ an apple.'])
  })
  it('réessaie quand la classe va trop vite, et explique les limites', async () => {
    vi.stubEnv('MISTRAL_API_KEY', 'cle-de-test')
    vi.stubGlobal('setTimeout', (f) => queueMicrotask(f))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let n = 0
    service(() => (n++ ? reponse({ t1: 'Olá' }) : json({}, 429)))
    expect((await appeler(ok))[0]).toBe(200)
    service(() => json({}, 402))
    expect((await appeler(ok))[0]).toBe(429)
    expect(fetch).toHaveBeenCalledTimes(1)
    service(() => reponse({ autre: 'x' }))
    await expect(traduireTextes(['a'], 'fr', 'en')).rejects.toThrow('incomplète')
  })
})
