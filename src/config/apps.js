import { Activity, Music, Piano, PartyPopper, ClipboardList, ChefHat, Clapperboard, Home, ListChecks, Globe, Hammer, Newspaper, BookAudio, BookOpenText, FlaskConical, Gamepad2, GitBranch, Map as CarteIcone, MessageSquarePlus, Shapes, Projector, Scissors, Sprout, Wallet, Wine } from 'lucide-react'

// =============================================================
//  Liste des applications du site (adresses sous /maxence).
//  Quelles applis chaque profil voit : src/config/profils.js
//  Pour ajouter une application : ajouter un objet ici
//  (et sa route dans App.jsx). L'ordre et la visibilité se
//  règlent ensuite directement dans Paramètres.
//  pourTous: true = l'appli est dans chaque espace, à l'adresse
//  /<profil>/<id> (ex. /julie/requetes).
//  profils: ['julie'] = appli réservée à ces profils (même si
//  un profil a apps: 'toutes').
// =============================================================
export const APPS = [
  {
    id: 'compta',
    to: '/maxence/compta',
    nom: 'Compta',
    description: 'Cours, vélo, études, frais',
    icon: Wallet,
    couleur: 'from-emerald-400 to-teal-600',
  },
  {
    id: 'genealogie',
    to: '/maxence/genealogie',
    nom: 'Généalogie',
    description: 'Arbre familial, éventail et photos',
    icon: GitBranch,
    couleur: 'from-rose-400 to-orange-500',
  },
  {
    id: 'projection',
    to: '/maxence/projection',
    nom: 'Projection',
    description: 'Photo prise en classe, projetée au tableau',
    icon: Projector,
    couleur: 'from-violet-500 to-amber-400',
  },
  {
    id: 'atlas',
    to: '/maxence/atlas',
    nom: 'Atlas',
    description: 'Bibliothèque de cartes de géographie, à projeter (sans code)',
    icon: CarteIcone,
    couleur: 'from-sky-400 via-cyan-500 to-emerald-500',
  },
  {
    id: 'mathematics',
    to: '/mathematics',
    nom: 'Mathématics',
    description: 'Les applis de maths : nombres, géométrie, grandeurs (sans code)',
    icon: Shapes,
    couleur: 'from-sky-400 via-violet-500 to-pink-500',
  },
  {
    id: 'jeux',
    to: '/maxence/jeux',
    nom: 'Jeux',
    description: 'Game Center : tous les jeux',
    icon: Gamepad2,
    couleur: 'from-fuchsia-500 to-cyan-400',
  },
  {
    id: 'cours-francais',
    to: '/cours-francais',
    nom: 'Français',
    description: 'Jeux pour les cours de français (sans code)',
    icon: BookOpenText,
    couleur: 'from-amber-400 via-rose-500 to-violet-600',
    profils: ['maxence'],
  },
  {
    id: 'jardin',
    to: '/maxence/jardin',
    nom: 'Mon jardin',
    description: 'Mes plantes, tailles et récoltes',
    icon: Sprout,
    couleur: 'from-green-400 to-emerald-600',
    profils: ['maxence'],
  },
  {
    id: 'coach',
    to: '/maxence/coach',
    nom: 'Coach',
    description: 'Sport, plans et nutrition, avec sources',
    icon: Activity,
    couleur: 'from-sky-400 to-indigo-600',
    profils: ['maxence'],
  },
  {
    id: 'cave',
    to: '/maxence/cave',
    nom: 'Cave',
    description: 'Ma cave à vin et l’accord avec le plat du soir',
    icon: Wine,
    couleur: 'from-rose-500 to-red-800',
    profils: ['maxence'],
  },
  {
    id: 'cuisine',
    to: '/maxence/cuisine',
    nom: 'Cuisine',
    description: 'Mes idées de plats pour ce soir',
    icon: ChefHat,
    couleur: 'from-orange-400 to-rose-500',
    profils: ['maxence'],
  },
  {
    id: 'presse',
    to: '/maxence/presse',
    nom: 'Revue de presse',
    description: 'Les infos d’hier, en une phrase chacune',
    icon: Newspaper,
    couleur: 'from-stone-500 to-stone-800',
    profils: ['maxence'],
  },
  {
    id: 'concerts',
    to: '/maxence/concerts',
    nom: 'Concerts',
    description: 'Les concerts en Belgique, selon mes goûts',
    icon: Music,
    couleur: 'from-fuchsia-500 via-violet-500 to-cyan-400',
    profils: ['maxence'],
  },
  {
    id: 'christmas-party',
    to: '/maxence/christmas-party',
    nom: 'Christmas Party',
    description: 'Le grand quiz de Noël sur la télé',
    icon: PartyPopper,
    couleur: 'from-rose-500 via-amber-400 to-emerald-500',
    profils: ['maxence'],
  },
  {
    id: 'piano-tab',
    to: '/maxence/piano-tab',
    nom: 'Piano Tab',
    description: 'Où poser mes doigts pour jouer mes chansons',
    icon: Piano,
    couleur: 'from-blue-700 via-slate-800 to-orange-400',
    profils: ['maxence'],
  },
  {
    id: 'marvel',
    to: '/maxence/marvel',
    nom: 'Marvel',
    description: 'Les films du MCU : vus ou à voir',
    icon: Clapperboard,
    couleur: 'from-red-500 via-red-600 to-zinc-900',
    profils: ['maxence'],
  },
  {
    id: 'labo',
    to: '/labo',
    nom: 'Labo de sciences',
    description: 'Les activités des élèves (sans code)',
    icon: FlaskConical,
    couleur: 'from-lime-400 via-emerald-500 to-violet-600',
    profils: ['maxence'],
  },
  {
    id: 'enquete-eval',
    to: '/maxence/enquete-eval',
    nom: 'Enquête éval',
    description: 'Le stress des élèves face aux évaluations (élèves + espace enseignant)',
    icon: ClipboardList,
    couleur: 'from-sky-400 via-indigo-500 to-amber-400',
    profils: ['maxence'],
  },
  {
    id: 'lecture',
    to: '/lecture',
    nom: 'Lis-moi',
    description: 'Photo d’un texte, lu à voix haute (élèves, sans code)',
    icon: BookAudio,
    couleur: 'from-indigo-500 to-violet-600',
    profils: ['maxence'],
  },
  {
    id: 'couture',
    to: '/julie/couture',
    nom: 'Couture',
    description: 'Ma galerie et mes commandes',
    icon: Scissors,
    couleur: 'from-pink-300 via-pink-400 to-rose-500',
    profils: ['julie'],
  },
  {
    id: 'patrons',
    to: '/julie/patrons',
    nom: 'Patrons et modèles',
    description: 'Ma réserve de liens et d’idées',
    icon: Scissors,
    couleur: 'from-sky-300 via-blue-400 to-blue-600',
    profils: ['julie'],
  },
  {
    id: 'diy',
    to: '/julie/diy',
    nom: 'Idées DIY',
    description: 'Mes projets à fabriquer',
    icon: Hammer,
    couleur: 'from-amber-300 via-orange-400 to-orange-600',
    profils: ['julie'],
  },
  {
    id: 'todo',
    to: '/maxence/todo',
    nom: 'À faire',
    description: 'La to-do list de Maxence et Julie',
    icon: ListChecks,
    couleur: 'from-green-400 via-emerald-400 to-pink-400',
    pourTous: true,
  },
  {
    id: 'maison',
    to: '/maxence/maison',
    nom: 'Compta Maison',
    description: 'Les finances de la maison, à deux',
    icon: Home,
    couleur: 'from-sky-400 via-emerald-400 to-teal-600',
    pourTous: true,
  },
  {
    id: 'requetes',
    to: '/maxence/requetes',
    nom: 'Requêtes',
    description: 'Demandes de nouvelles applis et idées',
    icon: MessageSquarePlus,
    couleur: 'from-fuchsia-500 to-indigo-500',
    pourTous: true,
  },
]

// Applications dans l'ordre choisi dans Paramètres
export function appsOrdonnees(ordre = [], supplementaires = []) {
  const liste = [...APPS, ...supplementaires]
  const position = (id) => {
    const i = ordre.indexOf(id)
    return i === -1 ? 1000 + liste.findIndex((a) => a.id === id) : i
  }
  return liste.sort((a, b) => position(a.id) - position(b.id))
}

// Applications d'un profil (voir src/config/profils.js), dans l'ordre choisi dans ses Paramètres
export function appsDuProfil(profil, ordre = [], appsPerso = []) {
  if (!profil) return []
  const toutes = appsOrdonnees(ordre, appsPersoEnApps(appsPerso))
  return toutes
    .filter((a) => a.externe || !a.profils || a.profils.includes(profil.id))
    .filter((a) => a.externe || profil.apps === 'toutes' || a.pourTous || profil.apps.includes(a.id))
    .map((a) => (a.pourTous ? { ...a, to: `/${profil.id}/${a.id}` } : a))
}

// ---------- Applications ajoutées à la main (simples liens vers un site) ----------
// Enregistrées dans les paramètres du profil (appsPerso : [{ id, nom, url }]).
export function normaliserUrl(saisie) {
  let texte = String(saisie || '').trim()
  if (!texte) return null
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(texte)) texte = `https://${texte}`
  try {
    const u = new URL(texte)
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null
    return u.href
  } catch {
    return null
  }
}

export function hoteDe(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// Favicon du site (service public de Google, mis à l'échelle)
export function faviconDe(url) {
  try {
    return `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(new URL(url).origin)}`
  } catch {
    return null
  }
}

export function appsPersoEnApps(appsPerso = []) {
  return appsPerso.map((a) => ({
    id: a.id,
    to: a.url,
    url: a.url,
    externe: true,
    nom: a.nom,
    description: hoteDe(a.url),
    icon: Globe,
    couleur: 'from-slate-400 to-slate-600',
  }))
}
