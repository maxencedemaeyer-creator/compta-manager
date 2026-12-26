import { expect, it, describe, vi } from 'vitest'
import { ajouterGout, elementsDe, refusesDe, retirerGout } from '../gouts.js'
import { avis, choixDe, choixIndispo, enEvenements, estFavori, grouper, ventesAVenir } from '../liste.js'
import { FAVORIS, REFUSES } from '../profil.js'
import { bilan, lireAB, lireBotanique, lireConcertje, lireInfoLux, lireLiveNation, lirePageForest, majConcerts, toutBotanique, toutConcertje, toutForest } from '../serveur/agendas.js'

const maintenant = new Date('2026-12-26T05:00:00Z')

it('goûts : ne touche pas aux ajouts faits dans la Revue de presse', () => {
  const perso = { ajouts: { sport: ['Padel'], jamais: ['Zaz'], musique: ['Kyo'] }, retraits: ['NBA'] }
  const g = retirerGout(ajouterGout(perso, 'vus', 'Kyo'), 'musique', 'Kyo')
  expect(g).toMatchObject({ ajouts: { sport: ['Padel'], jamais: ['Zaz'], musique: [], vus: ['Kyo'] }, retraits: ['NBA'] })
  expect(elementsDe(perso, 'musique')).toContain('Kyo')
  expect(refusesDe(perso)).toContain('Zaz')
})

describe('concerts', () => {
  const evenement = { id: '1', allTicketStatus: 1, eventDate: '2027-03-20T00:00:00Z', name: 'ANGÈLE – TOUR {x}', genres: [{ name: 'Pop' }], lineup: [{ name: 'Angèle', isPrimary: true }], localizations: [{ cultureName: 'fr-BE', url: '/fr/event/a' }],
    tickets: [{ typeId: 2, type: 'Vente régulière', ticketTypeCategory: 0, isVisible: true, validFromUtc: '2027-01-09T09:00:00Z' }, { typeId: 13, type: 'Live Nation Presale', ticketTypeCategory: 0, isVisible: true, validFromUtc: '2027-01-08T09:00:00Z' }, { typeId: 302, type: 'VIP', ticketTypeCategory: 5, isVisible: true, validFromUtc: '2027-01-07T09:00:00Z' }] }
  const page = (...e) => `<script>self.__next_f.push([1,${JSON.stringify(`a:[${e.map((x) => JSON.stringify(x)).join(',')}]`)}])</script>`
  const carte = (nom, date, billet) => `<a href="/fr/agenda/x/a1" class="content-card -general"><div class="content-card__media__label ">${date} <em></em> AB Club</div><strong class="content-card__title">${nom}</strong><span class="content-card__info_event-category"> Concert </span><span class="content-card__info__ticketlink ">${billet}</span></a>`

  it('Live Nation : artiste, style, vente et prévente, sans les packs VIP ni l’humour', () => {
    const r = lireLiveNation(page(evenement, { ...evenement, id: '2', genres: [{ name: 'Comedy' }] }), 'ing')
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ artiste: 'Angèle', jour: '2027-03-20', genres: ['Pop'], lien: 'https://www.livenation.be/fr/event/a' })
    expect(r[0].ventes.map((v) => v.nom)).toEqual(['Vente générale', 'Prévente'])
  })

  it('Live Nation : complet dès que la vente générale est épuisée, même s’il reste des packs', () => {
    const etat = (general, vip) => lireLiveNation(page({ ...evenement, tickets: evenement.tickets.map((t) => ({ ...t, ticketStatus: t.typeId === 2 ? general : vip })) }), 'ing')[0].etat
    expect([etat(3, 1), etat(1, 3), etat(1, 1)]).toEqual(['complet', '', ''])
  })

  it('Ancienne Belgique : date, complet, annulé', () => {
    expect(lireAB(carte('Étienne Daho', "mar 12 janv '27", 'Complet'))).toMatchObject([{ jour: '2027-01-12', etat: 'complet' }])
    expect(lireAB(carte('X', "dim 1 août '27", 'Annulé'))).toMatchObject([{ jour: '2027-08-01', etat: 'annule' }])
  })

  it('une carte par artiste, doublons réunis, annulés retirés', () => {
    const c = (artiste, jour, plus) => ({ artiste, titre: artiste, jour, salle: 'ab', genres: [], ventes: [], etat: '', lien: 'l', depuis: '', ...plus })
    const vente = { nom: 'Vente générale', le: Date.parse('2027-01-09T09:00:00Z') }
    const g = grouper({ ab: [c('BUNT. + support', '2027-03-08', { etat: 'complet' }), c('Annulé', '2027-04-01', { etat: 'annule' }), c('Vieux', '2026-01-01')], 'ln-ab': [c('BUNT.', '2027-03-08', { ventes: [vente] }), c('BUNT.', '2027-03-09'), c('Annulé', '2027-04-01')] }, '2026-12-26')
    expect(g).toHaveLength(1)
    expect(g[0]).toMatchObject({ cle: 'ab-bunt', dates: [{ jour: '2027-03-08', etat: 'complet' }, { jour: '2027-03-09' }] })
    expect(ventesAVenir(g[0], maintenant.getTime())).toHaveLength(1)
    expect(estFavori(g[0], ['Pop', 'Bunt'])).toBe(true)
    expect(enEvenements(g, {}, () => ({}))).toEqual([])
    expect(enEvenements(g, { 'ab-bunt': 'oui' }, () => ({ jour: '2027-01-09', heure: '10:00' }))).toHaveLength(3)
  })

  it('Forest National : lit les pages nouvelles ou modifiées, garde les autres', async () => {
    const plan = (...p) => p.map(([nom, modif]) => `<url><loc>https://www.vorst-nationaal.be/nl/evenement/${nom}</loc><lastmod>${modif}</lastmod><xhtml:link href="https://www.forest-national.be/evenement/${nom}" hreflang="fr"/></url>`).join('')
    const html = (name, startDate) => `<script type="application/ld+json">${JSON.stringify([{ '@type': 'Event', name, startDate, eventStatus: 'https://schema.org/EventScheduled' }])}</script>`
    const demandes = []
    const lire = (xml) => async (url) => {
      demandes.push(url)
      return url.endsWith('sitemap.xml') ? xml : html(url.includes('blunt') ? 'James Blunt' : 'Autre', '2027-02-19T19:00:00.000Z')
    }
    const p1 = await toutForest(lire(plan(['james-blunt-1', 'a'], ['autre-2', 'a'])), {}, '2026-12-26')
    expect(p1['james-blunt-1'].dates).toMatchObject([{ artiste: 'James Blunt', jour: '2027-02-19', salle: 'forest', lien: 'https://www.forest-national.be/evenement/james-blunt-1' }])
    demandes.length = 0
    const p2 = await toutForest(lire(plan(['autre-2', 'b'])), p1, '2026-12-26')
    expect(demandes).toHaveLength(2)
    expect(Object.keys(p2)).toEqual(['james-blunt-1', 'autre-2'])
    expect(lirePageForest('<script type="application/ld+json">{cassé</script>', 'x')).toEqual([])
  })

  it('Botanique : complet et derniers tickets', () => {
    const bloc = (etat) => `<div data-history-node-id="1"><a href="/fr/concert/x"></a><span class="node-date__day">21</span><span class="node-date__month">jan</span><span class="node-date__year">2027</span><div class="node-type-event__title "><h2>X</h2></div><div class="node-type-event__status">${etat}</div></div>`
    expect(lireBotanique(['Complet', 'Derniers tickets', '<a>Achetez vos tickets</a>'].map(bloc).join('')).map((c) => c.etat)).toEqual(['complet', 'derniers', ''])
  })

  it('Botanique : s’arrête quand le site limite, reprend à la bonne page', async () => {
    const html = (n) => `<div data-history-node-id="1"><a href="/fr/concert/c${n}"></a><span class="node-date__day">${n}</span><span class="node-date__month">jan</span><span class="node-date__year">2027</span><div class="node-type-event__title "><h2>C${n}</h2></div></div>`
    const lire = (limite) => async (url) => {
      const [, annee, n] = /year=(\d+)&page=(\d+)/.exec(url).map(Number)
      if (n >= limite) throw new Error('HTTP 429')
      return annee === 2026 && n < 4 ? html(n + 1) : '<p>vide</p>'
    }
    const p1 = await toutBotanique(lire(2), [], null, '2026-12-26', { pause: 0 })
    expect(p1.concerts).toHaveLength(2)
    expect(p1.suite).toEqual({ annee: 2026, page: 2 })
    const p2 = await toutBotanique(lire(99), p1.concerts, p1.suite, '2026-12-27', { pause: 0 })
    expect(p2.concerts).toHaveLength(4)
    expect(p2.suite).toBe(null)
    await expect(toutBotanique(lire(0), [], null, '2026-12-26', { pause: 0 })).rejects.toThrow('429')
    // Jamais revu : retiré
    expect((await toutBotanique(async () => '', p1.concerts, null, '2027-01-02', { pause: 0 })).concerts).toEqual([])
  })

  it('Concertje : salle entière, le reste un par un, mes artistes partout en Belgique', async () => {
    const e = (nom, id, page, plus = {}) => ({ '@type': 'MusicEvent', name: nom, url: `https://concertje.be/en/concert/2027-02-25/${page}/x-${id}`, startDate: '2027-02-25', performer: [{ name: nom }], location: { name: 'Lotto Arena', address: { addressCountry: 'BE', addressLocality: 'Antwerpen' } }, offers: { price: 90, availability: 'https://schema.org/InStock' }, ...plus })
    const ld = (d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`
    const loc = (page, nom, id) => `<loc>https://concertje.be/concert/2027-02-25/${page}/${nom}-${id}</loc>`
    const lues = []
    const lire = async (url) => {
      lues.push(url)
      if (url.endsWith('concerts.xml')) return [loc('brussels-la-madeleine', 'kemmler', 1), loc('brussels-la-madeleine', 'zelie', 2), loc('antwerpen-lotto-arena', 'royal-blood', 3), loc('antwerpen-trix', 'inconnu', 4), loc('brussels-botanique', 'deja-la', 5)].join('')
      if (url.includes('/venue/brussels-la-madeleine')) return ld({ '@type': 'MusicVenue', event: [e('Kemmler', 1, 'brussels-la-madeleine', { offers: { availability: 'https://schema.org/SoldOut' } })] })
      if (url.endsWith('-2')) return ld(e('Zélie', 2, 'brussels-la-madeleine'))
      if (url.endsWith('-3')) return ld(e('Royal Blood', 3, 'antwerpen-lotto-arena'))
      return ''
    }
    const { concerts, reste } = await toutConcertje(lire, [], [{ artiste: 'Déjà là', salle: 'botanique', jour: '2027-02-25' }], ['Royal Blood'], '2026-12-26')
    expect(concerts.map((c) => [c.artiste, c.salle, c.etat, c.lieu])).toEqual([['Kemmler', 'madeleine', 'complet', undefined], ['Zélie', 'madeleine', '', undefined], ['Royal Blood', 'ailleurs', '', 'Lotto Arena, Anvers']])
    expect(reste).toBe(0)
    expect(lues.some((u) => /-[45]$/.test(u))).toBe(false)
    expect(avis(grouper({ concertje: concerts }, '2026-12-26').find((g) => g.artiste === 'Royal Blood'), [], []).mentions).toContain('€€€')
    expect(lireConcertje(ld(e('Pays-Bas', 9, 'x', { location: { address: { addressCountry: 'NL' } } })), 'ailleurs', '')).toEqual([])
  })

  it('un même concert sur plusieurs sites = une seule carte', () => {
    const c = (artiste, jour, salle, plus = {}) => ({ artiste, titre: artiste, jour, salle, etat: '', lien: '', genres: [], ventes: [], ...plus })
    const deux = (a, b) => grouper({ ab: [c(a, '2027-02-12', 'ab')], concertje: [c(b, '2027-02-12', 'ab', { appoint: true })] }, '2026-12-26').length
    expect(deux('Uncle Acid & The Deadbeats + Conan', 'Uncle Acid and The Deadbeats')).toBe(1)
    expect(deux('Yendry', 'YEИDRY')).toBe(1)
    expect(deux('Roger Waters Presents Pink Floyd Legacy', 'Roger Waters Presents Legacy')).toBe(1)
    expect(deux('Bernard Lavilliers', 'Lowey')).toBe(2)
    // Ancienne date sans billets : ignorée quand la salle donne la nouvelle
    const eros = grouper({ forest: [c('Eros Ramazzotti - Una Storia Importante', '2028-04-14', 'forest')], concertje: [c('Eros Ramazzotti', '2027-04-04', 'forest', { appoint: true, sansBillet: true }), c('Eros Ramazzotti', '2028-04-14', 'forest', { appoint: true, prix: 60 })] }, '2026-12-26')
    expect(eros.map((g) => g.dates.map((d) => d.jour))).toEqual([['2028-04-14']])
  })

  it('Info-Lux : concerts seulement, et la salle passe avant', () => {
    const lignes = [['FEU ! Chatterton', '2027-02-14', 'Danse · <a>lire</a>'], ['Nena – Tour', '2027-02-15', 'Classique'], ['Jarry', '2027-02-16', 'Humour'], ['Beth Hart', '2027-02-18', 'Humour'], ['Punks Night', '2027-02-17', 'Rock']]
    const html = `<script type="application/ld+json">${JSON.stringify({ '@graph': [{ '@type': 'ItemList', itemListElement: lignes.map(([name, jour]) => ({ item: { name, startDate: `${jour}T20:00`, url: 'https://www.info-lux.com/page/' } })) }] })}</script><table><tr><td>Date</td></tr>${lignes.map(([n, , c]) => `<tr><td><a href="https://www.info-lux.com/art/">${n}</a><span style="font-size:.86em">${c}</span><a class="ilx-btn-resa">Réserver</a></td></tr>`).join('')}</table>`
    const lus = lireInfoLux(html, 'forest')
    expect(lus.map((c) => c.artiste)).toEqual(['FEU ! Chatterton', 'Nena', 'Beth Hart', 'Punks Night'])
    expect(lus[0]).toMatchObject({ jour: '2027-02-14', lien: 'https://www.info-lux.com/art/', genres: [] })
    // Même soir déjà donné par la salle sous un autre nom : pas de doublon
    const salle = { artiste: 'Fall Out Boy', titre: 'Fall Out Boy', jour: '2027-02-17', salle: 'forest', etat: '', lien: '', genres: [], ventes: [] }
    expect(grouper({ forest: [salle], 'infolux-forest': lus }, '2026-12-26').map((g) => g.artiste)).toEqual(['FEU ! Chatterton', 'Nena', 'Fall Out Boy', 'Beth Hart'])
  })

  it('stade Roi Baudouin : page vide acceptée, page cassée signalée', async () => {
    let doc = null
    const base = { lire: async () => doc, ecrire: async (_, __, d) => { doc = d } }
    const lire = (stade) => async (url) => (url.includes('ing-arena') ? page(evenement) : url.includes('roi-baudouin') ? stade : '')
    await majConcerts(base, maintenant, lire('<h1 class="x">Stade Roi Baudouin</h1>'))
    expect(doc.listes['ln-stade']).toEqual([])
    expect(doc.pannes.join()).not.toContain('ln-stade')
    doc = null
    await majConcerts(base, maintenant, lire('<h1>Erreur</h1>'))
    expect(doc.pannes.join()).toContain('ln-stade : aucun concert lu')
  })

  it('« Pas dispo » : mis de côté, mais revient si une date s’ajoute', () => {
    const g = { cle: 'ing-x', dates: [{ jour: '2027-03-20' }, { jour: '2027-03-21' }] }
    const choix = { 'ing-x': choixIndispo(g) }
    expect(choixDe(g, choix)).toBe('indispo')
    expect(choixDe({ ...g, dates: g.dates.slice(1) }, choix)).toBe('indispo')
    expect(choixDe({ ...g, dates: [...g.dates, { jour: '2027-05-01' }] }, choix)).toBe('')
    expect([choixDe(g, {}), choixDe(g, { 'ing-x': 'oui' })]).toEqual(['', 'oui'])
  })

  it('goûts : favoris, refus, mentions, et le doute reste affiché', () => {
    const juger = (artiste, genres = [], titre = artiste) => avis({ artiste, titre, genres }, FAVORIS, REFUSES)
    expect(juger('The Hives + support')).toMatchObject({ rang: 0, favori: true, refuse: false, mentions: ['Show'] })
    expect(juger('The Rolling Stones').mentions).toEqual(['Show', '€€€'])
    expect(juger('POMME').rang).toBe(1)
    expect(juger('Mumford and Sons').rang).toBe(1)
    expect(juger('Ultra Vomit')).toMatchObject({ rang: 2, favori: false, mentions: ['Show', 'Atypique'] })
    expect(juger('Helena Casella')).toMatchObject({ rang: 3, favori: false, refuse: false, mentions: [] })
    expect([juger('Vitalic'), juger('Mylène Farmer'), juger('X', ['Classique']), juger('Roméo & Juliette'), juger('Taranta Fest with Y')].map((a) => a.refuse)).toEqual([true, true, true, true, true])
    expect(juger('X', ['Classique', 'Pop']).refuse).toBe(false)
  })

  it('une salle en panne garde ses concerts, un nouveau concert est daté', async () => {
    let doc = null
    const base = { lire: async () => doc, ecrire: async (_, __, d) => { doc = d } }
    const lire = (html) => async (url) => {
      if (!url.includes('ing-arena')) throw new Error('panne')
      return html
    }
    expect(await majConcerts(base, maintenant, lire(page(evenement)))).toBe(1)
    expect(doc.listes['ln-ing'][0].depuis).toBe('')
    const demain = new Date(maintenant.getTime() + 86400000)
    await majConcerts(base, demain, lire(page(evenement, { ...evenement, id: '3', eventDate: '2027-05-01T00:00:00Z' })))
    expect(doc.listes['ln-ing'].map((x) => x.depuis)).toEqual(['', '2026-12-27'])
    expect(await majConcerts(base, new Date(demain.getTime() + 86400000), async () => { throw new Error('panne') })).toBe(0)
    expect(doc.listes['ln-ing']).toHaveLength(2)
  })

  it('bilan du dernier passage', async () => {
    expect(await bilan({ lire: async () => null })).toEqual({ etat: 'vide' })
    expect(await bilan({ lire: async () => ({ majLe: 0, version: 1, listes: { ab: [1, 2] }, pannes: [], suiteConcertje: 3 }) })).toMatchObject({ aJour: false, sources: { ab: 2 }, resteALire: 3 })
  })
})
