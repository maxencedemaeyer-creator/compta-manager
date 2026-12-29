# Banc d'essai OCR de « Lis-moi »

Mesure la qualité de la lecture des photos (texte, nettoyage, mise en page) sur des
**photos d'élèves simulées** : pages types d'une classe (conte, documentaire en colonnes,
fiche, fable, dialogue, manuel, roman ; et un jeu de **validation** jamais utilisé pour
régler : journal en 3 colonnes, recette, tableau, poème, image + légende), prises dans
de mauvaises conditions (de travers, sombre, nuit, reflet, flou, bougé, basse résolution,
page de livre courbée avec la page voisine…).

Tout tourne en local (Vite + Chromium de Playwright). Les photos et résultats vont dans
`sortie/` (ignoré par git).

## Commandes

```bash
node scripts/lecture/banc-ocr/generer.mjs                # 42 photos + texte attendu
node scripts/lecture/banc-ocr/generer.mjs --validation   # 30 photos de validation (v_…)
node scripts/lecture/banc-ocr/cache.mjs [filtre]         # lit chaque photo avec PaddleOCR (une fois)
node scripts/lecture/banc-ocr/analyser.mjs [filtre] [--texte] [--blocs]
                                                         # analyse de la page (rapide, sans navigateur)
node scripts/lecture/banc-ocr/evaluer.mjs appli,appliCote,appliEnvers [filtre]
                                                         # l'appli complète (ocr.js), photo tournée ou non
node scripts/lecture/banc-ocr/reelles.mjs <dossier> [filtre]
                                                         # VRAIES photos (nom.jpg + nom.txt attendu, facultatif)
node scripts/lecture/banc-ocr/captures.mjs photo1.jpg,photo2.jpg ["police=andika&interligne=tresLarge&taille=3"]
                                                         # captures de « Comme la feuille » (sortie/capture__…png)
```

Mesures : erreurs de lettres (CER), mots retrouvés, lignes identiques à la feuille,
découpage en paragraphes, parasites restants (n° de page, en-têtes, pieds de page,
numéros de ligne, page voisine).

## Résultats (décembre 2026)

| | erreurs de lettres | lignes identiques | parasites restants |
|---|---|---|---|
| Ancien moteur (Tesseract) | 26,3 % | 24 % | 32 / 78 |
| PaddleOCR.js + analyse, jeu de réglage | 0,5 % | 97 % | 0 / 78 |
| PaddleOCR.js + analyse, validation | 0,2 % | 97 % | 0 / 48 |
| Lecteur v2 (`lecteurOcr.js`), jeu de réglage | 0,6 % | 97 % | 0 / 78 |
| Lecteur v2, validation (*) | 0,1 % | 99 % | 0 / 48 |

(hors fiches d'exercices, voir plus bas ; v2 sur les fiches : 2,3 %, 92 %, 0 / 12 — surtout les lignes
« Nom : … Date : … ». La fable compte 3 % de fausses erreurs : son titre en capitales.)
(*) Le jeu de validation a servi, en v2, à corriger le découpage des colonnes et des lignes justifiées :
ce n'est plus un contrôle tout à fait indépendant.

### Vraies photos françaises (27, banque MDPBench)

Feuilles froissées, pliées, bombées, dans la pénombre, couchées ou tête en bas, avec leur texte exact :
photos `fr_book_*` et `fr_magazine_*` de https://huggingface.co/datasets/Delores-Lin/MDPBench (Apache-2.0),
lues avec `reelles.mjs` (texte attendu = les blocs de `MDPBench_public.json`, dans l'ordre).

| mots retrouvés / erreurs de lettres | PaddleOCR.js | lecteur v2 |
|---|---|---|
| Livres modernes (9 photos) | 95,8 % / 4,0 % | 96,3 % / 3,3 % |
| Livres anciens, « s » long (9) | 77,6 % / 14,2 % | 79,9 % / 13,8 % |
| Magazines à 3-4 colonnes (9) | 90,1 % / 28,3 % | 91,4 % / 33,6 % |
| Photos couchées ou à l'envers (8 des précédentes), temps | 27,5 s | 15 s |

Les « erreurs de lettres » des magazines sont surtout de l'ordre de lecture (colonnes, encadrés), encore à
améliorer. La v2 gagne nettement sur les pages de livre bombées (dépôt mzucker/page_dewarp, en anglais,
sans texte de référence) : PaddleOCR.js y perdait des lignes entières.

### Fiches d'exercices (lignes à compléter, pointillés, cases, puces)

PaddleOCR ne lit que des lettres : les `______`, les `.........`, les cases ☐ et les puces
dessinées (◦, ●) disparaissaient. `src/utils/blancs.js` les retrouve dans l'image (en niveaux
de gris) et les remet dans le texte avant l'analyse de la page. Pages `exercices` (réglage) et
`v_lacunes` (validation) ; le cache garde une image `.gris` de chaque photo pour rejouer ce
repérage (`analyser.mjs --sansblancs` pour s'en passer).

| | erreurs de lettres | lignes identiques | parasites restants |
|---|---|---|---|
| Fiches d'exercices, sans repérage des blancs | 20,4 % | 53 % | 0 / 12 |
| Fiches d'exercices, avec | 3,0 % (≈ 1 % sur photo nette) | 93 % | 0 / 12 |
| Autres pages (contrôle : aucun faux blanc) | 0,4 % | 97 % | 0 / 126 |

Les tests automatiques (`src/utils/__tests__/lectureAnalysePage.test.js`, `lectureBlancs.test.js`) rejouent
quelques résultats PaddleOCR gardés (`fixtures/`) pour que l'analyse ne régresse pas.

## Dépendances

- Modèles PP-OCRv6 small (`@deepailab/ocr-detector`, `@deepailab/ocr-recognizer`, devDependencies)
  et ONNX Runtime web (`ort-paddle`, alias de `onnxruntime-web@1.24.3`) : préparés au build par
  `scripts/lecture/modeles-ocr.mjs` (plugin dans `vite.config.js`) sous `/lecture/ocr/v2/`. Le modèle de
  lecture y est allégé : 18 708 caractères (chinois, japonais…) → les ≈ 380 du français et des langues voisines.
- Pilotage des modèles : `src/utils/lecteurOcr.js` (calculs purs), `ocrWorker.js` (en arrière-plan),
  `ocrPaddle.js` (téléchargement, cache), `corrigerLecture.js` (lettres douteuses, accents, « œ », mots collés),
  `motsFrancais.js` (dictionnaire complet, fabriqué au build depuis `an-array-of-french-words`, MIT).
  Plus de `@paddleocr/paddleocr-js` : il mettait un rectangle autour de chaque ligne et perdait
  les lignes courbées des vraies pages de livre.
- Banc seulement : `playwright` (Chromium), polices Liberation / DejaVu, Tesseract (`TESSDATA`
  = dossier de `fra.traineddata` si le réseau ne permet pas de le télécharger).
