# Compta Maison (finances de la maison, partagées Maxence & Julie)

Appli autonome, transposable sur un autre site compta-manager. Trois volets interconnectés :

| Volet | Adresse | État |
|---|---|---|
| **Dépenses** (« Dépenses et frais ») | `/<profil>/maison/depenses` (+ `/<id du poste>`) | fait |
| **Revenus** (« Qui gagne ») | `/<profil>/maison/revenus` (+ `/<id du revenu>`) | fait |
| **Balance / équilibre** | `/<profil>/maison/balance` | fait (revenus − dépenses) |
| **Analyse** (« le conseiller ») | `/<profil>/maison/analyse` | fait, consultatif (rien à encoder) |

`/<profil>/maison` redirige vers Dépenses. Ancienne adresse `/<profil>/maison/<id du poste>` → redirigée vers `/depenses/<id>`.

## Code (tout dans `src/views/maison/`)
- `MaisonView.jsx` : coque (en-tête, onglets des 3 volets, routage interne).
- `commun/` : `format.js` (dates, montants, affichage), `composants.jsx` (champs, cartes, boutons), `graphiques.jsx` (barres empilées, courbe de prix, classement) — partagés par les trois volets.
- `depenses/` : `DepensesView.jsx` (résumé + liste des postes), `PosteDetail.jsx`, `formulaires.jsx`, `Pastille.jsx`, `depensesCalc.js` (tous les calculs, testés dans `__tests__/`), `useDepenses.js` (**seul accès aux données dépenses**).
- `revenus/` : `RevenusView.jsx` (résumé + liste), `RevenuDetail.jsx`, `formulaires.jsx`, `revenusCalc.js` (personnes, recettes), `useRevenus.js` (**seul accès aux données revenus**). Un revenu a la forme d'un poste fixe : le calendrier de `depenses/depensesCalc.js` est réutilisé tel quel.
- `balance/` : `BalanceView.jsx` : lit dépenses (`useDepenses`) et revenus (`useRevenus`), compare mois par mois et année par année.
- `commun/exportExcel.js` + `commun/BoutonExport.jsx` : bouton **« Exporter les données »** dans l'en-tête (visible sur les 4 onglets). Excel (.xlsx, fabriqué avec fflate, aucune librairie en plus) avec 9 feuilles : Lisez-moi, Dépenses (postes), Tarifs, Factures variables, Revenus, Historique revenus, Échéances (chaque paiement/versement passé et prévu, jusqu'à l'année prochaine), Mois par mois, Analyse. Ou JSON brut (sauvegarde complète, sans horodatages).
- `commun/Fenetre.jsx` (fenêtre pop-up partagée, aussi utilisée par l'Analyse) + `commun/MoisEnGrand.jsx` : **« Mois par mois » en grand**. Le titre de la carte « Mois par mois » (Dépenses, Revenus, Balance) est cliquable (« En grand ») : grand graphique avec les montants, chiffres clés de l'année, tableau des 12 mois ; toucher un mois (graphique ou tableau) affiche chaque paiement / versement du mois. Dépenses : payé, à venir, total, écart au lissé (flèches pour changer d'année). Revenus : par personne + primes. Balance : revenus, dépenses, « en poche » (revenus − dépenses) et cumul depuis janvier.
- **Balance, ligne « En poche »** (`BarresDuo` avec `ligneSolde`) : un point par mois = revenus − dépenses (vert en plus, rouge en moins), relié par une ligne (pointillée sur les mois à venir) ; l'axe descend sous zéro si besoin. Aussi sur « Année après année ».
- `analyse/` : `AnalyseView.jsx` (une page qui tient à l'écran + fenêtres de détail), `visuels.jsx` (fenêtre pop-up, jauge, anneau, barres de solde, prospective), `analyseCalc.js` (tous les calculs, testés dans `__tests__/`). Onglet à part (police Fraunces italique, violet). Contenu :
  - **Santé financière** (score /100 en 6 critères) + 4 indicateurs : poids des factures (factures ÷ revenus), reste à vivre / mois (revenus réguliers lissés − factures lissées), inflation perso (même panier de factures, aujourd'hui vs il y a 12 mois ; repère 2 % = objectif BCE), solde de l'année.
  - **Trajectoire** : solde des 12 mois passés et 12 à venir, mois lourds (> 125 % du lissé).
  - **Où part l'argent** : catégories en % des revenus avec repères indicatifs, essentiel / modulable, conseils par catégorie.
  - **Pistes d'économie** : hausses de tarif > repère, factures variables qui dérivent (12 mois vs 12 mois), contrats inchangés depuis 3 ans, assurances payées en plusieurs fois, abonnements, plusieurs contrats chez un même fournisseur, crédits qui se terminent, budget qui dépend des primes.
  - **Coût de la vie**, **Prospective** (5 ans, hypothèses d'inflation et d'indexation choisies dans la fenêtre, jamais enregistrées), **Revenus** (qui gagne, primes, effet ciseau).
  - **Vie quotidienne (estimée)** : l'appli ne suit que les factures. `VIE_QUOTIDIENNE` dans `analyseCalc.js` ajoute un budget mensuel de référence (euros 2026) : nourriture 600 € et essence 200 € (montants donnés par Maxence), le reste estimé pour un couple avec un jeune enfant en périphérie bruxelloise (bébé, vêtements, santé, hygiène, cadeaux, sorties, vacances). Niveau de vie sobre / moyen / confortable (×0,8 / ×1 / ×1,3 sur les estimations seulement), choisi dans la page, jamais enregistré. Il est déduit de l'épargne, de la trajectoire, de la prospective, et compte dans le score.
  - **Inflation belge** : `INFLATION_PREVUE` (Bureau fédéral du Plan, prévisions de décembre 2026 : 2026 3,7 %, 2027 4 %), puis 2 % (objectif BCE). Pas d'indice propre à la périphérie bruxelloise : l'indice national s'applique. **À mettre à jour** à chaque nouvelle prévision du Bureau du Plan.
  - Score /100 : épargne estimée (35), poids des factures (20), sans dépendre des primes (10), factures face à l'inflation (10), part des primes (10), deux sources de revenus (5), mois sans à-coups (10).

## Données (Firestore, collections racine partagées entre profils)
### `maisonPostes` (dépenses)
`nom, categories[] (la 1re = principale), categorie (copie de la principale), beneficiaire (« à qui je paie »), mode ('fixe'|'variable'), frequence, debut, fin (facultative, dernier paiement inclus), note, tarifs[{id,depuis,montant}], releves[{id,date,montant,note}], creePar, creeLe, majLe`
- Poste **fixe** : paiements recalculés depuis `debut`, `frequence` et l'historique `tarifs` (chaque tarif vaut « à partir du… ») : une hausse = un nouveau tarif, les années passées ne changent jamais.
- Poste **variable** : chaque facture réelle est dans `releves` (toutes comptées, même datées plus tard).
- Années à venir : prévision (tarifs reconduits, hausses datées, fins de crédit).

### `maisonRevenus`
`nom, quiGagne ('maxence'|'julie'|'couple'), prime (true = primes et divers), mode ('fixe'), frequence, debut, fin (facultative, dernier versement inclus), note, tarifs[{id,depuis,montant}] (historique : augmentation = nouveau montant « à partir du… »), creePar, creeLe, majLe`. Le libellé affiché est **« Qui gagne »** : `maxence`, `julie` ou `couple` (rentrée attribuée aux deux). Les revenus à retenir sont ceux du couple : tout est additionné. Une **prime / rentrée diverse** (prime, remboursement, pécule…) porte `prime: true` (anciens revenus sans ce champ : prime si fréquence `ponctuel`). Elle est soit **unique** (fréquence `ponctuel`, un seul versement à la date `debut`), soit **récurrente** (fréquence réelle, ex. `annuel`, fin facultative) ; le type et la répétition se changent aussi en modifiant le revenu. Un versement est compté « à venir » tant que sa date n'est pas passée. Champ `prime` ajouté à la liste des champs de `maisonRevenus`. Les deux personnes sont dans `revenus/revenusCalc.js` (`PERSONNES`).

### Règles de dates (dépenses et revenus)
- Les paiements d'un poste fixe tombent le même jour du mois que le premier paiement (fin de mois si le mois est plus court). Début et fin (dernier paiement) sont **inclus**.
- « Payé / perçu » = date ≤ aujourd'hui ; tout ce qui est daté plus tard est « à venir » (barres claires), y compris les factures variables datées plus tard.
- Un poste dont le premier paiement est dans le futur n'est pas compté dans le coût mensuel actuel (rubrique « Pas encore commencés »).
- **Liste « lissé par mois » d'une année** (Dépenses et Revenus) : les postes sont rangés selon l'**année affichée**, pas selon aujourd'hui (`situationAnnee`). Un poste qui a au moins un paiement possible dans l'année est dans sa catégorie (même s'il commence ou s'arrête en cours d'année : seuls ses paiements de l'année comptent) ; ceux qui se terminent avant ou commencent après sont listés à part (« Terminés avant AAAA » / « Commencent après AAAA », pas comptés). Les sous-totaux par catégorie s'additionnent donc exactement au total en bas. Le prix affiché sur la ligne est celui de l'année vue (`prixPourAnnee`).
- **Changement de montant** (« Le montant a changé ») : le nouveau montant vaut pour les paiements datés à partir du jour choisi. Le formulaire dit quel paiement le prend en premier et lequel garde l'ancien montant, avec un bouton « Appliquer aussi au versement du … » (cas typique : prime reçue le 1er, montant corrigé le 16). Une rentrée « une seule fois » se corrige directement dans « Modifier » (un seul montant).
- **Prix affiché** (`prixAffiche`) : ramené à la vie du poste (une seule fois → sa date ; pas commencé → 1er paiement ; terminé → dernier paiement), jamais un tarif qui ne s'applique à aucun paiement.
- Le formulaire affiche le calendrier calculé (nombre de paiements, premier et dernier) pour vérifier les dates.
- Sélecteur de période : année en cours visible ; « Années passées » et « Prévisions » dans deux menus.

## Dépendances
- **npm** : react, react-router-dom, firebase, lucide-react, fflate (export Excel) (déjà dans le site).
- **Au site** : `firebase/config.js` (db), `context/PinContext.jsx` (authReady, profilId), `utils/withTimeout.js`, `components/ui/Modal.jsx`, `config/profils.js` (nom du profil).
- **Branchement** : entrée `maison` (pourTous) dans `src/config/apps.js` + routes `/:profil/maison`, `/:profil/maison/:section`, `/:profil/maison/:section/:posteId` dans `src/App.jsx` (chargement paresseux).
- **Règles Firestore** : rien à ajouter (accès pour tout utilisateur authentifié).

## Montant lissé (règle unique)

Partout dans l'app : **lissé par mois = total de l'année ENTIÈRE (déjà payé + à venir) ÷ 12**
(`totalAnnee(poste, annee, aujourd'hui)` pour un poste, `StatsAnnee` pour l'affichage).
Pour l'année en cours c'est le montant à virer chaque mois sur le compte « factures ».
Il n'y a plus de « coût actuel annuel » (tarif d'aujourd'hui × 12) : il différait du total réel dès qu'un prix change en cours d'année.

## Rentrées ponctuelles (primes, impôts récupérés…)
Jamais lissées : le « revenu lissé » = revenus **réguliers** de l'année ÷ 12. Les ponctuels forment un bloc « Primes et divers » (cliquable → détail en bas de la page Revenus), une couleur à part dans le graphique, et s'ajoutent au total de l'année (Balance : revenus de l'année = réguliers + ponctuels).
