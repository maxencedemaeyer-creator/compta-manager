import { decalerJour } from '../dates.js'

// =============================================================
//  Des listes brutes des salles à la liste affichée, sans écran :
//  un artiste = une carte (toutes ses dates dans la même salle).
// =============================================================
export const SALLES = { ab: 'Ancienne Belgique', forest: 'Forest National', ing: 'ING Arena', madeleine: 'La Madeleine', botanique: 'Botanique' }
const JOURS_NOUVEAU = 14

const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const memeArtiste = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `)))

export function grouper(listes, aujourdhui) {
  const groupes = []
  // Live Nation d'abord : nom d'artiste seul, style et dates de vente
  const tous = Object.entries(listes || {}).sort(([a], [b]) => b.startsWith('ln-') - a.startsWith('ln-') || a.localeCompare(b)).flatMap(([, l]) => l)
  for (const c of tous) {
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

export const ventesAVenir = (g, maintenant) => g.ventes.filter((v) => v.le > maintenant)

// Artistes ajoutés dans « Mes goûts »
export const estFavori = (g, artistes) => artistes.some((a) => simple(a).length > 2 && memeArtiste(g.nom, simple(a)))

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
