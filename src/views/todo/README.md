# À faire (to-do list partagée)

Appli autonome, transposable sur un autre site compta-manager.

- **Code** : tout est dans `src/views/todo/` (`TodoView.jsx`, `useTodo.js` = seul accès aux données, `todoUtils.js`, tests).
- **Données** : collection Firestore racine `todo` (partagée, mêmes tâches pour tous les profils).
  Champs : `titre, description, qui ('maxence'|'julie'|'les-deux'), echeance, rdv, rdvDebut, rdvFin, fait, faitLe, faitPar, creePar, creeLe, majLe`.
- **Dépendances npm** : react, react-router-dom, firebase, lucide-react (déjà dans le site).
- **Dépendances au site** : `firebase/config.js` (db), `context/PinContext.jsx` (authReady, profilId), `utils/withTimeout.js`, `components/ui/Modal.jsx`, `config/profils.js` (nom du profil).
- **Branchement** : entrée `todo` (pourTous) dans `src/config/apps.js` + route `/:profil/todo` dans `src/App.jsx`.
- **Pièces jointes** : sous-collection `todo/{id}/pieces/{pieceId}` (`nom, type, estImage, data` en data URL, `taille, creeLe`). Photos réduites à 1400 px (JPEG), autres fichiers limités à 600 Ko (limite de 1 Mo par document Firestore). Code : `piecesUtils.js`.
