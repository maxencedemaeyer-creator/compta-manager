import { describe, expect, it } from 'vitest'
import { cleDeLien, extraireLiens, lienPartage, nettoyerLien, nomDepuisLien, nomDuSite, titreAffiche } from '../liens.js'
import { adressePublique, apercu, ipPrivee, lirePage } from '../serveur/apercu.js'

describe('liens collés', () => {
  it('retrouve les liens d’une discussion WhatsApp, sans doublon', () => {
    const texte = `[12/11/2026 20:14] Julie: https://www.exemple.be/patron-robe/?utm_source=x&fbclid=abc
[12/11/2026 20:15] Julie: trop joli (https://pin.it/AbC123), à faire !
[13/11/2026 08:00] Julie: https://exemple.be/patron-robe
www.tissus.fr/sac`
    expect(extraireLiens(texte)).toEqual(['https://www.exemple.be/patron-robe/', 'https://pin.it/AbC123', 'https://www.tissus.fr/sac'])
  })
  it('lien seul sans https, et textes sans lien', () => {
    expect(extraireLiens('etsy.com/listing/12')).toEqual(['https://etsy.com/listing/12'])
    for (const t of ['', 'bonjour toi', 'julie@mail.be', 'coucou...', '3.5']) expect(extraireLiens(t)).toEqual([])
  })
  it('lien reçu du menu Partager, encodé ou non', () => {
    expect(lienPartage('?lien=' + encodeURIComponent('Regarde ! https://a.be/x?b=1&c=2'))).toBe('Regarde ! https://a.be/x?b=1&c=2')
    expect(lienPartage('?lien=https://a.be/x?b=1&c=2', '#d')).toBe('https://a.be/x?b=1&c=2#d')
    expect(lienPartage('?autre=1')).toBe('')
  })
  it('garde les paramètres utiles', () => {
    expect(nettoyerLien('https://youtube.com/watch?v=abc&si=zz')).toBe('https://youtube.com/watch?v=abc')
    expect(cleDeLien('https://m.youtube.com/watch?v=a')).not.toBe(cleDeLien('https://youtube.com/watch?v=b'))
  })
  it('noms', () => {
    expect(nomDuSite('https://www.pinterest.com/pin/1')).toBe('Pinterest')
    expect(nomDuSite('https://blog.mondial-tissus.fr/x')).toBe('Mondial-tissus')
    expect(nomDuSite('https://shop.co.uk')).toBe('Shop')
    expect(nomDepuisLien('https://www.etsy.com/be-fr/listing/123456/patron-robe-fillette?x=1')).toBe('Patron robe fillette')
    expect(titreAffiche({ url: 'https://pin.it/abc', site: 'Pinterest' })).toBe('Modèle Pinterest')
  })
})

describe('aperçu', () => {
  it('lit titre et image', () => {
    const p = lirePage(`<title>x</title><meta content="Robe d&#039;été &amp; co" property='og:title'><meta property="og:image" content="/i.jpg?a=1&amp;b=2">`, 'https://a.be/p/')
    expect(p).toEqual({ titre: "Robe d'été & co", images: ['https://a.be/i.jpg?a=1&b=2'] })
  })
  it('se rabat sur les données produit puis les photos de la page', () => {
    expect(lirePage('<script type="application/ld+json">{"@graph":[{"@type":"Product","image":[{"url":"https://a.be/z.png"}]}]}</script>', 'https://a.be').images).toEqual(['https://a.be/z.png'])
    expect(lirePage('<img src="/x.jpg"><main><img src="/logo.png"><img data-src="/robe.jpg" src="data:x"></main>', 'https://a.be').images).toEqual(['https://a.be/robe.jpg'])
  })
  it('ignore les pages de connexion', () => {
    expect(lirePage('<title>Connexion • Instagram</title><meta property="og:image" content="/logo.webp">', 'https://a.be')).toEqual({ titre: '', images: [] })
  })
  it('refuse le réseau interne', async () => {
    for (const ip of ['127.0.0.1', '10.1.1.1', '169.254.169.254', '192.168.1.1', '::1', 'fd00::1', '::ffff:127.0.0.1']) expect(ipPrivee(ip)).toBe(true)
    for (const ip of ['93.184.216.34', '2606:4700::1']) expect(ipPrivee(ip)).toBe(false)
    expect(await adressePublique('http://2130706433/')).toBe(false)
    expect(await adressePublique('https://a.be:8080/')).toBe(false)
    expect(await adressePublique('https://a.be/', async () => [{ address: '10.0.0.1' }])).toBe(false)
  })

  const resoudre = async (h) => [{ address: h === 'interne.be' ? '10.0.0.1' : '93.184.216.34' }]
  it('suit les redirections et renvoie l’image', async () => {
    const pages = {
      'https://court.be/a': () => new Response(null, { status: 302, headers: { location: 'https://long.be/robe' } }),
      'https://long.be/robe': () => new Response('<meta property="og:title" content="Robe"><meta property="og:image" content="/i.png">', { headers: { 'content-type': 'text/html' } }),
      'https://long.be/i.png': () => new Response(new Uint8Array(600), { headers: { 'content-type': 'image/png' } }),
    }
    const r = await apercu('https://court.be/a', { resoudre, fetch: async (u) => pages[u]() })
    expect(r.titre).toBe('Robe')
    expect(r.image).toMatch(/^data:image\/png;base64,/)
  })
  it('ne suit pas une redirection vers le réseau interne', async () => {
    const demandes = []
    const r = await apercu('https://a.be/', { resoudre, fetch: async (u) => (demandes.push(u), new Response(null, { status: 302, headers: { location: 'http://interne.be/' } })) })
    expect(r).toEqual({ titre: '', image: null })
    expect(demandes).toEqual(['https://a.be/'])
  })
})
