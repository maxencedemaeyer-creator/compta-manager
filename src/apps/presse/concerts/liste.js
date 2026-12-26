import { decalerJour } from '../dates.js'
import { A_DECOUVRIR, ATYPIQUE, CHERS, COUPS_DE_COEUR, PAS_CONCERTS, SHOW, STYLES_REFUSES, TITRES_REFUSES } from './profil.js'

// =============================================================
//  Des listes brutes des salles à la liste affichée, sans écran :
//  un artiste = une carte (toutes ses dates dans la même salle).
// =============================================================
export const SALLES = { ab: 'Ancienne Belgique', forest: 'Forest National', ing: 'ING Arena', madeleine: 'La Madeleine', botanique: 'Botanique', cirque: 'Cirque Royal', stade: 'Stade Roi Baudouin', ailleurs: 'Ailleurs en Belgique' }
export const lieuDe = (g) => g.lieu || SALLES[g.salle]
const PRIX_CHER = 80
const JOURS_NOUVEAU = 14
const UNE_SOIREE = ['forest', 'ing'] // un seul concert par soir : même jour = même concert, quel que soit le nom

export const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
// Même salle, même soir : le même concert s'écrit souvent autrement d'un site à l'autre (« & » ou « and », nom de
// tournée en plus, lettre fantaisie). Tous les mots du nom le plus court sont dans l'autre = même concert.
const mots = (t) => simple(t.replace(/и/gi, 'n')).split(' ').filter((m) => m && !['the', 'and', 'et', 'en', 'a'].includes(m))
export function memeArtiste(a, b) {
  if (simple(a) === simple(b)) return true
  const [court, long] = [mots(a), mots(b)].sort((x, y) => x.length - y.length)
  return court.join('').length >= 4 && court.every((m) => long.includes(m))
}

export function grouper(listes, aujourdhui) {
  const groupes = []
  // Live Nation d'abord (nom d'artiste seul, style, dates de vente), puis les salles, puis les agendas généraux
  const rang = (source) => (source.startsWith('ln-') ? 0 : source === 'concertje' ? 2 : source.startsWith('infolux-') ? 3 : 1)
  const tous = Object.entries(listes || {}).sort(([a], [b]) => rang(a) - rang(b) || a.localeCompare(b)).flatMap(([, l]) => l)
  for (const c of tous) {
    if (c.jour < aujourdhui || c.etat === 'annule') continue
    const nom = simple(c.artiste)
    const memeSoir = (x) => x.dates.some((d) => d.jour === c.jour)
    const ici = groupes.filter((x) => x.salle === c.salle && x.lieu === c.lieu)
    const g = ici.find((x) => memeSoir(x) && (memeArtiste(x.artiste, c.artiste) || (c.appoint && UNE_SOIREE.includes(c.salle)))) || ici.find((x) => x.nom === nom)
    // Date sans prix alors que la salle annonce l'artiste un autre jour : ancienne date d'un concert reporté
    // (plus de 30 jours après : deux soirs de suite restent deux dates)
    if (c.sansBillet && !(g && memeSoir(g)) && ici.some((x) => x.officiel && memeArtiste(x.artiste, c.artiste) && x.dates.every((d) => d.jour > decalerJour(c.jour, 30)))) continue
    if (!g) {
      groupes.push({ cle: `${c.salle}-${c.lieu ? `${simple(c.lieu).replace(/ /g, '-')}-` : ''}${nom.replace(/ /g, '-')}`.slice(0, 120), nom, artiste: c.artiste, titre: c.titre, salle: c.salle, lieu: c.lieu, officiel: !c.appoint, prix: c.prix || 0, genres: c.genres, ventes: [...c.ventes], depuis: c.depuis || '', dates: [{ jour: c.jour, etat: c.etat, lien: c.lien }] })
      continue
    }
    g.prix ||= c.prix || 0
    const date = g.dates.find((d) => d.jour === c.jour)
    if (!date) g.dates.push({ jour: c.jour, etat: c.etat, lien: c.lien })
    else if (c.etat && !(c.appoint && date.etat)) date.etat = c.etat // le site de la salle a le dernier mot
    g.ventes.push(...c.ventes)
  }
  // Concert annulé par la salle mais encore listé ailleurs
  const annules = tous.filter((c) => c.etat === 'annule')
  return groupes
    .map((g) => ({
      ...g,
      dates: g.dates.filter((d) => !annules.some((a) => a.salle === g.salle && a.jour === d.jour && memeArtiste(a.artiste, g.artiste))).sort((a, b) => a.jour.localeCompare(b.jour)),
      ventes: [...new Map(g.ventes.map((v) => [`${v.nom}${v.le}`, v])).values()].sort((a, b) => a.le - b.le),
      nouveau: !!g.depuis && g.depuis > decalerJour(aujourdhui, -JOURS_NOUVEAU),
    }))
    .filter((g) => g.dates.length)
    .sort((a, b) => a.dates[0].jour.localeCompare(b.dates[0].jour) || a.artiste.localeCompare(b.artiste))
}

// Choix du lecteur : '' | 'oui' | 'non' | 'indispo'. « Pas dispo » vaut pour les dates connues ce jour-là :
// si la salle ajoute une date, le concert revient dans la liste à trier.
export const choixIndispo = (g) => `indispo:${g.dates.map((d) => d.jour).join(',')}`
export function choixDe(g, choix) {
  const v = choix[g.cle] || ''
  if (!v.startsWith('indispo:')) return v
  const jours = v.slice(8).split(',')
  return g.dates.every((d) => jours.includes(d.jour)) ? 'indispo' : ''
}

export const ventesAVenir = (g, maintenant) => g.ventes.filter((v) => v.le > maintenant)

// Nom exact d'un des artistes de l'affiche (« X + Y » : X ou Y). Pas de ressemblance : Helena n'est pas Helena Casella.
const sansThe = (t) => simple(t).replace(/^the /, '').replace(/ and /g, ' ')
const affiche = (g) => new Set([g.artiste, ...g.artiste.split(/\s\+\s|:\s|,\s|\s(?:ft|feat)\.?\s/i)].map(sansThe).filter(Boolean))
const contient = (noms, liste) => liste.find((a) => noms.has(sansThe(a)))

export const estFavori = (g, artistes) => !!contient(affiche(g), artistes)

// Ce que l'écran dit d'un concert. rang : 0 coup de cœur, 1 favori, 2 à découvrir, 3 le reste.
export function avis(g, favoris, refuses) {
  const noms = affiche(g)
  const favori = estFavori(g, favoris)
  const decouverte = contient(noms, Object.keys(A_DECOUVRIR))
  return {
    refuse: !!contient(noms, [...refuses, ...PAS_CONCERTS]) || TITRES_REFUSES.test(`${g.artiste} ${g.titre}`) || (g.genres.length > 0 && g.genres.every((s) => STYLES_REFUSES.includes(s))),
    favori,
    rang: favori ? (contient(noms, COUPS_DE_COEUR) ? 0 : 1) : decouverte ? 2 : 3,
    pourquoi: decouverte ? A_DECOUVRIR[decouverte] : '',
    mentions: [contient(noms, SHOW) && 'Show', contient(noms, ATYPIQUE) && 'Atypique', (g.prix ? g.prix > PRIX_CHER : contient(noms, CHERS)) && '€€€'].filter(Boolean),
  }
}

// Concerts choisis → événements du calendrier (le concert, et l'ouverture de ses ventes)
export function enEvenements(groupes, choix, jourEtHeure) {
  return groupes.filter((g) => choix[g.cle] === 'oui').flatMap((g) => {
    const commun = { type: 'concert', avec: [], favori: true, grand: true }
    return [
      ...g.dates.map((d) => ({ ...commun, debut: d.jour, fin: d.jour, heure: '', titre: g.artiste, detail: lieuDe(g) })),
      ...g.ventes.map((v) => ({ v, ...jourEtHeure(v.le) })).map(({ v, jour, heure }) => ({ ...commun, debut: jour, fin: jour, heure, titre: `Billets : ${g.artiste}`, detail: `${v.nom}, ${lieuDe(g)}` })),
    ]
  })
}
