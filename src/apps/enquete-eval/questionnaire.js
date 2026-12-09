// =============================================================
//  ENQUÊTE ÉVAL : le questionnaire (échelles, blocs, questions de départ).
//
//  Conception (enquête quantitative, élèves de 10-12 ans) :
//   • une seule idée par question, des mots du quotidien, phrases courtes ;
//   • réponses sur échelles visuelles à 5 niveaux (visages, barres, ronds) ou
//     curseur 0-10 : pas de rédaction, ~3 min pour 24 questions ;
//   • tous les énoncés vont dans le même sens (pas de phrases à l'envers :
//     elles trompent les enfants de cet âge et abîment la fiabilité) ;
//   • un PROFIL COMPLET : le stress (ressenti, corps, pensées) + les facteurs qui
//     peuvent l'expliquer (pression des parents / des copains / de soi-même,
//     préparation, confiance, conditions à l'école, soutien reçu, rythme de vie)
//     + du contexte (matière, aide souhaitée) qui sert à comparer des groupes ;
//   • chaque bloc donne un indice 0-100 ; « stress » = ressenti + corps + pensées,
//     « pression » = parents + copains + soi-même (voir COMPOSITES) ;
//   • questions inspirées des échelles d'anxiété de test pour enfants,
//     reformulées simplement. Ce n'est PAS un outil clinique ni validé tel quel :
//     il sert à repérer des tendances dans l'école.
//
//  Chaque question : { id, bloc, type, texte, echelle?, options?, ordonne?, actif }
//   type 'echelle'  → 5 niveaux (échelle = clé de ECHELLES), score 1..5
//   type 'curseur'  → curseur de 0 à 10
//   type 'choix'    → un seul choix parmi `options` (ordonne: true = du plus petit au plus grand,
//                     la réponse compte alors dans le score du bloc)
//   type 'multi'    → plusieurs choix possibles parmi `options`
//   type 'texte'    → réponse libre (facultative)
// =============================================================

export const ECHELLES = {
  stress: {
    nom: 'Visages (calme → très stressé)',
    visuel: 'visages',
    emojis: ['😄', '🙂', '😐', '😟', '😰'],
    libelles: ['Très calme', 'Calme', 'Un peu stressé', 'Stressé', 'Très stressé'],
  },
  frequence: {
    nom: 'Barres (jamais → toujours)',
    visuel: 'barres',
    libelles: ['Jamais', 'Rarement', 'Parfois', 'Souvent', 'Toujours'],
  },
  accord: {
    nom: 'Ronds (pas du tout → tout à fait)',
    visuel: 'ronds',
    libelles: ['Pas du tout', 'Pas trop', 'Un peu', 'Plutôt oui', 'Tout à fait'],
  },
}

export const BLOCS = {
  // --- Le stress, en 3 volets ---
  ressenti: { nom: 'Stress ressenti', couleur: '#e4572e', description: 'Comment je me sens avant, pendant et après une évaluation', sens: 'Haut = très stressé·e' },
  corps: { nom: 'Stress dans le corps', couleur: '#d1495b', description: 'Ventre, sommeil, cœur, tête', sens: 'Haut = beaucoup de signes dans le corps' },
  peurs: { nom: 'Peurs et pensées', couleur: '#c2185b', description: 'Peur de rater, trou de mémoire, envie d’éviter', sens: 'Haut = beaucoup de peurs et de pensées négatives' },
  // --- Ce qui peut l'expliquer ---
  pression_parents: { nom: 'Pression des parents', couleur: '#7b5ea7', description: 'Notes demandées, déception, attentes, récompenses ou punitions', sens: 'Haut = forte pression ressentie à la maison' },
  pression_pairs: { nom: 'Pression des copains', couleur: '#9b6bb5', description: 'Regard des autres, comparaison, moqueries, compétition', sens: 'Haut = forte pression sociale' },
  pression_soi: { nom: 'Pression que je me mets', couleur: '#5b4b8a', description: 'Perfectionnisme, peur de l’erreur, penser au CEB', sens: 'Haut = élève très exigeant·e avec soi-même' },
  preparation: { nom: 'Préparation', couleur: '#2a9d8f', description: 'Étudier, à l’avance, savoir comment faire, se sentir prêt·e', sens: 'Haut = se prépare beaucoup et bien' },
  confiance: { nom: 'Confiance', couleur: '#3b82c4', description: 'Se sentir capable, comprendre en classe, résultats perçus', sens: 'Haut = confiant·e' },
  ecole: { nom: 'Conditions à l’école', couleur: '#e9a23b', description: 'Trop d’évaluations, manque de temps, consignes difficiles', sens: 'Haut = conditions vécues comme pesantes' },
  soutien: { nom: 'Soutien', couleur: '#43a047', description: 'Parents et enseignant·e rassurants, oser demander de l’aide', sens: 'Haut = se sent bien soutenu·e' },
  mode_vie: { nom: 'Rythme de vie', couleur: '#607d8b', description: 'Sommeil, écrans, activités, fatigue', sens: 'Haut = rythme chargé (peu de sommeil, beaucoup d’écrans/activités, fatigue)' },
  contexte: { nom: 'Contexte', couleur: '#8a8f98', description: 'Matière, type d’évaluation, aide souhaitée (ne fait pas partie d’un indice)', sens: '' },
}

// Blocs qui donnent un indice 0-100 (le « contexte » n'en donne pas)
export const BLOCS_INDICE = ['ressenti', 'corps', 'peurs', 'pression_parents', 'pression_pairs', 'pression_soi', 'preparation', 'confiance', 'ecole', 'soutien', 'mode_vie']

// Indices « composés » : moyenne de toutes les questions des blocs listés.
// `stress` = le stress global de l'élève (sert aux profils et aux corrélations).
export const COMPOSITES = {
  stress: { nom: 'STRESS (global)', couleur: '#e4572e', blocs: ['ressenti', 'corps', 'peurs'] },
  pression: { nom: 'PRESSION (globale)', couleur: '#7b5ea7', blocs: ['pression_parents', 'pression_pairs', 'pression_soi'] },
}

// Tous les indices, dans l'ordre d'affichage
export const INDICES = ['stress', 'ressenti', 'corps', 'peurs', 'pression', 'pression_parents', 'pression_pairs', 'pression_soi', 'preparation', 'confiance', 'ecole', 'soutien', 'mode_vie']
export const nomIndice = (cle) => COMPOSITES[cle]?.nom || BLOCS[cle]?.nom || cle
export const couleurIndice = (cle) => COMPOSITES[cle]?.couleur || BLOCS[cle]?.couleur || '#8a8f98'

export const TYPES = {
  echelle: 'Échelle à 5 niveaux',
  curseur: 'Curseur de 0 à 10',
  choix: 'Un seul choix',
  multi: 'Plusieurs choix',
  texte: 'Réponse libre',
}

const Q = (id, bloc, type, texte, extra = {}) => ({ id, bloc, type, texte, actif: true, ...extra })
const FREQ = { echelle: 'frequence' }
const ACC = { echelle: 'accord' }
const STR = { echelle: 'stress' }

export const QUESTIONS_PAR_DEFAUT = [
  // ---------- STRESS RESSENTI ----------
  Q('stress_global', 'ressenti', 'curseur', 'Avant une évaluation, à quel point es-tu stressé·e ? Déplace le curseur.', { aide: ['Pas du tout stressé·e', 'Très très stressé·e'] }),
  Q('stress_veille', 'ressenti', 'echelle', 'La veille d’une évaluation, comment te sens-tu ?', STR),
  Q('stress_pendant', 'ressenti', 'echelle', 'Pendant l’évaluation, comment te sens-tu ?', STR),
  Q('stress_attente', 'ressenti', 'echelle', 'Quand j’attends ma note, comment te sens-tu ?', STR),

  // ---------- STRESS DANS LE CORPS ----------
  Q('ventre', 'corps', 'echelle', 'J’ai mal au ventre ou la gorge serrée avant une évaluation.', FREQ),
  Q('sommeil', 'corps', 'echelle', 'Je dors mal la nuit avant une évaluation.', FREQ),
  Q('coeur', 'corps', 'echelle', 'Mon cœur bat très vite ou mes mains sont moites pendant une évaluation.', FREQ),
  Q('tete', 'corps', 'echelle', 'J’ai mal à la tête ou envie de vomir à cause d’une évaluation.', FREQ),

  // ---------- PEURS ET PENSÉES ----------
  Q('peur_note', 'peurs', 'echelle', 'J’ai peur d’avoir une mauvaise note.', ACC),
  Q('trou', 'peurs', 'echelle', 'Pendant l’évaluation, j’oublie des choses que je savais.', FREQ),
  Q('connait_stresse', 'peurs', 'echelle', 'Je stresse même quand je connais bien la leçon.', ACC),
  Q('eviter', 'peurs', 'echelle', 'Le jour d’une évaluation, j’aimerais ne pas aller à l’école.', FREQ),

  // ---------- PRESSION DES PARENTS ----------
  Q('parents_notes', 'pression_parents', 'echelle', 'Mes parents me demandent souvent mes notes.', FREQ),
  Q('parents_attentes', 'pression_parents', 'echelle', 'Mes parents attendent de moi de très bonnes notes.', ACC),
  Q('parents_decus', 'pression_parents', 'echelle', 'Mes parents sont fâchés ou déçus quand j’ai une mauvaise note.', ACC),
  Q('parents_recompense', 'pression_parents', 'echelle', 'Mes parents me promettent une récompense ou une punition selon mes notes.', FREQ),

  // ---------- PRESSION DES COPAINS ----------
  Q('copains', 'pression_pairs', 'echelle', 'J’ai peur de ce que les copains pensent de mes notes.', ACC),
  Q('comparaison', 'pression_pairs', 'echelle', 'Je me compare aux autres élèves de ma classe.', FREQ),
  Q('moqueries', 'pression_pairs', 'echelle', 'Dans ma classe, des élèves se moquent de ceux qui ont de mauvaises notes.', FREQ),

  // ---------- PRESSION QUE JE ME METS ----------
  Q('moi_pression', 'pression_soi', 'echelle', 'Je me mets la pression tout seul·e pour réussir.', ACC),
  Q('parfait', 'pression_soi', 'echelle', 'Même une bonne note peut me décevoir si ce n’est pas la meilleure.', ACC),
  Q('erreur', 'pression_soi', 'echelle', 'Quand je fais une erreur, je m’en veux beaucoup.', ACC),
  Q('ceb', 'pression_soi', 'echelle', 'Je pense déjà au CEB et à l’école secondaire.', ACC),

  // ---------- PRÉPARATION ----------
  Q('etude_freq', 'preparation', 'echelle', 'Avant une évaluation, j’étudie à la maison.', FREQ),
  Q('etude_quand', 'preparation', 'choix', 'Je commence à étudier…',
    { options: ['Je n’étudie pas', 'Le matin même', 'La veille', '2 ou 3 jours avant', 'Une semaine avant ou plus'], ordonne: true }),
  Q('etude_temps', 'preparation', 'choix', 'Quand j’étudie, je reste combien de temps ?',
    { options: ['Je n’étudie pas', 'Moins de 15 minutes', 'Entre 15 et 30 minutes', 'Entre 30 minutes et 1 heure', 'Plus d’1 heure'], ordonne: true }),
  Q('planning', 'preparation', 'echelle', 'Je prévois à l’avance quand je vais étudier.', ACC),
  Q('sait_quoi', 'preparation', 'echelle', 'Je sais bien ce qu’il y aura dans l’évaluation.', ACC),
  Q('methode', 'preparation', 'echelle', 'Je sais comment faire pour bien étudier.', ACC),
  Q('pret', 'preparation', 'echelle', 'Quand l’évaluation arrive, je me sens prêt·e.', ACC),
  // Sert à repérer les élèves qui « n'ont pas besoin d'étudier » : ne compte pas dans l'indice
  Q('besoin', 'preparation', 'echelle', 'Je comprends vite en classe, je n’ai pas besoin d’étudier beaucoup.', { ...ACC, scoreBloc: false }),

  // ---------- CONFIANCE ----------
  Q('bon_ecole', 'confiance', 'echelle', 'Je pense être bon·ne à l’école.', ACC),
  Q('capable', 'confiance', 'echelle', 'Je suis capable de réussir mes évaluations.', ACC),
  Q('comprends', 'confiance', 'echelle', 'Je comprends bien les leçons en classe.', ACC),
  Q('resultats', 'confiance', 'choix', 'En général, mes résultats sont…',
    { options: ['Difficiles', 'Un peu justes', 'Moyens', 'Bons', 'Très bons'], ordonne: true }),

  // ---------- CONDITIONS À L'ÉCOLE ----------
  Q('trop_evals', 'ecole', 'echelle', 'Il y a trop d’évaluations en même temps.', ACC),
  Q('manque_temps', 'ecole', 'echelle', 'Pendant l’évaluation, je n’ai pas assez de temps pour finir.', FREQ),
  Q('consignes', 'ecole', 'echelle', 'Je ne comprends pas toujours ce qu’on me demande dans les consignes.', FREQ),

  // ---------- SOUTIEN ----------
  Q('parents_rassurent', 'soutien', 'echelle', 'Mes parents me rassurent avant une évaluation.', FREQ),
  Q('prof_rassure', 'soutien', 'echelle', 'Mon enseignant·e me rassure avant une évaluation.', FREQ),
  Q('oser', 'soutien', 'echelle', 'Quand je ne comprends pas, j’ose demander de l’aide.', ACC),

  // ---------- RYTHME DE VIE ----------
  Q('dodo', 'mode_vie', 'choix', 'En semaine, je dors environ…',
    { options: ['Plus de 10 heures', '9 à 10 heures', '8 à 9 heures', 'Moins de 8 heures'], ordonne: true }),
  Q('ecrans', 'mode_vie', 'choix', 'Chaque jour, je suis sur un écran (télé, tablette, jeux, téléphone)…',
    { options: ['Moins d’1 heure', '1 à 2 heures', '2 à 3 heures', 'Plus de 3 heures'], ordonne: true }),
  Q('activites', 'mode_vie', 'choix', 'Après l’école, j’ai des activités (sport, musique, cours…) …',
    { options: ['Aucun jour', '1 jour par semaine', '2 jours par semaine', '3 jours ou plus'], ordonne: true }),
  Q('fatigue', 'mode_vie', 'echelle', 'Je suis fatigué·e à l’école.', FREQ),

  // ---------- CONTEXTE ----------
  Q('genre', 'contexte', 'choix', 'Tu es…', { options: ['Une fille', 'Un garçon', 'Je préfère ne pas dire'] }),
  Q('matiere', 'contexte', 'multi', 'Dans quels cours es-tu le plus stressé·e pour une évaluation ? (tu peux en choisir plusieurs)',
    { options: ['Maths', 'Français', 'Éveil (sciences, géo, histoire)', 'Néerlandais', 'Autre', 'Aucun'] }),
  Q('type_eval', 'contexte', 'choix', 'Quelle évaluation te stresse le plus ?',
    { options: ['Le contrôle surprise', 'L’évaluation prévue à l’avance', 'La dictée', 'L’oral (devant la classe)', 'L’examen de fin de période', 'Aucune'] }),
  Q('qui_aide', 'contexte', 'choix', 'Qui t’aide le plus à étudier ?',
    { options: ['Personne, je fais seul·e', 'Mes parents', 'Mon frère ou ma sœur', 'Quelqu’un d’autre', 'Je n’étudie pas'] }),
  Q('apaiser', 'contexte', 'multi', 'Qu’est-ce qui t’aiderait à être plus calme ? (tu peux en choisir plusieurs)',
    { options: ['Savoir à l’avance ce qu’il y aura', 'Plus de temps pendant l’évaluation', 'Un exemple avant de commencer', 'Réviser ensemble en classe', 'Des exercices pour respirer et me détendre', 'Moins d’évaluations', 'Autre chose'] }),
  Q('mot_libre', 'contexte', 'texte', 'Si tu veux, écris ici autre chose sur les évaluations (tu peux laisser vide).'),
]

// ---------- Outils ----------

// Niveau (P5 / P6) déduit du nom de la classe : « P6B » → « P6 », « 5e A » → « P5 »
export function niveauDeClasse(classe) {
  const m = String(classe || '').match(/[56]/)
  return m ? `P${m[0]}` : ''
}

// Une question compte-t-elle dans l'indice de son bloc ?
export function compteDansIndice(q) {
  if (!BLOCS_INDICE.includes(q.bloc) || q.scoreBloc === false) return false
  if (q.type === 'echelle' || q.type === 'curseur') return true
  return q.type === 'choix' && !!q.ordonne
}

// Réponse → note de 0 à 100 (ou null si pas de réponse / pas numérique)
export function noteSur100(q, valeur) {
  if (valeur === undefined || valeur === null || valeur === '') return null
  if (q.type === 'echelle') return ((Number(valeur) - 1) / 4) * 100
  if (q.type === 'curseur') return (Number(valeur) / 10) * 100
  if (q.type === 'choix' && q.ordonne) {
    const n = (q.options || []).length
    const i = (q.options || []).indexOf(valeur)
    return n > 1 && i >= 0 ? (i / (n - 1)) * 100 : null
  }
  return null
}

// Pastille lisible d'une réponse (pour les tableaux)
export function texteReponse(q, valeur) {
  if (valeur === undefined || valeur === null || valeur === '') return ''
  if (Array.isArray(valeur)) return valeur.join(' ; ')
  if (q.type === 'echelle') return ECHELLES[q.echelle]?.libelles?.[Number(valeur) - 1] ?? String(valeur)
  return String(valeur)
}

// Code numérique d'une réponse (pour Excel / graphiques) : échelle 1-5, curseur 0-10,
// choix = rang de l'option (1, 2, 3…), multi = nombre de cases cochées, texte = vide
export function codeReponse(q, valeur) {
  if (valeur === undefined || valeur === null || valeur === '') return null
  if (q.type === 'echelle' || q.type === 'curseur') return Number(valeur)
  if (q.type === 'choix') {
    const i = (q.options || []).indexOf(valeur)
    return i >= 0 ? i + 1 : null
  }
  return null
}

export function nouvelIdQuestion(questions) {
  const pris = new Set(questions.map((q) => q.id))
  let i = questions.length + 1
  while (pris.has(`q${i}`)) i += 1
  return `q${i}`
}
