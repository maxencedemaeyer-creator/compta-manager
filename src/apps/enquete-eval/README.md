# Enquête éval (appli transposable)

Enquête quantitative sur le **stress des élèves face aux évaluations** (P5-P6, ~80 élèves) :
un accès **élève** (quiz visuel, 1 question par écran) et un accès **enseignant** (code dans `reglages.js`, 1190 par défaut)
avec résultats, profils, corrélations, export Excel et éditeur de questions.

## Adresses
- `/enquete-eval` : accueil (élève / enseignant)
- `/enquete-eval/eleve` : le quiz (adresse à donner aux élèves, bouton « Copier le lien » dans le centre enseignant)
- `/enquete-eval/enseignant` : centre enseignant (code)

## Le questionnaire (`questionnaire.js`)
~50 questions, 4 types de réponses visuels (visages, barres, ronds, curseur 0-10) + choix + texte libre.
Un **profil complet** : le stress en 3 volets (ressenti, corps, peurs/pensées → indice `stress`) et ses facteurs possibles :
pression des parents / des copains / de soi-même (→ indice `pression`), préparation, confiance, conditions à l'école,
soutien, rythme de vie (sommeil, écrans, activités), + du contexte (matière, type d'évaluation, aide souhaitée).
Chaque bloc donne un indice 0-100 (haut = « plus » de la chose : voir `BLOCS[..].sens`).
Tous les énoncés vont dans le même sens (pas de phrases « à l'envers »). Inspiré des échelles d'anxiété de test pour enfants,
mais **non validé cliniquement** : outil de repérage de tendances.

## Analyses (`analyse.js`, sans dépendance, testées)
- indices par élève, **profils** (stress × préparation, seuils dans `reglages.js`) + indicateur « pression forte » ;
- corrélations de **Spearman** (n ≥ 10) avec p approchée, matrice des indices, classement des facteurs liés au stress,
  phrases d'hypothèses prudentes ; stress moyen par groupe (niveau, classe, réponse à chaque question à choix).

## Données et export
- Chaque réponse contient **une copie du questionnaire** : modifier ou supprimer des questions ne casse jamais les anciennes données.
- « Passation » (nom donné dans l'éditeur) : refaire l'enquête plus tard et comparer avant / après les stratégies.
- Export Excel (`exportExcel.js`, 6 feuilles : Réponses, Réponses (long), Indices, Questions, Résumé, Corrélations), CSV, JSON.
  Option **anonymiser** (E001, E002…).

## Copier sur un autre site
1. Copier le dossier `src/apps/enquete-eval/`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `fflate`, `@fontsource/lexend`, Tailwind.
3. `acces.js` est le **seul** fichier qui parle à Firebase (il importe `auth` et `db` de `src/firebase/config.js`) ; collections Firestore :
   `enqueteEvalReponses`, `enqueteEvalConfig/questionnaire`. Les règles du site doivent autoriser la lecture/écriture à un utilisateur anonyme connecté.
4. Une route : `<Route path="/enquete-eval/*" element={<EnqueteEvalApp base="/enquete-eval" retour="/" />} />`.

## Confidentialité
Le code enseignant n'est **pas une vraie sécurité** (il est dans le code de la page) : suffisant pour des données internes à l'école.
Les élèves sont prévenus que les adultes de l'école voient leur nom. Pour partager des résultats hors de l'école : exporter en mode anonymisé.
