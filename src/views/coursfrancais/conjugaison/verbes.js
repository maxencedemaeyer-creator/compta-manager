// =============================================================
//  Les verbes du jeu « Mission Présent » (indicatif présent).
//
//  formes : les 6 formes dans l'ordre je, tu, il/elle, nous, vous, ils/elles
//  groupe : 'er' | 'ir' (finir, choisir…) | 'dre' (attendre, vendre…) | 'irr' (irréguliers)
//  fins   : (facultatif) terminaisons si elles diffèrent de celles du groupe
//  note   : (facultatif) remarque affichée quand le radical varie
//  comps  : compléments qui vont bien avec ce verbe (pour fabriquer les phrases)
//
//  Pour ajouter un verbe : ajouter une ligne dans VERBES (les tests vérifient
//  que radical + terminaison redonne bien chaque forme).
// =============================================================
export const NOMS_PERSONNES = [
  '1re personne du singulier',
  '2e personne du singulier',
  '3e personne du singulier',
  '1re personne du pluriel',
  '2e personne du pluriel',
  '3e personne du pluriel',
]
export const PRONOMS = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles']

export const FINS = {
  er: ['e', 'es', 'e', 'ons', 'ez', 'ent'],
  ir: ['is', 'is', 'it', 'issons', 'issez', 'issent'],
  dre: ['s', 's', '', 'ons', 'ez', 'ent'],
}

export const GROUPES = [
  { id: 'er', nom: 'en -ER', exemple: 'chanter', couleur: '#38bdf8' },
  { id: 'ir', nom: 'en -IR', exemple: 'finir', couleur: '#a78bfa' },
  { id: 'dre', nom: 'en -DRE', exemple: 'attendre', couleur: '#4ade80' },
  { id: 'irr', nom: 'irréguliers', exemple: 'prendre', couleur: '#fb7185' },
]
export const GROUPE = Object.fromEntries(GROUPES.map((g) => [g.id, g]))

export const NIVEAUX = [
  { id: 1, nom: 'Découverte', groupes: ['er'] },
  { id: 2, nom: 'Entraînement', groupes: ['er', 'ir', 'dre'] },
  { id: 3, nom: 'Expert', groupes: ['er', 'ir', 'dre', 'irr'] },
]
export const GROUPES_PAR_DEFAUT = NIVEAUX[1].groupes

const reg = (inf, groupe, radical, comps, note) => ({ inf, groupe, formes: FINS[groupe].map((f) => radical + f), comps, ...(note ? { note } : {}) })
const avec = (inf, groupe, formes, comps, extra = {}) => ({ inf, groupe, formes, comps, ...extra })

export const VERBES = [
  // ---------- en -ER ----------
  reg('chanter', 'er', 'chant', ['une chanson douce', 'très fort dans la chorale']),
  reg('regarder', 'er', 'regard', ['un film', 'les étoiles']),
  reg('dessiner', 'er', 'dessin', ['un dragon', 'sur le tableau']),
  reg('parler', 'er', 'parl', ['doucement', 'avec le directeur']),
  reg('jouer', 'er', 'jou', ['dans la cour', 'au football']),
  avec('manger', 'er', ['mange', 'manges', 'mange', 'mangeons', 'mangez', 'mangent'], ['une pomme', 'des frites à midi'], {
    fins: ['e', 'es', 'e', 'eons', 'ez', 'ent'],
    note: 'On garde le « e » devant « -ons » pour que le « g » reste doux : mangeons.',
  }),
  avec('commencer', 'er', ['commence', 'commences', 'commence', 'commençons', 'commencez', 'commencent'], ['la leçon', 'son devoir'], {
    note: 'Devant « -ons », le « c » devient « ç » pour garder le son [s] : commençons.',
  }),
  avec('appeler', 'er', ['appelle', 'appelles', 'appelle', 'appelons', 'appelez', 'appellent'], ['le chien', 'ses amis'], {
    note: 'Le radical varie : appell- (je, tu, il, ils) et appel- (nous, vous).',
  }),
  avec('acheter', 'er', ['achète', 'achètes', 'achète', 'achetons', 'achetez', 'achètent'], ['du pain', 'un cahier neuf'], {
    note: 'Le radical varie : achèt- (je, tu, il, ils) et achet- (nous, vous).',
  }),
  avec('nettoyer', 'er', ['nettoie', 'nettoies', 'nettoie', 'nettoyons', 'nettoyez', 'nettoient'], ['la classe', 'les vitres'], {
    note: 'Le radical varie : nettoi- (je, tu, il, ils) et nettoy- (nous, vous).',
  }),

  // ---------- en -IR (comme finir : finissons) ----------
  reg('finir', 'ir', 'fin', ['son travail', 'le puzzle']),
  reg('choisir', 'ir', 'chois', ['un livre', 'une couleur']),
  reg('grandir', 'ir', 'grand', ['très vite', 'chaque année']),
  reg('réussir', 'ir', 'réuss', ['l’exercice', 'le test']),
  reg('remplir', 'ir', 'rempl', ['le verre', 'la bouteille']),
  reg('obéir', 'ir', 'obé', ['au règlement', 'aux consignes']),

  // ---------- en -DRE (participe présent en -dant) ----------
  reg('attendre', 'dre', 'attend', ['le bus', 'sous la pluie']),
  reg('répondre', 'dre', 'répond', ['à la question', 'au téléphone']),
  reg('entendre', 'dre', 'entend', ['un bruit', 'la cloche']),
  reg('perdre', 'dre', 'perd', ['ses clés', 'son stylo']),
  reg('vendre', 'dre', 'vend', ['des gâteaux', 'sa vieille bicyclette']),
  reg('descendre', 'dre', 'descend', ['les escaliers', 'du train']),

  // ---------- irréguliers ----------
  avec('être', 'irr', ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], ['à l’heure', 'en classe']),
  avec('avoir', 'irr', ['ai', 'as', 'a', 'avons', 'avez', 'ont'], ['un chien', 'de la chance']),
  avec('aller', 'irr', ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], ['à l’école', 'au marché']),
  avec('faire', 'irr', ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], ['du sport', 'un gâteau']),
  avec('dire', 'irr', ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], ['la vérité', 'bonjour']),
  avec('prendre', 'irr', ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], ['le train', 'un crayon']),
  avec('mettre', 'irr', ['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], ['la table', 'son manteau']),
  avec('venir', 'irr', ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], ['à la fête', 'à pied']),
  avec('tenir', 'irr', ['tiens', 'tiens', 'tient', 'tenons', 'tenez', 'tiennent'], ['la rampe', 'un parapluie']),
  avec('devoir', 'irr', ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], ['travailler', 'finir ce soir']),
  avec('partir', 'irr', ['pars', 'pars', 'part', 'partons', 'partez', 'partent'], ['en voyage', 'à midi']),
  avec('pouvoir', 'irr', ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], ['sortir', 'venir demain']),
  avec('savoir', 'irr', ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], ['nager', 'la leçon']),
  avec('voir', 'irr', ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], ['un oiseau', 'le sommet de la tour']),
  avec('vouloir', 'irr', ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], ['un gâteau', 'jouer dehors']),
  avec('ouvrir', 'irr', ['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], ['la porte', 'la fenêtre']),
]

// Les sujets : p = personne (0 à 5). `pron` = vrai pour un pronom (je, tu, il…).
export const SUJETS = [
  { t: 'je', p: 0, pron: true },
  { t: 'tu', p: 1, pron: true },
  { t: 'il', p: 2, pron: true },
  { t: 'elle', p: 2, pron: true },
  { t: 'on', p: 2, pron: true },
  { t: 'Le chat', p: 2 },
  { t: 'Ma sœur', p: 2 },
  { t: 'Le directeur', p: 2 },
  { t: 'Lucas', p: 2 },
  { t: 'La voisine', p: 2 },
  { t: 'Un élève', p: 2 },
  { t: 'nous', p: 3, pron: true },
  { t: 'Léa et moi', p: 3 },
  { t: 'Mon frère et moi', p: 3 },
  { t: 'vous', p: 4, pron: true },
  { t: 'Toi et Paul', p: 4 },
  { t: 'Léa et toi', p: 4 },
  { t: 'ils', p: 5, pron: true },
  { t: 'elles', p: 5, pron: true },
  { t: 'Les enfants', p: 5 },
  { t: 'Mes parents', p: 5 },
  { t: 'Les élèves', p: 5 },
  { t: 'Tom et Léa', p: 5 },
  { t: 'Les oiseaux', p: 5 },
]
