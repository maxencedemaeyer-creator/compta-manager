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
| Nouveau (PaddleOCR + analyse), jeu de réglage | 0,5 % | 97 % | 0 / 78 |
| Nouveau, jeu de validation | 0,2 % | 97 % | 0 / 48 |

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

- `@paddleocr/paddleocr-js` (Apache-2.0) : le moteur, dans un worker.
- Modèles PP-OCRv6 small (`@deepailab/ocr-detector`, `@deepailab/ocr-recognizer`, devDependencies)
  et ONNX Runtime web (`ort-paddle`, alias de `onnxruntime-web@1.24.3`) : empaquetés au build par
  `scripts/lecture/modeles-ocr.mjs` (plugin dans `vite.config.js`) sous `/lecture/ocr/v1/`.
- Banc seulement : `playwright` (Chromium), polices Liberation / DejaVu, Tesseract (`TESSDATA`
  = dossier de `fra.traineddata` si le réseau ne permet pas de le télécharger).
