// =============================================================
//  REVUE DE PRESSE : réglages (sources, rubriques, sujets suivis).
//  C'est ICI qu'on ajoute un média, un sportif ou un centre d'intérêt.
//  Fichier lu par le site ET par la fonction serveur (api/presse.js) :
//  pas d'import React ni Firebase ici.
// =============================================================

export const FUSEAU = 'Europe/Brussels'

// Rubriques, dans l'ordre d'affichage. max = nombre d'infos retenues dans le condensé.
export const RUBRIQUES = [
  { id: 'belgique', nom: 'Belgique', max: 6, consigne: 'ce qui touche beaucoup de Belges ou marque le pays : grande décision, grève, alerte météo, panne ou piratage important, drame majeur, économie du quotidien ; écarte incendie ou accident sans victime, fait divers local, bilan météo, vie de quartier' },
  { id: 'monde', nom: 'Monde', max: 5, consigne: 'les événements majeurs dont le monde entier parle : catastrophe, attentat, drame marquant, mort d’une personnalité mondiale, grande décision ; écarte météo d’ailleurs, faits divers étrangers mineurs et curiosités' },
  { id: 'sciences', nom: 'Sciences & tech', court: 'Sciences', max: 5, consigne: 'SEULEMENT les vraies découvertes (nouvelles, vérifiées, qui changent ce qu’on sait ou la vie des gens) (espace, santé, nature, archéologie, physique) et grandes nouveautés tech (intelligence artificielle, smartphones, applis, réseaux sociaux, pannes et piratages importants) ; dis ce qui a été découvert ou annoncé ; écarte bons plans, promos, comparatifs, tests, tutoriels, conseils santé et rappels de vieilles découvertes, petites études (« X rend plus heureux »), trouvailles locales et démonstrations d’entreprise' },
  { id: 'cinema', nom: 'Cinéma', max: 3, consigne: 'les grosses productions mondiales (Marvel, DC, Star Wars, Disney, Pixar, grandes sagas) : sorties, bandes-annonces, dates, castings, records au box-office, Oscars ; écarte petits films, programmes télé, critiques, théories de fans ; ne dévoile jamais la fin ni un rebondissement' },
  { id: 'trail', nom: 'Trail & course à pied', court: 'Trail', max: 5, consigne: 'SEULEMENT les athlètes favoris, les très grandes courses (UTMB et ses finales, Golden Trail, Sierre-Zinal, Zegama, Western States, Hardrock, Diagonale des Fous, marathons de Paris, Londres, Berlin, Chicago, New York, Boston, Tokyo, JO et Mondiaux), les records du monde et les énormes annonces (mort ou dopage d’une star mondiale) ; écarte toute course locale, régionale ou nationale, ses résultats et ses reports' },
  { id: 'sport', nom: 'Sport', max: 8, consigne: 'SEULEMENT les favoris du lecteur et les sports suivis cités plus bas, avec le cyclisme (World Tour, championnats, grands cyclo-cross) et le foot des Diables rouges, de l’Union et des grandes coupes ; tout autre sport ou sportif : uniquement une nouvelle énorme dont le monde entier parle (exemple : la mort de Tiger Woods, la retraite d’une légende, un titre olympique ou mondial belge) ; sinon écarte, même s’il reste de la place' },
]

// Athlètes suivis : une recherche Google Actualités par groupe, et priorité dans le tri de l'IA.
export const ATHLETES = [
  'Kilian Jornet', 'Jim Walmsley', 'Mathieu Blanchard', 'Ben Dhiman', 'Courtney Dauwalter', 'Katie Schide',
  "François D'Haene", 'Vincent Bouillard', 'Ludovic Pommeret', 'Rémi Bonnet', 'Ruth Croft', 'Tom Evans',
]

// Favoris hors trail : une recherche pour tous, même priorité dans le tri de l'IA.
export const FAVORIS_SPORT = ['Union Saint-Gilloise', 'Wout van Aert', 'Remco Evenepoel', 'Mathieu van der Poel', 'Diables rouges']

// Sports suivis seulement pour les très grands rendez-vous (consigne donnée à l'IA)
export const GRANDS_RENDEZ_VOUS = [
  'fléchettes : seulement les plus grands tournois de la PDC (Mondial, World Masters, Premier League, World Matchplay, World Grand Prix, Grand Slam)',
  'boxe : seulement les énormes combats entre stars, influenceurs compris (style Jake Paul - Cédric Doumbè), leur annonce officielle avec la date et leur résultat',
  'tennis : les quatre Grands Chelems, et les infos importantes sur Carlos Alcaraz, Jannik Sinner et les Belges Zizou Bergs, Raphaël Collignon et Alexander Blockx',
  'NBA et NFL : seulement les playoffs, les finales et le Super Bowl, pas la saison régulière',
  'padel : seulement les vainqueurs et finalistes (noms des paires) des plus gros tournois du circuit mondial Premier Padel, rien d’autre',
]

// Recherche Google Actualités (dernières 48 h ; le tri par jour est fait ensuite)
export function rechercheGoogle(requete, langue = 'fr') {
  const zone = langue === 'en' ? 'hl=en-US&gl=US&ceid=US:en' : 'hl=fr&gl=BE&ceid=BE:fr'
  return `https://news.google.com/rss/search?q=${encodeURIComponent(`${requete} when:2d`)}&${zone}`
}

const noms = (liste) => liste.map((n) => `"${n}"`).join(' OR ')

// Sources. rubrique = rubrique de départ (l'IA peut reclasser). google = le vrai média est dans chaque article. max = articles gardés à chaque passage.
export const SOURCES = [
  { id: 'rtbf', nom: 'RTBF', rubrique: 'belgique', url: 'https://rss.rtbf.be/article/rss/highlight_rtbf_info.xml' },
  { id: 'lequipe', nom: "L'Équipe", rubrique: 'sport', url: 'https://dwh.lequipe.fr/api/edito/rss?path=/' },
  { id: 'irunfar', nom: 'iRunFar', rubrique: 'trail', url: 'https://www.irunfar.com/feed' },
  // Complément : un flux direct ne garde que ses derniers articles, Google remonte sur 48 h
  { id: 'google-rtbf', nom: 'RTBF', rubrique: 'belgique', google: true, url: rechercheGoogle('site:rtbf.be/article') },
  { id: 'google-lesoir', nom: 'Le Soir', rubrique: 'belgique', google: true, url: rechercheGoogle('site:lesoir.be') },
  { id: 'google-lequipe', nom: "L'Équipe", rubrique: 'sport', google: true, url: rechercheGoogle('site:lequipe.fr') },
  { id: 'google-utrail', nom: 'u-Trail', rubrique: 'trail', google: true, url: rechercheGoogle('site:u-trail.com') },
  // Infos de niche : une recherche par groupe de 5 athlètes, dans la presse francophone et anglophone
  ...['fr', 'en'].flatMap((langue) =>
    Array.from({ length: Math.ceil(ATHLETES.length / 5) }, (_, i) => (
      { id: `google-athletes-${langue}-${i + 1}`, nom: 'Google Actualités', rubrique: 'trail', google: true, url: rechercheGoogle(noms(ATHLETES.slice(i * 5, i * 5 + 5)), langue) }
    ))
  ),
  { id: 'google-favoris', nom: 'Google Actualités', rubrique: 'sport', google: true, url: rechercheGoogle(noms(FAVORIS_SPORT)) },
  { id: 'google-darts', nom: 'Google Actualités', rubrique: 'sport', google: true, max: 25, url: rechercheGoogle('fléchettes PDC OR "Luke Littler" OR "Premier League Darts"') },
  { id: 'google-boxe', nom: 'Google Actualités', rubrique: 'sport', google: true, max: 25, url: rechercheGoogle('boxe ("Jake Paul" OR Doumbè OR KSI OR "Tyson Fury" OR Usyk OR Mayweather OR Canelo OR "Anthony Joshua")') },
  { id: 'google-tennis', nom: 'Google Actualités', rubrique: 'sport', google: true, max: 25, url: rechercheGoogle('tennis (Alcaraz OR Sinner OR Blockx OR "Zizou Bergs" OR Collignon OR "Grand Chelem")') },
  { id: 'google-us', nom: 'Google Actualités', rubrique: 'sport', google: true, max: 25, url: rechercheGoogle('"playoffs NBA" OR "finale NBA" OR "finales NBA" OR "playoffs NFL" OR "Super Bowl"') },
  { id: 'google-padel', nom: 'Google Actualités', rubrique: 'sport', google: true, max: 25, url: rechercheGoogle('"Premier Padel" (finale OR vainqueurs OR titre OR remportent)') },
  { id: 'google-sciences', nom: 'Google Actualités', rubrique: 'sciences', google: true, max: 30, url: rechercheGoogle('site:futura-sciences.com OR site:sciencesetavenir.fr OR site:trustmyscience.com OR site:pourlascience.fr') },
  { id: 'google-decouvertes', nom: 'Google Actualités', rubrique: 'sciences', google: true, max: 30, url: rechercheGoogle('(découverte OR découvrent OR étude) (scientifiques OR chercheurs OR astronomes OR archéologues OR NASA)') },
  { id: 'google-tech', nom: 'Google Actualités', rubrique: 'sciences', google: true, max: 30, url: rechercheGoogle('site:numerama.com OR site:frandroid.com OR site:01net.com OR site:next.ink') },
  { id: 'google-ia', nom: 'Google Actualités', rubrique: 'sciences', google: true, max: 20, url: rechercheGoogle('(OpenAI OR ChatGPT OR Anthropic OR Gemini OR Mistral OR Apple OR SpaceX) (annonce OR lance OR dévoile)') },
  { id: 'google-cinema', nom: 'Google Actualités', rubrique: 'cinema', google: true, max: 30, url: rechercheGoogle('film (Marvel OR Avengers OR "Star Wars" OR "DC Studios" OR Disney OR Pixar OR "box-office" OR blockbuster) (sortie OR "bande-annonce" OR casting OR record OR annonce)') },
  { id: 'google-trail', nom: 'Google Actualités', rubrique: 'trail', google: true, url: rechercheGoogle('UTMB OR "Golden Trail" OR "Sierre-Zinal" OR "Western States" OR "record du monde du marathon" OR "marathon de Paris" OR "marathon de Londres" OR "marathon de New York"') },
]

// Faux sites d'info vus dans Google Actualités (morceau du nom du média)
export const MEDIAS_EXCLUS = ['horticulture-abadie']

// Médias souvent putaclic ou à charge : l'IA n'y prend que les faits bruts, leurs autres titres ne s'affichent jamais
const MEDIAS_FILTRES = ['u-trail', 'utrail', 'dhnet', 'dh les sports']
export const mediaFiltre = (media) => MEDIAS_FILTRES.some((m) => String(media).toLowerCase().includes(m))

// Pages qui ne sont pas des articles (début du titre)
export const TITRES_EXCLUS = /^(archives (des|de|du)\b|page \d+)/i

// Firestore (tout est ici) :
//   presseEditions/<AAAA-MM-JJ> : le condensé de cette journée
//   presseCollecte/<AAAA-MM-JJ> : les articles parus ce jour-là, ramassés plusieurs fois par jour
//   presseAgenda/matchs : les matchs de l'Union pour le calendrier
// À augmenter quand la forme du condensé change : celui de la veille est alors refait
export const VERSION_EDITION = 6

export const COLLECTION_EDITIONS = 'presseEditions'
export const COLLECTION_COLLECTE = 'presseCollecte'
export const COLLECTION_AGENDA = 'presseAgenda'

// Fonction serveur
export const ADRESSE_API = '/api/presse'
