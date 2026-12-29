# Piano Tab

Feuilles A4 montrant où poser les doigts pour jouer les accords d'une chanson.

- **L'appli** : `public/piano-tab/piano-tab.html`, un seul fichier (HTML, CSS, JS), hors ligne, sans dépendance ni API.
  `<script id="moteur">` : lecture des accords, transposition, positions, doigtés (sans écran, testé).
  `<script id="ecran">` : interface, bibliothèque, mise en pages.
- **Affichages** : Modifier et Jouer (tout tient dans la fenêtre, fonction `zoomer`), Feuille A4 (impression).
- **Données** : `localStorage`, clé `piano-tab` (pas de Firestore). Export et import en fichiers JSON.
- **Sur le site** : `PianoTabApp.jsx` redirige vers le fichier. Tuile dans `src/config/apps.js`, dessin dans `visuels.jsx`, route dans `App.jsx`.
- **Tests** : `npx vitest run src/apps/piano-tab`
- **Copier ailleurs** : le fichier HTML suffit ; `?retour=/adresse` affiche un bouton de retour.
