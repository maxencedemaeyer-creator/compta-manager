// =============================================================
//  CHRISTMAS PARTY : catégories, types de questions, mini-jeux et banque de départ.
//  Une question = { id, cat, type, texte, duree (s), actif, choix?, bonne?, reponse?, unite?, source? }
//   cat  : culture | actu | perso
//   type : qcm (2 à 4 choix, `bonne` = index) | vraifaux (`bonne` 0 = vrai, 1 = faux)
//          | qui (« Qui de nous… ? » : vote pour un joueur) | estimation (`reponse` nombre, `unite`)
//   source (actu surtout) : { nom, url } → affichée en bas de l'écran avec un QR code
//  Les mini-jeux ne sont pas dans la banque : ils sont tirés de MINI_JEUX.
// =============================================================

import { CULTURE_EST, CULTURE_QCM, CULTURE_VF, QUI } from './banque.js'

export const CATEGORIES = {
  culture: { nom: 'Culture G', long: 'Culture générale', couleur: '#2563eb', doux: '#dbeafe', emoji: '🧠' },
  actu: { nom: 'Actu 2026', long: 'L’actu de l’année', couleur: '#0d9488', doux: '#ccfbf1', emoji: '📰' },
  perso: { nom: 'En famille', long: 'Questions perso', couleur: '#e11d48', doux: '#ffe4e6', emoji: '💬' },
  jeu: { nom: 'Mini-jeu', long: 'Mini-jeu', couleur: '#d97706', doux: '#fef3c7', emoji: '🎮' },
}

export const TYPES = {
  qcm: { nom: 'Choix multiple', court: 'QCM', aide: '4 réponses, une seule bonne' },
  vraifaux: { nom: 'Vrai ou faux', court: 'V/F', aide: 'Deux boutons : vrai ou faux' },
  qui: { nom: 'Qui de nous… ?', court: 'Vote', aide: 'On vote pour un joueur ; ceux qui suivent la majorité marquent' },
  estimation: { nom: 'Estimation', court: 'Nombre', aide: 'On tape un nombre ; le plus proche gagne' },
}

export const DUREE_DEFAUT = { qcm: 20, vraifaux: 12, qui: 10, estimation: 25 }

// Les mini-jeux (défis 5 et 10 de chaque manche), tirés à tour de rôle
export const MINI_JEUX = [
  {
    type: 'course', titre: 'La course des traîneaux', emoji: '🛷', duree: 30,
    regle: 'Tourne ton téléphone. Tape GAUCHE puis DROITE, en alternant, le plus vite possible. Le premier à la ligne d’arrivée gagne !',
  },
  {
    type: 'stop', titre: 'Stop à 10 secondes', emoji: '⏱️', duree: 16,
    regle: 'Un chrono démarre… puis disparaît au bout de 3 secondes ! Tape STOP quand tu penses qu’il est pile à 10,00 s. Le plus proche gagne.',
  },
  {
    type: 'tape', titre: 'Tape-tape express', emoji: '👆', duree: 10,
    regle: 'Un seul gros bouton : tape dessus le plus de fois possible en 10 secondes.',
  },
  {
    type: 'reflexe', titre: 'Le réflexe du lutin', emoji: '⚡', duree: 12,
    regle: 'Ton écran est rouge… Attends qu’il devienne VERT et tape tout de suite. Trop tôt ? Raté !',
  },
]
export const LONGUEUR_COURSE = 60 // nombre d'alternances gauche-droite pour finir

// Une manche = 10 défis, toujours dans cet ordre
export const TRAME = ['culture', 'culture', 'perso', 'perso', 'jeu', 'actu', 'actu', 'perso', 'perso', 'jeu']

let n = 0
const q = (cat, type, texte, extra = {}) => ({ id: `${cat}-${String(++n).padStart(3, '0')}`, cat, type, texte, duree: DUREE_DEFAUT[type], actif: true, ...extra })
const qcm = (cat, texte, choix, bonne, extra) => q(cat, 'qcm', texte, { choix, bonne, ...extra })

// ---------- Culture générale (Noël, hiver, monde) ----------
const CULTURE = [
  qcm('culture', 'Dans quel pays se trouve le village « officiel » du Père Noël, à Rovaniemi ?', ['Norvège', 'Finlande', 'Islande', 'Suède'], 1),
  qcm('culture', 'Combien de rennes tirent le traîneau du Père Noël, sans compter Rudolph ?', ['6', '8', '9', '0, il a un drone'], 1),
  q('culture', 'vraifaux', 'La tradition du sapin de Noël décoré vient d’Allemagne.', { bonne: 0 }),
  qcm('culture', 'Dans « Maman, j’ai raté l’avion », comment s’appelle le petit garçon ?', ['Kevin', 'Kenny', 'Kyle', 'Billy'], 0),
  q('culture', 'estimation', 'Combien de kilomètres séparent la Terre de la Lune (en moyenne) ?', { reponse: 384400, unite: 'km' }),
  qcm('culture', 'Quel pays offre chaque année le grand sapin de Trafalgar Square, à Londres ?', ['Suède', 'Danemark', 'Norvège', 'Canada'], 2),
  qcm('culture', 'De quel pays vient le célèbre gâteau de Noël « panettone » ?', ['Espagne', 'Italie', 'Autriche', 'Portugal'], 1),
  q('culture', 'vraifaux', 'Le flocon de neige a presque toujours six branches.', { bonne: 0 }),
  qcm('culture', 'Qui a composé « Casse-Noisette » ?', ['Mozart', 'Tchaïkovski', 'Vivaldi', 'Chopin'], 1),
  q('culture', 'estimation', 'En quelle année est sorti le film « Le Grinch » avec Jim Carrey ?', { reponse: 2000 }),
  qcm('culture', 'Comment dit-on « Joyeux Noël » en néerlandais ?', ['Vrolijk Kerstfeest', 'Frohe Weihnachten', 'God Jul', 'Prettige Feestdag'], 0),
  qcm('culture', 'Quelle planète est la plus grande du système solaire ?', ['Saturne', 'Neptune', 'Jupiter', 'Uranus'], 2),
  q('culture', 'vraifaux', 'Les manchots vivent au pôle Nord.', { bonne: 1 }),
  qcm('culture', 'Dans « La Reine des neiges », comment s’appelle le bonhomme de neige ?', ['Sven', 'Olaf', 'Kristoff', 'Gérard'], 1),
  qcm('culture', 'Quelle est la capitale du Canada ?', ['Toronto', 'Montréal', 'Ottawa', 'Vancouver'], 2),
  q('culture', 'estimation', 'Combien d’os compte le squelette d’un adulte ?', { reponse: 206, unite: 'os' }),
  qcm('culture', 'Quel est le plus long fleuve de France ?', ['La Seine', 'Le Rhône', 'La Loire', 'La Garonne'], 2),
  q('culture', 'vraifaux', 'Le Manneken-Pis possède plus de 1 000 costumes.', { bonne: 0 }),
  qcm('culture', 'Quel animal est le plus rapide sur terre ?', ['Lion', 'Guépard', 'Antilope', 'Lévrier'], 1),
  qcm('culture', 'Qui a peint « La Joconde » ?', ['Michel-Ange', 'Raphaël', 'Léonard de Vinci', 'Botticelli'], 2),
  q('culture', 'estimation', 'Combien de pays font partie de l’Union européenne ?', { reponse: 27, unite: 'pays' }),
  qcm('culture', 'Quel gaz les plantes rejettent-elles grâce à la photosynthèse ?', ['Azote', 'Oxygène', 'Hélium', 'Dioxyde de carbone'], 1),
  q('culture', 'vraifaux', 'Les Belges ont inventé le saxophone.', { bonne: 0 }),
  qcm('culture', 'Dans quel film entend-on « Vers l’infini et au-delà ! » ?', ['Les Indestructibles', 'Toy Story', 'Wall-E', 'Là-haut'], 1),
  qcm('culture', 'Combien de cordes a une guitare classique ?', ['4', '5', '6', '8'], 2),
  qcm('culture', 'Quelle est la plus haute montagne du monde ?', ['K2', 'Mont Blanc', 'Kilimandjaro', 'Everest'], 3),
  q('culture', 'estimation', 'À quelle température (en °C) l’eau bout-elle au niveau de la mer ?', { reponse: 100, unite: '°C' }),
  qcm('culture', 'Quel est l’ingrédient de base de la bûche de Noël classique ?', ['Génoise roulée', 'Pâte feuilletée', 'Pain d’épices', 'Meringue'], 0),
  q('culture', 'vraifaux', 'Une pieuvre a trois cœurs.', { bonne: 0 }),
  qcm('culture', 'Quel chanteur a sorti « Last Christmas » avec Wham! ?', ['Elton John', 'George Michael', 'Freddie Mercury', 'Phil Collins'], 1),
]

// ---------- Questions perso (exemples à remplacer par les vôtres dans l'admin) ----------
const PERSO = [
  q('perso', 'qui', 'Qui de nous est le plus susceptible de s’endormir avant minuit ?'),
  q('perso', 'qui', 'Qui de nous mange le plus de chocolats en cachette ?'),
  q('perso', 'qui', 'Qui de nous ouvrirait ses cadeaux avant l’heure s’il le pouvait ?'),
  q('perso', 'qui', 'Qui de nous chante le plus faux sous la douche ?'),
  q('perso', 'qui', 'Qui de nous est toujours en retard ?'),
  q('perso', 'qui', 'Qui de nous pourrait survivre seul sur une île déserte ?'),
  q('perso', 'qui', 'Qui de nous emballe les cadeaux le plus mal ?'),
  q('perso', 'qui', 'Qui de nous rit le plus fort ?'),
  q('perso', 'qui', 'Qui de nous deviendrait célèbre sur TikTok ?'),
  q('perso', 'qui', 'Qui de nous se perd même avec un GPS ?'),
  q('perso', 'qui', 'Qui de nous reprend trois fois du dessert ?'),
  q('perso', 'qui', 'Qui de nous pleure devant un dessin animé ?'),
]

// ---------- Actualité 2026 (positive ou insolite, avec source) ----------
const ACTU = [
  qcm('actu', 'Quel pays a terminé en tête des médailles aux JO d’hiver de Milan-Cortina 2026 ?', ['Norvège', 'États-Unis', 'Italie', 'Pays-Bas'], 0, { theme: 'jo2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_Winter_Olympics' } }),
  qcm('actu', 'Quel pays a gagné à Milan-Cortina sa toute première médaille olympique d’hiver… et elle était en or ?', ['Brésil', 'Mexique', 'Argentine', 'La Jamaïque (Rasta Rockett 2)'], 0, { theme: 'jo2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_Winter_Olympics' } }),
  qcm('actu', 'Dans quelle discipline la Belgique a-t-elle décroché le bronze aux JO d’hiver 2026 ?', ['Relais mixte en short-track', 'Biathlon', 'Bobsleigh', 'Saut à ski'], 0, { theme: 'jo2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Belgium_at_the_2026_Winter_Olympics' } }),
  qcm('actu', 'Quel pays a remporté l’Eurovision 2026, organisé à Vienne ?', ['Autriche', 'Roumanie', 'Italie', 'Bulgarie'], 3, { theme: 'eurovision', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2026' } }),
  qcm('actu', 'Comment s’appelait la chanson gagnante de l’Eurovision 2026 ?', ['Bangaranga', 'Tattoo', 'Euphoria', 'Saucisse Party'], 0, { theme: 'eurovision', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2026' } }),
  qcm('actu', 'Quel nom l’équipage d’Artemis II a-t-il donné à son vaisseau Orion ?', ['Integrity', 'Endeavour', 'Le Traîneau 3000', 'Odyssey'], 0, { theme: 'artemis', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Artemis_II' } }),
  qcm('actu', 'En avril 2026, l’équipage d’Artemis II a battu le record de distance d’une autre mission. Laquelle ?', ['Apollo 11', 'Apollo 13', 'Gemini 4', 'Apollo 17'], 1, { theme: 'artemis', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Artemis_II' } }),
  qcm('actu', 'Quel mois de 2026 Artemis II a-t-elle décollé pour faire le tour de la Lune ?', ['Février', 'Avril', 'Juin', 'Septembre'], 1, { theme: 'artemis', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Artemis_II' } }),
  qcm('actu', 'Quelle équipe a remporté la Coupe du monde de football 2026 ?', ['Espagne', 'Argentine', 'France', 'Angleterre'], 0, { theme: 'cdm2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_FIFA_World_Cup' } }),
  qcm('actu', 'Combien de pays ont organisé ensemble la Coupe du monde 2026 ?', ['2', '3', '4', '5'], 1, { theme: 'cdm2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_FIFA_World_Cup' } }),
  qcm('actu', 'Qui a gagné le Tour de France 2026, pour la cinquième fois ?', ['Tadej Pogačar', 'Jonas Vingegaard', 'Remco Evenepoel', 'Isaac del Toro'], 0, { theme: 'tour2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_Tour_de_France' } }),
  qcm('actu', 'Dans quelle ville le Tour de France 2026 a-t-il pris son départ ?', ['Barcelone', 'Lille', 'Bruxelles', 'Rotterdam'], 0, { theme: 'tour2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_Tour_de_France' } }),
  qcm('actu', 'Quel pays avait le plus de coureurs au départ du Tour de France 2026 (31) ?', ['Belgique', 'France', 'Italie', 'Espagne'], 0, { theme: 'tour2026', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_Tour_de_France' } }),
  qcm('actu', 'Insolite : comment s’appelle la vache filmée en train de se gratter le dos avec un bâton ?', ['Veronika', 'Bella', 'Meuh-donna', 'Daisy'], 0, { theme: 'science', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_in_science' } }),
  qcm('actu', 'Grâce à un complément créé en labo, des ruches produisent jusqu’à combien de fois plus de jeunes abeilles ?', ['2 fois', '5 fois', '15 fois', 'Assez pour noyer Bruxelles dans le miel'], 2, { theme: 'science', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_in_science' } }),
  qcm('actu', 'Première mondiale en 2026 : de l’antimatière a été transportée en camion. Dans quel pays ?', ['Suisse', 'France', 'Allemagne', 'Dans le coffre d’une 2CV'], 0, { theme: 'science', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_in_science' } }),
  qcm('actu', 'Quel pays membre du G20 n’était PAS représenté au sommet de Miami, en décembre 2026 ?', ['Afrique du Sud', 'Japon', 'Mexique', 'Canada'], 0, { theme: 'g20', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_G20_Miami_summit' } }),
  qcm('actu', 'Où s’est tenu le sommet du G20 de décembre 2026 ?', ['Dans un golf en Floride', 'À Bruxelles', 'À Tokyo', 'Sur un paquebot'], 0, { theme: 'g20', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_G20_Miami_summit' } }),
  qcm('actu', 'Série Off Campus (Prime Video) : quel couple suit la saison 1 ?', ['Hannah et Garrett', 'Allie et Dean', 'Grace et Logan', 'Shrek et Fiona'], 0, { theme: 'offcampus', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Off_Campus' } }),
  qcm('actu', 'Off Campus : quelle actrice joue Hannah Wells ?', ['Ella Bright', 'Mika Abdalla', 'India Fowler', 'Phillipa Soo'], 0, { theme: 'offcampus', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Off_Campus' } }),
  qcm('actu', 'Off Campus : de quelle série de romans la série est-elle adaptée ?', ['Les livres d’Elle Kennedy', 'Twilight', 'Harry Potter', 'Le Bottin de Bruxelles'], 0, { theme: 'offcampus', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Off_Campus' } }),
  qcm('actu', 'Bridgerton, saison 4 (2026) : quel couple est au centre de l’histoire ?', ['Benedict et Sophie', 'Colin et Penelope', 'Anthony et Kate', 'Francesca et John'], 0, { theme: 'series', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Bridgerton' } }),
  qcm('actu', 'Emily in Paris : quand sort la sixième et dernière saison sur Netflix ?', ['Le 24 décembre 2026', 'Le 1er avril 2026', 'Le 14 juillet 2027', 'Jamais, Emily est restée à Liège'], 0, { theme: 'series', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Emily_in_Paris' } }),
  qcm('actu', 'Quel film a gagné l’Oscar du meilleur film d’animation en mars 2026 ?', ['KPop Demon Hunters', 'Hoppers', 'Super Mario Galaxy, le film', 'Arco'], 0, { theme: 'cinema', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/KPop_Demon_Hunters' } }),
  qcm('actu', 'Quelle première l’iPhone 18 Pro apporte-t-il à son appareil photo ?', ['Un vrai diaphragme réglable', 'Un écran pliable', 'Un flash à paillettes', 'Un port Lightning'], 0, { theme: 'iphone', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/IPhone_18_Pro' } }),
  qcm('actu', 'En quel mois de 2026 l’iPhone 18 Pro est-il arrivé en magasin ?', ['Mars', 'Juin', 'Septembre', 'Décembre'], 2, { theme: 'iphone', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/IPhone_18_Pro' } }),
  qcm('actu', 'Quand le jeu GTA VI est-il enfin sorti ?', ['19 novembre 2026', 'Mars 2026', 'Octobre 2025', 'Toujours pas, c’est une légende'], 0, { theme: 'jeuxvideo', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI' } }),
  qcm('actu', 'Les Simpson ont supprimé une tradition de leur générique en 2026. Laquelle ?', ['Le gag du canapé', 'La chanson', 'Le tableau noir', 'Homer qui mange un donut'], 0, { theme: 'series', source: { nom: 'Wikipédia', url: 'https://en.wikipedia.org/wiki/2026_in_animation' } }),
]

// ---------- Grande banque (banque.js) : ajoutée sans doublonner les questions ci-dessus ----------
const mots = (t) => new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 3))
const proches = (a, b) => {
  const c = [...a].filter((w) => b.has(w)).length
  return c / (a.size + b.size - c || 1) >= 0.75
}
function ajouter(base, prefixe, cat, entrees, fabriquer) {
  const vus = base.map((x) => mots(x.texte))
  const ajout = []
  entrees.forEach((e, k) => {
    const texte = Array.isArray(e) ? e[0] : e
    const m = mots(texte)
    if (vus.some((v) => proches(m, v))) return
    vus.push(m)
    ajout.push({ id: `${prefixe}-${String(k + 1).padStart(3, '0')}`, cat, texte, actif: true, ...fabriquer(e) })
  })
  return ajout
}
const GRANDE_CULTURE = [
  ...ajouter(CULTURE, 'cq', 'culture', CULTURE_QCM, ([, choix, bonne]) => ({ type: 'qcm', duree: DUREE_DEFAUT.qcm, choix, bonne })),
  ...ajouter(CULTURE, 'cv', 'culture', CULTURE_VF, ([, vrai]) => ({ type: 'vraifaux', duree: DUREE_DEFAUT.vraifaux, bonne: vrai ? 0 : 1 })),
  ...ajouter(CULTURE, 'ce', 'culture', CULTURE_EST, ([, reponse, unite]) => ({ type: 'estimation', duree: DUREE_DEFAUT.estimation, reponse, ...(unite ? { unite } : {}) })),
]
const GRAND_PERSO = ajouter(PERSO, 'pq', 'perso', QUI, () => ({ type: 'qui', duree: DUREE_DEFAUT.qui }))

export const QUESTIONS_DEPART = [...CULTURE, ...GRANDE_CULTURE, ...ACTU, ...PERSO, ...GRAND_PERSO]

export function nouvelleQuestion(cat = 'perso', type = 'qcm') {
  const base = { id: `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, cat, type, texte: '', duree: DUREE_DEFAUT[type], actif: true }
  return completer(base)
}

// Ajoute les champs propres au type (changement de type dans l'éditeur)
export function completer(x) {
  const y = { ...x, duree: x.duree || DUREE_DEFAUT[x.type] }
  if (y.type === 'qcm') {
    const choix = Array.isArray(y.choix) ? [...y.choix] : []
    while (choix.length < 4) choix.push('')
    y.choix = choix.slice(0, 4)
    if (!Number.isInteger(y.bonne) || y.bonne > 3) y.bonne = 0
  }
  if (y.type === 'vraifaux' && y.bonne !== 1) y.bonne = 0
  if (y.type === 'estimation' && !Number.isFinite(Number(y.reponse))) y.reponse = 0
  return y
}

// Banque = questions enregistrées + questions de départ jamais vues (pas supprimées)
export function lireBanque(data) {
  const liste = Array.isArray(data?.liste) ? data.liste.filter((x) => x && TYPES[x.type] && CATEGORIES[x.cat]) : []
  const connues = new Set([...liste.map((x) => x.id), ...(data?.supprimees || [])])
  return [...liste, ...QUESTIONS_DEPART.filter((x) => !connues.has(x.id))]
}

export function estJouable(x) {
  if (!x || !TYPES[x.type] || !String(x.texte || '').trim()) return false
  if (x.type === 'qcm') {
    const choix = (x.choix || []).filter((c) => String(c).trim())
    return choix.length >= 2 && String(x.choix?.[x.bonne] || '').trim() !== ''
  }
  if (x.type === 'estimation') return Number.isFinite(Number(x.reponse))
  return true
}

// Copie jouée d'une question : choix vides retirés, bonne réponse recalée
// (les réponses sont mélangées à chaque partie, sauf si la question a « ordreFixe »)
export function figer(x, { melangerChoix = true } = {}) {
  if (x.type === 'qui') return { ...x, duree: 10 }
  if (x.type !== 'qcm') return { ...x }
  let gardes = x.choix.map((c, i) => ({ c: String(c).trim(), i })).filter((o) => o.c)
  if (melangerChoix && !x.ordreFixe) gardes = melanger(gardes)
  return { ...x, choix: gardes.map((o) => o.c), bonne: gardes.findIndex((o) => o.i === x.bonne) }
}

export function melanger(liste, alea = Math.random) {
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}
