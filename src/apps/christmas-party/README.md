# Christmas Party (appli transposable)

Grand quiz de Noël **sur la télé**, joué avec les **téléphones comme manettes** (façon Kahoot / Buzz).
Tout se gère depuis l'appli « Christmas Party » de l'espace Maxence : centre de contrôle, questions, écran de projection.

## Adresses
- `/maxence/christmas-party` : **centre de contrôle** (code PIN) — parties enregistrées, nouvelle partie, reprendre.
- `/maxence/christmas-party/partie/<CODE>` : pilotage (aperçu de la télé, Suivant / Retour / Pause / Podium / Quitter ; clavier : espace ou →, ←, P).
- `/maxence/christmas-party/questions` : **éditeur** des questions (perso, culture, actu) : texte, type, 4 réponses, bonne réponse, temps, source.
- `/maxence/christmas-party/ecran` ou **`/party/tv`** (public, pratique sur le navigateur de la Samsung) : écran de projection ; il suit la partie ouverte dans le centre de contrôle.
- **`/party/<CODE>`** (public) : la manette des invités, ouverte en scannant le QR code de la télé.

## Déroulé
Salle d'attente avec QR code → manches de **10 défis**, toujours dans cet ordre (`TRAME` dans `questions.js`) :
culture, culture, perso, perso, **mini-jeu**, actu, actu, perso, perso, **mini-jeu** → **bilan** (classement, trophées rigolos, votes)
→ manche suivante, tirée à la volée (sans répéter une question tant qu'il en reste) … → podium final.
Les questions sont tirées au hasard (jamais deux fois la même dans une partie, pas deux fois le même thème d'actu ni deux questions proches dans une manche, en préférant celles jamais jouées lors des parties précédentes) ; les réponses sont mélangées. Les mini-jeux gardent toujours le même ordre (course de traîneaux d'abord).
Mode automatique par défaut : tout le monde a répondu → suspense → réponse → suite ; « Qui de nous » = 10 s ; Pause / Suivant depuis la régie.
« Retour » sur une réponse efface son résultat : la question est rejouée à neuf.
Tout est écrit dans la base : on peut quitter et **reprendre exactement au même endroit**.

## Types et points (`jeu.js`, testé)
- QCM / vrai-faux : 500 à 1000 points selon la vitesse ;
- « Qui de nous… ? » : 500 points pour ceux qui votent comme la majorité ;
- estimation : 1000 / 700 / 500… selon la proximité (pile = 1500) ;
- mini-jeux (`MINI_JEUX`) : course de traîneaux (gauche-droite en alternance), pluie de cadeaux (gauche/droite, téléphone simulé localement, même graine que la télé — `minijeux.js`), tape-tape, réflexe.

## Fichiers
- `questions.js` : catégories, types, mini-jeux, **banque de départ** (culture, actu 2026 sourcée, exemples perso).
- `banque.js` : grande banque compacte (≈ 190 culture, ≈ 70 « Qui de nous… ? »), transformée par `questions.js`.
- `sons.js` : musique et bruitages synthétisés (Web Audio, aucun fichier).
- `jeu.js` : règles et points ; `minijeux.js` : moteur de « Pluie de cadeaux » ; `chrono.js` : chrono partagé (pause comprise).
- `regie.js` : avancement de la partie (seule la régie écrit l'étape) ; `acces.js` : **seul** fichier qui parle à Firebase ; `reglages.js` : noms Firestore.
- `Ecran.jsx` (télé, scène 1920×1080 mise à l'échelle par `Scene.jsx`), `Joueur.jsx` (téléphone), `Regie.jsx` (centre de contrôle), `Editeur.jsx`, `Decor.jsx`, `Formes.jsx`, `QR.jsx`, `sons.js`, `party.css`.

## Copier sur un autre site
1. Copier `src/apps/christmas-party/`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, `qrcode`, `@fontsource/unbounded`, `@fontsource/space-grotesk`, Tailwind 3.4.
3. Firestore (utilisateurs anonymes connectés) : `partyConfig/questions`, `partyConfig/actuelle`, `partyConfig/historique` (questions déjà jouées), `partyParties/<CODE>` (+ sous-collections `joueurs`, `reponses`). `acces.js` importe `auth` et `db` de `src/firebase/config.js`.
4. Deux routes :
   `<Route path="/christmas-party/*" element={<PartyAdmin base="/christmas-party" retour="/" />} />` (à protéger)
   et `<Route path="/party/*" element={<PartyPublic />} />` (public), exports de `PartyApp.jsx`.
