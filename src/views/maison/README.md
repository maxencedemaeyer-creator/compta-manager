# Compta Maison (finances de la maison, partagées)

Appli autonome, transposable sur un autre site compta-manager.

- **Code** : tout est dans `src/views/maison/`
  - `useMaison.js` = seul accès aux données (Firestore)
  - `maisonCalc.js` = tous les calculs (aucune dépendance, testés dans `__tests__/`)
  - `graphiques.jsx` = graphiques SVG maison (barres empilées, courbe de prix, classement)
  - `MaisonView.jsx` (résumé + liste des postes), `PosteDetail.jsx` (page d'un poste), `formulaires.jsx`, `composants.jsx`
- **Données** : collection Firestore racine `maisonPostes` (partagée, mêmes postes pour tous les profils).
  Champs : `nom, categorie, mode ('fixe'|'variable'), frequence, debut, fin, note, tarifs[{id,depuis,montant}], releves[{id,date,montant,note}], creePar, creeLe, majLe`.
  - Poste **fixe** : les paiements passés ne sont pas stockés ; ils sont recalculés depuis `debut`, `frequence` et l'historique `tarifs` (chaque tarif vaut « à partir du… »). Une hausse = un nouveau tarif → les années passées ne changent jamais.
  - Poste **variable** : chaque facture réelle est dans `releves`.
- **Dépendances npm** : react, react-router-dom, firebase, lucide-react (déjà dans le site).
- **Dépendances au site** : `firebase/config.js` (db), `context/PinContext.jsx` (authReady, profilId), `utils/withTimeout.js`, `components/ui/Modal.jsx`, `config/profils.js` (nom du profil).
- **Branchement** : entrée `maison` (pourTous) dans `src/config/apps.js` + routes `/:profil/maison` et `/:profil/maison/:posteId` dans `src/App.jsx` (chargement paresseux).
- **Règles Firestore** : rien à ajouter (accès pour tout utilisateur authentifié).

**Champs ajoutés** : `categories[]` (la première = principale, utilisée pour les couleurs et totaux ; `categorie` = copie de la principale, gardée pour compatibilité), `beneficiaire` (« à qui je paie », mémoire = noms déjà utilisés dans les autres postes), `fin` facultative (crédit/contrat limité : reste à payer calculé).
