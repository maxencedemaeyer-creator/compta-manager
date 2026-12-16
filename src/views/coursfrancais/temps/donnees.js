// =============================================================
//  Données du jeu « Temps simple et temps composé ».
//  Tout est écrit à la main ici : auxiliaires, verbes, formes simples.
//  Les exemples sont volontairement DIFFÉRENTS de ceux de la feuille
//  d'exercices papier (voir FEUILLE_PAPIER, vérifié par les tests).
// =============================================================

// Les 6 temps simples et le temps composé que chacun fabrique
export const TEMPS = [
  { id: 'present', nom: 'indicatif présent', compose: 'pc' },
  { id: 'imparfait', nom: 'indicatif imparfait', compose: 'pqp' },
  { id: 'ps', nom: 'indicatif passé simple', compose: 'pa' },
  { id: 'futur', nom: 'indicatif futur simple', compose: 'fa' },
  { id: 'cond', nom: 'conditionnel présent', compose: 'condp' },
  { id: 'subj', nom: 'subjonctif présent', compose: 'subjp' },
]
export const COMPOSES = [
  { id: 'pc', nom: 'indicatif passé composé', aux: 'present' },
  { id: 'pqp', nom: 'indicatif plus-que-parfait', aux: 'imparfait' },
  { id: 'pa', nom: 'indicatif passé antérieur', aux: 'ps' },
  { id: 'fa', nom: 'indicatif futur antérieur', aux: 'futur' },
  { id: 'condp', nom: 'conditionnel passé', aux: 'cond' },
  { id: 'subjp', nom: 'subjonctif passé', aux: 'subj' },
]
export const TOUS_LES_TEMPS = [...TEMPS, ...COMPOSES]
export const NOM_TEMPS = Object.fromEntries(TOUS_LES_TEMPS.map((t) => [t.id, t.nom]))
export const estCompose = (id) => COMPOSES.some((t) => t.id === id)

// Les auxiliaires aux 6 temps simples (personnes 0 à 5 : je, tu, il, nous, vous, ils)
export const AUX = {
  avoir: {
    present: ['ai', 'as', 'a', 'avons', 'avez', 'ont'],
    imparfait: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'],
    ps: ['eus', 'eus', 'eut', 'eûmes', 'eûtes', 'eurent'],
    futur: ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'],
    cond: ['aurais', 'aurais', 'aurait', 'aurions', 'auriez', 'auraient'],
    subj: ['aie', 'aies', 'ait', 'ayons', 'ayez', 'aient'],
  },
  etre: {
    present: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'],
    imparfait: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'],
    ps: ['fus', 'fus', 'fut', 'fûmes', 'fûtes', 'furent'],
    futur: ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'],
    cond: ['serais', 'serais', 'serait', 'serions', 'seriez', 'seraient'],
    subj: ['sois', 'sois', 'soit', 'soyons', 'soyez', 'soient'],
  },
}
export const NOM_AUX = { avoir: 'avoir', etre: 'être' }

// Sujets : t = texte, p = personne (0-5), f = féminin, pl = pluriel
export const SUJETS = [
  { t: 'je', p: 0 },
  { t: 'tu', p: 1 },
  { t: 'il', p: 2 },
  { t: 'elle', p: 2, f: true },
  { t: 'nous', p: 3, pl: true },
  { t: 'vous', p: 4, pl: true },
  { t: 'ils', p: 5, pl: true },
  { t: 'elles', p: 5, f: true, pl: true },
]

// Verbes des temps composés.
//  pp = participe passé (masculin singulier), aux = auxiliaire,
//  comps = compléments possibles (valables avec tous les sujets),
//  faux = participes mal écrits ou formes qui piègent (pour le volet « Participe »)
export const VERBES = [
  { inf: 'grimper', pp: 'grimpé', aux: 'avoir', comps: ['dans le vieux chêne', 'jusqu’au sommet'], faux: ['grimpait', 'grimpez'] },
  { inf: 'nager', pp: 'nagé', aux: 'avoir', comps: ['dans le lac', 'jusqu’à la bouée'], faux: ['nageait', 'nagez'] },
  { inf: 'dessiner', pp: 'dessiné', aux: 'avoir', comps: ['un dragon', 'la carte du trésor'], faux: ['dessinait', 'dessinez'] },
  { inf: 'ranger', pp: 'rangé', aux: 'avoir', comps: ['la classe', 'les crayons'], faux: ['rangeait', 'rangez'] },
  { inf: 'gagner', pp: 'gagné', aux: 'avoir', comps: ['le match', 'la course'], faux: ['gagnait', 'gagnez'] },
  { inf: 'oublier', pp: 'oublié', aux: 'avoir', comps: ['le goûter', 'les clés'], faux: ['oubliait', 'oubliez'] },
  { inf: 'construire', pp: 'construit', aux: 'avoir', comps: ['une cabane', 'un pont en carton'], faux: ['construi', 'construis'] },
  { inf: 'peindre', pp: 'peint', aux: 'avoir', comps: ['la barrière', 'un grand tableau'], faux: ['peind', 'pein'] },
  { inf: 'écrire', pp: 'écrit', aux: 'avoir', comps: ['une lettre', 'un poème'], faux: ['écri', 'écris'] },
  { inf: 'ouvrir', pp: 'ouvert', aux: 'avoir', comps: ['la fenêtre', 'le coffre'], faux: ['ouvri', 'ouvrit'] },
  { inf: 'boire', pp: 'bu', aux: 'avoir', comps: ['un chocolat chaud', 'de l’eau fraîche'], faux: ['boit', 'buvé'] },
  { inf: 'réussir', pp: 'réussi', aux: 'avoir', comps: ['l’épreuve', 'le défi'], faux: ['réussit', 'réussis'] },
  { inf: 'choisir', pp: 'choisi', aux: 'avoir', comps: ['un livre', 'la bonne route'], faux: ['choisit', 'choisis'] },
  { inf: 'attendre', pp: 'attendu', aux: 'avoir', comps: ['le bus', 'la cloche'], faux: ['attendait', 'attendé'] },
  { inf: 'perdre', pp: 'perdu', aux: 'avoir', comps: ['la clé', 'le ballon'], faux: ['perdait', 'perdé'] },
  { inf: 'découvrir', pp: 'découvert', aux: 'avoir', comps: ['un trésor', 'une grotte'], faux: ['découvri', 'découvrit'] },
  { inf: 'cueillir', pp: 'cueilli', aux: 'avoir', comps: ['des cerises', 'un bouquet'], faux: ['cueillit', 'cueillé'] },
  { inf: 'répondre', pp: 'répondu', aux: 'avoir', comps: ['à la question', 'au message'], faux: ['répondait', 'répondé'] },
  { inf: 'recevoir', pp: 'reçu', aux: 'avoir', comps: ['un colis', 'une médaille'], faux: ['recevé', 'reçoit'] },
  { inf: 'descendre', pp: 'descendu', aux: 'etre', comps: ['au sous-sol', 'du grenier'], faux: ['descendait', 'descendé'] },
  { inf: 'monter', pp: 'monté', aux: 'etre', comps: ['au grenier', 'dans le train'], faux: ['montait', 'montez'] },
  { inf: 'entrer', pp: 'entré', aux: 'etre', comps: ['dans la grotte', 'sans frapper'], faux: ['entrait', 'entrez'] },
  { inf: 'rester', pp: 'resté', aux: 'etre', comps: ['à la maison', 'près du feu'], faux: ['restait', 'restez'] },
  { inf: 'rentrer', pp: 'rentré', aux: 'etre', comps: ['très tard', 'avant l’orage'], faux: ['rentrait', 'rentrez'] },
  { inf: 'aller', pp: 'allé', aux: 'etre', comps: ['à la mer', 'au musée'], faux: ['allait', 'allez'] },
  { inf: 'retourner', pp: 'retourné', aux: 'etre', comps: ['à la plage', 'au village'], faux: ['retournait', 'retournez'] },
  { inf: 'passer', pp: 'passé', aux: 'etre', comps: ['par le jardin', 'devant la mairie'], faux: ['passait', 'passez'] },
  { inf: 'naître', pp: 'né', aux: 'etre', comps: ['en hiver', 'au bord de la mer'], faux: ['naît', 'naissé'] },
]

// Formes à un seul mot : les temps simples (écrites à la main).
//  avant = sujet (déjà élidé si besoin), v = le verbe, apres = la fin de la phrase.
//  piege = l'auxiliaire être / avoir employé TOUT SEUL (c'est alors un temps simple !)
export const SIMPLES = [
  // indicatif présent
  { t: 'present', avant: 'Tu', v: 'grimpes', apres: 'à la corde.' },
  { t: 'present', avant: 'Nous', v: 'construisons', apres: 'une cabane.' },
  { t: 'present', avant: 'Elles', v: 'peignent', apres: 'la barrière.' },
  { t: 'present', avant: 'Vous', v: 'écrivez', apres: 'un poème.' },
  { t: 'present', avant: 'Il', v: 'a', apres: 'très faim.', piege: 'avoir' },
  { t: 'present', avant: 'Elles', v: 'sont', apres: 'au parc.', piege: 'etre' },
  // indicatif imparfait
  { t: 'imparfait', avant: 'Je', v: 'nageais', apres: 'dans le lac.' },
  { t: 'imparfait', avant: 'Vous', v: 'rangiez', apres: 'la classe.' },
  { t: 'imparfait', avant: 'Ils', v: 'grandissaient', apres: 'vite.' },
  { t: 'imparfait', avant: 'Nous', v: 'étions', apres: 'en retard.', piege: 'etre' },
  { t: 'imparfait', avant: 'J’', v: 'avais', apres: 'froid aux pieds.', piege: 'avoir' },
  // indicatif passé simple
  { t: 'ps', avant: 'Elle', v: 'dessina', apres: 'un dragon.' },
  { t: 'ps', avant: 'Ils', v: 'construisirent', apres: 'un pont.' },
  { t: 'ps', avant: 'Je', v: 'répondis', apres: 'à la lettre.' },
  { t: 'ps', avant: 'Il', v: 'ouvrit', apres: 'le coffre.' },
  { t: 'ps', avant: 'Ils', v: 'eurent', apres: 'très peur.', piege: 'avoir' },
  { t: 'ps', avant: 'Elle', v: 'fut', apres: 'la reine du bal.', piege: 'etre' },
  // indicatif futur simple
  { t: 'futur', avant: 'Vous', v: 'peindrez', apres: 'un tableau.' },
  { t: 'futur', avant: 'Nous', v: 'rangerons', apres: 'les crayons.' },
  { t: 'futur', avant: 'Tu', v: 'grandiras', apres: 'encore.' },
  { t: 'futur', avant: 'J’', v: 'ouvrirai', apres: 'la fenêtre.' },
  { t: 'futur', avant: 'Tu', v: 'seras', apres: 'content.', piege: 'etre' },
  { t: 'futur', avant: 'Nous', v: 'aurons', apres: 'une surprise.', piege: 'avoir' },
  // conditionnel présent
  { t: 'cond', avant: 'Elle', v: 'grimperait', apres: 'au sommet.' },
  { t: 'cond', avant: 'Vous', v: 'construiriez', apres: 'une fusée.' },
  { t: 'cond', avant: 'Je', v: 'boirais', apres: 'un jus d’orange.' },
  { t: 'cond', avant: 'Ils', v: 'pourraient', apres: 'gagner.' },
  { t: 'cond', avant: 'Vous', v: 'auriez', apres: 'peur du noir.', piege: 'avoir' },
  { t: 'cond', avant: 'Je', v: 'serais', apres: 'ravi.', piege: 'etre' },
  // subjonctif présent
  { t: 'subj', avant: 'Il faut que je', v: 'réussisse', apres: 'ce saut.' },
  { t: 'subj', avant: 'Il faut que tu', v: 'ailles', apres: 'au lit.' },
  { t: 'subj', avant: 'Il faut qu’il', v: 'puisse', apres: 'entrer.' },
  { t: 'subj', avant: 'Il faut que nous', v: 'sachions', apres: 'nager.' },
  { t: 'subj', avant: 'Il faut qu’elle', v: 'soit', apres: 'à l’heure.', piege: 'etre' },
  { t: 'subj', avant: 'Il faut que vous', v: 'ayez', apres: 'du courage.', piege: 'avoir' },
]

// Formes de la feuille d'exercices papier : le jeu ne doit JAMAIS les proposer
// (vérifié dans logique.test.js).
export const FEUILLE_PAPIER = [
  'nous avons chanté', 'tu finissais', 'ils sont partis', 'elle est malade', 'j’avais compris', 'vous aurez fini', 'il prit',
  'nous avions un chien', 'que tu sois venu', 'je chanterai', 'elles seraient parties', 'tu as été sage', 'ils eurent vu',
  'vous étiez là', 'j’aurais pris', 'qu’il fasse', 'j’ai chanté', 'tu avais fini', 'il a pris', 'nous aurons fait', 'vous auriez vu',
  'ils eurent mis', 'elle est partie', 'ils étaient venus', 'elles sont arrivées', 'serait tombée', 'que j’aie été', 'fut sorti',
  'nous avions mangé', 'tu es tombé', 'ils auront terminé', 'je serais parti', 'que vous ayez compris', 'elle fut sortie',
  'tu manges', 'nous partions', 'il fera', 'je verrais', 'ils prirent', 'que tu viennes', 'a chanté', 'avait fini', 'sont venus',
  'je jouais', 'tu as ri', 'nous verrons', 'ils ont couru', 'elle est tombée', 'tu as dormi', 'nous avions lu', 'nous avions vu',
  'tu voudrais', 'elles sont parties', 'vous prendrez', 'qu’elle soit venue', 'ils chantèrent', 'j’eus fini', 'vous seriez venus',
  'qu’ils fassent', 'tu auras mangé', 'j’étais', 'il a eu',
]
// Verbes de la feuille papier : on ne les utilise pas non plus
export const VERBES_PAPIER = ['chanter', 'finir', 'partir', 'comprendre', 'prendre', 'venir', 'sortir', 'tomber', 'arriver', 'manger', 'mettre', 'voir', 'faire', 'courir', 'dormir', 'lire', 'rire', 'jouer', 'terminer']
