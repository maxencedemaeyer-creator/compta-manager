# Compta Maison (finances de la maison, partagées Maxence & Julie)

Appli autonome, transposable sur un autre site compta-manager. Trois volets interconnectés :

| Volet | Adresse | État |
|---|---|---|
| **Dépenses** (« Dépenses et frais ») | `/<profil>/maison/depenses` (+ `/<id du poste>`) | fait |
| **Revenus** (« Qui gagne ») | `/<profil>/maison/revenus` | à construire |
| **Balance / équilibre** | `/<profil>/maison/balance` | coque (côté dépenses branché) |

`/<profil>/maison` redirige vers Dépenses. Ancienne adresse `/<profil>/maison/<id du poste>` → redirigée vers `/depenses/<id>`.

## Code (tout dans `src/views/maison/`)
- `MaisonView.jsx` : coque (en-tête, onglets des 3 volets, routage interne).
- `commun/` : `format.js` (dates, montants, affichage), `composants.jsx` (champs, cartes, boutons), `graphiques.jsx` (barres empilées, courbe de prix, classement) — partagés par les trois volets.
- `depenses/` : `DepensesView.jsx` (résumé + liste des postes), `PosteDetail.jsx`, `formulaires.jsx`, `Pastille.jsx`, `depensesCalc.js` (tous les calculs, testés dans `__tests__/`), `useDepenses.js` (**seul accès aux données dépenses**).
- `revenus/` : `RevenusView.jsx` (pour l'instant un texte « à venir »).
- `balance/` : `BalanceView.jsx` : lit les dépenses (`useDepenses` + `depensesCalc`) et lira les revenus ; c'est le point de jonction des volets.

## Données (Firestore, collections racine partagées entre profils)
### `maisonPostes` (dépenses)
`nom, categories[] (la 1re = principale), categorie (copie de la principale), beneficiaire (« à qui je paie »), mode ('fixe'|'variable'), frequence, debut, fin (facultative, dernier paiement inclus), note, tarifs[{id,depuis,montant}], releves[{id,date,montant,note}], creePar, creeLe, majLe`
- Poste **fixe** : paiements recalculés depuis `debut`, `frequence` et l'historique `tarifs` (chaque tarif vaut « à partir du… ») : une hausse = un nouveau tarif, les années passées ne changent jamais.
- Poste **variable** : chaque facture réelle est dans `releves` (toutes comptées, même datées plus tard).
- Années à venir : prévision (tarifs reconduits, hausses datées, fins de crédit).

### `maisonRevenus` (plan du volet Revenus, pas encore créé)
Même principe que les postes : `nom, categories, **quiGagne** ('maxence' | 'julie' | …), source/employeur, mode fixe (historique de montants « à partir du… ») ou variable (relevés), frequence, debut, fin facultative`. Le libellé affiché dans l'interface est **« Qui gagne »**. Réutiliser `commun/` et le calendrier de `depensesCalc.js` (ou en extraire le moteur générique tarifs/échéances dans `commun/`).

## Dépendances
- **npm** : react, react-router-dom, firebase, lucide-react (déjà dans le site).
- **Au site** : `firebase/config.js` (db), `context/PinContext.jsx` (authReady, profilId), `utils/withTimeout.js`, `components/ui/Modal.jsx`, `config/profils.js` (nom du profil).
- **Branchement** : entrée `maison` (pourTous) dans `src/config/apps.js` + routes `/:profil/maison`, `/:profil/maison/:section`, `/:profil/maison/:section/:posteId` dans `src/App.jsx` (chargement paresseux).
- **Règles Firestore** : rien à ajouter (accès pour tout utilisateur authentifié).
