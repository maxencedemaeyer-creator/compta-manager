import { preparerItem } from './logique.js'

// =============================================================
//  Volet « Complète » : phrases à trou.
//  Chaque item : la phrase (le trou = ___), des CC possibles (tous corrects
//  grammaticalement, chacun d'une catégorie différente) et des « pièges »
//  (groupes de mots qui ne sont PAS des CC, éventuellement avec l'explication).
//
//  Le jeu fabrique ensuite deux types de consignes :
//   - « Complète avec un CC »            → 1 CC + 3 pièges
//   - « Complète avec un CC de lieu… »   → le bon CC + des CC d'autres catégories
//  Il faut au moins 3 pièges par item, et si le trou est en début de phrase,
//  écrire les CC en minuscules (la majuscule est ajoutée toute seule).
// =============================================================
const COD = 'C’est un COD (il répond à « quoi ? ») : on ne peut pas le supprimer.'
const COI = 'C’est un complément essentiel : on ne peut pas le supprimer.'

const ITEMS = [
  {
    phrase: 'Le chat dort ___.',
    cc: [
      ['sur le fauteuil du salon', 'lieu'],
      ['toute la journée', 'temps'],
      ['sans faire de bruit', 'maniere'],
      ['parce qu’il est fatigué', 'cause'],
      ['pour retrouver des forces', 'but'],
      ['si personne ne le dérange', 'condition'],
      ['même s’il y a du bruit', 'opposition'],
      ['si bien que personne ne l’entend', 'consequence'],
    ],
    pieges: ['la grosse souris', 'très gentil', 'le vieux fauteuil'],
  },
  {
    phrase: 'L’inspectrice enquête ___.',
    cc: [
      ['dans tout le manoir', 'lieu'],
      ['depuis ce matin', 'temps'],
      ['avec beaucoup de patience', 'maniere'],
      ['à cause d’un cambriolage', 'cause'],
      ['pour trouver le coupable', 'but'],
      ['malgré la fatigue', 'opposition'],
      ['si bien qu’elle n’a pas dormi', 'consequence'],
    ],
    pieges: ['le coupable', 'une loupe', 'très courageuse'],
  },
  {
    phrase: 'Les invités dînent ___.',
    cc: [
      ['dans la grande salle', 'lieu'],
      ['à huit heures', 'temps'],
      ['dans la bonne humeur', 'maniere'],
      ['pour fêter un anniversaire', 'but'],
      ['malgré l’orage', 'opposition'],
      ['si le repas est prêt', 'condition'],
      ['parce qu’ils ont faim', 'cause'],
    ],
    pieges: ['le gâteau', 'les bougies', 'très affamés'],
  },
  {
    phrase: 'Le jardinier travaille ___.',
    cc: [
      ['derrière la serre', 'lieu'],
      ['tous les matins', 'temps'],
      ['avec courage', 'maniere'],
      ['parce qu’il aime les fleurs', 'cause'],
      ['pour embellir le parc', 'but'],
      ['malgré la chaleur', 'opposition'],
      ['s’il ne pleut pas', 'condition'],
    ],
    pieges: ['le sécateur', 'très solide', 'un arrosoir'],
  },
  {
    phrase: 'La cuisinière prépare le dîner ___.',
    cc: [
      ['dans la cuisine', 'lieu'],
      ['dès cinq heures', 'temps'],
      ['avec soin', 'maniere'],
      ['parce que le colonel a faim', 'cause'],
      ['malgré la chaleur', 'opposition'],
      ['si les invités arrivent à l’heure', 'condition'],
    ],
    pieges: ['le tablier', 'la grande casserole', 'très pressée'],
  },
  {
    phrase: '___, le majordome ferme tous les volets.',
    cc: [
      ['chaque soir', 'temps'],
      ['dans le manoir', 'lieu'],
      ['sans un mot', 'maniere'],
      ['à cause de la tempête', 'cause'],
      ['pour éviter les courants d’air', 'but'],
      ['s’il y a du vent', 'condition'],
      ['malgré sa fatigue', 'opposition'],
    ],
    pieges: ['le vieux majordome', 'une vieille clé', 'la porte du salon'],
  },
  {
    phrase: 'Le voleur s’enfuit ___.',
    cc: [
      ['par la fenêtre', 'lieu'],
      ['au milieu de la nuit', 'temps'],
      ['à toute vitesse', 'maniere'],
      ['parce qu’il a entendu du bruit', 'cause'],
      ['pour échapper à la police', 'but'],
      ['malgré le poids du sac', 'opposition'],
      ['si bien que personne ne le rattrape', 'consequence'],
      ['s’il n’est pas vu', 'condition'],
    ],
    pieges: ['le coffre', 'la police', 'un sac lourd'],
  },
  {
    phrase: 'Le colonel fume sa pipe ___.',
    cc: [
      ['sur la terrasse', 'lieu'],
      ['après le dîner', 'temps'],
      ['d’un air tranquille', 'maniere'],
      ['parce qu’il est nerveux', 'cause'],
      ['pour se détendre', 'but'],
      ['malgré l’interdiction', 'opposition'],
      ['s’il n’y a personne', 'condition'],
    ],
    pieges: ['le tabac', 'son vieux chapeau', 'la fumée grise'],
  },
  {
    phrase: 'Les enfants jouent ___.',
    cc: [
      ['dans la cour', 'lieu'],
      ['pendant la récréation', 'temps'],
      ['en riant', 'maniere'],
      ['parce qu’il fait beau', 'cause'],
      ['pour se dégourdir les jambes', 'but'],
      ['malgré la pluie', 'opposition'],
      ['s’ils ont fini leurs devoirs', 'condition'],
    ],
    pieges: [['au ballon', COI], 'leurs devoirs', 'très grands'],
  },
  {
    phrase: 'Le pont s’effondre ___.',
    cc: [
      ['à minuit', 'temps'],
      ['dans un grand fracas', 'maniere'],
      ['à cause de la crue', 'cause'],
      ['malgré les réparations', 'opposition'],
      ['si bien que le village est isolé', 'consequence'],
    ],
    pieges: ['le fleuve', 'une grosse pierre', 'très solide'],
  },
  {
    phrase: '___, nous resterons au manoir.',
    cc: [
      ['s’il pleut demain', 'condition'],
      ['à cause de l’orage', 'cause'],
      ['pendant les vacances', 'temps'],
      ['malgré l’invitation', 'opposition'],
      ['pour garder la maison', 'but'],
    ],
    pieges: ['le colonel', 'une vieille clé', 'la porte'],
  },
  {
    phrase: 'La comtesse murmure ___.',
    cc: [
      ['dans le couloir', 'lieu'],
      ['au petit matin', 'temps'],
      ['d’une voix tremblante', 'maniere'],
      ['de peur', 'cause'],
      ['pour ne pas réveiller les invités', 'but'],
      ['bien qu’elle soit très fâchée', 'opposition'],
      ['si quelqu’un l’écoute', 'condition'],
    ],
    pieges: [['un secret', COD], 'très inquiète', 'le grand salon'],
  },
  {
    phrase: 'Le détective examine les traces ___.',
    cc: [
      ['avec une loupe', 'maniere'],
      ['dès son arrivée', 'temps'],
      ['parce qu’elles sont étranges', 'cause'],
      ['pour trouver des indices', 'but'],
      ['bien qu’il soit épuisé', 'opposition'],
      ['si la lumière est assez forte', 'condition'],
    ],
    pieges: ['la grande loupe', 'très attentif', 'un indice'],
  },
  {
    phrase: 'Le chien aboie ___.',
    cc: [
      ['devant la porte', 'lieu'],
      ['toute la nuit', 'temps'],
      ['très fort', 'maniere'],
      ['parce qu’il a vu un voleur', 'cause'],
      ['pour avertir son maître', 'but'],
      ['malgré les cris de son maître', 'opposition'],
      ['si bien que tout le monde se réveille', 'consequence'],
    ],
    pieges: ['le voleur', 'un os', 'très méchant'],
  },
  {
    phrase: 'La lumière s’éteint ___.',
    cc: [
      ['dans le grenier', 'lieu'],
      ['tout à coup', 'temps'],
      ['sans prévenir', 'maniere'],
      ['à cause d’une panne', 'cause'],
      ['si le vent souffle trop fort', 'condition'],
      ['si bien que nous restons dans le noir', 'consequence'],
    ],
    pieges: ['la bougie', 'une panne', 'très sombre'],
  },
  {
    phrase: 'Je range ma chambre ___.',
    cc: [
      ['tous les samedis', 'temps'],
      ['avec soin', 'maniere'],
      ['pour retrouver mes affaires', 'but'],
      ['parce qu’elle est en désordre', 'cause'],
      ['si j’en ai le temps', 'condition'],
      ['même si je suis fatigué', 'opposition'],
    ],
    pieges: ['mes jouets', 'le grand placard', 'très propre'],
  },
  {
    phrase: 'Le facteur sonne ___.',
    cc: [
      ['à dix heures', 'temps'],
      ['avec insistance', 'maniere'],
      ['parce qu’il a un colis', 'cause'],
      ['pour remettre un colis', 'but'],
      ['bien que personne ne réponde', 'opposition'],
    ],
    pieges: ['le colis', 'une lettre', 'très pressé'],
  },
  {
    phrase: 'Léa lit un livre ___.',
    cc: [
      ['dans le jardin', 'lieu'],
      ['après l’école', 'temps'],
      ['avec passion', 'maniere'],
      ['parce que l’histoire est passionnante', 'cause'],
      ['pour préparer son exposé', 'but'],
      ['même si elle est fatiguée', 'opposition'],
      ['s’il pleut', 'condition'],
    ],
    pieges: ['un roman', 'sa grande sœur', 'très drôle'],
  },
  {
    phrase: '___, le détective interroge les suspects.',
    cc: [
      ['ce matin', 'temps'],
      ['dans le bureau', 'lieu'],
      ['avec calme', 'maniere'],
      ['pour connaître la vérité', 'but'],
      ['bien qu’il soit épuisé', 'opposition'],
      ['si le colonel accepte', 'condition'],
    ],
    pieges: ['le colonel', 'les indices', 'une pipe'],
  },
  {
    phrase: '___, la comtesse a quitté le salon.',
    cc: [
      ['après le dîner', 'temps'],
      ['en silence', 'maniere'],
      ['à cause du bruit', 'cause'],
      ['malgré l’heure tardive', 'opposition'],
      ['pour prendre l’air', 'but'],
    ],
    pieges: ['le portrait du colonel', 'la grande porte', 'une tasse de thé'],
  },
  {
    phrase: '___, tout le monde cherche la clé.',
    cc: [
      ['dans le salon', 'lieu'],
      ['depuis une heure', 'temps'],
      ['pour ouvrir le coffre', 'but'],
      ['comme le coffre est fermé', 'cause'],
      ['malgré le désordre', 'opposition'],
      ['avec une lampe', 'maniere'],
    ],
    pieges: ['le coffre', 'une vieille carte', 'la clé du coffre'],
  },
  {
    phrase: 'Le vent souffle ___.',
    cc: [
      ['sur le toit du manoir', 'lieu'],
      ['depuis ce matin', 'temps'],
      ['avec violence', 'maniere'],
      ['à cause d’une tempête', 'cause'],
      ['si bien que les volets claquent', 'consequence'],
      ['malgré le soleil', 'opposition'],
    ],
    pieges: ['le toit', 'les volets', 'un vent froid'],
  },
  {
    phrase: 'Le garçon entre dans la cave ___.',
    cc: [
      ['sans lumière', 'maniere'],
      ['à minuit', 'temps'],
      ['parce qu’il a entendu un bruit', 'cause'],
      ['pour trouver la lampe', 'but'],
      ['bien qu’il ait peur', 'opposition'],
    ],
    pieges: ['la lampe', 'un bruit', 'très courageux'],
  },
  {
    phrase: 'Mon voisin tond la pelouse ___.',
    cc: [
      ['le dimanche matin', 'temps'],
      ['avec une vieille tondeuse', 'maniere'],
      ['parce que l’herbe est trop haute', 'cause'],
      ['pour que son jardin soit propre', 'but'],
      ['malgré la chaleur', 'opposition'],
      ['s’il ne pleut pas', 'condition'],
    ],
    pieges: ['l’herbe haute', 'sa tondeuse', 'très bruyant'],
  },
  {
    phrase: 'Le détective se cache ___.',
    cc: [
      ['derrière le rideau', 'lieu'],
      ['pendant la nuit', 'temps'],
      ['sans bouger', 'maniere'],
      ['pour surprendre le voleur', 'but'],
      ['bien qu’il ait peur', 'opposition'],
      ['si le voleur revient', 'condition'],
    ],
    pieges: ['le rideau rouge', 'le voleur', 'très prudent'],
  },
]

export const ITEMS_COMPLETE = ITEMS.map(preparerItem)
