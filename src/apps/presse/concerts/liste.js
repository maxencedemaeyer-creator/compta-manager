import { decalerJour } from '../dates.js'
import { A_DECOUVRIR, ATYPIQUE, CHERS, COUPS_DE_COEUR, PAS_CONCERTS, SHOW, STYLES_REFUSES, TITRES_REFUSES } from './profil.js'

// =============================================================
//  Des listes brutes des salles à la liste affichée, sans écran :
//  un artiste = une carte (toutes ses dates dans la même salle).
// =============================================================
export const SALLES = { ab: 'Ancienne Belgique', forest: 'Forest National', ing: 'ING Arena', madeleine: 'La Madeleine', botanique: 'Botanique', cirque: 'Cirque Royal', stade: 'Stade Roi Baudouin' }
const JOURS_NOUVEAU = 14
const UNE_SOIREE = ['forest', 'ing'] // un seul concert par soir : même jour = même concert, quel que soit le nom

const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const memeArtiste = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `)))

export function grouper(listes, aujourdhui) {
  const groupes = []
  // Live Nation d'abord : nom d'artiste seul, style et dates de vente
  const tous = Object.entries(listes || {}).sort(([a], [b]) => b.startsWith('ln-') - a.startsWith('ln-') || a.localeCompare(b)).flatMap(([, l]) => l)
  const soirs = new Set(tous.filter((c) => !c.appoint && UNE_SOIREE.includes(c.salle)).map((c) => `${c.salle}|${c.jour}`))
  for (const c of tous) {
    // Info-Lux ne fait que compléter : la salle et Live Nation passent avant
    if (c.appoint && soirs.has(`${c.salle}|${c.jour}`)) continue
    if (c.jour < aujourdhui || c.etat === 'annule') continue
    const nom = simple(c.artiste)
    const g = groupes.find((x) => x.salle === c.salle && (x.nom === nom || (x.dates.some((d) => d.jour === c.jour) && memeArtiste(x.nom, nom))))
    if (!g) {
      groupes.push({ cle: `${c.salle}-${nom.replace(/ /g, '-')}`.slice(0, 120), nom, artiste: c.artiste, titre: c.titre, salle: c.salle, genres: c.genres, ventes: [...c.ventes], depuis: c.depuis || '', dates: [{ jour: c.jour, etat: c.etat, lien: c.lien }] })
      continue
    }
    const date = g.dates.find((d) => d.jour === c.jour)
    if (!date) g.dates.push({ jour: c.jour, etat: c.etat, lien: c.lien })
    else if (c.etat) date.etat = c.etat // le site de la salle a le dernier mot
    g.ventes.push(...c.ventes)
  }
  // Concert annulé par la salle mais encore listé ailleurs
  const annules = tous.filter((c) => c.etat === 'annule')
  return groupes
    .map((g) => ({
      ...g,
      dates: g.dates.filter((d) => !annules.some((a) => a.salle === g.salle && a.jour === d.jour && memeArtiste(simple(a.artiste), g.nom))).sort((a, b) => a.jour.localeCompare(b.jour)),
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
    mentions: [contient(noms, SHOW) && 'Show', contient(noms, ATYPIQUE) && 'Atypique', contient(noms, CHERS) && '€€€'].filter(Boolean),
  }
}

// Concerts choisis → événements du calendrier (le concert, et l'ouverture de ses ventes)
export function enEvenements(groupes, choix, jourEtHeure) {
  return groupes.filter((g) => choix[g.cle] === 'oui').flatMap((g) => {
    const commun = { type: 'concert', avec: [], favori: true, grand: true }
    return [
      ...g.dates.map((d) => ({ ...commun, debut: d.jour, fin: d.jour, heure: '', titre: g.artiste, detail: SALLES[g.salle] })),
      ...g.ventes.map((v) => ({ v, ...jourEtHeure(v.le) })).map(({ v, jour, heure }) => ({ ...commun, debut: jour, fin: jour, heure, titre: `Billets : ${g.artiste}`, detail: `${v.nom}, ${SALLES[g.salle]}` })),
    ]
  })
}
