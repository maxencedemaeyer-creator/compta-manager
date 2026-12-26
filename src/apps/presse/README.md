# Revue de presse (appli transposable)

Ouvre directement sur le **condensé de la journée précédente** : une phrase par info, avec ses sources. « À la une » en photos, onglets par rubrique, pastilles pour relire les 7 derniers jours, « Voir tout le reste » pour les articles non retenus.

## Fonctionnement
1. `vercel.json` appelle `/api/presse` six fois par jour (heures UTC). Chaque passage **ramasse** les articles des flux RSS dans `presseCollecte/<jour>` : un flux ne garde que ses derniers articles, un seul passage par jour en manquerait.
2. Le premier passage après minuit (heure belge) fabrique `presseEditions/<veille>` avec l'IA.
3. Condensé absent à l'ouverture de l'appli : elle demande au serveur de le faire tout de suite.
4. **Sans clé d'API** : une tâche Claude planifiée appelle `GET /api/presse?travail=1` (consigne + articles), écrit les phrases et les renvoie en `POST` (`{empreinte, infos}`).
5. Sans clé ni tâche, en panne ou quota dépassé : titres bruts, refaits avec l'IA dès que possible (au plus toutes les 10 minutes).

## Politique
Politique et géopolitique sont masquées par défaut (bouton « Politique masquée » en bas). L'IA marque chaque info (`politique`) ; `politique.js` sert de filet par mots-clés.

## Calendrier
`?vue=calendrier` : événements de la semaine, puis les prochains grands rendez-vous. Dates fixes dans `agenda/evenements.js` (**à compléter chaque année en décembre**) ; matchs de l'Union lus sur Wikipédia par `serveur/matchs.js` et gardés dans `presseAgenda/matchs`.

Les concerts marqués « Ça m'intéresse » dans l'appli Concerts (`../concerts`), et l'ouverture de leurs ventes, y apparaissent aussi.

## Mes goûts
`gouts.js` = la liste de départ des goûts ; `Gouts.jsx` = l'écran pour ajouter ou retirer (gardé dans `presseAgenda/gouts`). Le tri du matin et les recherches Google en tiennent compte. Les artistes refusés et déjà vus se corrigent dans l'appli Concerts (même document). À vider ou adapter pour un autre lecteur.

## Ajouter un média, un athlète, une rubrique
Tout est dans `reglages.js` (une nouvelle rubrique : ajouter aussi sa couleur dans `Visuel.jsx`).

## Fichiers
- `reglages.js`, `dates.js` : communs au site et au serveur ; `PresseApp.jsx` : l'écran ; `Visuel.jsx` : photo ou dessin de rubrique ; `acces.js` : Firebase côté site.
- `serveur/` : `flux.js` (RSS), `condense.js` (consigne et contrôle de la réponse), `ia.js` (**seul fichier à changer pour une autre IA**), `edition.js` (déroulé).
- `../../../api/presse.js` : la fonction Vercel.

## Copier sur un autre site
1. Copier `src/apps/presse/`, `src/apps/concerts/` (connexion Firestore, dates, goûts et concerts du calendrier) et `api/presse.js` (qui utilise `origineAutorisee` de `api/_lecture.js` : y adapter le nom du site).
2. Reprendre `crons` et `functions` de `vercel.json`.
3. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `@fontsource/bricolage-grotesque`, Tailwind 3.4.
4. Variables Vercel : `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `MISTRAL_API_KEY` ; facultatives : `MISTRAL_MODEL`, `CRON_SECRET`.
5. Firestore : `presseEditions`, `presseCollecte`, `presseAgenda` (utilisateurs anonymes connectés).
6. Route : `<Route path="/presse/*" element={<PresseApp retour="/" />} />`.
