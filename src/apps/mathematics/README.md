# Mathématics (appli transposable)

Appli de maths pour le primaire et le début du secondaire : une page d'accueil (thème clair, papier quadrillé, police Chewy + Lexend)
qui range des **sous-applis** par catégorie : Nombres, Géométrie, Grandeurs, Autres.

## Sous-applis
- `abaques/` (Grandeurs) : abaques de nombres, masses, longueurs, capacités, surfaces, volumes. Voir son README.
- `solides-figures/` (Géométrie) : « Classer les solides et figures », ensembles emboîtés en boîtes 3D.
  4 diagrammes (Formes, Triangles, Quadrilatères, Polyèdres), étapes + définitions, noms des formes, mode Défi (glisser la forme dans la bonne boîte).
  Les diagrammes sont des données (`diagrammes.js`), les dessins des formes sont dans `formes.jsx`.

## Ajouter une sous-appli
1. Créer `src/apps/mathematics/<id>/` avec un composant par défaut qui reçoit `retour` et `base` (aucune dépendance vers le reste du site).
2. Ajouter une ligne dans `catalogue.js` (catégorie, nom, description, `chemin`, illustration) et le dessin dans `Illustrations.jsx`.
3. Ajouter sa `<Route>` dans `MathematicsApp.jsx`.

## Copier sur un autre site
- Copier le dossier `src/apps/mathematics/` entier.
- Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `@fontsource/chewy`, `@fontsource/lexend`, Tailwind (seulement pour Abaques).
- Aucune donnée Firebase, aucun PIN.
- Une seule route : `<Route path="/mathematics/*" element={<MathematicsApp base="/mathematics" retour="/" />} />`
- Pour n'exporter qu'une sous-appli : copier son dossier + importer son composant avec `retour` et `base`.

## Programme
Les applis suivent le Référentiel de mathématiques 2022 (FWB) : voir `programme/README.md`.
