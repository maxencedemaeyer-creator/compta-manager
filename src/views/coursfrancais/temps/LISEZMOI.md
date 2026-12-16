# Temps simple et temps composé (P6)

Jeu de l'app « Français » (public, sans code) : `/cours-francais/temps`

Lié à la synthèse « Auxiliaires être et avoir » et à la feuille d'exercices papier (conversation du 16/12/2026).
Les phrases du jeu sont **toutes différentes** de celles de la feuille papier : `FEUILLE_PAPIER` et `VERBES_PAPIER`
dans `donnees.js` les listent, et un test vérifie qu'aucune n'est reprise.

Quatre jeux, à faire dans l'ordre, + un mémo :
1. **Simple ou composé ?** (`/tri`) : 1 mot ou 2 mots ? Avec des pièges (« Il a très faim » : avoir tout seul = temps simple).
2. **L'auxiliaire** (`/auxiliaire`) : choisir la bonne forme d'avoir / être pour le temps composé demandé.
3. **Le participe passé** (`/participe`) : choisir le bon participe (-é / -er, lettre muette, accord avec être).
4. **Quel est ce temps ?** (`/quel-temps`) : retrouver le nom exact des 12 temps (6 simples, 6 composés).
- **Mémo** (`/memo`) : 1 mot / 2 mots, correspondance auxiliaire → temps composé, tableaux d'avoir et d'être.

Tout se fait en touchant des boutons (pas de clavier) : pratique au TBI. Une erreur barre le bouton, affiche une aide
et laisse réessayer ; une étoile = juste du premier coup. Les phrases sont tirées au hasard à chaque partie.

## Fichiers
| Fichier | Rôle |
|---|---|
| `TempsView.jsx` | page du jeu : menu, onglets |
| `Volets.jsx` | les quatre jeux et le mémo |
| `ui.jsx` | styles, couleurs (auxiliaire rose, participe vert, temps simple bleu), progression, fin de partie |
| `donnees.js` | auxiliaires, verbes (participe, auxiliaire, compléments, pièges), formes simples écrites à la main |
| `logique.js` | fonctions pures (formes composées, accord, tirages) |
| `logique.test.js` | tests (`npx vitest run src/views/coursfrancais/temps`) |

## Ajouter un verbe / une phrase
- Temps composés : une ligne dans `VERBES` (`pp` au masculin singulier, `aux: 'avoir'` ou `'etre'`, 2 compléments valables
  avec tous les sujets, 2 participes « pièges »).
- Temps simples : une ligne dans `SIMPLES` (`t` = present, imparfait, ps, futur, cond ou subj ; `piege: 'avoir'` ou `'etre'`
  si c'est l'auxiliaire employé seul).

## Copier le jeu sur un autre site
1. Copier tout le dossier `src/views/coursfrancais/temps/`.
2. Dépendances : `react`, `react-router-dom`, `lucide-react`, Tailwind CSS (aucune donnée, aucun Firebase). Police `Fraunces` facultative.
3. Route dans `src/App.jsx` :
   `const TempsView = lazy(() => import('./views/coursfrancais/temps/TempsView.jsx'))`
   `<Route path="/cours-francais/temps/:volet?" element={<Suspense fallback={null}><TempsView /></Suspense>} />`
4. Les liens « Retour » pointent vers `/cours-francais` (et `BASE` dans `TempsView.jsx`) : à adapter si besoin.
