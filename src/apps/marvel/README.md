# Marvel (appli transposable)

Suivre les **longs métrages du MCU** déjà vus, et 6 **séries** importantes (WandaVision, Falcon et le Soldat de l'hiver,
Loki, Hawkeye, Miss Marvel, Daredevil: Born Again), repérées par une pastille bleue « Série »,
et 35 **films Marvel hors MCU** (Fox, Sony, Universal : X-Men, Deadpool 1 et 2, Spider-Man de Raimi et Webb, Venom, Blade, Hulk 2003…),
repérés par une pastille orange « Hors MCU », avec leur lien avec le MCU. Deux boutons à cocher affichent ou cachent
les séries et les films hors MCU (choix gardé sur l'appareil). Grille d'affiches façon TV Time : titre et date de sortie en bas,
**pastille verte ✓ + cadre vert** quand le film est vu (on peut toucher la pastille pour cocher / décocher directement).
Un clic sur un film ouvre sa **fiche** : phase, saga, date, durée, réalisation, époque de l'histoire, résumé,
personnages (et acteurs), films de la même saga, date à laquelle on l'a vu (modifiable). Glisser à gauche / à droite
(ou flèches du clavier) = film suivant / précédent.

## Les 3 tris
- **Sortie** (par défaut) : par phase, dans l'ordre de sortie ;
- **Par film** : par saga (Avengers, Iron Man, Thor, Spider-Man…) ;
- **Chronologie** : l'ordre de l'histoire (tableau « Chronologie filmique » de Wikipédia), avec le rang sur chaque affiche.

Filtres Tous / À voir / Vus, « Prochain à voir » selon le tri choisi, progression (films vus, temps passé).

## Fichiers
- `films.js` : **les données** (40 films + 6 séries + 35 films hors MCU, d'après Wikipédia ; `ORDRE_CHRONO` = ordre de l'histoire) + les fonctions de tri. Ajouter un film = ajouter un objet.
- `affiches-adresses.js` : adresse de l'affiche de chaque titre (images de Wikipédia anglais ; logo pour les séries).
- `affiches.js` : utilise ces adresses ; pour un titre ajouté sans adresse, demande l'affiche à l'API de Wikipédia.
- `acces.js` : **seul** fichier qui parle à Firebase. `reglages.js` : noms du document et des clés locales.
- `MarvelApp.jsx` (grille), `Fiche.jsx` (fiche), `CarteFilm.jsx`, `Affiche.jsx`, `marvel.css`.

## Copier sur un autre site
1. Copier le dossier `src/apps/marvel/`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `@fontsource/lexend`, `@fontsource/bebas-neue`, Tailwind 3.4.
3. Firestore : un document `marvel/vus` = `{ films: { <idFilm>: { vuLe: 'AAAA-MM-JJ' } } }` (utilisateur anonyme connecté).
   `acces.js` importe `auth` et `db` de `src/firebase/config.js`.
4. Une route : `<Route path="/marvel/*" element={<MarvelApp base="/marvel" retour="/" />} />`.
