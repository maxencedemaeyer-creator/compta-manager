# Concerts (appli transposable)

Les concerts en Belgique, triés selon les goûts du lecteur : ouvertures de ventes, artistes préférés, découvertes, puis le reste par date.

## Fonctionnement
`vercel.json` appelle `/api/concerts` quatre fois par jour. Les agendas sont relus s'ils ont plus de 10 heures, ou plus d'une heure quand une salle était en panne ou lue en partie. Pour relire à la main et voir l'état salle par salle : `/api/concerts?maj=1`. Après un changement de forme des données, augmenter `VERSION` dans `serveur/agendas.js`.

`serveur/agendas.js` lit deux fois par jour Live Nation Belgique (Forest National, ING Arena, La Madeleine, AB, Botanique, Cirque Royal, stade Roi Baudouin : c'est lui qui donne l'heure d'ouverture des ventes), les agendas de l'Ancienne Belgique et du Botanique, et les pages d'événements de Forest National (seulement les nouvelles ou modifiées ; son plan du site n'en liste que 100). Info-Lux complète Forest National, l'ING Arena et le Cirque Royal (tous organisateurs, sans clé). Concertje.be couvre toute la Belgique : seule source complète pour La Madeleine et le stade, prix réels (€€€ au-delà de 80 €), et les artistes suivis (profil + « Mes goûts ») dans les autres salles du pays. `memeArtiste` (liste.js) évite les doublons entre sites. `fixes.js` = les grandes dates ajoutées à la main (autres organisateurs). `liste.js` réunit les doublons ; `Concerts.jsx` affiche. Les choix « Ça m'intéresse / Pas dispo / Pas pour moi » sont dans `presseAgenda/choix` ; un concert choisi (et l'ouverture de sa vente) apparaît dans le calendrier de la Revue de presse.

`profil.js` = les goûts en concert : favoris, artistes refusés, artistes à découvrir (avec la raison), mentions « Show », « Atypique » et « €€€ ». L'écran « Artistes déjà vus » (liste modifiable) n'a pas d'effet sur le tri. Un artiste inconnu reste affiché ; classique, comédies musicales, festivals et artistes refusés ne le sont jamais. « €€€ » (plus de 80 €) vient du prix réel, ou d'une estimation par artiste quand il est inconnu.

## Fichiers
- `ConcertsApp.jsx` : l'appli et ses écrans ; `Concerts.jsx` : la liste ; `Categorie.jsx` : une liste d'artistes modifiable ; `acces.js` : Firebase côté site.
- `gouts.js` : listes modifiables, partagées avec la Revue de presse ; `dates.js` ; `reglages.js`.
- `serveur/` : `agendas.js` (lecture des sites), `texte.js`, `base.js` (Firestore).
- `../../../api/concerts.js` : la fonction Vercel.

La Revue de presse importe des fichiers d'ici, jamais l'inverse.

## Copier sur un autre site
1. Copier `src/apps/concerts/` et `api/concerts.js` (qui utilise `origineAutorisee` de `api/_lecture.js` : y adapter le nom du site).
2. Reprendre les `crons` et `functions` de `/api/concerts` dans `vercel.json`.
3. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `@fontsource/bricolage-grotesque`, Tailwind 3.4.
4. Variables Vercel : `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID` ; facultative : `CRON_SECRET`.
5. Firestore : `presseAgenda` (documents `concerts`, `choix`, `gouts`).
6. Route : `<Route path="/concerts/*" element={<ConcertsApp retour="/" />} />`.
7. Vider ou adapter `profil.js` et `fixes.js` pour un autre lecteur.
