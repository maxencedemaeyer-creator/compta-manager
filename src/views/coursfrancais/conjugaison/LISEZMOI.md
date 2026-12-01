# Mission Présent — conjugaison à l'indicatif présent

Jeu de l'app « Français » (public, sans code) : `/cours-francais/conjugaison`

Lien avec le programme P5-P6 (domaine Écrire, 4.6.2 « Conjuguer à l'écrit », attendus 445, 450, 452, 453, 454 de
`src/data/labo/programme_francais_P5-P6_attendus.json`, déjà reliés à l'app Savoir écrire par le mot-clé « présent »).

Quatre volets : **Écris** (phrase à compléter : taper le verbe conjugué, aide graduée), **Choisis** (phrase à trou, accord verbe-sujet),
**Conjugue** (tableau des 6 personnes : toucher l'étiquette puis le pronom), **Chasse l'erreur** (trouver la phrase mal conjuguée).
Réglage « Quels verbes ? » : 3 niveaux (-ER / + -IR et -DRE / + irréguliers) ou à la carte.

## Fichiers
| Fichier | Rôle |
|---|---|
| `ConjugaisonView.jsx` | page du jeu : menu, choix des verbes, fiche mémo, onglets |
| `Ecris.jsx`, `Choisis.jsx`, `Conjugue.jsx`, `Erreur.jsx` | les quatre volets |
| `ui.jsx` | styles, radical/terminaison en couleurs, progression, fin de manche |
| `verbes.js` | les verbes (6 formes chacun), groupes, niveaux, sujets |
| `logique.js` | fonctions pures (découpe radical/terminaison, phrases, tirage des manches) |
| `logique.test.js` | tests (`npx vitest run src/views/coursfrancais/conjugaison`) |

## Ajouter un verbe
Dans `verbes.js`, ajouter une ligne à `VERBES` : `reg('chanter', 'er', 'chant', ['compl. 1', 'compl. 2'])` pour un verbe régulier,
ou `avec('prendre', 'irr', [6 formes], [compléments])` sinon. Radical variable : ajouter `note`. Les tests vérifient radical + terminaison = forme.

## Copier le jeu sur un autre site
1. Copier tout le dossier `src/views/coursfrancais/conjugaison/`.
2. Dépendances : `react`, `react-router-dom`, `lucide-react`, Tailwind CSS (aucune donnée, aucun Firebase). Police `Fraunces` facultative.
3. Route dans `src/App.jsx` :
   `const ConjugaisonView = lazy(() => import('./views/coursfrancais/conjugaison/ConjugaisonView.jsx'))`
   `<Route path="/cours-francais/conjugaison/:volet?" element={<Suspense fallback={null}><ConjugaisonView /></Suspense>} />`
4. Les liens « Retour » pointent vers `/cours-francais` (et `BASE` dans `ConjugaisonView.jsx`) : à adapter si besoin.
5. Les réglages sont gardés dans le navigateur (`localStorage`, clé `conjugaison-groupes`).
