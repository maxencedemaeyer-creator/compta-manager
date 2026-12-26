// =============================================================
//  CALENDRIER : événements à ne pas manquer (dates vérifiées le 26/12/2026).
//  C'est ICI qu'on ajoute un événement :
//  [type, début, fin ou heure ou '', titre, détail, options]
//    type    : velo, cyclocross, foot, trail, darts, boxe, tennis, nba, nfl, padel, f1, cinema, autre
//    options : avec = favoris annoncés au départ ; favori = mis en avant ;
//              grand = annoncé à l'avance dans « Bientôt »
//  Les matchs de l'Union n'y sont pas : le serveur les met à jour (serveur/matchs.js).
//  À compléter chaque année en décembre, quand les calendriers sortent.
// =============================================================
const WOUT = 'Wout'
const MATHIEU = 'Mathieu'
const REMCO = 'Remco'
const grand = true
const favori = true
const CDM = 'Coupe du monde'

const LISTE = [
  // Cyclo-cross 2026-2027
  ['cyclocross', '2026-12-26', '', 'Cyclo-cross de Gavere', CDM, { avec: [WOUT, MATHIEU] }],
  ['cyclocross', '2026-12-27', '', 'Cyclo-cross de Namur', CDM, { avec: [WOUT] }],
  ['cyclocross', '2026-12-29', '', 'Cyclo-cross de Besançon', CDM],
  ['cyclocross', '2026-12-30', '', 'Cyclo-cross de Diegem', 'Superprestige', { avec: [WOUT] }],
  ['cyclocross', '2027-01-01', '', 'Cyclo-cross de Baal', 'Trophée X²O', { avec: [WOUT] }],
  ['cyclocross', '2027-01-02', '', 'Cyclo-cross de Gullegem', 'Superprestige'],
  ['cyclocross', '2027-01-03', '', 'Cyclo-cross de Zonhoven', CDM, { avec: [WOUT, MATHIEU] }],
  ['cyclocross', '2027-01-10', '', 'Championnat de Belgique de cyclo-cross', 'Bilzen', { avec: [WOUT], grand }],
  ['cyclocross', '2027-01-17', '', 'Cyclo-cross de Benidorm', CDM],
  ['cyclocross', '2027-01-23', '', 'Cyclo-cross de Hamme', CDM, { avec: [WOUT, MATHIEU] }],
  ['cyclocross', '2027-01-24', '', 'Cyclo-cross de Hoogerheide', CDM, { avec: [MATHIEU] }],
  ['cyclocross', '2027-01-29', '2027-01-31', 'Mondiaux de cyclo-cross', 'Ostende, course élite hommes le dimanche 31', { avec: [WOUT, MATHIEU], grand }],
  ['cyclocross', '2027-02-07', '', 'Cyclo-cross de Lille (Belgique)', 'Trophée X²O'],
  ['cyclocross', '2027-02-14', '', 'Cyclo-cross de Bruxelles', 'Trophée X²O'],
  ['cyclocross', '2027-02-21', '', 'Cyclo-cross d’Oostmalle', 'Fin de saison'],

  // World Tour 2027
  ['velo', '2027-01-19', '2027-01-24', 'Tour Down Under', 'Australie'],
  ['velo', '2027-01-31', '', 'Cadel Evans Great Ocean Road Race', 'Australie'],
  ['velo', '2027-02-15', '2027-02-21', 'UAE Tour', 'Émirats arabes unis'],
  ['velo', '2027-02-27', '', 'Circuit Het Nieuwsblad', 'Belgique', { avec: [REMCO], grand }],
  ['velo', '2027-03-06', '', 'Strade Bianche', 'Italie', { grand }],
  ['velo', '2027-03-07', '2027-03-14', 'Paris-Nice', 'France'],
  ['velo', '2027-03-08', '2027-03-14', 'Tirreno-Adriatico', 'Italie'],
  ['velo', '2027-03-20', '', 'Milan-Sanremo', 'Monument, Italie', { avec: [REMCO], grand }],
  ['velo', '2027-03-22', '2027-03-28', 'Tour de Catalogne', 'Espagne'],
  ['velo', '2027-03-24', '', 'Bruges-La Panne', 'Belgique'],
  ['velo', '2027-03-26', '', 'E3 Saxo Classic', 'Belgique'],
  ['velo', '2027-03-28', '', 'Gand-Wevelgem', 'Belgique', { grand }],
  ['velo', '2027-03-31', '', 'À travers la Flandre', 'Belgique'],
  ['velo', '2027-04-04', '', 'Tour des Flandres', 'Monument, Belgique', { avec: [REMCO], grand }],
  ['velo', '2027-04-05', '2027-04-10', 'Tour du Pays basque', 'Espagne'],
  ['velo', '2027-04-11', '', 'Paris-Roubaix', 'Monument, France, date à confirmer', { grand }],
  ['velo', '2027-04-18', '', 'Amstel Gold Race', 'Pays-Bas', { avec: [REMCO], grand }],
  ['velo', '2027-04-21', '', 'Flèche wallonne', 'Belgique', { grand }],
  ['velo', '2027-04-25', '', 'Liège-Bastogne-Liège', 'Monument, Belgique', { avec: [REMCO], grand }],
  ['velo', '2027-04-27', '2027-05-02', 'Tour de Romandie', 'Suisse'],
  ['velo', '2027-05-01', '', 'Eschborn-Francfort', 'Allemagne'],
  ['velo', '2027-05-08', '2027-05-30', 'Tour d’Italie', 'Grand Tour', { grand }],
  ['velo', '2027-06-06', '2027-06-13', 'Tour Auvergne-Rhône-Alpes', 'France, l’ancien Dauphiné'],
  ['velo', '2027-06-13', '', 'Copenhagen Sprint', 'Danemark'],
  ['velo', '2027-06-16', '2027-06-20', 'Tour de Suisse', 'Suisse'],
  ['velo', '2027-07-02', '2027-07-25', 'Tour de France', 'Grand Tour', { avec: [REMCO], grand }],
  ['velo', '2027-07-31', '', 'Classique de Saint-Sébastien', 'Espagne'],
  ['velo', '2027-08-02', '2027-08-08', 'Tour de Pologne', 'Pologne'],
  ['velo', '2027-08-15', '', 'Cyclassics de Hambourg', 'Allemagne'],
  ['velo', '2027-08-18', '2027-08-22', 'Renewi Tour', 'Belgique et Pays-Bas'],
  ['velo', '2027-08-22', '', 'Bretagne Classic', 'France'],
  ['velo', '2027-08-24', '2027-09-05', 'Mondiaux de cyclisme', 'Haute-Savoie', { avec: [REMCO], grand }],
  ['velo', '2027-09-04', '2027-09-24', 'Tour d’Espagne', 'Grand Tour', { grand }],
  ['velo', '2027-09-10', '', 'Grand Prix de Québec', 'Canada'],
  ['velo', '2027-09-12', '', 'Grand Prix de Montréal', 'Canada'],
  ['velo', '2027-09-28', '2027-10-03', 'Championnats d’Europe sur route', 'Silkeborg et Herning, Danemark', { grand }],
  ['velo', '2027-10-09', '', 'Tour de Lombardie', 'Monument, Italie', { avec: [REMCO], grand }],
  ['velo', '2027-10-12', '2027-10-17', 'Tour du Guangxi', 'Chine'],

  // Football
  ['foot', '2027-03-25', '20:45', 'Belgique - Allemagne', 'Diables rouges, Ligue des nations, quart aller, Bruxelles', { favori, grand }],
  ['foot', '2027-03-28', '20:45', 'Allemagne - Belgique', 'Diables rouges, Ligue des nations, quart retour, Dortmund', { favori, grand }],
  ['foot', '2027-05-26', '', 'Finale de la Ligue Europa', 'Francfort', { grand }],
  ['foot', '2027-06-02', '', 'Finale de la Ligue Conférence', 'Istanbul'],
  ['foot', '2027-06-05', '', 'Finale de la Ligue des champions', 'Madrid', { grand }],
  ['foot', '2027-06-09', '2027-06-13', 'Phase finale de la Ligue des nations', 'Avec la Belgique si elle élimine l’Allemagne', { grand }],
  ['foot', '2027-06-19', '2027-07-17', 'Coupe d’Afrique des nations', 'Kenya, Tanzanie et Ouganda', { grand }],
  ['foot', '2027-06-24', '2027-07-25', 'Coupe du monde féminine', 'Brésil', { grand }],
  ['foot', '2027-12-23', '2028-01-21', 'Coupe d’Asie', 'Arabie saoudite'],

  // Trail
  ['trail', '2027-06-06', '', 'Zegama-Aizkorri', 'Espagne', { grand }],
  ['trail', '2027-06-23', '2027-06-27', 'Lavaredo Ultra Trail', 'UTMB World Series, Italie', { grand }],
  ['trail', '2027-06-26', '2027-06-27', 'Western States 100', 'Californie', { grand }],
  ['trail', '2027-07-09', '', 'Hardrock 100', 'Colorado', { grand }],
  ['trail', '2027-08-07', '', 'Sierre-Zinal', 'Suisse', { grand }],
  ['trail', '2027-08-21', '', 'Leadville 100', 'Colorado'],
  ['trail', '2027-08-22', '2027-08-28', 'Semaine de l’UTMB', 'Chamonix, départ de l’UTMB le mercredi 25', { grand }],

  // Fléchettes : les plus grands tournois de la PDC
  ['darts', '2026-12-11', '2027-01-03', 'Championnat du monde de fléchettes', 'Londres'],
  ['darts', '2027-01-01', '', 'Mondial de fléchettes : quarts de finale', 'Londres'],
  ['darts', '2027-01-02', '', 'Mondial de fléchettes : demi-finales', 'Londres'],
  ['darts', '2027-01-03', '', 'Mondial de fléchettes : finale', 'Londres, en soirée', { grand }],
  ['darts', '2027-01-27', '2027-01-31', 'World Masters', 'Milton Keynes', { grand }],
  ['darts', '2027-02-04', '', 'Premier League : première soirée', 'Glasgow'],
  ['darts', '2027-03-05', '2027-03-07', 'UK Open', 'Minehead'],
  ['darts', '2027-03-25', '', 'Premier League : soirée belge', 'AFAS Dome, Anvers', { grand }],
  ['darts', '2027-05-27', '', 'Premier League : finale', 'Londres', { grand }],
  ['darts', '2027-06-10', '2027-06-13', 'Coupe du monde par équipes', 'Francfort', { grand }],
  ['darts', '2027-07-17', '2027-07-25', 'World Matchplay', 'Blackpool', { grand }],
  ['darts', '2027-09-27', '2027-10-03', 'World Grand Prix', 'Leicester', { grand }],
  ['darts', '2027-11-06', '2027-11-14', 'Grand Slam', 'Wolverhampton', { grand }],

  // Boxe : seulement les combats de stars officiellement datés
  ['boxe', '2027-01-30', '', 'Daniel Dubois - Joseph Parker', 'Titre mondial poids lourds WBO, Manchester', { grand }],
  ['boxe', '2027-03-09', '', 'Naoya Inoue - Bruce Carrington', 'Titre mondial WBC, Tokyo Dome', { grand }],

  // Tennis : Grands Chelems
  ['tennis', '2027-01-17', '2027-01-31', 'Open d’Australie', 'Melbourne, sans Sinner (blessé)', { avec: ['Alcaraz'], grand }],
  ['tennis', '2027-01-31', '', 'Open d’Australie : finale messieurs', 'Melbourne'],
  ['tennis', '2027-05-23', '2027-06-06', 'Roland-Garros', 'Paris', { favori, grand }],
  ['tennis', '2027-06-06', '', 'Roland-Garros : finale messieurs', 'Paris'],
  ['tennis', '2027-06-28', '2027-07-11', 'Wimbledon', 'Londres', { favori, grand }],
  ['tennis', '2027-07-11', '', 'Wimbledon : finale messieurs', 'Londres'],
  ['tennis', '2027-08-30', '2027-09-12', 'US Open', 'New York', { favori, grand }],
  ['tennis', '2027-09-12', '', 'US Open : finale messieurs', 'New York'],

  // NFL et NBA : playoffs et finales
  ['nfl', '2027-01-16', '2027-01-18', 'Playoffs NFL : premier tour', 'Wild card', { grand }],
  ['nfl', '2027-01-23', '2027-01-24', 'Playoffs NFL : quarts de finale', 'Divisional round'],
  ['nfl', '2027-01-31', '21:05', 'Playoffs NFL : finale NFC', 'Le vainqueur va au Super Bowl'],
  ['nfl', '2027-02-01', '00:40', 'Playoffs NFL : finale AFC', 'Dans la nuit de dimanche à lundi'],
  ['nfl', '2027-02-14', '', 'Super Bowl', 'Los Angeles, dans la nuit de dimanche à lundi', { grand }],
  ['nba', '2027-04-13', '2027-04-16', 'Barrages NBA', 'Play-in'],
  ['nba', '2027-04-17', '', 'Début des playoffs NBA', 'Jusqu’à fin mai', { grand }],
  ['nba', '2027-06-03', '', 'Début de la finale NBA', 'Date à confirmer', { grand }],

  // Padel : les plus gros tournois de Premier Padel, et Bruxelles
  ['padel', '2027-04-05', '2027-04-10', 'Major du Qatar', 'Premier Padel, Doha', { grand }],
  ['padel', '2027-04-18', '2027-04-25', 'Premier Padel de Bruxelles', 'Gare Maritime, Tour et Taxis', { grand }],
  ['padel', '2027-05-31', '2027-06-06', 'Major d’Italie', 'Premier Padel, Rome', { grand }],
  ['padel', '2027-09-06', '2027-09-12', 'Major de Paris', 'Premier Padel, Roland-Garros', { grand }],
  ['padel', '2027-11-22', '2027-11-28', 'Major du Mexique', 'Premier Padel', { grand }],
  ['padel', '2027-12-06', '2027-12-12', 'Finales de Premier Padel', 'Barcelone', { grand }],

  // Cinéma : très grosses productions (dates belges ou françaises quand elles sont connues)
  ['cinema', '2027-02-03', '', 'L’Âge de glace 6', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-03-19', '', 'Sonic 4', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-03-26', '', 'Godzilla x Kong : Supernova', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-04-28', '', 'The Legend of Zelda', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-05-21', '', 'Dragons 2', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-05-26', '', 'Star Wars : Starfighter', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-06-23', '', 'Spider-Man : Beyond the Spider-Verse', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-06-30', '', 'Shrek 5', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-07-09', '', 'Man of Tomorrow (Superman)', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-07-23', '', 'Minecraft 2', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-11-24', '', 'La Reine des neiges 3', 'Date américaine, date belge à confirmer', { grand }],
  ['cinema', '2027-12-15', '', 'Avengers : Secret Wars', 'Sortie au cinéma', { grand }],
  ['cinema', '2027-12-17', '', 'Le Seigneur des anneaux : The Hunt for Gollum', 'Date américaine, date belge à confirmer', { grand }],

  // Formule 1 : le jour de la course (24 Grands Prix)
  ['f1', '2027-03-14', '', 'Grand Prix de Bahreïn', 'Sakhir', { grand }],
  ['f1', '2027-03-21', '', 'Grand Prix d’Arabie saoudite', 'Djeddah'],
  ['f1', '2027-04-04', '', 'Grand Prix d’Australie', 'Melbourne, tôt le matin'],
  ['f1', '2027-04-11', '', 'Grand Prix du Japon', 'Suzuka, tôt le matin'],
  ['f1', '2027-04-18', '', 'Grand Prix de Chine', 'Shanghai, le matin'],
  ['f1', '2027-05-02', '', 'Grand Prix de Miami', 'Miami'],
  ['f1', '2027-05-23', '', 'Grand Prix du Canada', 'Montréal'],
  ['f1', '2027-06-06', '', 'Grand Prix de Monaco', 'Monaco', { grand }],
  ['f1', '2027-06-20', '', 'Grand Prix du Portugal', 'Portimão'],
  ['f1', '2027-07-04', '', 'Grand Prix de Grande-Bretagne', 'Silverstone'],
  ['f1', '2027-07-11', '', 'Grand Prix d’Autriche', 'Spielberg'],
  ['f1', '2027-07-25', '', 'Grand Prix de Belgique', 'Spa-Francorchamps', { grand }],
  ['f1', '2027-08-01', '', 'Grand Prix de Hongrie', 'Budapest'],
  ['f1', '2027-09-05', '', 'Grand Prix d’Italie', 'Monza'],
  ['f1', '2027-09-12', '', 'Grand Prix d’Espagne', 'Madrid'],
  ['f1', '2027-09-26', '', 'Grand Prix d’Azerbaïdjan', 'Bakou'],
  ['f1', '2027-10-03', '', 'Grand Prix de Turquie', 'Istanbul'],
  ['f1', '2027-10-10', '', 'Grand Prix de Singapour', 'Singapour'],
  ['f1', '2027-10-24', '', 'Grand Prix des États-Unis', 'Austin'],
  ['f1', '2027-10-31', '', 'Grand Prix du Mexique', 'Mexico'],
  ['f1', '2027-11-07', '', 'Grand Prix de São Paulo', 'Interlagos'],
  ['f1', '2027-11-21', '', 'Grand Prix de Las Vegas', 'Dans la nuit de samedi à dimanche'],
  ['f1', '2027-12-05', '', 'Grand Prix du Qatar', 'Losail'],
  ['f1', '2027-12-12', '', 'Grand Prix d’Abou Dabi', 'Dernière course de la saison'],

  // Autres incontournables
  ['autre', '2027-02-01', '2027-02-14', 'Mondiaux de ski alpin', 'Crans-Montana, Suisse', { grand }],
  ['autre', '2027-08-27', '2027-09-12', 'Coupe du monde de basket', 'Qatar'],
  ['autre', '2027-09-10', '2027-09-19', 'Mondiaux d’athlétisme', 'Pékin', { grand }],
  ['autre', '2027-10-01', '2027-11-13', 'Coupe du monde de rugby', 'Australie', { grand }],
  ['autre', '2028-07-14', '2028-07-30', 'Jeux olympiques', 'Los Angeles', { grand }],
]

export const EVENEMENTS = LISTE.map(([type, debut, x, titre, detail, options = {}]) => {
  const heure = x.includes(':') ? x : ''
  return { type, debut, fin: !heure && x ? x : debut, heure, titre, detail, avec: [], ...options, favori: !!(options.favori || options.avec) }
})
