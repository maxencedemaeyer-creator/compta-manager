// =============================================================
//  Banc d'essai OCR : jeu de VALIDATION (pages et conditions jamais utilisées pour régler
//  l'analyse) — vérifie que les règles ne sont pas « apprises par cœur » sur le premier jeu.
//  node scripts/lecture/banc-ocr/generer.mjs --validation  → sortie/v_<page>__<condition>.jpg
//  Textes écrits pour le banc.
// =============================================================

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0 }
body { background: #fff; }
.page { position: relative; width: 1240px; height: 1754px; background: #fff; color: #161616; overflow: hidden; }
`
const page = (style, contenu) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}${style}</style></head>
<body><div class="page">${contenu}</div></body></html>`

export const PAGES = [
  {
    // journal de classe : 3 colonnes étroites, titre sur toute la largeur, légende
    id: 'v_journal',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 25px; line-height: 1.38; padding: 110px 90px 0 }
       h1 { font-family: 'Liberation Sans'; font-size: 58px; text-align: center; border-bottom: 3px double #333; padding-bottom: 10px; margin-bottom: 10px }
       .date { text-align: center; font-size: 21px; font-style: italic; margin-bottom: 34px }
       .cols { display: flex; gap: 42px }
       .col { flex: 1 }
       h2 { font-family: 'Liberation Sans'; font-size: 31px; margin-bottom: 12px }
       p { text-align: justify; margin-bottom: 14px; hyphens: manual }
       .pied { position: absolute; bottom: 60px; left: 90px; right: 90px; font-size: 19px; color: #666; display: flex; justify-content: space-between; border-top: 1px solid #aaa; padding-top: 6px }`,
      `<h1 data-bloc>Le Petit Écho de l’école</h1>
       <div class="date" data-bloc>Numéro 7 — printemps</div>
       <div class="cols">
        <div class="col">
         <h2 data-bloc>La classe verte</h2>
         <p data-bloc>Lundi matin, toute la classe est partie en car vers la forêt. Nous avons dormi trois nuits dans un grand chalet en bois. Le premier soir, nous avons écouté les chouettes avant de nous endormir.</p>
         <p data-bloc>Le guide nous a montré les traces des animaux : un blaireau, un renard et même un sanglier.</p>
        </div>
        <div class="col">
         <h2 data-bloc>Le potager</h2>
         <p data-bloc>Dans la cour, les élèves de quatrième ont planté des radis, des salades et des fraisiers. Chaque jour, deux enfants arrosent les plantations avec l’arrosoir de la classe.</p>
         <p data-bloc>Les premiers radis seront bientôt prêts à être goûtés au goûter du vendredi.</p>
        </div>
        <div class="col">
         <h2 data-bloc>Devinette</h2>
         <p data-bloc>Je suis plein de trous mais je garde l’eau. Qui suis-je ?</p>
         <h2 data-bloc>Agenda</h2>
         <p data-bloc>Mardi : piscine. Jeudi : bibliothèque. Samedi : fête de l’école dans le préau, à partir de quatorze heures.</p>
        </div>
       </div>
       <div class="pied" data-parasite="pied"><span>Journal de la classe de Mme Lambert</span><span>page 3</span></div>`
    ),
  },
  {
    // recette : liste d'ingrédients à puces, étapes numérotées, encadré astuce
    id: 'v_recette',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 29px; line-height: 1.5; padding: 120px 130px 0 }
       h1 { font-size: 50px; color: #a0341e; margin-bottom: 6px }
       .sous { font-size: 24px; color: #555; margin-bottom: 36px }
       h2 { font-size: 34px; margin: 26px 0 10px; color: #a0341e }
       ul, ol { padding-left: 46px }
       li { margin-bottom: 4px }
       .astuce { margin-top: 36px; border: 3px dashed #a0341e; padding: 18px 24px; font-size: 26px; border-radius: 12px }
       .num { position: absolute; bottom: 64px; right: 120px; font-size: 22px }
       .tete { position: absolute; top: 50px; left: 130px; font-size: 20px; color: #777 }`,
      `<div class="tete" data-parasite="entete">Cuisine en classe — fiche 12</div>
       <h1 data-bloc>Les crêpes de grand-mère</h1>
       <div class="sous" data-bloc>Pour 6 personnes · 15 minutes</div>
       <h2 data-bloc>Ingrédients</h2>
       <ul data-bloc>
        <li>250 g de farine</li>
        <li>4 œufs</li>
        <li>un demi-litre de lait</li>
        <li>une pincée de sel</li>
        <li>deux cuillères de sucre</li>
       </ul>
       <h2 data-bloc>Préparation</h2>
       <ol data-bloc>
        <li>Verse la farine dans un saladier et creuse un puits.</li>
        <li>Ajoute les œufs puis mélange doucement avec un fouet.</li>
        <li>Verse le lait petit à petit pour éviter les grumeaux.</li>
        <li>Laisse reposer la pâte pendant une heure.</li>
        <li>Fais cuire les crêpes dans une poêle bien chaude.</li>
       </ol>
       <div class="astuce" data-bloc>Astuce : une crêpe réussie doit être fine et dorée. Retourne-la quand les bords se décollent tout seuls !</div>
       <div class="num" data-parasite="page">12</div>`
    ),
  },
  {
    // fiche de lecture avec tableau (2 colonnes) et questions
    id: 'v_tableau',
    html: page(
      `.page { font-family: 'DejaVu Sans'; font-size: 26px; line-height: 1.45; padding: 120px 120px 0 }
       h1 { font-size: 40px; text-align: center; margin-bottom: 30px }
       p { margin-bottom: 20px }
       table { border-collapse: collapse; width: 100%; margin: 20px 0 34px }
       td, th { border: 2px solid #333; padding: 10px 16px; text-align: left; vertical-align: top }
       th { background: #e8e8e8 }
       .q { margin-bottom: 14px }
       .pied { position: absolute; bottom: 60px; left: 120px; font-size: 18px; color: #777 }`,
      `<h1 data-bloc>Les animaux de la ferme</h1>
       <p data-bloc>Observe le tableau puis réponds aux questions.</p>
       <table>
        <tr><th data-bloc>Animal</th><th data-bloc>Petit</th><th data-bloc>Cri</th></tr>
        <tr><td data-bloc>la vache</td><td data-bloc>le veau</td><td data-bloc>elle meugle</td></tr>
        <tr><td data-bloc>le cheval</td><td data-bloc>le poulain</td><td data-bloc>il hennit</td></tr>
        <tr><td data-bloc>la brebis</td><td data-bloc>l’agneau</td><td data-bloc>elle bêle</td></tr>
        <tr><td data-bloc>la poule</td><td data-bloc>le poussin</td><td data-bloc>elle caquette</td></tr>
       </table>
       <div class="q" data-bloc>1) Comment s’appelle le petit de la brebis ?</div>
       <div class="q" data-bloc>2) Quel animal hennit ?</div>
       <div class="q" data-bloc>3) Cite un autre animal de la ferme.</div>
       <div class="pied" data-parasite="pied">© Éditions du Moulin 2024 – photocopie autorisée pour la classe</div>`
    ),
  },
  {
    // poème en strophes centré, auteur à droite, numéro de page en haut à gauche
    id: 'v_poeme',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 32px; line-height: 1.5; padding: 170px 120px 0 }
       h1 { font-size: 44px; text-align: center; font-style: italic; margin-bottom: 50px }
       .strophe { width: 640px; margin: 0 auto 38px }
       .strophe div { white-space: nowrap }
       .auteur { text-align: right; width: 900px; font-size: 26px; margin-top: 20px }
       .num { position: absolute; top: 70px; left: 110px; font-size: 22px }`,
      `<div class="num" data-parasite="page">27</div>
       <h1 data-bloc>La pluie sur le jardin</h1>
       <div class="strophe" data-bloc data-vers><div>Il pleut sur le jardin tranquille,</div><div>Sur les roses et sur les choux,</div><div>Les escargots quittent la ville</div><div>Et sortent tous de leurs trous.</div></div>
       <div class="strophe" data-bloc data-vers><div>La grenouille chante et s’amuse,</div><div>Le merle se cache dans le houx,</div><div>Et le chat, qui n’a pas d’excuse,</div><div>Boude au coin, triste et jaloux.</div></div>
       <div class="strophe" data-bloc data-vers><div>Demain viendra le grand soleil,</div><div>Les flaques seront des miroirs,</div><div>Et le jardin, à son réveil,</div><div>Sentira bon jusqu’au soir.</div></div>
       <div class="auteur" data-bloc>Poème écrit pour la classe</div>`
    ),
  },
  {
    // image avec légende + texte qui l'entoure, numéros de ligne tous les 5
    id: 'v_image',
    html: page(
      `.page { font-family: 'Liberation Sans'; font-size: 28px; line-height: 1.5; padding: 130px 130px 0 160px }
       h1 { font-size: 46px; margin-bottom: 30px }
       .fig { float: right; width: 400px; margin: 0 0 20px 34px }
       .img { width: 400px; height: 300px; background: linear-gradient(135deg, #7bb2d9, #2e6b3a); border-radius: 8px }
       .leg { font-size: 21px; font-style: italic; margin-top: 8px; line-height: 1.3 }
       p { text-align: justify; margin-bottom: 14px }
       .tete { position: absolute; top: 60px; right: 130px; font-size: 20px; color: #777 }`,
      `<div class="tete" data-parasite="entete">Géographie · Unité 4</div>
       <h1 data-bloc>Le voyage de la rivière</h1>
       <div class="fig"><div class="img"></div><div class="leg" data-bloc data-apres>La rivière traverse la vallée avant de rejoindre le fleuve.</div></div>
       <div data-numeros-lignes>
       <p data-bloc>Une rivière naît souvent dans la montagne, à partir d’une source ou de la fonte des neiges. Au début, ce n’est qu’un petit ruisseau qui descend très vite entre les rochers. Peu à peu, d’autres ruisseaux le rejoignent et il devient plus large. Dans la plaine, la rivière ralentit et dessine de grandes boucles appelées méandres. Elle finit par se jeter dans un fleuve, qui la conduira jusqu’à la mer.</p>
       </div>`
    ),
  },
  {
    // fiche de grammaire : lignes à compléter en Times, tirets « - », puces « • » et « ◦ »,
    // numéros « 1) », points de suspension « … », réponse sur deux lignes « ____ »
    id: 'v_lacunes',
    html: page(
      `.page { font-family: 'Liberation Serif'; font-size: 30px; line-height: 1.55; padding: 120px 120px 0 }
       h1 { font-family: 'Liberation Sans'; font-size: 40px; margin-bottom: 8px }
       .sous { font-size: 24px; color: #444; margin-bottom: 36px }
       .consigne { font-family: 'Liberation Sans'; font-weight: 700; font-size: 27px; margin: 26px 0 10px }
       p { margin-bottom: 8px }
       ul { list-style: none; margin-left: 36px }
       .ligne { margin-top: 18px; white-space: nowrap; overflow: hidden }
       .pied { position: absolute; bottom: 60px; left: 120px; font-size: 19px; color: #666 }`,
      `<h1 data-bloc>Conjugaison : le présent</h1>
       <div class="sous" data-bloc>Prénom : ……………………… Date : ………………</div>
       <p class="consigne" data-bloc>1) Conjugue le verbe entre parenthèses.</p>
       <p data-bloc>Nous ____________ (chanter) une chanson.</p>
       <p data-bloc>Tu ____________ (finir) ton travail avant de jouer.</p>
       <p data-bloc>Les oiseaux ____________ (voler) au-dessus du lac.</p>
       <p class="consigne" data-bloc>2) Souligne les verbes :</p>
       <ul data-bloc><li>• Le soleil brille.</li><li>• Paul lit un livre.</li><li>◦ Nous allons au parc.</li></ul>
       <p class="consigne" data-bloc>3) Relie le sujet et le verbe.</p>
       <ul data-bloc><li>- je</li><li>- vous</li><li>- elles</li></ul>
       <p class="consigne" data-bloc>4) Écris une phrase au présent.</p>
       <p class="ligne" data-bloc>__________________________________________________________</p>
       <p class="ligne" data-bloc>__________________________________________________________</p>
       <div class="pied" data-parasite="pied">Français – fiche 21</div>`
    ),
  },
]

// coins d'une feuille tournée de « degres » autour du centre de la photo
function tournee(degres, echelle = 0.78, L = 1700, H = 2300) {
  const a = (degres * Math.PI) / 180
  const w = (1240 / 1754) * H * echelle
  const h = H * echelle
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [
    (L / 2 + x * Math.cos(a) - y * Math.sin(a)) / L,
    (H / 2 + x * Math.sin(a) + y * Math.cos(a)) / H,
  ])
}

export const CONDITIONS = [
  { id: 'penche', params: { L: 1700, H: 2300, coins: tournee(14, 0.74), lumiere: 0.9, degrade: { x: 0.5, y: 0.5, force: 0.2 }, bruit: 7, flou: 0.7, qualite: 0.82, teinte: [1, 0.97, 0.92] } },
  { id: 'nuit', params: { L: 1700, H: 2300, coins: [[0.08, 0.06], [0.92, 0.08], [0.94, 0.95], [0.06, 0.93]], lumiere: 0.42, teinte: [1, 0.85, 0.62], ombre: { x: 0.2, y: 0.3, r: 0.4, force: 0.4 }, bruit: 18, flou: 1.1, qualite: 0.7, fond: [40, 35, 30] } },
  { id: 'reflet', params: { L: 1700, H: 2300, coins: [[0.06, 0.05], [0.94, 0.06], [0.95, 0.95], [0.05, 0.94]], lumiere: 0.95, reflet: { x: 0.62, y: 0.38, r: 0.3, force: 0.62 }, bruit: 6, flou: 0.6, qualite: 0.84 } },
  { id: 'petite', params: { L: 760, H: 1030, coins: [[0.07, 0.06], [0.93, 0.05], [0.95, 0.95], [0.05, 0.94]], lumiere: 0.9, bruit: 6, flou: 0.5, qualite: 0.7, teinte: [1, 0.98, 0.94] } },
  { id: 'bouge', params: { L: 1700, H: 2300, coins: [[0.1, 0.09], [0.9, 0.06], [0.93, 0.92], [0.08, 0.95]], lumiere: 0.85, bruit: 9, flou: 2.2, qualite: 0.72, teinte: [1, 0.96, 0.9] } },
  { id: 'livre', voisine: true, params: { L: 1700, H: 2300, coins: [[0.3, 0.06], [0.96, 0.05], [0.97, 0.96], [0.28, 0.95]], lumiere: 0.8, courbure: 60, degrade: { x: -0.5, y: 0.2, force: 0.2 }, bruit: 9, flou: 0.9, qualite: 0.78, teinte: [1, 0.95, 0.85] } },
]
