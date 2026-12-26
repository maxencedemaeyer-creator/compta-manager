import { COLLECTION } from '../reglages.js'
import { decalerJour, jourDe } from '../dates.js'
import { elementsDe } from '../gouts.js'
import { estFavori, memeArtiste, simple } from '../liste.js'
import { A_DECOUVRIR, COUPS_DE_COEUR, FAVORIS, TITRES_REFUSES } from '../profil.js'
import { nettoyer } from './texte.js'

// =============================================================
//  CONCERTS : agendas lus sur les sites des salles, une fois par jour.
//  - Live Nation Belgique : dates ET heures d'ouverture des ventes ;
//  - Ancienne Belgique, Botanique et Forest National : agenda de la salle.
//  - Info-Lux : complète Forest National, l'ING Arena et le Cirque Royal (tous organisateurs).
//  - Concertje.be : toute la Belgique ; seule source complète pour La Madeleine et le stade, et prix réels.
//  Site en panne : on garde ses concerts déjà connus.
//  Firestore : presseAgenda/concerts { listes: { source: [concert] }, majLe }
// =============================================================
const LN = 'https://www.livenation.be'
const PAGES_LN = [
  ['forest', 'vorst-nationaal-forest-national-tickets-vdp42997'],
  ['ing', 'ing-arena-tickets-vdp409651'],
  ['madeleine', 'la-madeleine-tickets-vdp761103'],
  ['ab', 'ancienne-belgique-tickets-vdp42998'],
  ['botanique', 'botanique-tickets-vdp201155'],
  ['cirque', 'koninklijk-circus-cirque-royal-tickets-vdp42990'],
  ['stade', 'koning-boudewijnstadion-stade-roi-baudouin-tickets-vdp43227'],
]
// Le stade n'a souvent aucun concert annoncé : page bien reçue mais vide = pas une panne
const stadeVide = (html) => /<h1[^>]*>Stade Roi Baudouin</.test(html) && !html.includes('allTicketStatus')
const INFOLUX = 'https://www.info-lux.com'
const PAGES_INFOLUX = [
  ['forest', 'forest-national-concerts-spectacles-programme-billets/pays/belgique/bruxelles/forest-national/'],
  ['ing', 'ing-arena-bruxelles-concerts-spectacles-programme-billets/pays/belgique/bruxelles/ing-arena/'],
  ['cirque', 'cirque-royal-bruxelles-concerts-spectacles-programme-billets/pays/belgique/bruxelles/cirque-royal-a-bruxelles/'],
]
const AB = 'https://www.abconcerts.be'
const BOTANIQUE = 'https://botanique.be'
const FOREST = 'https://www.forest-national.be'
const FRAICHEUR_MS = 10 * 3600000
const FRAICHEUR_PANNE_MS = 3600000 // une salle en panne ou lue en partie : la suite au passage suivant
const PAS_DES_CONCERTS = ['Comedy', 'Arts and Culture', 'Family']
const STYLES = { 'Alternative and Indie': 'Indé', 'Hard rock / Metal': 'Metal', 'RnB / Soul': 'R&B / Soul', 'Hip Hop / Rap': 'Rap', Electronic: 'Électro', 'Jazz and Blues': 'Jazz / Blues', Classical: 'Classique', Other: '' }

// ---------- Live Nation : les données de la page sont dans le code envoyé au navigateur ----------
function objetA(texte, debut) {
  let niveau = 0
  let chaine = false
  for (let i = debut; i < texte.length; i++) {
    const c = texte[i]
    if (chaine) {
      if (c === '\\') i++
      else if (c === '"') chaine = false
    } else if (c === '"') chaine = true
    else if (c === '{') niveau++
    else if (c === '}' && --niveau === 0) return texte.slice(debut, i + 1)
  }
  return ''
}

// 3 = épuisé, 5 = annulé. Le statut global reste « ouvert » tant qu'il reste un pack VIP ou une liste d'attente :
// c'est la vente générale (typeId 2) qui dit si le concert est complet.
function etatLN(e) {
  if (e.allTicketStatus === 5) return 'annule'
  const generale = (e.tickets || []).filter((t) => t.isVisible && t.typeId === 2)
  return e.allTicketStatus === 3 || (generale.length > 0 && generale.every((t) => t.ticketStatus === 3)) ? 'complet' : ''
}

export function lireLiveNation(html, salle) {
  const flux = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map((m) => JSON.parse(m[1])).join('')
  const vus = new Map()
  for (const m of flux.matchAll(/\{"id":"\d+","allTicketStatus"/g)) {
    let e
    try {
      e = JSON.parse(objetA(flux, m.index))
    } catch {
      continue
    }
    const genres = (e.genres || []).map((g) => g.name)
    if (vus.has(e.id) || e.isDeleted || !e.eventDate || (genres.length && genres.every((g) => PAS_DES_CONCERTS.includes(g)))) continue
    const ventes = (e.tickets || [])
      .filter((t) => t.isVisible && t.ticketTypeCategory !== 5 && (t.typeId === 2 || /presale|pr[ée]-?vente/i.test(t.type)) && Date.parse(t.validFromUtc) > 0)
      .map((t) => ({ nom: t.typeId === 2 ? 'Vente générale' : 'Prévente', le: Date.parse(t.validFromUtc) }))
    const chemin = (e.localizations || []).find((l) => l.cultureName?.startsWith('fr'))?.url || e.url || ''
    vus.set(e.id, {
      artiste: nettoyer((e.lineup || []).find((a) => a.isPrimary)?.name || e.name),
      titre: nettoyer(e.name), jour: e.eventDate.slice(0, 10), salle, ventes,
      genres: [...new Set(genres.filter((g) => !PAS_DES_CONCERTS.includes(g)).map((g) => STYLES[g] ?? g).filter(Boolean))],
      etat: etatLN(e),
      lien: `${LN}${chemin.startsWith('/') ? chemin : `/${chemin}`}`,
    })
  }
  return [...vus.values()]
}

// ---------- Ancienne Belgique ----------
const MOIS = [/^jan/, /^f[ée]v/, /^mar/, /^avr/, /^mai/, /^juin/, /^juil/, /^ao/, /^sep/, /^oct/, /^nov/, /^d[ée]c/]
function jourEcrit(numero, mois, annee) {
  const m = MOIS.findIndex((re) => re.test(mois.toLowerCase())) + 1
  return m ? `${annee}-${String(m).padStart(2, '0')}-${String(numero).padStart(2, '0')}` : ''
}
const ETATS_AB = [[/^complet/i, 'complet'], [/annul/i, 'annule'], [/report/i, 'reporte'], [/derniers/i, 'derniers']]

export function lireAB(html) {
  return [...html.matchAll(/<a href="(\/(?:fr\/)?agenda\/[^"]+\/a\w+)" class="content-card([\s\S]*?)<\/a>/g)].map(([, lien, bloc]) => {
    const champ = (re) => nettoyer(re.exec(bloc)?.[1] || '')
    const date = /(\d{1,2})\s+([^\s\d]+)\s+['’](\d{2})/.exec(champ(/__media__label[^>]*>([\s\S]*?)<\/div>/))
    const artiste = champ(/__title">([\s\S]*?)<\/strong>/)
    const jour = date ? jourEcrit(date[1], date[2], `20${date[3]}`) : ''
    if (!jour || !artiste || champ(/event-category">([\s\S]*?)<\/span>/) !== 'Concert') return null
    const billet = champ(/ticketlink[^>]*>([\s\S]*?)<\/span>/)
    return { artiste, titre: artiste, jour, salle: 'ab', ventes: [], genres: [], etat: ETATS_AB.find(([re]) => re.test(billet))?.[1] || '', lien: AB + lien }
  }).filter(Boolean)
}

// ---------- Botanique ----------
const champBloc = (bloc) => nettoyer(/event__status">([\s\S]*?)<\/div>/.exec(bloc)?.[1] || '')

export function lireBotanique(html) {
  return html.split(/(?=<div data-history-node-id=)/).map((bloc) => {
    const lien = /href="(\/fr\/concert\/[^"#]+)"/.exec(bloc)?.[1]
    const champ = (nom) => nettoyer(new RegExp(`node-date__${nom}">([^<]*)`).exec(bloc)?.[1] || '')
    const artiste = nettoyer(/node-type-event__title\s*">[\s\S]*?<h2>([\s\S]*?)<\/h2>/.exec(bloc)?.[1] || '')
    const jour = jourEcrit(champ('day'), champ('month'), champ('year'))
    return lien && artiste && /^\d{4}-\d\d-\d\d$/.test(jour) ? { artiste, titre: artiste, jour, salle: 'botanique', ventes: [], genres: [], etat: ETATS_AB.find(([re]) => re.test(champBloc(bloc)))?.[1] || '', lien: BOTANIQUE + lien } : null
  }).filter(Boolean)
}

// Agenda du Botanique : 3 concerts par page ; la liste d'une année contient aussi les suivantes. Le site limite le nombre de demandes :
// une page à la fois, sans insister ; le passage suivant reprend à la page notée (suite), puis recommence au début.
// Un concert plus revu depuis 4 jours a été retiré par la salle.
export async function toutBotanique(lire, connus, suite, aujourdhui, { dureeMax = 20000, pause = 350 } = {}) {
  const debut = Date.now()
  const an = Number(aujourdhui.slice(0, 4))
  const lus = new Map(connus.filter((c) => (c.vu || aujourdhui) > decalerJour(aujourdhui, -4)).map((c) => [`${c.lien}|${c.jour}`, c]))
  let { annee, page } = suite?.annee === an ? suite : { annee: an, page: 0 }
  let nb = 0
  let erreur = null
  while (annee === an && Date.now() - debut < dureeMax) {
    let html
    try {
      html = await lire(`${BOTANIQUE}/fr/concerts?year=${annee}&page=${page}`)
    } catch (e) {
      erreur = e
      break
    }
    for (const c of lireBotanique(html)) lus.set(`${c.lien}|${c.jour}`, { ...c, vu: aujourdhui })
    nb++
    if (html.includes('/fr/concert/') && page < 99) page++
    else [annee, page] = [annee + 1, 0]
    await new Promise((ok) => setTimeout(ok, pause))
  }
  if (!nb && erreur) throw erreur
  return { concerts: [...lus.values()], suite: annee > an ? null : { annee, page } }
}

// ---------- Forest National : le plan du site donne les pages d'événements récemment modifiées ----------
export function lirePlanForest(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, bloc]) => ({ page: /www\.forest-national\.be\/evenement\/([a-z0-9-]+)/.exec(bloc)?.[1], modif: /<lastmod>([^<]*)/.exec(bloc)?.[1] || '' })).filter((p) => p.page)
}

export function lirePageForest(html, page) {
  const lus = [...html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try {
      return [JSON.parse(m[1])].flat()
    } catch {
      return []
    }
  })
  return lus.filter((e) => e['@type'] === 'Event' && e.name && Date.parse(e.startDate) > 0).map((e) => ({
    artiste: nettoyer(e.name), titre: nettoyer(e.name), jour: jourDe(new Date(e.startDate)), salle: 'forest', ventes: [], genres: [],
    etat: /Cancelled/.test(e.eventStatus) ? 'annule' : /Postponed/.test(e.eventStatus) ? 'reporte' : '', lien: `${FOREST}/evenement/${page}`,
  }))
}

// Ne relit que les pages nouvelles ou modifiées ; ce qui reste au bout du temps prévu attend le passage suivant.
// pages : { page: { modif, dates } }, gardé d'un passage à l'autre (le plan du site ne liste que 100 événements).
export async function toutForest(lire, connues = {}, aujourdhui, dureeMax = 25000) {
  const debut = Date.now()
  const plan = [...new Map(lirePlanForest(await lire(`${FOREST}/sitemap.xml`)).map((p) => [p.page, p])).values()].sort((a, b) => b.modif.localeCompare(a.modif))
  if (!plan.length) throw new Error('plan du site vide')
  const auPlan = new Set(plan.map((p) => p.page))
  const pages = Object.fromEntries(Object.entries(connues).filter(([page, p]) => auPlan.has(page) || p.dates.some((d) => d.jour >= aujourdhui)))
  const aLire = plan.filter((p) => pages[p.page]?.modif !== p.modif)
  // La première page ouvre la visite (cookies), les autres suivent
  for (let i = 0, n = 1; i < aLire.length && Date.now() - debut < dureeMax; i += n, n = 8) {
    await Promise.all(aLire.slice(i, i + n).map(async ({ page, modif }) => {
      const html = await lire(`${FOREST}/evenement/${page}`).catch(() => '')
      if (html.includes('ld+json')) pages[page] = { modif, dates: lirePageForest(html, page) }
    }))
  }
  return pages
}

// Visite avec cookies : le site de Forest National renvoie d'abord vers sa page de connexion, qui laisse passer les visiteurs sans compte
function ouvrirVisite() {
  const cookies = {}
  return async (adresse) => {
    let url = adresse
    for (let i = 0; i < 12; i++) {
      const hote = new URL(url).host
      const rep = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': AGENT, Cookie: Object.entries(cookies[hote] || {}).map(([k, v]) => `${k}=${v}`).join('; ') }, signal: AbortSignal.timeout(12000) })
      for (const c of rep.headers.getSetCookie()) {
        const [, nom, valeur] = /^([^=;]+)=([^;]*)/.exec(c) || []
        if (nom) cookies[hote] = { ...cookies[hote], [nom]: valeur }
      }
      if (rep.status < 300 || rep.status >= 400) {
        if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
        return rep.text()
      }
      await rep.body?.cancel()
      url = new URL(rep.headers.get('location'), url).href
    }
    throw new Error('trop de redirections')
  }
}

const AGENT = 'Mozilla/5.0 (compatible; RevueDePresse/1.0)'
// ---------- Info-Lux : la liste des dates est dans les données de la page, la catégorie dans le tableau (même ordre) ----------
const PAS_CONCERTS_INFOLUX = ['Humour', 'Spectacle', 'Grand spectacle', 'Magie', 'En famille']
const SANS_STYLE = ['Concert', 'Danse', 'Classique'] // parfois mis à tort : Feu! Chatterton en « Danse », Nena en « Classique »
// Vrais concerts rangés en « Humour » par Info-Lux ; les artistes du profil passent toujours
const CONCERTS_MAL_CLASSES = ['Beth Hart', 'Amel Bent', 'K-Pop Live', ...FAVORIS, ...Object.keys(A_DECOUVRIR)]

export function lireInfoLux(html, salle) {
  const evenements = [...html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try {
      return (JSON.parse(m[1])['@graph'] || []).filter((x) => x['@type'] === 'ItemList').flatMap((x) => x.itemListElement.map((i) => i.item))
    } catch {
      return []
    }
  }).filter((e) => e?.name && e.startDate)
  const lignes = [...html.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((m) => m[0]).filter((l) => l.includes('ilx-btn-resa'))
  const alignees = lignes.length === evenements.length
  return evenements.map((e, i) => {
    const ligne = alignees ? lignes[i] : ''
    const categorie = nettoyer(/font-size:\.86em">([^<·]*)/.exec(ligne)?.[1] || '')
    const titre = nettoyer(e.name)
    return {
      artiste: titre.split(/\s[-–]\s|\s\/\/\s/)[0], titre, jour: e.startDate.slice(0, 10), salle, categorie, ventes: [], appoint: true,
      genres: categorie && ![...SANS_STYLE, ...PAS_CONCERTS_INFOLUX].includes(categorie) ? [categorie] : [],
      etat: /Cancelled/.test(e.eventStatus) ? 'annule' : /Postponed/.test(e.eventStatus) ? 'reporte' : '',
      lien: /href="(https:\/\/www\.info-lux\.com\/[^"]+)"/.exec(ligne)?.[1] || e.url || INFOLUX,
    }
  }).filter((c) => !PAS_CONCERTS_INFOLUX.includes(c.categorie) || estFavori(c, CONCERTS_MAL_CLASSES)).map(({ categorie, ...c }) => c)
}

// ---------- Concertje : agenda belge. Son plan du site liste tous les concerts (jour, salle, artiste) ;
// la page d'une salle détaille les 48 prochains, les autres se lisent un par un (gardés d'un passage à l'autre). ----------
const CONCERTJE = 'https://concertje.be'
const SALLES_CONCERTJE = {
  'brussels-la-madeleine': 'madeleine', 'brussels-vorst-nationaal': 'forest', 'brussels-koninklijk-circus': 'cirque', 'brussels-ing-arena': 'ing',
  'brussels-koning-boudewijnstadion': 'stade', 'brussel-ancienne-belgique': 'ab', 'brussels-botanique': 'botanique',
}
const DEJA_COMPLETES = ['ab', 'botanique'] // leur propre agenda est lu en entier : on ne prend que ce qui lui manque
const VILLES = { Antwerpen: 'Anvers', Gent: 'Gand', Brugge: 'Bruges', Leuven: 'Louvain', Mechelen: 'Malines', Kortrijk: 'Courtrai', Oostende: 'Ostende', Luik: 'Liège', Brussel: 'Bruxelles', Deurne: 'Anvers' }

export function lirePlanConcertje(xml, aujourdhui) {
  const plan = new Map()
  for (const m of xml.matchAll(/<loc>https:\/\/concertje\.be\/concert\/(\d{4}-\d\d-\d\d)\/([^/<]+)\/([^/<]*?)-(\d+)<\/loc>/g)) {
    const [, jour, page, nom, id] = m
    if (jour >= aujourdhui) plan.set(id, { id, jour, page, salle: SALLES_CONCERTJE[page] || 'ailleurs', nom: nom.replace(/-/g, ' '), url: `${CONCERTJE}/en/concert/${jour}/${page}/${nom}-${id}` })
  }
  return plan
}

export function lireConcertje(html, salle, vu) {
  const evenements = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try {
      const d = JSON.parse(m[1])
      return d['@type'] === 'MusicVenue' ? d.event || [] : d['@type'] === 'MusicEvent' ? [d] : []
    } catch {
      return []
    }
  })
  return evenements.filter((e) => e.name && e.startDate && /-\d+$/.test(e.url) && (e.location?.address?.addressCountry || 'BE') === 'BE').map((e) => {
    const titre = nettoyer(e.name)
    const tete = nettoyer(e.performer?.[0]?.name || '')
    const reste = titre.slice(tete.length)
    const seul = tete && titre.toLowerCase().startsWith(tete.toLowerCase()) && (e.performer.length === 1 || /^\s*([(:–-]|\/\/|\+?\s*support)/i.test(reste))
    const ville = e.location?.address?.addressLocality || ''
    return {
      id: /-(\d+)$/.exec(e.url)[1], vu, artiste: seul ? tete : titre, titre, jour: e.startDate.slice(0, 10), salle, appoint: true, genres: [], ventes: [],
      ...(salle === 'ailleurs' ? { lieu: [nettoyer(e.location?.name || ''), VILLES[ville] || ville].filter(Boolean).join(', ') } : {}),
      prix: Number(e.offers?.price) || 0, ...(e.offers?.price || /SoldOut/.test(e.offers?.availability) ? {} : { sansBillet: true }), lien: e.url.replace('/en/', '/fr/'),
      etat: /Cancelled/.test(e.eventStatus) ? 'annule' : /Postponed/.test(e.eventStatus) ? 'reporte' : /SoldOut/.test(e.offers?.availability) ? 'complet' : '',
    }
  })
}

// Artistes suivis partout en Belgique : profil + ajouts de « Mes goûts »
const mesArtistes = (gouts) => [...COUPS_DE_COEUR, ...Object.keys(A_DECOUVRIR), ...elementsDe(gouts, 'musique')]

// connus : ce que Concertje avait donné au passage d'avant ; autres : concerts donnés par les autres sources
export async function toutConcertje(lire, connus, autres, artistes, aujourdhui, { pagesMax = 45, dureeMax = 25000 } = {}) {
  const fin = Date.now() + dureeMax
  const plan = lirePlanConcertje(await lire(`${CONCERTJE}/sitemap/concerts.xml`), aujourdhui)
  if (!plan.size) throw new Error('plan vide')
  const lus = new Map(connus.filter((c) => plan.has(c.id)).map((c) => [c.id, c]))
  const entieres = Object.entries(SALLES_CONCERTJE).filter(([, salle]) => !DEJA_COMPLETES.includes(salle))
  await Promise.all(entieres.map(async ([page, salle]) => {
    const html = await lire(`${CONCERTJE}/en/venue/${page}`).catch(() => '')
    for (const c of lireConcertje(html, salle, aujourdhui)) lus.set(c.id, c)
  }))
  const utile = (p) => {
    if (TITRES_REFUSES.test(p.nom)) return false
    if (p.salle === 'ailleurs') return artistes.some((a) => ` ${p.nom} `.startsWith(` ${simple(a)} `))
    return !DEJA_COMPLETES.includes(p.salle) || !autres.some((c) => c.salle === p.salle && c.jour === p.jour && memeArtiste(c.artiste, p.nom))
  }
  // Les inconnus d'abord, puis ceux lus il y a plus de 4 jours (complet entre-temps ?)
  const ancien = decalerJour(aujourdhui, -4)
  const aLire = [...plan.values()].filter((p) => utile(p) && (lus.get(p.id)?.vu || '') < ancien).sort((a, b) => (lus.get(a.id)?.vu || '').localeCompare(lus.get(b.id)?.vu || '') || a.jour.localeCompare(b.jour))
  let n = 0
  for (; n < Math.min(aLire.length, pagesMax) && Date.now() < fin; n += 4) {
    await Promise.all(aLire.slice(n, n + 4).map(async (p) => {
      const c = lireConcertje(await lire(p.url).catch(() => ''), p.salle, aujourdhui)[0]
      if (c && c.id === p.id) lus.set(c.id, c)
    }))
  }
  return { concerts: [...lus.values()].filter((c) => c.salle !== 'ailleurs' || estFavori(c, artistes)), reste: Math.max(0, aLire.length - n) }
}

async function telecharger(url) {
  const rep = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(12000) })
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
  return rep.text()
}

// Agenda de l'AB : 10 concerts par page, 4 pages à la fois
async function toutAB(lire) {
  const page = (n) => lire(`${AB}/fr/agenda?page=${n}`)
  const premiere = await page(1)
  const derniere = Math.min(40, Math.max(1, ...[...premiere.matchAll(/agenda\?page=(\d+)/g)].map((m) => Number(m[1]))))
  const pages = [premiere]
  for (let n = 2; n <= derniere; n += 4) pages.push(...(await Promise.all([0, 1, 2, 3].filter((i) => n + i <= derniere).map((i) => page(n + i)))))
  return pages.flatMap(lireAB)
}

const cle = (c) => `${c.salle}|${c.jour}|${c.artiste}`

// Renvoie le nombre de concerts connus (0 si tout a échoué). Ne relit pas les sites plus de deux fois par jour.
export async function majConcerts(base, maintenant = new Date(), lire = telecharger) {
  try {
    const avant = await base.lire(COLLECTION, 'concerts')
    const total = (listes) => Object.values(listes).flat().length
    if (avant?.version === VERSION && maintenant - avant.majLe < (avant.pannes?.length || avant.suiteBotanique || avant.suiteConcertje ? FRAICHEUR_PANNE_MS : FRAICHEUR_MS)) return total(avant.listes)
    const aujourdhui = jourDe(maintenant)
    let pagesForest = avant?.pagesForest || {}
    let suiteBotanique = avant?.suiteBotanique || null
    let suiteConcertje = 0
    const sources = {
      ...Object.fromEntries(PAGES_LN.map(([salle, page]) => [`ln-${salle}`, async () => {
        const html = await lire(`${LN}/fr/${page}`)
        const lus = lireLiveNation(html, salle)
        if (!lus.length && salle === 'stade' && stadeVide(html)) return null
        return lus
      }])),
      ...Object.fromEntries(PAGES_INFOLUX.map(([salle, page]) => [`infolux-${salle}`, async () => lireInfoLux(await lire(`${INFOLUX}/${page}`), salle)])),
      concertje: async () => {
        const autres = Object.entries(avant?.listes || {}).filter(([nom]) => nom !== 'concertje').flatMap(([, l]) => l)
        const r = await toutConcertje(lire, avant?.listes?.concertje || [], autres, mesArtistes(await base.lire(COLLECTION, 'gouts').catch(() => null)), aujourdhui)
        suiteConcertje = r.reste
        return r.concerts
      },
      ab: () => toutAB(lire),
      botanique: async () => {
        const r = await toutBotanique(lire, avant?.listes?.botanique || [], suiteBotanique, aujourdhui)
        suiteBotanique = r.suite
        return r.concerts
      },
      forest: async () => {
        pagesForest = await toutForest(lire === telecharger ? ouvrirVisite() : lire, pagesForest, aujourdhui)
        return Object.values(pagesForest).flatMap((p) => p.dates)
      },
    }
    const pannes = []
    const listes = {}
    await Promise.all(Object.entries(sources).map(async ([nom, chercher]) => {
      const connus = (avant?.listes?.[nom] || []).filter((c) => c.jour >= aujourdhui)
      const depuis = new Map(connus.map((c) => [cle(c), c.depuis]))
      try {
        const recus = await chercher()
        if (!recus) {
          listes[nom] = []
          return
        }
        const lus = recus.filter((c) => c.jour >= aujourdhui)
        if (!lus.length) throw new Error('aucun concert lu')
        // Premier remplissage, ou source lue en partie la fois d'avant : ce qui arrive n'est pas « nouveau »
        const suivie = avant?.version === VERSION && avant.listes?.[nom] && !{ concertje: avant.suiteConcertje, botanique: avant.suiteBotanique }[nom]
        const dates = lus.map((c) => ({ ...c, depuis: avant?.version === VERSION ? depuis.get(cle(c)) ?? (suivie ? aujourdhui : '') : '' }))
        listes[nom] = dates
      } catch (e) {
        console.error(`Concerts, ${nom} :`, e.message)
        pannes.push(`${nom} : ${String(e.message).slice(0, 80)}`)
        listes[nom] = connus
      }
    }))
    if (pannes.length === Object.keys(sources).length) return 0
    await base.ecrire(COLLECTION, 'concerts', { version: VERSION, listes, pagesForest, suiteBotanique, suiteConcertje, pannes, majLe: maintenant.getTime() })
    return total(listes)
  } catch (e) {
    console.error('Concerts :', e.message)
    return 0
  }
}
const VERSION = 9 // à augmenter quand la forme d'un concert change

// État du dernier passage, salle par salle
export async function bilan(base) {
  const d = await base.lire(COLLECTION, 'concerts')
  if (!d) return { etat: 'vide' }
  return { majLe: new Date(d.majLe).toISOString(), aJour: d.version === VERSION, sources: Object.fromEntries(Object.entries(d.listes).map(([k, l]) => [k, l.length])), pannes: d.pannes, resteALire: (d.suiteConcertje || 0) + (d.suiteBotanique ? 1 : 0) }
}
