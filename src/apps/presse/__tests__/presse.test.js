import { describe, expect, it, vi } from 'vitest'
import { mediaFiltre, RUBRIQUES, sourcesGouts, VERSION_EDITION } from '../reglages.js'
import { decalerJour, hier, jourDe } from '../dates.js'
import { fusionner, lireFlux } from '../serveur/flux.js'
import { condenseTitres, lireReponse } from '../serveur/condense.js'
import { decoderChamps, encoderChamps } from '../serveur/base.js'
import { lireMatchs, majMatchs, pageSaison } from '../serveur/matchs.js'
import { EVENEMENTS } from '../agenda/evenements.js'
import { bientot, lundiDe, semaine } from '../agenda/semaine.js'
import { estPolitique } from '../politique.js'
import { lireAnecdotes } from '../serveur/anecdotes.js'
import { ajouterGout, consigneGouts, goutsActuels, retirerGout } from '../gouts.js'
import { lireAB, lireBotanique, lireConcertje, lireInfoLux, lireLiveNation, lirePageForest, majConcerts, toutBotanique, toutConcertje, toutForest } from '../serveur/concerts.js'
import { FAVORIS, REFUSES } from '../concerts/profil.js'
import { avis, choixDe, choixIndispo, enEvenements, estFavori, grouper, ventesAVenir } from '../concerts/liste.js'
import { choisirUne } from '../selection.js'
import { deposerTravail, donnerTravail, preparer } from '../serveur/edition.js'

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
      { rubrique: 'inconnue', phrase: 'Autre.', importance: 3, articles: ['3'] },
      { rubrique: 'sport', phrase: 'Transfert proche.', importance: 3, rumeur: true, articles: [5] },
      { rubrique: 'sport', phrase: 'Inventée.', articles: [99] },
      { rubrique: 'sport', phrase: 'Déjà pris.', articles: [1] },
      null,
    ] }, [art(1), art(2), art(3), art(4), art(5)])
    expect(r.infos.map((i) => i.phrase)).toEqual(['Autre.', 'Jornet gagne.'])
    expect(r.infos[0]).toMatchObject({ rubrique: 'trail', importance: 3 })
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
    expect((await preparer(base, { tache: true, matchs: async () => 0, concerts: async () => 0, maintenant, lire, avecIa: true, demander })).etat).toBe('ramassage')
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

describe('condensé par la tâche Claude', () => {
  const options = { maintenant, lire: async () => ({ articles: [art(1), art(2)], pannes: [] }), matchs: async () => 0, concerts: async () => 0 }
  it('donne le travail, l’enregistre une fois, refuse une liste qui a changé', async () => {
    const base = fausseBase({ 'presseEditions/2026-12-25': { mode: 'titres', infos: [{}] } })
    const t = await donnerTravail(base, options)
    expect(t).toMatchObject({ etat: 'a-faire', jour: '2026-12-25' })
    const infos = [{ rubrique: 'trail', phrase: 'P.', articles: [1] }, { phrase: 'Sans article.', articles: [50] }]
    expect((await deposerTravail(base, { empreinte: 'x', infos }, { maintenant })).etat).toBe('articles-changes')
    expect((await deposerTravail(base, { empreinte: t.empreinte, infos: 'n’importe quoi' }, { maintenant })).etat).toBe('inutilisable')
    expect(await deposerTravail(base, { empreinte: t.empreinte, infos }, { maintenant })).toMatchObject({ etat: 'enregistre', gardees: 1 })
    expect(base.docs['presseEditions/2026-12-25']).toMatchObject({ mode: 'ia', par: 'claude' })
    expect((await deposerTravail(base, { empreinte: t.empreinte, infos }, { maintenant })).etat).toBe('deja-fait')
    expect((await donnerTravail(base, options)).etat).toBe('deja-fait')
  })
})

describe('calendrier', () => {
  const page = `== Friendlies ==
{{Football box collapsible
|date = 1 July 2026
|team1 = A
|team2 = B
}}
=== Belgian Pro League ===
==== Matches ====
{{Football box collapsible
|round = 16
|date = 6 January 2027
|time = 20:45 [[Central European Time|CET]]
|team1 = [[Standard Liège|Standard Liege]]
|score = 1–2<ref>x</ref>
|team2 = Union Saint-Gilloise
|stadium = [[Stade Maurice Dufrasne]]
}}
=== UEFA Europa League ===
{{Football box collapsible
|date = 28 January 2027
|time = TBD
|team1 = Union Saint-Gilloise {{fbaicon|BEL}}
|score = 
|team2 = {{fbaicon|SCO}} [[Celtic F.C.|Celtic]]
|stadium = [[Den Dreef]]
}}`
  it('lit les matchs de l’Union, sans les amicaux', () => {
    const m = lireMatchs(page)
    expect(m).toHaveLength(2)
    expect(m[0]).toMatchObject({ debut: '2027-01-06', heure: '20:45', titre: 'Standard - Union SG', detail: 'Pro League, Stade Maurice Dufrasne', score: '1-2' })
    expect(m[1]).toMatchObject({ heure: '', titre: 'Union SG - Celtic', detail: 'Ligue Europa, Den Dreef', score: '' })
    expect([pageSaison('2027-06-30'), pageSaison('2027-07-01')].map((p) => p.slice(0, 7))).toEqual(['2026–27', '2027–28'])
  })
  it('page en panne ou vide : garde les matchs connus', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const base = fausseBase({ 'presseAgenda/matchs': { matchs: ['ancien'] } })
    await majMatchs(base, maintenant, async () => 'rien')
    expect(base.docs['presseAgenda/matchs'].matchs).toEqual(['ancien'])
  })
  it('dates valides, fin après début', () => {
    for (const e of EVENEMENTS) {
      for (const j of [e.debut, e.fin]) expect(decalerJour(j, 0)).toBe(j)
      expect(e.fin >= e.debut, e.titre).toBe(true)
    }
  })
  it('semaine : à venir, en cours, passé, bientôt', () => {
    const e = (titre, debut, fin = debut, plus = {}) => ({ titre, debut, fin, heure: '', ...plus })
    const liste = [e('lundi', '2026-12-28'), e('long', '2026-12-20', '2027-01-20'), e('dimanche', '2027-01-03'), e('apres', '2027-01-04', '2027-01-04', { grand: true })]
    expect([lundiDe('2027-01-03'), lundiDe('2026-12-28')]).toEqual(['2026-12-28', '2026-12-28'])
    const s = semaine(liste, '2026-12-28', '2026-12-30')
    expect([s.enCours, s.jours.flatMap((j) => j.liste), s.passes].map((l) => l.map((x) => x.titre))).toEqual([['long'], ['dimanche'], ['lundi']])
    expect(bientot(liste, '2026-12-28').map((x) => x.titre)).toEqual(['apres'])
  })
})

describe('politique masquée', () => {
  it('mots-clés : seulement en Belgique et Monde', () => {
    expect(estPolitique('Trump menace Cuba', 'monde')).toBe(true)
    expect(estPolitique('Le MR victime d’un piratage', 'belgique')).toBe(true)
    expect(estPolitique('Serbie : un premier test électoral, des élections en vue', 'monde')).toBe(true)
    expect(estPolitique('Un député démissionne', 'belgique')).toBe(true)
    expect(estPolitique('Trump assiste au Super Bowl', 'sport')).toBe(false)
    expect(estPolitique('De la neige attendue en Belgique', 'belgique')).toBe(false)
    expect(estPolitique('Une Prusse d’antan au musée', 'monde')).toBe(false)
  })
  it('l’IA marque les infos et le reste ; le maximum se compte sans la politique', () => {
    const max = RUBRIQUES.find((r) => r.id === 'monde').max
    const articles = Array.from({ length: max + 11 }, (_, i) => art(i + 1, 'monde'))
    const infos = articles.slice(0, max + 9).map((_, i) => ({ rubrique: 'monde', phrase: `P${i}.`, politique: i < 9, articles: [i + 1] }))
    const r = lireReponse({ infos, politiques: [max + 11] }, articles)
    expect([r.infos.filter((i) => i.politique).length, r.infos.filter((i) => !i.politique).length]).toEqual([7, max])
    expect(r.reste.find((a) => a.titre === `Titre ${max + 11}`)).toEqual({ titre: `Titre ${max + 11}`, media: `M${max + 11}`, lien: `https://x.be/${max + 11}`, rubrique: 'monde', politique: true })
  })
  it('un condensé d’une ancienne version est refait', async () => {
    const base = fausseBase({ 'presseEditions/2026-12-25': { mode: 'ia', version: VERSION_EDITION - 1, infos: [{}] }, 'presseCollecte/2026-12-25': { articles: [art(1)] } })
    expect((await donnerTravail(base, { maintenant, lire: async () => ({ articles: [], pannes: [] }), matchs: async () => 0, concerts: async () => 0 })).etat).toBe('a-faire')
  })
})

it('anecdotes de Wikipédia : texte propre et lien vers l’article en gras', () => {
  const r = lireAnecdotes("intro\n*<!--@ID_1-->[[Fichier:A.jpg|40px|droite|Vue de [[Rome]].]]Au {{s|XIX}}, l’[[Escroquerie|escroc]] '''[[Gregor MacGregor]]''' ''(photo)'' vendit un {{citation|pays}}.", { nom: 'Wikipédia', rubrique: 'insolite' }, maintenant)
  expect(r).toHaveLength(1)
  expect(r[0]).toMatchObject({ titre: 'Au XIXe siècle, l’escroc Gregor MacGregor vendit un pays.', lien: 'https://fr.wikipedia.org/wiki/Gregor_MacGregor', media: 'Wikipédia' })
})

it('médias filtrés : un fait retenu garde sa source, le reste ne s’affiche pas', () => {
  expect(['u-Trail', 'DHnet', 'DH Les Sports+', "L'Équipe", 'RTBF', 'iRunFar'].map(mediaFiltre)).toEqual([true, true, true, false, false, false])
  const ut = (n) => ({ ...art(n), media: 'u-Trail' })
  const r = lireReponse({ infos: [{ rubrique: 'trail', phrase: 'Jornet forfait.', importance: 2, articles: [1] }] }, [ut(1), ut(2), art(3)])
  expect(r.infos[0].sources[0].media).toBe('u-Trail')
  expect(r.reste.map((a) => a.titre)).toEqual(['Titre 3'])
  const t = condenseTitres([ut(1), art(2)])
  expect([...t.infos.map((i) => i.phrase), ...t.reste]).toEqual(['Titre 2'])
})

describe('mes goûts', () => {
  it('ajouts et retraits passent dans la consigne du matin', () => {
    expect(consigneGouts(null)).toBe('')
    let g = ajouterGout(null, 'musique', ' Angèle\n"x" ')
    g = retirerGout(g, 'sport', 'NBA et NFL : playoffs et finales')
    expect(goutsActuels(g).find((c) => c.id === 'musique').elements).toContain('Angèle x')
    expect(goutsActuels(g).find((c) => c.id === 'sport').elements).not.toContain('NBA et NFL : playoffs et finales')
    expect(consigneGouts(g)).toMatch(/rubrique cinema\) : Angèle x[\s\S]*PLUS d'infos sur : NBA et NFL/)
    // Remettre un sujet de départ l'enlève simplement des retraits
    expect(ajouterGout(g, 'sport', 'NBA et NFL : playoffs et finales').retraits).toEqual([])
  })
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

  it('retirer un artiste des « Déjà vus » le laisse dans les favoris', () => {
    const elements = (g, id) => goutsActuels(g).find((c) => c.id === id).elements
    const g = retirerGout(null, 'vus', 'The Hives')
    expect(elements(g, 'vus')).not.toContain('The Hives')
    expect(elements(g, 'musique')).toContain('The Hives')
    expect(consigneGouts(ajouterGout(g, 'vus', 'Zaz'))).toBe('')
    expect(elements(ajouterGout(g, 'vus', 'The Hives'), 'vus')).toContain('The Hives')
    expect(elements(null, 'vus')).not.toContain('The Prodigy')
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

  it('un artiste refusé dans « Mes goûts » passe dans la consigne, pas dans les recherches', () => {
    const g = ajouterGout(null, 'artistesRefuses', 'Zaz')
    expect(consigneGouts(g)).toMatch(/PLUS d'infos sur : Zaz/)
    expect(sourcesGouts(g)).toEqual([])
    expect(consigneGouts(retirerGout(null, 'artistesRefuses', 'Vitalic'))).toBe('')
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
})
