import { COLLECTION_AGENDA } from '../reglages.js'
import { jourDe } from '../dates.js'
import { nettoyer } from './flux.js'

// =============================================================
//  CONCERTS : agendas lus sur les sites des salles, une fois par jour.
//  - Live Nation Belgique : dates ET heures d'ouverture des ventes ;
//  - Ancienne Belgique et Botanique : agenda complet de la salle.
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
  ['stade', 'koning-boudewijnstadion-stade-roi-baudouin-tickets-vdp43227'],
]
// Le stade n'a souvent aucun concert annoncé : page bien reçue mais vide = pas une panne
const stadeVide = (html) => /<h1[^>]*>Stade Roi Baudouin</.test(html) && !html.includes('allTicketStatus')
const AB = 'https://www.abconcerts.be'
const BOTANIQUE = 'https://botanique.be'
const FRAICHEUR_MS = 10 * 3600000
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

// ---------- Botanique (page d'accueil : les prochains concerts mis en avant) ----------
export function lireBotanique(html) {
  return html.split(/(?=<div data-history-node-id=)/).map((bloc) => {
    const lien = /href="(\/fr\/concert\/[^"#]+)"/.exec(bloc)?.[1]
    const champ = (nom) => nettoyer(new RegExp(`node-date__${nom}">([^<]*)`).exec(bloc)?.[1] || '')
    const artiste = nettoyer(/node-type-event__title">[\s\S]*?<h2>([\s\S]*?)<\/h2>/.exec(bloc)?.[1] || '')
    const jour = jourEcrit(champ('day'), champ('month'), champ('year'))
    return lien && artiste && /^\d{4}-\d\d-\d\d$/.test(jour) ? { artiste, titre: artiste, jour, salle: 'botanique', ventes: [], genres: [], etat: '', lien: BOTANIQUE + lien } : null
  }).filter(Boolean)
}

async function telecharger(url) {
  const rep = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RevueDePresse/1.0)' }, signal: AbortSignal.timeout(12000) })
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
    const avant = await base.lire(COLLECTION_AGENDA, 'concerts')
    const total = (listes) => Object.values(listes).flat().length
    if (avant?.version === VERSION && maintenant - avant.majLe < FRAICHEUR_MS) return total(avant.listes)
    const aujourdhui = jourDe(maintenant)
    const sources = {
      ...Object.fromEntries(PAGES_LN.map(([salle, page]) => [`ln-${salle}`, async () => {
        const html = await lire(`${LN}/fr/${page}`)
        const lus = lireLiveNation(html, salle)
        if (!lus.length && salle === 'stade' && stadeVide(html)) return null
        return lus
      }])),
      ab: () => toutAB(lire),
      botanique: async () => lireBotanique(await lire(`${BOTANIQUE}/fr`)),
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
        // Premier remplissage : rien n'est « nouveau »
        const dates = lus.map((c) => ({ ...c, depuis: depuis.get(cle(c)) ?? (avant?.listes?.[nom] ? aujourdhui : '') }))
        // La page du Botanique ne montre qu'une partie de l'agenda : on garde aussi les concerts déjà vus
        const cles = new Set(dates.map(cle))
        listes[nom] = nom === 'botanique' ? [...dates, ...connus.filter((c) => !cles.has(cle(c)))] : dates
      } catch (e) {
        console.error(`Presse, concerts ${nom} :`, e.message)
        pannes.push(nom)
        listes[nom] = connus
      }
    }))
    if (pannes.length === Object.keys(sources).length) return 0
    await base.ecrire(COLLECTION_AGENDA, 'concerts', { version: VERSION, listes, pannes, majLe: maintenant.getTime() })
    return total(listes)
  } catch (e) {
    console.error('Presse, concerts :', e.message)
    return 0
  }
}
const VERSION = 3 // à augmenter quand la forme d'un concert change
