// =============================================================
//  ENQUÊTE ÉVAL : le questionnaire (échelles, blocs, questions de départ).
//
//  Version 2 : questionnaire de recherche fondé sur la littérature (voir references.js).
//
//  DEUX NIVEAUX DE LECTURE pour chaque question
//   • `texte`  : ce que lit l'élève (10-12 ans) : une seule idée, mots du quotidien,
//                phrase courte, au présent, à la 1re personne, sans double négation ;
//   • `sci`    : sa formulation scientifique : { construit, formulation, refs, note }
//                → affichée dans l'espace enseignant (« vue scientifique »), l'éditeur et l'export.
//
//  CHOIX MÉTHODOLOGIQUES (enfants de 10-12 ans)
//   • Échelles à 5 points entièrement étiquetées et illustrées (visages, barres, ronds) :
//     les enfants comprennent mieux les ancrages verbaux et imagés que les chiffres
//     (Borgers et al., 2000, 2004 ; Mellor & Moore, 2014 ; Lichtenfeld et al., 2012).
//   • Aucun item inversé : avant 12 ans ils produisent un biais de réponse et cassent
//     la structure factorielle (Marsh, 1986 ; Borgers et al., 2004). Chaque bloc a un sens
//     unique (« Haut = … »).
//   • Période de référence explicite (« les évaluations de cette année ») et situation
//     précise (avant / pendant / après) : modèle transactionnel de Zeidner (1998).
//   • Anxiété d'évaluation décomposée selon le modèle à 4 facteurs de la MTAS
//     (Putwain et al., 2021) : inquiétude, interférence cognitive, tension,
//     indicateurs physiologiques ; l'évitement est mesuré à part (corrélat, pas symptôme).
//   • Facteurs retenus = prédicteurs / corrélats établis par les méta-analyses
//     (von der Embse et al., 2018 ; Robson et al., 2023) : pression parentale, sociale et
//     perfectionnisme, efficacité personnelle, préparation et méthodes, métacognition,
//     soutien, coping, climat de classe, exigences d'évaluation, sommeil.
//   • Un item de contrôle d'attention (Meade & Craig, 2012) ; les questions sociodémo-
//     graphiques sont à la fin (menace du stéréotype : Steele & Aronson, 1995).
//   • Les items sont ADAPTÉS (reformulés en français simple, souvent raccourcis) des
//     instruments cités : ce n'est pas une version validée de ces échelles. La fiabilité
//     (α de Cronbach) est recalculée sur vos données dans l'onglet « Méthode ».
//
//  Chaque question : { id, bloc, type, texte, echelle?, options?, ordonne?, actif, sci }
//   type 'echelle'  → 5 niveaux (échelle = clé de ECHELLES), score 1..5
//   type 'curseur'  → curseur de 0 à 10
//   type 'choix'    → un seul choix parmi `options` (ordonne: true = du plus petit au plus grand,
//                     la réponse compte alors dans le score du bloc)
//   type 'multi'    → plusieurs choix possibles parmi `options`
//   type 'texte'    → réponse libre (facultative)
//   controle: n     → item de contrôle d'attention : la bonne réponse est n
// =============================================================

import { CLASSES_PAR_DEFAUT } from './reglages.js'

export const VERSION_QUESTIONNAIRE = 2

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

// sci = définition scientifique du bloc (construit latent, définition opérationnelle, cadre, références)
export const BLOCS = {
  // --- L'anxiété d'évaluation, en 4 composantes (MTAS) ---
  peurs: {
    nom: 'Inquiétudes', couleur: '#c2185b', description: 'Peur de rater, de la mauvaise note et de ce qui suivra', sens: 'Haut = beaucoup d’inquiétudes',
    sci: { construit: 'Anxiété d’évaluation – inquiétude (worry)', definition: 'Composante cognitive : pensées autocentrées et répétitives portant sur l’échec possible et ses conséquences.', cadre: 'Modèle bidimensionnel worry/emotionality ; modèle à 4 facteurs de la MTAS', refs: ['LiebertMorris1967', 'Putwain2021', 'WrenBenson2004', 'CassadyJohnson2002'] },
  },
  interference: {
    nom: 'Trous et concentration', couleur: '#ad1457', description: 'Oublier, ne plus arriver à réfléchir pendant l’évaluation', sens: 'Haut = beaucoup de trous et de distraction',
    sci: { construit: 'Anxiété d’évaluation – interférence cognitive', definition: 'Altération perçue de la mémoire de travail, du rappel et de la concentration pendant l’épreuve.', cadre: 'Théorie du contrôle attentionnel ; MTAS', refs: ['Putwain2021', 'Eysenck2007', 'WrenBenson2004'] },
  },
  ressenti: {
    nom: 'Tension ressentie', couleur: '#e4572e', description: 'Comment je me sens avant et pendant une évaluation', sens: 'Haut = très tendu·e, très stressé·e',
    sci: { construit: 'Anxiété d’évaluation – tension (emotionality)', definition: 'Composante affective : ressenti subjectif de nervosité et de tension aux différentes phases de l’évaluation (anticipation, confrontation).', cadre: 'Modèle transactionnel (Zeidner) ; théorie contrôle-valeur des émotions d’accomplissement (Pekrun)', refs: ['Zeidner1998', 'Pekrun2006', 'Putwain2021', 'Lichtenfeld2012'] },
  },
  corps: {
    nom: 'Signes dans le corps', couleur: '#d1495b', description: 'Ventre, sommeil, cœur', sens: 'Haut = beaucoup de signes dans le corps',
    sci: { construit: 'Anxiété d’évaluation – indicateurs physiologiques perçus', definition: 'Perception de l’activation autonome et plaintes somatiques associées à l’évaluation.', cadre: 'CTAS « autonomic reactions » ; MTAS ; checklist HBSC', refs: ['WrenBenson2004', 'Putwain2021', 'Haugland2001'] },
  },
  evitement: {
    nom: 'Envie d’éviter', couleur: '#8e3b5b', description: 'Vouloir rester à la maison, repousser le moment d’étudier', sens: 'Haut = beaucoup d’évitement',
    sci: { construit: 'Évitement (coping d’évitement) et procrastination', definition: 'Tendances comportementales à se soustraire à la situation d’évaluation ou à sa préparation ; corrélat de l’anxiété d’évaluation (mesuré hors de l’indice de stress).', cadre: 'Coping d’évitement', refs: ['vonderEmbse2018', 'Zeidner1998', 'SkinnerZimmerGembeck2007'] },
  },
  // --- La pression ---
  pression_parents: {
    nom: 'Pression des parents', couleur: '#7b5ea7', description: 'Attentes, déception, récompenses ou punitions, affection selon les notes', sens: 'Haut = forte pression ressentie à la maison',
    sci: { construit: 'Pression parentale perçue à la réussite', definition: 'Perception par l’enfant d’attentes élevées et d’un contrôle conditionnel : réactions négatives à l’échec, conséquences et considération contingentes aux résultats.', cadre: 'Contrôle psychologique parental ; considération conditionnelle (théorie de l’autodétermination)', refs: ['Barber1996', 'Assor2004', 'vonderEmbse2018'] },
  },
  pression_pairs: {
    nom: 'Pression des autres élèves', couleur: '#9b6bb5', description: 'Regard des autres, comparaison, peur d’avoir l’air nul·le', sens: 'Haut = forte pression sociale',
    sci: { construit: 'Pression évaluative sociale (pairs)', definition: 'Crainte d’une évaluation négative par les pairs (humiliation sociale) et tendance à la comparaison sociale ascendante.', cadre: 'Comparaison sociale ; effet gros poisson-petit bassin ; TAICA « social humiliation »', refs: ['Festinger1954', 'Marsh1987', 'Lowe2008', 'FriedmanBendasJacob1997'] },
  },
  pression_soi: {
    nom: 'Pression que je me mets', couleur: '#5b4b8a', description: 'Vouloir être parfait·e, s’en vouloir pour une erreur', sens: 'Haut = élève très exigeant·e avec soi-même',
    sci: { construit: 'Perfectionnisme orienté vers soi et autocritique', definition: 'Standards personnels élevés et réactions autocritiques face à l’erreur ou à une performance jugée insuffisante.', cadre: 'Modèle multidimensionnel du perfectionnisme (Hewitt & Flett) – CAPS', refs: ['Flett2016', 'Conroy2002'] },
  },
  // --- Les ressources ---
  preparation: {
    nom: 'Préparation', couleur: '#2a9d8f', description: 'Étudier, à l’avance, assez longtemps, en planifiant', sens: 'Haut = se prépare beaucoup et tôt',
    sci: { construit: 'Préparation : investissement et gestion du temps d’étude', definition: 'Fréquence, précocité, durée et planification de l’étude avant une évaluation (phase de préparation de l’autorégulation).', cadre: 'Apprentissage autorégulé (Zimmerman) ; MSLQ « time and study environment »', refs: ['Zimmerman2002', 'PintrichDeGroot1990', 'Dunlosky2013'] },
  },
  autoeval: {
    nom: 'Évaluer sa préparation', couleur: '#1f8a70', description: 'Se sentir prêt·e, savoir juger si on connaît sa leçon', sens: 'Haut = se sent prêt·e et sait juger sa préparation',
    sci: { construit: 'Métacognition : jugement de préparation (monitoring) et calibration', definition: 'Capacité perçue à juger son propre niveau de maîtrise avant l’épreuve et sentiment d’être prêt·e. La question « surprise » (non comptée) renseigne la calibration (sur- ou sous-confiance).', cadre: 'Métacognition et calibration ; illusions de maîtrise (fluence)', refs: ['DunloskyRawson2012', 'Bjork2013', 'Zimmerman2002'] },
  },
  methodes: {
    nom: 'Méthodes de travail', couleur: '#21867a', description: 'S’interroger, étudier en plusieurs fois, expliquer, revoir ses erreurs', sens: 'Haut = utilise des méthodes efficaces',
    sci: { construit: 'Stratégies d’étude à forte utilité', definition: 'Fréquence d’utilisation des techniques d’étude dont l’efficacité est la mieux établie (auto-test, pratique distribuée, auto-explication, usage du feedback), connaissance des stratégies et structuration de l’environnement d’étude. Les techniques peu efficaces (relecture, recopie, surlignage) sont relevées à part (inventaire, non compté).', cadre: 'Utilité des techniques d’apprentissage (Dunlosky et al.) ; apprentissage autorégulé', refs: ['Dunlosky2013', 'Bjork2013', 'HattieTimperley2007', 'PintrichDeGroot1990'] },
  },
  confiance: {
    nom: 'Confiance', couleur: '#3b82c4', description: 'Se sentir capable, bon·ne à l’école, comprendre en classe', sens: 'Haut = confiant·e',
    sci: { construit: 'Sentiment d’efficacité personnelle et concept de soi scolaires', definition: 'Croyance en sa capacité à réussir les tâches scolaires et perception globale de sa compétence scolaire.', cadre: 'Théorie sociocognitive (Bandura) ; PALS « academic efficacy » ; SDQ-I', refs: ['Bandura1997', 'Midgley2000', 'Marsh1990'] },
  },
  soutien: {
    nom: 'Soutien', couleur: '#43a047', description: 'Parents, enseignant·e et camarades qui rassurent ou aident, oser demander', sens: 'Haut = se sent bien soutenu·e',
    sci: { construit: 'Soutien social perçu et recherche d’aide', definition: 'Soutien émotionnel et instrumental perçu de la part des parents, de l’enseignant·e et des camarades ; disposition à solliciter de l’aide.', cadre: 'CASSS (sources multiples de soutien) ; recherche d’aide adaptative', refs: ['MaleckiDemaray2002', 'RyanPintrich1997'] },
  },
  strategies: {
    nom: 'Façons de se calmer', couleur: '#2e7d32', description: 'Respirer, s’encourager, commencer par ce qu’on sait', sens: 'Haut = utilise des stratégies pour gérer le stress',
    sci: { construit: 'Coping adaptatif face au stress évaluatif', definition: 'Stratégies d’ajustement engagées : régulation émotionnelle (respiration), restructuration cognitive (auto-instructions positives), résolution de problème pendant l’épreuve.', cadre: 'Développement du coping ; SRCM', refs: ['CauseyDubow1992', 'Compas2001', 'SkinnerZimmerGembeck2007'] },
  },
  climat: {
    nom: 'Climat de classe', couleur: '#00897b', description: 'Droit à l’erreur, importance de progresser', sens: 'Haut = climat qui rassure face à l’erreur',
    sci: { construit: 'Climat d’erreur positif et structure de buts de maîtrise perçus', definition: 'Perception d’une tolérance à l’erreur dans la classe et d’une valorisation du progrès plutôt que de la comparaison.', cadre: 'Climat d’erreur (Steuer et al.) ; théorie des buts d’accomplissement (Ames ; PALS)', refs: ['Steuer2013', 'Ames1992', 'Midgley2000'] },
  },
  // --- Les contraintes ---
  ecole: {
    nom: 'Conditions d’évaluation', couleur: '#e9a23b', description: 'Trop d’évaluations, manque de temps, consignes, menaces, CEB', sens: 'Haut = conditions vécues comme pesantes',
    sci: { construit: 'Exigences évaluatives perçues', definition: 'Charge et pression temporelle perçues, clarté des consignes, enjeux perçus (épreuve certificative) et appels à la peur des adultes.', cadre: 'Prédicteurs situationnels de l’anxiété d’évaluation : difficulté et enjeux perçus ; appels à la peur', refs: ['vonderEmbse2018', 'PutwainBest2011', 'PutwainRemedios2014'] },
  },
  mode_vie: {
    nom: 'Rythme de vie', couleur: '#607d8b', description: 'Heure du coucher, écrans, fatigue', sens: 'Haut = rythme chargé (coucher tard, beaucoup d’écrans, fatigue)',
    sci: { construit: 'Hygiène de vie : sommeil et écrans', definition: 'Heure de coucher, temps d’écran récréatif (dont au coucher) et somnolence diurne, facteurs de vulnérabilité au stress.', cadre: 'Recommandations de sommeil pédiatrique ; écrans et sommeil', refs: ['Paruthi2016', 'HaleGuan2015'] },
  },
  contexte: {
    nom: 'Contexte', couleur: '#8a8f98', description: 'Matière, type d’évaluation, aide souhaitée, genre (ne fait pas partie d’un indice)', sens: '',
    sci: { construit: 'Variables descriptives et de regroupement', definition: 'Variables catégorielles servant à comparer des sous-groupes ; non agrégées en indice.', cadre: '', refs: [] },
  },
}

// Blocs qui donnent un indice 0-100 (le « contexte » n'en donne pas)
export const BLOCS_INDICE = ['peurs', 'interference', 'ressenti', 'corps', 'evitement', 'pression_parents', 'pression_pairs', 'pression_soi', 'preparation', 'autoeval', 'methodes', 'confiance', 'soutien', 'strategies', 'climat', 'ecole', 'mode_vie']

// Indices « composés » : moyenne de toutes les questions des blocs listés.
// `stress` = l'anxiété d'évaluation globale (sert aux profils et aux corrélations).
export const COMPOSITES = {
  stress: {
    nom: 'STRESS (global)', couleur: '#e4572e', blocs: ['peurs', 'interference', 'ressenti', 'corps'], sens: 'Haut = très stressé·e (inquiétudes + trous + tension + corps)',
    sci: { construit: 'Anxiété d’évaluation (score global)', definition: 'Score de second ordre agrégeant les quatre composantes de la MTAS (inquiétude, interférence cognitive, tension, indicateurs physiologiques).', cadre: 'Modèle hiérarchique de la MTAS', refs: ['Putwain2021', 'Zeidner1998'] },
  },
  pression: {
    nom: 'PRESSION (globale)', couleur: '#7b5ea7', blocs: ['pression_parents', 'pression_pairs', 'pression_soi'], sens: 'Haut = forte pression (parents + autres élèves + soi)',
    sci: { construit: 'Pression à la performance perçue (score global)', definition: 'Agrégat des sources de pression : parentale, sociale (pairs) et autoimposée (perfectionnisme).', cadre: '', refs: ['Assor2004', 'Flett2016', 'Lowe2008'] },
  },
}

// Tous les indices, dans l'ordre d'affichage
export const INDICES = ['stress', 'peurs', 'interference', 'ressenti', 'corps', 'evitement', 'pression', 'pression_parents', 'pression_pairs', 'pression_soi', 'preparation', 'autoeval', 'methodes', 'confiance', 'soutien', 'strategies', 'climat', 'ecole', 'mode_vie']
export const nomIndice = (cle) => COMPOSITES[cle]?.nom || BLOCS[cle]?.nom || cle
export const couleurIndice = (cle) => COMPOSITES[cle]?.couleur || BLOCS[cle]?.couleur || '#8a8f98'
export const sensIndice = (cle) => COMPOSITES[cle]?.sens || BLOCS[cle]?.sens || ''
export const scienceIndice = (cle) => COMPOSITES[cle]?.sci || BLOCS[cle]?.sci || null

export const TYPES = {
  echelle: 'Échelle à 5 niveaux',
  curseur: 'Curseur de 0 à 10',
  choix: 'Un seul choix',
  multi: 'Plusieurs choix',
  texte: 'Réponse libre',
}

// Q(id, bloc, type, texte enfant, options, sci)
const Q = (id, bloc, type, texte, extra = {}, sci = null) => ({ id, bloc, type, texte, actif: true, ...extra, ...(sci ? { sci } : {}) })
// S(construit, formulation scientifique, références, note méthodologique)
const S = (construit, formulation, refs = [], note = '') => ({ construit, formulation, refs, ...(note ? { note } : {}) })
const FREQ = { echelle: 'frequence' }
const ACC = { echelle: 'accord' }
const STR = { echelle: 'stress' }

// Banque complète (74 questions). Par défaut, seule la forme courte est affichée (voir plus bas).
const BANQUE = [
  // ---------- TENSION RESSENTIE (affectif) ----------
  Q('stress_global', 'ressenti', 'curseur', 'Quand il y a une évaluation, es-tu stressé·e ? Montre-le avec le curseur.', { aide: ['Pas du tout stressé·e', 'Très très stressé·e'] },
    S('Anxiété d’évaluation globale (trait)', 'Intensité auto-rapportée de l’anxiété habituellement ressentie face aux évaluations, sur une échelle visuelle analogique de 0 à 10.', ['Zeidner1998', 'Lichtenfeld2012'], 'Item d’ancrage global, placé en premier pour recueillir une impression spontanée.')),
  Q('stress_veille', 'ressenti', 'echelle', 'Le soir avant une évaluation, comment te sens-tu ?', STR,
    S('Tension – phase d’anticipation', 'Anxiété d’état anticipatoire ressentie la veille d’une évaluation.', ['Zeidner1998', 'Lichtenfeld2012'])),
  Q('stress_pendant', 'ressenti', 'echelle', 'Pendant une évaluation, comment te sens-tu ?', STR,
    S('Tension – phase de confrontation', 'Anxiété d’état ressentie pendant la passation de l’épreuve.', ['Zeidner1998', 'Putwain2021'])),
  Q('connait_stresse', 'ressenti', 'echelle', 'Même quand j’ai bien étudié, je suis stressé·e avant une évaluation.', FREQ,
    S('Tension indépendante de la préparation', 'Anxiété d’évaluation persistante malgré une préparation jugée suffisante (adapté de PISA 2015 : « Even if I am well prepared for a test I feel very anxious »).', ['OECD2017'], 'Permet de distinguer une anxiété « dispositionnelle » d’une anxiété liée au manque de préparation.')),

  // ---------- SIGNES DANS LE CORPS (physiologique) ----------
  Q('ventre', 'corps', 'echelle', 'Avant une évaluation, j’ai mal au ventre.', FREQ,
    S('Plainte somatique gastro-intestinale', 'Fréquence des douleurs abdominales anticipatoires liées à l’évaluation.', ['Haugland2001', 'WrenBenson2004'], 'Une seule plainte par item (pas d’item double).')),
  Q('sommeil', 'corps', 'echelle', 'La nuit avant une évaluation, j’ai du mal à m’endormir.', FREQ,
    S('Difficultés d’endormissement anticipatoires', 'Fréquence des troubles de l’endormissement la nuit précédant une évaluation.', ['Haugland2001', 'Putwain2021'])),
  Q('coeur', 'corps', 'echelle', 'Pendant une évaluation, mon cœur bat très vite.', FREQ,
    S('Activation autonome perçue', 'Perception d’une accélération du rythme cardiaque en situation d’évaluation (indicateur physiologique).', ['WrenBenson2004', 'Putwain2021'])),

  // ---------- INQUIÉTUDES (cognitif : worry) ----------
  Q('peur_note', 'peurs', 'echelle', 'J’ai peur d’avoir une mauvaise note.', FREQ,
    S('Inquiétude relative au résultat', 'Fréquence de l’inquiétude anticipatoire concernant l’obtention d’un mauvais résultat (adapté de PISA 2015 : « I worry that I will get poor grades at school »).', ['OECD2017', 'LiebertMorris1967'])),
  Q('peur_rater', 'peurs', 'echelle', 'Avant une évaluation, je pense que je vais rater.', FREQ,
    S('Attentes d’échec', 'Pensées automatiques négatives d’échec anticipé avant l’épreuve.', ['WrenBenson2004', 'CassadyJohnson2002'])),
  Q('peur_suite', 'peurs', 'echelle', 'J’ai peur de ce qui va se passer si je rate.', FREQ,
    S('Inquiétude quant aux conséquences de l’échec', 'Préoccupation pour les conséquences (sociales, familiales, scolaires) d’un échec.', ['Putwain2021', 'Conroy2002'])),

  // ---------- TROUS ET CONCENTRATION (interférence cognitive) ----------
  Q('trou', 'interference', 'echelle', 'Pendant une évaluation, j’oublie des choses que je savais bien.', FREQ,
    S('Interférence cognitive – blocage du rappel', 'Fréquence des « trous de mémoire » perçus en situation d’évaluation pour des contenus maîtrisés.', ['Putwain2021', 'Eysenck2007'])),
  Q('concentration', 'interference', 'echelle', 'Pendant une évaluation, j’ai du mal à me concentrer.', FREQ,
    S('Interférence cognitive – attention', 'Difficultés de concentration perçues pendant l’épreuve (capture attentionnelle par la menace).', ['Eysenck2007', 'Putwain2021'])),
  Q('tete_vide', 'interference', 'echelle', 'Pendant une évaluation, j’ai l’impression d’avoir la tête vide.', FREQ,
    S('Interférence cognitive – blocage de la pensée', 'Sentiment d’incapacité momentanée à réfléchir pendant l’épreuve (« blanc »).', ['WrenBenson2004', 'Putwain2021'])),

  // ---------- ENVIE D'ÉVITER ----------
  Q('eviter', 'evitement', 'echelle', 'Le jour d’une évaluation, j’aimerais rester à la maison.', FREQ,
    S('Évitement de la situation d’évaluation', 'Désir de se soustraire physiquement à l’évaluation (évitement comportemental).', ['vonderEmbse2018', 'SkinnerZimmerGembeck2007'])),
  Q('repousser', 'evitement', 'echelle', 'Je repousse le moment d’étudier parce que ça me stresse.', FREQ,
    S('Procrastination motivée par l’anxiété', 'Report de l’étude attribué par l’élève au stress (évitement de la tâche).', ['vonderEmbse2018', 'Zeidner1998'])),

  // ---------- PRESSION DES PARENTS ----------
  Q('parents_attentes', 'pression_parents', 'echelle', 'Mes parents veulent que j’aie de très bonnes notes.', ACC,
    S('Attentes parentales de réussite perçues', 'Niveau d’exigence scolaire perçu chez les parents.', ['vonderEmbse2018', 'Barber1996'], 'Des attentes élevées ne sont pas néfastes en soi : à interpréter avec les items de réaction et de contingence.')),
  Q('parents_decus', 'pression_parents', 'echelle', 'Quand j’ai une mauvaise note, mes parents sont fâchés ou déçus.', FREQ,
    S('Réaction parentale négative à l’échec', 'Perception de critiques, de colère ou de déception parentales consécutives à un mauvais résultat.', ['Barber1996', 'Assor2004'])),
  Q('parents_recompense', 'pression_parents', 'echelle', 'Mes parents me donnent une récompense ou une punition selon mes notes.', FREQ,
    S('Contingence externe des conséquences', 'Récompenses et sanctions conditionnées par la performance (contrôle externe).', ['Assor2004'])),
  Q('parents_gentils', 'pression_parents', 'echelle', 'Mes parents sont plus gentils avec moi quand j’ai de bonnes notes.', FREQ,
    S('Considération parentale conditionnelle positive', 'Affection et approbation parentales perçues comme dépendantes de la réussite scolaire.', ['Assor2004'])),

  // ---------- PRESSION DES AUTRES ÉLÈVES ----------
  Q('copains', 'pression_pairs', 'echelle', 'J’ai peur de ce que les autres élèves pensent de mes notes.', FREQ,
    S('Crainte de l’évaluation négative par les pairs', 'Préoccupation pour le jugement des pairs sur ses résultats.', ['Lowe2008', 'FriedmanBendasJacob1997'])),
  Q('comparaison', 'pression_pairs', 'echelle', 'Je compare mes notes avec celles des autres élèves.', FREQ,
    S('Comparaison sociale', 'Fréquence de la comparaison de ses résultats à ceux des pairs.', ['Festinger1954', 'Marsh1987'])),
  Q('air_nul', 'pression_pairs', 'echelle', 'J’ai peur d’avoir l’air nul·le devant la classe si je me trompe.', FREQ,
    S('Humiliation sociale anticipée', 'Crainte d’être dévalorisé·e devant le groupe-classe en cas d’erreur.', ['Lowe2008', 'Midgley2000'], 'Proche des buts d’évitement de la performance (PALS).')),

  // ---------- PRESSION QUE JE ME METS ----------
  Q('moi_pression', 'pression_soi', 'echelle', 'Je me mets la pression pour réussir.', ACC,
    S('Pression autoimposée', 'Exigence de réussite que l’élève s’impose à lui-même.', ['Flett2016'])),
  Q('parfait', 'pression_soi', 'echelle', 'Même avec une bonne note, je suis déçu·e si ce n’est pas la meilleure.', ACC,
    S('Perfectionnisme orienté vers soi – standards', 'Insatisfaction face à une performance élevée mais non maximale.', ['Flett2016'])),
  Q('erreur', 'pression_soi', 'echelle', 'Quand je fais une erreur, je m’en veux beaucoup.', ACC,
    S('Autocritique face à l’erreur', 'Intensité des réactions autocritiques consécutives à une erreur.', ['Flett2016', 'Conroy2002'])),

  // ---------- PRÉPARATION ----------
  Q('etude_freq', 'preparation', 'echelle', 'Avant une évaluation, j’étudie à la maison.', FREQ,
    S('Fréquence de l’étude', 'Fréquence de l’étude à domicile en vue d’une évaluation.', ['Zimmerman2002'])),
  Q('etude_quand', 'preparation', 'choix', 'Je commence à étudier…',
    { options: ['Je n’étudie pas', 'Le matin même', 'La veille', '2 ou 3 jours avant', 'Une semaine avant ou plus'], ordonne: true },
    S('Précocité de l’étude', 'Délai entre le début de l’étude et l’évaluation (indicateur de planification et de pratique distribuée).', ['Dunlosky2013', 'Zimmerman2002'])),
  Q('etude_temps', 'preparation', 'choix', 'Quand j’étudie, je reste combien de temps ?',
    { options: ['Je n’étudie pas', 'Moins de 15 minutes', 'Entre 15 et 30 minutes', 'Entre 30 minutes et 1 heure', 'Plus d’1 heure'], ordonne: true },
    S('Durée de l’étude', 'Durée déclarée d’une séance d’étude.', ['PintrichDeGroot1990'], 'Durée auto-estimée : imprécise à cet âge, à interpréter en ordre de grandeur.')),
  Q('planning', 'preparation', 'echelle', 'Je prévois à l’avance quand je vais étudier.', ACC,
    S('Planification de l’étude', 'Anticipation et organisation temporelle de l’étude (phase de préparation de l’autorégulation).', ['Zimmerman2002', 'PintrichDeGroot1990'])),
  Q('sait_quoi', 'preparation', 'echelle', 'Je sais ce qui sera demandé dans l’évaluation.', ACC,
    S('Clarté perçue des attentes', 'Connaissance perçue des contenus et des exigences de l’évaluation à venir.', ['Zimmerman2002', 'Ames1992'])),
  // Repère les élèves qui « n'ont pas besoin d'étudier » : ne compte pas dans l'indice
  Q('besoin', 'preparation', 'echelle', 'Je comprends vite en classe, je n’ai pas besoin d’étudier beaucoup.', { ...ACC, scoreBloc: false },
    S('Besoin d’étude perçu', 'Croyance de l’élève qu’une compréhension en classe dispense d’étude personnelle.', ['Bjork2013'], 'Non compté dans l’indice : sert à interpréter le profil « serein sans étudier ».')),

  // ---------- ÉVALUER SA PRÉPARATION (métacognition) ----------
  Q('pret', 'autoeval', 'echelle', 'Le jour de l’évaluation, je me sens prêt·e.', ACC,
    S('Sentiment subjectif de préparation', 'Jugement global de préparation avant l’épreuve.', ['Zimmerman2002', 'DunloskyRawson2012'])),
  Q('sait_si_pret', 'autoeval', 'echelle', 'Avant l’évaluation, je sais dire si je connais bien ma leçon ou pas.', ACC,
    S('Monitoring métacognitif perçu', 'Capacité perçue à évaluer son propre niveau de maîtrise avant l’épreuve (jugement d’apprentissage).', ['DunloskyRawson2012', 'Bjork2013'])),
  Q('verifie', 'autoeval', 'echelle', 'Avant l’évaluation, je vérifie que je sais vraiment, sans regarder ma leçon.', FREQ,
    S('Contrôle de la maîtrise par le rappel', 'Recours à un critère objectif (rappel sans support) pour juger sa préparation, plutôt qu’à la familiarité.', ['Bjork2013', 'Dunlosky2013'])),
  Q('comment_sais', 'autoeval', 'multi', 'Comment sais-tu que tu es prêt·e pour une évaluation ? (tu peux en choisir plusieurs)',
    { options: ['Quand je relis, tout me semble connu', 'Je me pose des questions et je trouve les réponses', 'Quelqu’un m’interroge et je réponds bien', 'Je refais des exercices sans erreur', 'J’ai passé beaucoup de temps à étudier', 'Je ne sais pas'] },
    S('Indices utilisés pour juger sa préparation', 'Inventaire des indices de jugement métacognitif : familiarité/fluence (peu fiable), réussite au rappel ou à l’exercice (fiable), temps passé (peu fiable).', ['Bjork2013', 'DunloskyRawson2012'], 'Non agrégé : décrit la qualité des critères de jugement.')),
  Q('surprise_note', 'autoeval', 'choix', 'Quand je reçois ma note, elle est souvent…',
    { options: ['Plus basse que ce que je pensais', 'Comme je pensais', 'Plus haute que ce que je pensais', 'Je ne sais pas'] },
    S('Calibration métacognitive perçue', 'Écart perçu entre la performance anticipée et la performance obtenue : surconfiance (note plus basse), calibration (comme prévu), sous-confiance (note plus haute).', ['DunloskyRawson2012'], 'Catégoriel, non compté dans l’indice : à croiser avec le stress (comparaison de groupes).')),

  // ---------- CONTRÔLE D'ATTENTION ----------
  Q('attention', 'contexte', 'echelle', 'Petit jeu de lecture : pour cette question, touche « Souvent ».', { ...FREQ, controle: 4 },
    S('Item de contrôle d’attention (réponse imposée)', 'Item à réponse instruite permettant de repérer les réponses données sans lire.', ['MeadeCraig2012'], 'Ne mesure aucun construit ; signalé dans la qualité des données.')),

  // ---------- MÉTHODES DE TRAVAIL ----------
  Q('comment_etudie', 'methodes', 'multi', 'Pour étudier, qu’est-ce que tu fais ? (tu peux en choisir plusieurs)',
    { options: ['Je relis ma leçon', 'Je recopie ou je résume ma leçon', 'Je surligne', 'Je fais des fiches ou des dessins', 'Je me pose des questions à moi-même', 'Quelqu’un m’interroge', 'Je refais des exercices', 'J’explique la leçon avec mes mots', 'Je n’étudie pas'] },
    S('Inventaire des techniques d’étude', 'Techniques déclarées, classées selon leur utilité (Dunlosky et al., 2013) : faible (relecture, résumé, surlignage), modérée (auto-explication), élevée (auto-test, interrogation par autrui, exercices de récupération).', ['Dunlosky2013'], 'Non agrégé ; permet de compter les techniques efficaces vs peu efficaces.')),
  Q('teste', 'methodes', 'echelle', 'Pour étudier, je m’interroge moi-même, sans regarder ma leçon.', FREQ,
    S('Pratique de récupération (auto-test)', 'Fréquence de l’auto-interrogation sans support, technique à forte utilité.', ['Dunlosky2013', 'Bjork2013'])),
  Q('plusieurs_fois', 'methodes', 'echelle', 'J’étudie un peu chaque jour, plutôt que tout la veille.', FREQ,
    S('Pratique distribuée', 'Répartition de l’étude sur plusieurs séances espacées (vs étude massée), technique à forte utilité.', ['Dunlosky2013'])),
  Q('expliquer', 'methodes', 'echelle', 'J’explique la leçon avec mes mots, à moi ou à quelqu’un.', FREQ,
    S('Auto-explication / élaboration', 'Reformulation active du contenu, technique d’utilité modérée.', ['Dunlosky2013'])),
  Q('exercices', 'methodes', 'echelle', 'Je refais des exercices sans regarder la correction.', FREQ,
    S('Pratique de récupération par exercices', 'Entraînement par résolution d’exercices sans support.', ['Dunlosky2013'])),
  Q('revoir_erreurs', 'methodes', 'echelle', 'Je regarde mes erreurs pour comprendre et ne plus les refaire.', FREQ,
    S('Utilisation du feedback', 'Analyse des erreurs et prise en compte du retour pour réguler l’apprentissage.', ['HattieTimperley2007', 'Zimmerman2002'])),
  Q('endroit_calme', 'methodes', 'echelle', 'J’étudie dans un endroit calme, sans écran.', FREQ,
    S('Structuration de l’environnement d’étude', 'Gestion de l’environnement d’étude et réduction des distracteurs.', ['PintrichDeGroot1990', 'Zimmerman2002'])),
  Q('methode', 'methodes', 'echelle', 'Je sais comment faire pour bien étudier.', ACC,
    S('Connaissance métacognitive des stratégies', 'Connaissance déclarative et procédurale perçue des stratégies d’étude.', ['Zimmerman2002', 'Bjork2013'])),
  Q('qui_aide', 'methodes', 'choix', 'Qui t’aide le plus à étudier ?',
    { options: ['Personne, je fais seul·e', 'Mes parents', 'Mon frère ou ma sœur', 'Quelqu’un d’autre', 'Je n’étudie pas'] },
    S('Source principale d’aide à l’étude', 'Personne ressource principale lors de l’étude à domicile.', ['MaleckiDemaray2002'], 'Catégoriel, non compté dans l’indice.')),

  // ---------- CONFIANCE ----------
  Q('bon_ecole', 'confiance', 'echelle', 'Je suis bon·ne à l’école.', ACC,
    S('Concept de soi scolaire général', 'Perception globale de sa compétence scolaire.', ['Marsh1990'])),
  Q('capable', 'confiance', 'echelle', 'Si j’essaie, je peux réussir même les exercices difficiles.', ACC,
    S('Sentiment d’efficacité personnelle scolaire', 'Croyance en sa capacité à réussir des tâches difficiles moyennant l’effort (adapté de PALS : « I can do even the hardest work in this class if I try »).', ['Midgley2000', 'Bandura1997'])),
  Q('comprends', 'confiance', 'echelle', 'Je comprends bien les leçons en classe.', ACC,
    S('Compétence perçue en classe', 'Perception de sa compréhension des apprentissages en classe.', ['Marsh1990', 'Bandura1997'])),
  Q('resultats', 'confiance', 'choix', 'En général, mes résultats sont…',
    { options: ['Difficiles', 'Un peu justes', 'Moyens', 'Bons', 'Très bons'], ordonne: true },
    S('Niveau de réussite auto-estimé', 'Estimation par l’élève de son niveau habituel de résultats (proxy de la performance antérieure).', ['Marsh1990'], 'Auto-estimation : peut être croisée avec les résultats réels si l’école les ajoute à l’export.')),

  // ---------- SOUTIEN ----------
  Q('parents_rassurent', 'soutien', 'echelle', 'Avant une évaluation, mes parents me rassurent.', FREQ,
    S('Soutien émotionnel parental', 'Soutien émotionnel perçu de la part des parents en période d’évaluation.', ['MaleckiDemaray2002'])),
  Q('prof_rassure', 'soutien', 'echelle', 'Avant une évaluation, mon enseignant·e me rassure.', FREQ,
    S('Soutien émotionnel de l’enseignant·e', 'Soutien émotionnel perçu de la part de l’enseignant·e.', ['MaleckiDemaray2002'])),
  Q('camarades_aident', 'soutien', 'echelle', 'Mes camarades de classe m’aident quand je ne comprends pas.', FREQ,
    S('Soutien instrumental des pairs', 'Aide perçue de la part des camarades de classe.', ['MaleckiDemaray2002'])),
  Q('oser', 'soutien', 'echelle', 'Quand je ne comprends pas, j’ose demander de l’aide.', ACC,
    S('Recherche d’aide adaptative', 'Disposition à solliciter de l’aide en cas de difficulté (vs évitement de la recherche d’aide).', ['RyanPintrich1997'])),

  // ---------- FAÇONS DE SE CALMER (coping) ----------
  Q('respirer', 'strategies', 'echelle', 'Quand je suis stressé·e, je respire calmement pour me calmer.', FREQ,
    S('Coping – régulation émotionnelle', 'Recours à la respiration ou à la relaxation pour réguler le stress.', ['Compas2001', 'SkinnerZimmerGembeck2007'])),
  Q('encourager', 'strategies', 'echelle', 'Je me dis des phrases qui m’encouragent, comme « Je peux y arriver ».', FREQ,
    S('Coping – restructuration cognitive', 'Auto-instructions positives pour réévaluer la menace.', ['Compas2001', 'CauseyDubow1992'])),
  Q('commencer_facile', 'strategies', 'echelle', 'Pendant une évaluation, je commence par ce que je sais faire.', FREQ,
    S('Coping – résolution de problème pendant l’épreuve', 'Stratégie de passation orientée vers la tâche.', ['CauseyDubow1992', 'SkinnerZimmerGembeck2007'])),

  // ---------- CLIMAT DE CLASSE ----------
  Q('droit_erreur', 'climat', 'echelle', 'Dans ma classe, on a le droit de se tromper.', ACC,
    S('Tolérance à l’erreur perçue', 'Perception que l’erreur est acceptée dans la classe (climat d’erreur).', ['Steuer2013'])),
  Q('erreurs_apprendre', 'climat', 'echelle', 'Mon enseignant·e dit que les erreurs aident à apprendre.', ACC,
    S('Fonctionnalité de l’erreur pour l’apprentissage', 'Perception que l’enseignant·e présente l’erreur comme une occasion d’apprendre.', ['Steuer2013'])),
  Q('progresser', 'climat', 'echelle', 'Dans ma classe, ce qui compte le plus, c’est de progresser.', ACC,
    S('Structure de buts de maîtrise perçue', 'Perception d’une classe valorisant le progrès individuel plutôt que la comparaison (adapté de PALS, « classroom mastery goal structure »).', ['Ames1992', 'Midgley2000'])),

  // ---------- CONDITIONS D'ÉVALUATION ----------
  Q('trop_evals', 'ecole', 'echelle', 'Il y a trop d’évaluations la même semaine.', ACC,
    S('Charge évaluative perçue', 'Perception d’une concentration excessive d’évaluations.', ['vonderEmbse2018'])),
  Q('manque_temps', 'ecole', 'echelle', 'Pendant une évaluation, je manque de temps pour finir.', FREQ,
    S('Pression temporelle perçue', 'Fréquence du manque de temps perçu pendant les épreuves.', ['vonderEmbse2018', 'Eysenck2007'])),
  Q('consignes', 'ecole', 'echelle', 'Les consignes des évaluations sont difficiles à comprendre.', FREQ,
    S('Difficulté perçue / clarté des consignes', 'Difficulté perçue de compréhension des consignes d’évaluation.', ['vonderEmbse2018'], 'La difficulté perçue est l’un des prédicteurs les plus robustes de l’anxiété d’évaluation.')),
  Q('menaces', 'ecole', 'echelle', 'Des adultes me disent que si je ne travaille pas, je vais rater.', FREQ,
    S('Appels à la peur perçus', 'Fréquence perçue des messages d’adultes soulignant les conséquences de l’échec (fear appeals).', ['PutwainBest2011', 'PutwainRemedios2014'])),
  Q('ceb', 'ecole', 'echelle', 'Le CEB me fait peur.', ACC,
    S('Enjeux perçus d’une épreuve certificative', 'Menace perçue associée au Certificat d’études de base (épreuve externe à enjeux élevés, FWB).', ['vonderEmbse2018'], 'Spécifique au contexte belge francophone (P5-P6).')),

  // ---------- RYTHME DE VIE ----------
  Q('coucher', 'mode_vie', 'choix', 'En semaine, je vais au lit vers…',
    { options: ['Avant 20 h 30', 'Entre 20 h 30 et 21 h', 'Entre 21 h et 21 h 30', 'Entre 21 h 30 et 22 h', 'Après 22 h'], ordonne: true },
    S('Heure de coucher en semaine', 'Heure de coucher déclarée (proxy de la durée de sommeil ; recommandation 6-12 ans : 9 à 12 h de sommeil).', ['Paruthi2016'], 'L’heure de coucher est plus fiable que la durée de sommeil auto-estimée par l’enfant.')),
  Q('ecrans', 'mode_vie', 'choix', 'Chaque jour, je suis sur un écran (télé, tablette, jeux, téléphone)…',
    { options: ['Moins d’1 heure', '1 à 2 heures', '2 à 3 heures', 'Plus de 3 heures'], ordonne: true },
    S('Temps d’écran récréatif quotidien', 'Durée quotidienne déclarée d’usage récréatif des écrans.', ['HaleGuan2015'])),
  Q('ecran_lit', 'mode_vie', 'echelle', 'Le soir, dans mon lit, je regarde un écran.', FREQ,
    S('Usage des écrans au coucher', 'Fréquence de l’exposition aux écrans au moment du coucher.', ['HaleGuan2015'])),
  Q('fatigue', 'mode_vie', 'echelle', 'Je suis fatigué·e à l’école.', FREQ,
    S('Somnolence diurne', 'Fréquence de la fatigue ressentie en classe.', ['Paruthi2016'])),

  // ---------- CONTEXTE (à la fin) ----------
  Q('matiere', 'contexte', 'multi', 'Dans quels cours es-tu le plus stressé·e pour une évaluation ? (tu peux en choisir plusieurs)',
    { options: ['Maths', 'Français', 'Éveil (sciences, géo, histoire)', 'Néerlandais', 'Autre', 'Aucun'] },
    S('Spécificité disciplinaire de l’anxiété', 'Domaines disciplinaires associés à l’anxiété d’évaluation la plus élevée.', ['Pekrun2006'], 'Les émotions d’accomplissement sont en partie spécifiques au domaine.')),
  Q('type_eval', 'contexte', 'choix', 'Quelle évaluation te stresse le plus ?',
    { options: ['Le contrôle surprise', 'L’évaluation prévue à l’avance', 'La dictée', 'L’oral (devant la classe)', 'L’examen de fin de période', 'Aucune'] },
    S('Format d’évaluation le plus anxiogène', 'Format d’évaluation perçu comme le plus anxiogène.', ['Zeidner1998'])),
  Q('apaiser', 'contexte', 'multi', 'Qu’est-ce qui t’aiderait à être plus calme ? (tu peux en choisir plusieurs)',
    { options: ['Savoir à l’avance ce qu’il y aura', 'Plus de temps pendant l’évaluation', 'Un exemple avant de commencer', 'Réviser ensemble en classe', 'Des exercices pour respirer et me détendre', 'Moins d’évaluations', 'Autre chose'] },
    S('Leviers d’apaisement souhaités', 'Aménagements perçus par l’élève comme réducteurs d’anxiété (voix de l’élève).', ['Robson2023'])),
  Q('fratrie', 'contexte', 'choix', 'Dans ta famille, tu es…',
    { options: ['Enfant unique (pas de frère ni de sœur)', 'L’aîné·e (le ou la plus grand·e)', 'Au milieu', 'Le ou la plus jeune', 'Jumeau ou jumelle', 'C’est différent pour moi'] },
    S('Rang dans la fratrie', 'Position de l’enfant dans la fratrie (enfant unique, aîné·e, rang intermédiaire, cadet·te, jumeau·elle) : variable de regroupement pour tester l’hypothèse d’attentes parentales différenciées selon le rang de naissance et la taille de la fratrie.', ['HotzPantano2015', 'FalboPolit1986', 'Downey1995'], 'Hypothèse : pression parentale plus forte chez les aîné·es et les enfants uniques (investissement et attentes concentrés). Situations familiales complexes (familles recomposées) : réponse « C’est différent pour moi ». À tester avec Kruskal-Wallis (onglet Facteurs).')),
  Q('genre', 'contexte', 'choix', 'Tu es…', { options: ['Une fille', 'Un garçon', 'Je préfère ne pas dire'] },
    S('Genre déclaré', 'Variable sociodémographique (différences de genre documentées dans l’anxiété d’évaluation).', ['Robson2023', 'SteeleAronson1995'], 'Placée en fin de questionnaire pour éviter d’activer un stéréotype.')),
  Q('mot_libre', 'contexte', 'texte', 'Si tu veux, écris ici autre chose sur les évaluations (tu peux laisser vide).', {},
    S('Expression libre', 'Données qualitatives ouvertes (analyse de contenu thématique).', [])),
]

// Formulations scientifiques de départ, par identifiant (pour compléter d'anciennes questions)
const SCIENCE_PAR_ID = Object.fromEntries(BANQUE.map((q) => [q.id, q.sci]))
// Anciennes questions (v1) retirées ou reformulées : leur sens scientifique reste connu
Object.assign(SCIENCE_PAR_ID, {
  stress_attente: S('Tension – phase d’attente du résultat', 'Anxiété d’état ressentie dans l’attente du résultat.', ['Zeidner1998']),
  tete: S('Plainte somatique – céphalées', 'Fréquence des maux de tête ou nausées associés à l’évaluation.', ['Haugland2001']),
  parents_notes: S('Surveillance parentale des résultats', 'Fréquence des demandes parentales portant sur les notes (indicateur ambigu : implication ou contrôle).', ['Barber1996']),
  moqueries: S('Climat de moquerie entre pairs', 'Perception de moqueries envers les élèves en échec.', ['Lowe2008']),
  dodo: S('Durée de sommeil déclarée', 'Durée de sommeil en semaine auto-estimée.', ['Paruthi2016']),
  activites: S('Charge extrascolaire', 'Nombre de jours d’activités extrascolaires par semaine.', []),
})

// FORME COURTE (44 questions, ≈ 6-7 min) = questionnaire par défaut : au moins 2 items par
// composante, les plus centraux de chaque construit. Les autres questions de la banque sont
// présentes mais masquées (« Tout afficher » dans l'éditeur).
export const FORME_COURTE = new Set([
  'stress_global', 'stress_pendant', 'connait_stresse', 'ventre', 'sommeil', 'peur_note', 'peur_rater', 'trou', 'concentration',
  'eviter', 'repousser', 'parents_attentes', 'parents_decus', 'parents_gentils', 'copains', 'air_nul', 'moi_pression', 'erreur',
  'etude_freq', 'etude_quand', 'planning', 'pret', 'sait_si_pret', 'surprise_note', 'attention', 'comment_etudie', 'teste',
  'plusieurs_fois', 'revoir_erreurs', 'bon_ecole', 'capable', 'parents_rassurent', 'prof_rassure', 'respirer', 'encourager',
  'droit_erreur', 'progresser', 'manque_temps', 'menaces', 'coucher', 'ecrans', 'apaiser', 'fratrie', 'genre',
])

export const QUESTIONS_PAR_DEFAUT = BANQUE.map((q) => ({ ...q, actif: FORME_COURTE.has(q.id) }))


// Complète une question sans formulation scientifique (anciennes données, ancien questionnaire)
export function avecScience(q) {
  if (!q || (q.sci && (q.sci.construit || q.sci.formulation))) return q
  const sci = SCIENCE_PAR_ID[q.id]
  return sci ? { ...q, sci } : q
}

// ---------- Outils ----------

// Niveau (P5 / P6) déduit du nom de la classe : « P6B » → « P6 », « 5e A » → « P5 »
export function niveauDeClasse(classe) {
  const m = String(classe || '').match(/[56]/)
  return m ? `P${m[0]}` : ''
}

// Une question compte-t-elle dans l'indice de son bloc ?
export function compteDansIndice(q) {
  if (q.controle !== undefined) return false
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

// Item de contrôle d'attention réussi ? (null si pas répondu / pas un item de contrôle)
export function controleReussi(q, valeur) {
  if (q.controle === undefined || valeur === undefined || valeur === null || valeur === '') return null
  return Number(valeur) === Number(q.controle)
}

// Lecture du document de configuration (Firestore ou autre). Un questionnaire enregistré sans
// `version` date de la v1. Les questions sans formulation scientifique la reçoivent d'après leur
// identifiant (rien n'est perdu).
export function lireConfig(donnees) {
  const d = donnees || {}
  const enregistrees = Array.isArray(d.questions) && d.questions.length
  return {
    questions: enregistrees ? d.questions.map(avecScience) : QUESTIONS_PAR_DEFAUT,
    classes: Array.isArray(d.classes) && d.classes.length ? d.classes : CLASSES_PAR_DEFAUT,
    passation: typeof d.passation === 'string' ? d.passation : '',
    version: enregistrees ? Number(d.version) || 1 : VERSION_QUESTIONNAIRE,
  }
}
