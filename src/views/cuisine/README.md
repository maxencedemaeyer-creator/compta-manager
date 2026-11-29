# Cuisine (idées de plats)

Appli autonome, transposable sur un autre site compta-manager.

- **Code** : tout est dans `src/views/cuisine/` (`CuisineView.jsx`, `useCuisine.js` = seul accès aux données, `cuisineUtils.js`, tests).
- **Données** : collection Firestore racine `cuisinePlats`. Champs : `nom, type, note, creeLe, majLe`.
- **Dépendances npm** : react, react-router-dom, firebase, lucide-react (déjà dans le site).
- **Dépendances au site** : `firebase/config.js` (db), `context/PinContext.jsx` (authReady, profilId), `utils/withTimeout.js`, `components/ui/Modal.jsx`, `config/profils.js` (nom du profil).
- **Branchement** : entrée `cuisine` (profils: maxence) dans `src/config/apps.js` + route `/maxence/cuisine` dans `src/App.jsx`.
- **Pour la suite** : recette, liste d'ingrédients… = nouveaux champs sur le document `cuisinePlats/{id}`.
