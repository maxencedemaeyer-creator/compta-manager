# Paquet d'export — Atlas

Copie exacte de l'application **Atlas** (bibliothèque de cartes de géographie à projeter en classe) du site de Maxence. Version extraite le 2026-11-29.

Séries incluses : **Belgique**, **Monde**, **Europe**. Aucune donnée Firestore : tout est dans des fichiers JSON, la copie est donc identique à 100 %.

## Contenu

```
fichiers/            → à copier tels quels à la racine du projet de destination (mêmes chemins)
  src/components/atlas/     CarteAtlas, CarteEurope, CarteMonde, Commandes
  src/views/atlas/          AtlasView (accueil) + 3 vues (Belgique, Monde, Europe)
  src/hooks/useAtlas*.js    chargement des données (3 fichiers)
  src/utils/atlas*.js       logique des cartes (3 fichiers)
  src/utils/__tests__/      tests (3 fichiers)
  src/config/atlas.js       liste des séries (titres, couleurs, routes)
  src/data/atlas-*.json     les cartes (≈1,8 Mo)
  public/icons/atlas/       icônes + manifeste d'installation sur tablette
  scripts/atlas/            scripts Python qui fabriquent les JSON + leurs sources brutes (OPTIONNEL, ≈6 Mo)
fichiers-partages/   → fichiers qui, chez Maxence, appartiennent à d'AUTRES applis (voir plus bas)
PROMPT-IMPORT.md     → le prompt à donner à Claude Code, avec ce dossier
```

## Dépendances npm

| Paquet | Pourquoi |
|---|---|
| `react`, `react-dom` (18) | interface |
| `react-router-dom` (6) | routes et liens |
| `lucide-react` | pictogrammes |
| `d3-geo` (^3.1.1) | projections des cartes |
| `d3-geo-projection` (^4.0.0) | projections du Monde (Robinson, Mollweide, Winkel…) |
| `tailwindcss` (3) | mise en forme (classes standard, plus `shadow-soft`, voir ci-dessous) |
| `vitest` (dev) | tests |

## Ce qu'Atlas attend du site hôte

1. **Les routes** (4) à ajouter dans le routeur :
   `/atlas` → AtlasView, `/atlas/belgique`, `/atlas/monde`, `/atlas/europe`.
   Chez Maxence elles sont sous `/maxence/atlas…` : les adresses sont **écrites en dur** à 2 endroits :
   - `src/config/atlas.js` (champ `to` de chaque série) ;
   - `src/views/atlas/*.jsx` (liens « retour » vers `/maxence/atlas`, et `/maxence` pour l'accueil du site dans AtlasView).
   → à remplacer par les adresses du site de destination.
2. **Une tuile dans le lanceur du site** : titre « Atlas », description « Bibliothèque de cartes de géographie, à projeter », icône `Map` de lucide, dégradé `from-sky-400 via-cyan-500 to-emerald-500`.
3. **Tailwind** : une seule classe sur mesure, `shadow-soft` :
   `boxShadow: { soft: '0 2px 10px -2px rgba(15, 23, 42, 0.08), 0 1px 3px -1px rgba(15, 23, 42, 0.06)' }` dans `tailwind.config.js` (extend). Atlas n'utilise aucune autre couleur ou police sur mesure.
4. **Un écran de chargement** : les vues importent `components/Chargement.jsx` (site hôte). Si le site n'en a pas, utiliser la copie de `fichiers-partages/` (voir ci-dessous) ou une version simple.
5. **Authentification** : chez Maxence les routes sont enveloppées dans un composant `Protege` (écran PIN). Ce n'est pas du code d'Atlas : le site hôte l'enveloppe ou non, à sa guise.
6. **Installation sur l'écran d'accueil (facultatif)** : `public/icons/atlas/site.webmanifest` a `start_url` et `scope` en dur (`/maxence/atlas`) → à adapter. Chez Maxence, la ligne `{ id: 'atlas', … }` de `src/config/installables.js` et le script de `index.html` s'en servent aussi ; sans équivalent chez le collègue, ignorer.

## Fichiers partagés (`fichiers-partages/`)

Ces fichiers ne sont pas « d'Atlas » mais Atlas en dépend :

| Fichier | Chemin de destination | Notes |
|---|---|---|
| `communos.js` | `src/utils/communos.js` | fonctions `preparerCarte` et `nomComplet` utilisées par la série **Belgique** |
| `communos-communes.json` | `src/data/communos-communes.json` | les 565 communes belges (≈0,5 Mo), fonds de la carte Belgique |
| `Chargement.jsx` | `src/components/Chargement.jsx` | écran de chargement ; dépend de `espace.js` et des couleurs de thème du site de Maxence (`bg-creme`, `emerald-*`, `blob`) — **à adapter** |
| `espace.js` | `src/utils/espace.js` | uniquement pour `Chargement.jsx` (fonction `espaceDeLaPage`) |

Si le site de destination a déjà un `communos.js` identique, ne pas l'écraser.
Si on ne veut pas de la série Belgique : supprimer sa route, sa vue, son hook, `atlas.js`, `atlas.test.js`, et retirer sa carte de `src/config/atlas.js` — les séries Monde et Europe fonctionnent sans `communos`.

## Vérification

`npx vitest run src/utils/__tests__/atlas` doit passer (3 fichiers de tests), puis `npm run build`, puis ouvrir `/atlas` et les 3 séries.

## Régénérer les cartes (optionnel)

Les JSON de `src/data/` sont déjà fabriqués. Pour les refaire : Python 3 avec `numpy` et `shapely`, puis `python scripts/atlas/generer-atlas-<belgique|europe|monde>.py` depuis la racine du projet.
