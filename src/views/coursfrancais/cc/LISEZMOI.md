# Enquête au manoir — les compléments circonstanciels (CC)

Jeu de l'app « Français » (public, sans code) : `/cours-francais/cc`

Quatre volets : **Retrouve** (cliquer sur le CC), **Trie** (glisser le CC dans la bonne boîte,
la phrase se referme sans lui), **Complète** (choisir le bon groupe de mots, avec ou sans catégorie imposée),
**Atelier** (déplacer / retirer / ajouter des CC pour lire la phrase en classe).

## Fichiers
| Fichier | Rôle |
|---|---|
| `CCView.jsx` | page du jeu : menu, choix des catégories, carnet du détective, onglets |
| `Retrouve.jsx`, `Trie.jsx`, `Completer.jsx`, `Atelier.jsx` | les quatre volets |
| `ui.jsx` | pastilles, glisser-déposer (souris + doigt), fin de manche, styles |
| `categories.js` | les 8 catégories : émoji, couleur, question (modifier ici pour changer un émoji partout) |
| `logique.js` | fonctions pures (retirer un CC en soignant virgules/majuscules, tirage des manches…) |
| `phrases.js` | phrases des volets Retrouve et Trie |
| `exercices.js` | phrases à trou du volet Complète |
| `atelier.js` | phrases du volet Atelier |
| `logique.test.js` | tests (`npx vitest run src/views/coursfrancais/cc`) |

## Ajouter une phrase (Retrouve / Trie)
Dans `phrases.js`, entourer chaque CC d'accolades avec sa catégorie : `Je dors {dans le canapé|lieu}.`
Catégories : `lieu`, `temps`, `maniere`, `cause`, `but`, `condition`, `consequence`, `opposition`.
CC en début de phrase : majuscule + virgule juste après. Les tests vérifient que chaque phrase reste correcte sans ses CC.

## Copier le jeu sur un autre site
1. Copier tout le dossier `src/views/coursfrancais/cc/`.
2. Dépendances : `react`, `react-router-dom`, `lucide-react`, Tailwind CSS (aucune donnée, aucun Firebase).
   La police `Fraunces` est facultative (repli sur Georgia).
3. Ajouter la route (dans `src/App.jsx`) :
   `const CCView = lazy(() => import('./views/coursfrancais/cc/CCView.jsx'))`
   `<Route path="/cours-francais/cc/:volet?" element={<Suspense fallback={null}><CCView /></Suspense>} />`
4. Si le site n'a pas de page « Français », les liens « Retour » de `CCView.jsx` pointent vers `/cours-francais` : à adapter.
5. Les réglages (catégories choisies) sont gardés dans le navigateur (`localStorage`, clé `cc-categories`).
