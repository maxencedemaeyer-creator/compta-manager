// Concerts ajoutés à la main : grandes dates que les agendas lus chaque jour ne donnent pas
// (autres organisateurs que Live Nation, comme Greenhouse Talent). Les dates passées disparaissent seules.
const c = (artiste, jour, salle, lien, etat = '') => ({ artiste, titre: artiste, jour, salle, etat, lien, genres: [], ventes: [], depuis: '' })

export const FIXES = [
  c('Vianney', '2027-12-01', 'ing', 'https://www.info-lux.com/vianney-ing-arena-bruxelles-2027/pays/belgique/bruxelles/'),
  c('Clouseau', '2027-08-04', 'stade', 'https://www.greenhousetalent.com/', 'complet'),
  c('Clouseau', '2027-08-06', 'stade', 'https://www.greenhousetalent.com/', 'complet'),
  c('Clouseau', '2027-08-07', 'stade', 'https://www.greenhousetalent.com/'),
]
