# Abaques (appli transposable)

Abaques dynamiques à projeter en classe : nombres, grandeurs (masses, longueurs, capacités), surfaces, volumes.
Police principale : Chewy.

## Ce que fait l'appli
- Afficher / masquer : titre, classes, symboles et noms des colonnes (tout / unité seule comme la feuille / masqué,
  avec révélation colonne par colonne en touchant), autres unités (ha, a, ca, hl, dal…), cases.
- Couleurs : comme la feuille, toutes les colonnes, ou sans.
- Poser un nombre (ex. 2 345,67) dans une colonne, puis toucher une autre colonne : la virgule se déplace
  et le nombre est relu dans la nouvelle unité.
- Lunette de conversion : une loupe plantée sur le trait de la virgule, qu'on fait glisser ou qu'on appelle en touchant
  une colonne ; elle avance colonne par colonne ; la colonne de l'unité est encadrée en rouge, une ligne rouge marque la place de la virgule et une flèche colorée montre le sens du voyage (orange vers la droite, bleue vers la gauche).
  Toucher la loupe en fait le nouveau point de départ.
- Nombres : abréviations CMd DMd UMd | CMi DMi UMi | CM DM UM | C D U | d c m (Md milliard, Mi million, M millier).
- Zone de travail (pastille « Zone ») : rectangle blanc déplaçable et redimensionnable (≈ 1/6 de l'écran) posé par-dessus
  l'abaque, pour écrire à la main (noir / rouge / bleu, gomme, tout effacer). Les notes restent quand on la ferme.
- Mode « Présenter » (aucun bouton), plein écran. Réglages retenus dans le navigateur (localStorage).

## Contenu du dossier
- `AbaquesApp.jsx` : page (onglets, état, présentation)
- `Abaque.jsx` : le tableau · `Commandes.jsx` : panneau de réglages · `Lunette.jsx` : la lunette · `ZoneTravail.jsx` : la zone de notes
- `donnees.js` : description des abaques (colonnes, unités, couleurs) · `nombres.js` : placement et lecture des chiffres
- `reglages.js` : réglages persistants · `abaques.css` : style du tableau · `__tests__/`

## Pour la copier sur un autre site
- Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `@fontsource/chewy`, Tailwind (barre de commandes).
- Aucune donnée Firebase, aucun PIN, aucune dépendance vers le reste du site.
- Route publique (sans code) : `abaques/:page?` → `<AbaquesApp retour="/mathematics" base="/mathematics/abaques" />` (dans Mathématics)
  (pages : `nombres`, `grandeurs`, `surfaces`, `volumes`).
