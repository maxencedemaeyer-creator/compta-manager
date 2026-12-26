# Enquête éval (appli transposable)

Enquête quantitative sur le **stress des élèves face aux évaluations** (P5-P6, ~80 élèves) :
un accès **élève** (quiz visuel, 1 question par écran) et un accès **enseignant** (code dans `reglages.js`, 1190 par défaut)
avec résultats, profils, corrélations, export Excel et éditeur de questions.

## Adresses
- `/enquete-eval` : accueil (élève / enseignant)
- `/enquete-eval/eleve` : le quiz (adresse à donner aux élèves, bouton « Copier le lien » dans le centre enseignant)
- `/enquete-eval/enseignant` : centre enseignant (code)

## Le questionnaire (`questionnaire.js`, v2 « recherche »)
**34 questions affichées par défaut** (forme courte, ≈ 5 min, 2 à 3 items par indice). Les 40 autres de la banque (74 au total) sont présentes
mais masquées : on peut les réactiver une à une ou avec « Tout afficher » dans l'éditeur. 4 types de réponses visuels
(visages, barres, ronds, curseur 0-10) + choix + texte libre. Chaque question a **deux faces** :
- `texte` : ce que lit l'élève (une idée, mots du quotidien, pas de négation, pas d'item inversé) ;
- `sci` : sa **formulation scientifique** `{ construit, formulation, refs, note }`, modifiable dans l'éditeur,
  affichée dans la « Vue scientifique », l'onglet **🔬 Méthode** et l'export.

Les blocs (indices 0-100, voir `BLOCS[..].sens` et `BLOCS[..].sci`) :
- **Anxiété d'évaluation** (indice `stress`), modèle à 4 composantes de la MTAS (Putwain et al., 2021) :
  inquiétudes (worry), trous et concentration (interférence cognitive), tension ressentie, signes dans le corps ;
  + l'**évitement** mesuré à part (corrélat, pas symptôme) ;
- **Pression** (indice `pression`) : parents (contrôle et considération conditionnels), autres élèves (comparaison,
  humiliation sociale), soi-même (perfectionnisme orienté vers soi, CAPS) ;
- **Ressources** : préparation (quantité, précocité, planification), **évaluer sa préparation** (métacognition,
  calibration : « ma note est souvent plus basse / comme / plus haute que prévu », indices utilisés pour juger qu'on est prêt),
  **méthodes de travail** (techniques à forte utilité selon Dunlosky et al., 2013 + inventaire des techniques peu efficaces),
  confiance (efficacité personnelle), soutien (parents, enseignant·e, camarades, recherche d'aide),
  façons de se calmer (coping), climat de classe (droit à l'erreur, buts de maîtrise) ;
- **Contraintes** : conditions d'évaluation (charge, temps, consignes, appels à la peur, CEB), rythme de vie (coucher, écrans) ;
- **Contexte** (non agrégé) : matière, type d'évaluation, aide souhaitée, genre (en fin de questionnaire) + 1 item de **contrôle d'attention**.

Bibliographie complète (APA 7) dans `references.js`. Les items sont **adaptés** d'instruments publiés (CTAS, MTAS, TAICA,
PISA 2015, HBSC, CAPS, PALS, SDQ-I, CASSS, SRCM…) : ce n'est pas une version validée de ces échelles, d'où le calcul de
la fiabilité sur les données de l'école. Outil de repérage de tendances, **pas** un outil clinique.

Un questionnaire déjà enregistré en v1 garde ses questions : elles reçoivent automatiquement leur formulation scientifique
(par identifiant), et l'éditeur propose de charger la v2.

## Le voyage de l'élève (`parcours.js`, `Voyage.jsx`, `voyage.css`)
Habillage ludique pour que le questionnaire paraisse moins long : les questions affichées sont découpées automatiquement en étapes
(≈ 7 questions, 5 étapes pour la forme courte), de la plage aux étoiles. L'élève choisit un compagnon, gagne un souvenir à chaque étape
(un seul clic pour continuer). Réglages dans `reglages.js` (`QUESTIONS_PAR_ETAPE`, `MAX_ETAPES`).
Pour ne pas biaiser les réponses : textes et ordre des questions inchangés, récompenses identiques quelles que soient les réponses,
lieux sans lien avec le thème des questions, pauses neutres (ni respiration, ni message sur le stress). Rien du voyage n'est enregistré.
« Lis-moi les questions » (accueil) lit à voix haute chaque question et ses réponses, pour les élèves qui lisent difficilement ; le bouton 🔊 fait pareil à la demande.

## Analyses (`analyse.js`, sans dépendance, testées)
- indices par élève, **profils** (stress × préparation, seuils dans `reglages.js`) + indicateur « pression forte » ;
- **fiabilité** : α de Cronbach par indice (repères de Taber, 2018) ;
- **qualité des données** : durée de passation (< 2 s par question = à vérifier), contrôle d'attention, réponses identiques partout, taux de réponse ; filtre « exclure les réponses douteuses » ;
- corrélations de **Spearman** (n ≥ 10) avec p approchée et correction de Benjamini-Hochberg pour les comparaisons multiples, matrice des indices, classement des facteurs liés au stress,
  phrases d'hypothèses prudentes ; stress moyen par groupe (niveau, classe, réponse à chaque question à choix).

## Données et export
- Chaque réponse contient **une copie du questionnaire** : modifier ou supprimer des questions ne casse jamais les anciennes données.
- « Passation » (nom donné dans l'éditeur) : refaire l'enquête plus tard et comparer avant / après les stratégies.
- Export Excel (`exportExcel.js`, 8 feuilles : Réponses, Réponses (long), Indices (+ qualité), Questions (texte élève ↔ formulation
  scientifique, construit, références, codage), Construits (définitions + α), Résumé, Corrélations, Références), CSV, JSON
  (avec définitions des indices et bibliographie).
  Option **anonymiser** (E001, E002…).

## Copier sur un autre site
1. Copier le dossier `src/apps/enquete-eval/`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `fflate`, `@fontsource/lexend`, Tailwind.
3. `acces.js` est le **seul** fichier qui parle à Firebase (il importe `auth` et `db` de `src/firebase/config.js`) ; collections Firestore :
   `enqueteEvalReponses`, `enqueteEvalConfig/questionnaire` (`{ questions, classes, passation, version }`). Les règles du site doivent autoriser la lecture/écriture à un utilisateur anonyme connecté.
4. Une route : `<Route path="/enquete-eval/*" element={<EnqueteEvalApp base="/enquete-eval" retour="/" />} />`.

## Confidentialité
Le code enseignant n'est **pas une vraie sécurité** (il est dans le code de la page) : suffisant pour des données internes à l'école.
Les élèves sont prévenus que les adultes de l'école voient leur nom. Pour partager des résultats hors de l'école : exporter en mode anonymisé.
