import { COLLECTION_AGENDA, FUSEAU } from '../reglages.js'

// =============================================================
//  Matchs de l'Union Saint-Gilloise : lus sur la page Wikipédia de la
//  saison (dates, heures, stades, scores), gardés dans Firestore.
//  Page illisible ou en panne : on garde les matchs déjà connus.
// =============================================================
const MOIS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const COMPETITIONS = [[/pro league/i, 'Pro League'], [/belgian cup/i, 'Coupe de Belgique'], [/super cup/i, 'Supercoupe'], [/champions league/i, 'Ligue des champions'], [/europa league/i, 'Ligue Europa'], [/conference league/i, 'Ligue Conférence']]
const NOMS = {
  'Union Saint-Gilloise': 'Union SG', 'Club Brugge': 'Club Bruges', 'Cercle Brugge': 'Cercle Bruges', 'Standard Liege': 'Standard', 'Standard Liège': 'Standard',
  Mechelen: 'Malines', Gent: 'La Gantoise', Kortrijk: 'Courtrai', 'Sint-Truiden': 'Saint-Trond', STVV: 'Saint-Trond', 'Lommel SK': 'Lommel', 'Sporting Charleroi': 'Charleroi', 'RAAL La Louviere': 'La Louvière', 'RAAL La Louvière': 'La Louvière',
  'SK Beveren': 'Beveren', 'OH Leuven': 'OHL', 'Oud-Heverlee Leuven': 'OHL', 'Zulte Waregem': 'Zulte-Waregem',
}

export function pageSaison(jour) {
  const annee = Number(jour.slice(0, 4)) - (Number(jour.slice(5, 7)) < 7 ? 1 : 0)
  return `${annee}–${String(annee + 1).slice(2)}_Royale_Union_Saint-Gilloise_season`
}

const propre = (t = '') =>
  t.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{[^{}]*\}\}|<[^>]+>|'{2,}/g, '').replace(/\s+/g, ' ').trim()

export function lireMatchs(texte) {
  const matchs = []
  let competition = null
  for (const bloc of texte.split(/(?=^={2,4}[^=\n]+={2,4}\s*$)|(?=\{\{Football ?box)/im)) {
    const titre = /^(={2,4})([^=\n]+)\1/.exec(bloc)
    if (titre && titre[1].length <= 3) competition = COMPETITIONS.find(([re]) => re.test(titre[2]))?.[1] || null
    if (!competition || !/^\{\{Football ?box/i.test(bloc)) continue
    const champ = (nom) => propre(new RegExp(`^\\s*\\|\\s*${nom}\\s*=[ \\t]*(.*)$`, 'im').exec(bloc)?.[1])
    const date = /(\d{1,2}) ([a-z]+) (\d{4})/i.exec(champ('date'))
    const mois = date ? MOIS.indexOf(date[2].toLowerCase()) + 1 : 0
    const [domicile, visiteur] = [champ('team1'), champ('team2')].map((n) => NOMS[n] || n)
    if (!mois || !domicile || !visiteur) continue
    const debut = `${date[3]}-${String(mois).padStart(2, '0')}-${date[1].padStart(2, '0')}`
    matchs.push({
      type: 'foot', debut, fin: debut, favori: true, avec: [],
      heure: /\b\d{1,2}:\d{2}\b/.exec(champ('time'))?.[0].padStart(5, '0') || '',
      titre: `${domicile} - ${visiteur}`,
      detail: [competition, champ('stadium')].filter(Boolean).join(', '),
      score: /\d+\s*[–-]\s*\d+/.exec(champ('score'))?.[0].replace(/\s*[–-]\s*/, '-') || '',
    })
  }
  return matchs
}

async function telecharger(page) {
  const rep = await fetch(`https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(page)}&action=raw`, { headers: { 'User-Agent': 'RevueDePresse/1.0' }, signal: AbortSignal.timeout(9000) })
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
  return rep.text()
}

export async function majMatchs(base, maintenant = new Date(), lire = telecharger) {
  try {
    const jour = new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU }).format(maintenant)
    const matchs = lireMatchs(await lire(pageSaison(jour)))
    if (!matchs.length) throw new Error('aucun match lu')
    await base.ecrire(COLLECTION_AGENDA, 'matchs', { matchs, majLe: maintenant.getTime() })
    return matchs.length
  } catch (e) {
    console.error('Presse, matchs :', e.message)
    return 0
  }
}
