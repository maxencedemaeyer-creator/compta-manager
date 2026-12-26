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

## Concerts
`serveur/concerts.js` lit une fois par jour Live Nation Belgique (Forest National, ING Arena, La Madeleine, AB, Botanique, Cirque Royal, stade Roi Baudouin : c'est lui qui donne l'heure d'ouverture des ventes), les agendas de l'Ancienne Belgique et du Botanique, et les pages d'événements de Forest National (seulement les nouvelles ou modifiées ; son plan du site n'en liste que 100). Info-Lux complète Forest National, l'ING Arena et le Cirque Royal (tous organisateurs, sans clé). Concertje.be couvre toute la Belgique : seule source complète pour La Madeleine et le stade, prix réels (€€€ au-delà de 80 €), et les artistes suivis (profil + « Mes goûts ») dans les autres salles du pays. `memeArtiste` (liste.js) évite les doublons entre sites. `concerts/fixes.js` = les grandes dates ajoutées à la main (autres organisateurs). `concerts/liste.js` réunit les doublons ; `Concerts.jsx` affiche. Les choix « Ça m'intéresse / Pas dispo / Pas pour moi » sont dans `presseAgenda/choix` ; un concert choisi (et l'ouverture de sa vente) apparaît dans le calendrier.

`concerts/profil.js` = les goûts en concert : favoris, artistes refusés, artistes à découvrir (avec la raison), mentions « Show », « Atypique » et « €€€ ». L'écran « Artistes déjà vus » (liste modifiable) n'a pas d'effet sur le tri. Un artiste inconnu reste affiché ; classique, comédies musicales, festivals et artistes refusés ne le sont jamais. Les salles ne publient pas leurs prix : « €€€ » (plus de 80 €) est une estimation par artiste.

## Mes goûts
`gouts.js` = la liste de départ des goûts ; `Gouts.jsx` = l'écran pour ajouter ou retirer (gardé dans `presseAgenda/gouts`). Le tri du matin et les recherches Google en tiennent compte. À vider ou adapter pour un autre lecteur.

## Ajouter un média, un athlète, une rubrique
Tout est dans `reglages.js` (une nouvelle rubrique : ajouter aussi sa couleur dans `Visuel.jsx`).

## Fichiers
- `reglages.js`, `dates.js` : communs au site et au serveur ; `PresseApp.jsx` : l'écran ; `Visuel.jsx` : photo ou dessin de rubrique ; `acces.js` : Firebase côté site.
- `serveur/` : `flux.js` (RSS), `condense.js` (consigne et contrôle de la réponse), `ia.js` (**seul fichier à changer pour une autre IA**), `base.js` (Firestore), `edition.js` (déroulé).
- `../../../api/presse.js` : la fonction Vercel.

## Copier sur un autre site
1. Copier `src/apps/presse/` et `api/presse.js` (qui utilise `origineAutorisee` de `api/_lecture.js` : y adapter le nom du site).
2. Reprendre `crons` et `functions` de `vercel.json`.
3. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `@fontsource/bricolage-grotesque`, Tailwind 3.4.
4. Variables Vercel : `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `MISTRAL_API_KEY` ; facultatives : `MISTRAL_MODEL`, `CRON_SECRET`.
5. Firestore : `presseEditions`, `presseCollecte`, `presseAgenda` (utilisateurs anonymes connectés).
6. Route : `<Route path="/presse/*" element={<PresseApp retour="/" />} />`.
