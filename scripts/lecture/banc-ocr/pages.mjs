// =============================================================
//  Banc d'essai OCR de Lis-moi : pages types d'une classe primaire
//  Chaque page est du HTML (format A4 à 150 ppp : 1240 × 1754 px).
//  - data-bloc   : un bloc de texte « utile » (l'élève doit le retrouver)
//  - data-parasite : à retirer (n° de page, en-tête, pied de page,
//    numéros de ligne de la marge, page voisine…)
//  Textes : domaine public (Perrault, La Fontaine, Daudet) ou écrits pour le banc.
// =============================================================

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0 }
body { background: #fff; }
.page { position: relative; width: 1240px; height: 1754px; background: #fff; color: #161616; overflow: hidden; }
p { text-align: justify; }
`

const page = (style, contenu) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}${style}</style></head>
<body><div class="page">${contenu}</div></body></html>`

// Numéros de ligne dans la marge (5, 10, 15…), placés après rendu par le générateur
const MARGE = 'data-numeros-lignes'

export const PAGES = [
  {
    id: 'conte',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 31px; line-height: 1.45; padding: 130px 150px 0 170px }
       h1 { font-size: 52px; text-align: center; margin: 40px 0 46px; font-weight: 700 }
       p { text-indent: 50px; margin-bottom: 8px }
       .tete { position: absolute; top: 60px; left: 170px; right: 150px; font-size: 22px; font-style: italic; color: #555; border-bottom: 1px solid #999; padding-bottom: 6px; display: flex; justify-content: space-between }
       .num { position: absolute; bottom: 70px; left: 0; right: 0; text-align: center; font-size: 24px }`,
      `<div class="tete" data-parasite="entete"><span>Charles Perrault</span><span>Contes</span></div>
       <h1 data-bloc>Le Petit Chaperon rouge</h1>
       <div ${MARGE} data-bloc>
       <p>Il était une fois une petite fille de village, la plus jolie qu’on eût su voir ; sa mère en était folle, et sa mère-grand plus folle encore. Cette bonne femme lui fit faire un petit chaperon rouge, qui lui seyait si bien, que partout on l’appelait le Petit Chaperon rouge.</p>
       <p>Un jour, sa mère, ayant cuit et fait des galettes, lui dit : « Va voir comment se porte ta mère-grand, car on m’a dit qu’elle était malade. Porte-lui une galette et ce petit pot de beurre. »</p>
       <p>Le Petit Chaperon rouge partit aussitôt pour aller chez sa mère-grand, qui demeurait dans un autre village. En passant dans un bois, elle rencontra compère le Loup, qui eut bien envie de la manger ; mais il n’osa, à cause de quelques bûcherons qui étaient dans la forêt. Il lui demanda où elle allait.</p>
       <p>La pauvre enfant, qui ne savait pas qu’il est dangereux de s’arrêter à écouter un loup, lui dit : « Je vais voir ma mère-grand, et lui porter une galette, avec un petit pot de beurre que ma mère lui envoie. »</p>
       </div>
       <div class="num" data-parasite="page">37</div>`
    ),
  },
  {
    id: 'documentaire',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 25px; line-height: 1.4; padding: 110px 100px 0 }
       h1 { font-size: 56px; color: #0b5394; margin-bottom: 18px }
       .chapo { font-weight: 700; font-size: 27px; margin-bottom: 34px; text-align: left }
       .cols { display: flex; gap: 60px }
       .col { flex: 1 }
       h2 { font-size: 30px; color: #0b5394; margin: 6px 0 10px }
       .col p { margin-bottom: 18px; text-align: left }
       .encadre { background: #fff4d6; border: 2px solid #e0b84a; border-radius: 16px; padding: 22px 26px; margin-top: 10px }
       .pied { position: absolute; bottom: 60px; left: 100px; right: 100px; font-size: 19px; color: #666; display: flex; justify-content: space-between; border-top: 1px solid #bbb; padding-top: 8px }`,
      `<h1 data-bloc>Les abeilles</h1>
       <p class="chapo" data-bloc>Les abeilles vivent en colonies très organisées. Chaque abeille a un rôle précis dans la ruche.</p>
       <div class="cols">
         <div class="col">
           <h2 data-bloc>La reine</h2>
           <p data-bloc>La reine est la seule femelle qui pond des œufs. Elle peut en pondre plus de deux mille par jour au printemps. Elle est plus grande que les autres abeilles et peut vivre jusqu’à cinq ans.</p>
           <h2 data-bloc>Les ouvrières</h2>
           <p data-bloc>Les ouvrières sont des milliers. Les plus jeunes nettoient la ruche et nourrissent les larves. Plus âgées, elles construisent les rayons de cire, puis partent butiner les fleurs pour récolter le nectar et le pollen.</p>
         </div>
         <div class="col">
           <h2 data-bloc>Les faux bourdons</h2>
           <p data-bloc>Les mâles s’appellent les faux bourdons. Ils ne piquent pas et ne récoltent rien. À la fin de l’été, les ouvrières les chassent de la ruche.</p>
           <div class="encadre" data-bloc><b>Le savais-tu ?</b> Pour fabriquer un seul pot de miel, les abeilles doivent visiter environ un million de fleurs. Elles dansent pour indiquer aux autres où se trouvent les meilleures fleurs !</div>
         </div>
       </div>
       <div class="pied" data-parasite="pied"><span>© Éditions Plume – Reproduction interdite</span><span>112</span></div>`
    ),
  },
  {
    id: 'fiche',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 29px; line-height: 1.5; padding: 90px 110px 0 }
       .haut { display: flex; justify-content: space-between; margin-bottom: 40px }
       h1 { font-size: 44px; text-align: center; margin-bottom: 36px; text-decoration: underline }
       .consigne { font-weight: 700; margin: 22px 0 12px; text-align: left }
       ul { margin-left: 60px; margin-bottom: 20px }
       li { margin-bottom: 6px }
       p { margin-bottom: 14px }
       .pied { position: absolute; bottom: 55px; left: 110px; font-size: 20px; color: #777 }
       .num { position: absolute; bottom: 55px; right: 110px; font-size: 20px; color: #777 }`,
      `<div class="haut" data-bloc><span>Prénom : ____________</span><span>Date : ____________</span></div>
       <h1 data-bloc>Le cycle de l’eau</h1>
       <p class="consigne" data-bloc>1. Lis attentivement le texte.</p>
       <p data-bloc>Quand le soleil chauffe la mer, l’eau s’évapore et monte dans le ciel. En altitude, il fait plus froid : la vapeur se transforme en minuscules gouttelettes qui forment les nuages. Quand les gouttes deviennent trop lourdes, elles tombent : c’est la pluie, ou la neige s’il fait très froid.</p>
       <p class="consigne" data-bloc>2. Retiens les mots importants :</p>
       <ul data-bloc><li>l’évaporation</li><li>la condensation</li><li>les précipitations</li><li>le ruissellement</li></ul>
       <p class="consigne" data-bloc>3. Réponds aux questions.</p>
       <p data-bloc>a) Que se passe-t-il quand le soleil chauffe la mer ?</p>
       <p data-bloc>b) Comment se forment les nuages ?</p>
       <div class="pied" data-parasite="pied">Éveil – Sciences – 4e primaire</div>
       <div class="num" data-parasite="page">p. 8</div>`
    ),
  },
  {
    id: 'fable',
    html: page(
      `.page { font-family: 'DejaVu Serif'; font-size: 30px; line-height: 1.55; padding: 140px 120px 0 }
       h1 { font-size: 46px; text-align: center; margin-bottom: 8px; font-variant: small-caps }
       .livre { text-align: center; font-style: italic; font-size: 24px; margin-bottom: 50px }
       .vers { width: 760px; margin: 0 auto }
       .vers div { white-space: nowrap }
       .ret { padding-left: 60px }
       .auteur { text-align: right; margin-top: 40px; font-style: italic; width: 900px }
       .num { position: absolute; top: 60px; right: 100px; font-size: 22px }`,
      `<div class="num" data-parasite="page">— 14 —</div>
       <h1 data-bloc>Le Corbeau et le Renard</h1>
       <div class="livre" data-bloc>Fables, livre I</div>
       <div class="vers" data-bloc data-vers>
       <div>Maître Corbeau, sur un arbre perché,</div>
       <div class="ret">Tenait en son bec un fromage.</div>
       <div>Maître Renard, par l’odeur alléché,</div>
       <div class="ret">Lui tint à peu près ce langage :</div>
       <div>« Hé ! bonjour, Monsieur du Corbeau.</div>
       <div>Que vous êtes joli ! que vous me semblez beau !</div>
       <div class="ret">Sans mentir, si votre ramage</div>
       <div class="ret">Se rapporte à votre plumage,</div>
       <div>Vous êtes le Phénix des hôtes de ces bois. »</div>
       <div>À ces mots le Corbeau ne se sent pas de joie ;</div>
       <div class="ret">Et pour montrer sa belle voix,</div>
       <div>Il ouvre un large bec, laisse tomber sa proie.</div>
       </div>
       <div class="auteur" data-bloc>Jean de La Fontaine</div>`
    ),
  },
  {
    id: 'dialogue',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 30px; line-height: 1.5; padding: 120px 140px 0 }
       h2 { font-size: 36px; margin-bottom: 30px }
       p { margin-bottom: 10px; text-indent: 40px }
       p.tiret { text-indent: 0 }
       .tete { position: absolute; top: 55px; right: 140px; font-size: 21px; color: #555 }
       .num { position: absolute; bottom: 60px; right: 140px; font-size: 24px }`,
      `<div class="tete" data-parasite="entete">Chapitre 2</div>
       <h2 data-bloc>Une drôle de rencontre</h2>
       <p data-bloc>Léa poussa la porte de la boulangerie. Un vieux monsieur, coiffé d’un chapeau vert, comptait ses pièces devant le comptoir.</p>
       <p class="tiret" data-bloc>— Bonjour madame, dit-il. Il me manque vingt centimes pour mon pain.</p>
       <p class="tiret" data-bloc>— Je peux vous les donner, proposa Léa en fouillant dans sa poche.</p>
       <p class="tiret" data-bloc>— C’est très gentil, jeune fille ! Pour te remercier, je vais te confier un secret.</p>
       <p data-bloc>Il se pencha vers elle et murmura quelques mots à son oreille. Léa ouvrit de grands yeux : jamais elle n’aurait imaginé une chose pareille.</p>
       <div class="num" data-parasite="page">23</div>`
    ),
  },
  {
    id: 'manuel',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 23px; line-height: 1.38; padding: 100px 90px 0 }
       .tete { display: flex; justify-content: space-between; font-size: 20px; color: #fff; background: #2e7d32; padding: 8px 16px; border-radius: 8px; margin-bottom: 40px }
       h1 { font-size: 40px; color: #2e7d32; margin-bottom: 22px }
       .corps { display: flex; gap: 40px }
       .gauche { flex: 1.8 }
       .gauche p { margin-bottom: 16px }
       .cote { flex: 1; background: #e8f5e9; padding: 20px; border-radius: 12px; font-size: 21px; align-self: flex-start }
       .cote h3 { font-size: 25px; margin-bottom: 10px }
       .cote p { text-align: left }`,
      `<div class="tete" data-parasite="entete"><span>Chapitre 3 · Le vivant</span><span>45</span></div>
       <h1 data-bloc>La germination d’une graine</h1>
       <div class="corps">
         <div class="gauche">
           <p data-bloc>Une graine contient une plantule, c’est-à-dire une toute petite plante, et des réserves de nourriture. Tant qu’elle reste au sec, la graine ne se développe pas : on dit qu’elle est en vie ralentie.</p>
           <p data-bloc>Pour germer, la graine a besoin d’eau, d’air et d’une température douce. Elle se gonfle d’eau, son enveloppe se déchire et une petite racine apparaît. Elle s’enfonce dans le sol pour chercher l’eau et les sels minéraux.</p>
           <p data-bloc>Ensuite, une tige pousse vers la lumière. Les premières feuilles se déploient et la jeune plante commence à fabriquer sa propre nourriture grâce à la lumière du soleil.</p>
         </div>
         <div class="cote" data-bloc>
           <h3>Expérience</h3>
           <p>Place quelques haricots sur du coton mouillé dans un pot en verre. Observe-les chaque jour et dessine ce que tu vois. Au bout de combien de jours la racine apparaît-elle ?</p>
         </div>
       </div>`
    ),
  },
  {
    id: 'roman',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 27px; line-height: 1.42; padding: 120px 130px 0 }
       p { text-indent: 45px; hyphens: manual }
       .tete { position: absolute; top: 55px; left: 130px; right: 130px; font-size: 20px; display: flex; justify-content: space-between; font-variant: small-caps; color: #444 }`,
      `<div class="tete" data-parasite="entete"><span>La chèvre de monsieur Seguin</span><span>62</span></div>
       <div data-bloc>
       <p>Monsieur Seguin n’avait jamais eu de bonheur avec ses chèvres. Il les perdait toutes de la même façon : un beau matin, elles cassaient leur corde, s’en allaient dans la mon&shy;tagne, et là-haut le loup les mangeait. Ni les caresses de leur maître, ni la peur du loup, rien ne les retenait. C’étaient, paraît-il, des chèvres indé&shy;pendantes, voulant à tout prix le grand air et la liberté.</p>
       <p>Le brave monsieur Seguin, qui ne comprenait rien au caractère de ses bêtes, était consterné. Il disait : « C’est fini ; les chèvres s’ennuient chez moi, je n’en garderai pas une. » Cependant il ne se découragea pas, et, après avoir perdu six chèvres de la même manière, il en acheta une septième ; seulement, cette fois, il eut soin de la prendre toute jeune, pour qu’elle s’habituât mieux à demeurer chez lui. Ah ! qu’elle était jolie, la petite chèvre de monsieur Seguin ! qu’elle était jolie avec ses yeux doux, sa barbiche de sous-officier, ses sabots noirs et luisants, ses cornes zébrées et ses longs poils blancs qui lui faisaient une houppe&shy;lande !</p>
       </div>`
    ),
  },
  {
    // fiche d'exercices : lignes à compléter « ____ » et « ....... », numéros, lettres,
    // tirets, puces, cases à cocher
    id: 'exercices',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 28px; line-height: 1.6; padding: 90px 110px 0 }
       .haut { display: flex; justify-content: space-between; margin-bottom: 34px }
       h1 { font-size: 42px; text-align: center; margin-bottom: 30px }
       .consigne { font-weight: 700; margin: 24px 0 10px }
       p { margin-bottom: 8px }
       ul { list-style: none; margin-left: 40px }
       .reponse { margin: 14px 0 0; white-space: nowrap; overflow: hidden }
       .num { position: absolute; bottom: 55px; right: 110px; font-size: 20px; color: #777 }`,
      `<div class="haut" data-bloc><span>Nom : ____________________</span><span>Classe : ..................</span></div>
       <h1 data-bloc>Les déterminants</h1>
       <p class="consigne" data-bloc>1. Complète avec le, la ou les.</p>
       <p data-bloc>Le chat mange ________ souris.</p>
       <p data-bloc>________ enfants jouent dans ________ cour.</p>
       <p data-bloc>Maman prépare ________ gâteau pour ________ fête.</p>
       <p class="consigne" data-bloc>2. Écris le pluriel.</p>
       <p data-bloc>a) un cheval → des ..............................</p>
       <p data-bloc>b) un journal → des ..............................</p>
       <p class="consigne" data-bloc>3. Range ton cartable :</p>
       <ul data-bloc><li>– une trousse</li><li>– deux cahiers</li><li>– un livre de lecture</li></ul>
       <p class="consigne" data-bloc>4. Vrai ou faux ? Coche la bonne case.</p>
       <p data-bloc>Le chat est un animal sauvage. ☐ vrai ☐ faux</p>
       <p class="consigne" data-bloc>5. Pourquoi le chat dort-il beaucoup ?</p>
       <p class="reponse" data-bloc>.......................................................................................</p>
       <p class="reponse" data-bloc>.......................................................................................</p>
       <div class="num" data-parasite="page">12</div>`
    ),
  },
]
