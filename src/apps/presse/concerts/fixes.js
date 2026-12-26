// Concerts ajoutés à la main : grandes dates que les agendas lus chaque jour ne donnent pas
// (autres organisateurs que Live Nation, comme Greenhouse Talent). Les dates passées disparaissent seules.
const c = (artiste, jour, salle, lien, etat = '') => ({ artiste, titre: artiste, jour, salle, etat, lien, genres: [], ventes: [], depuis: '' })

export const FIXES = [
  c('Feu! Chatterton', '2027-02-14', 'forest', 'https://www.forest-national.be/calendrier'),
  c('Ibrahim Maalouf', '2027-04-03', 'forest', 'https://www.forest-national.be/evenement/ibrahim-maalouf-638acbaf'),
  c('Clouseau', '2027-08-04', 'stade', 'https://www.greenhousetalent.com/', 'complet'),
  c('Clouseau', '2027-08-06', 'stade', 'https://www.greenhousetalent.com/', 'complet'),
  c('Clouseau', '2027-08-07', 'stade', 'https://www.greenhousetalent.com/'),
]
