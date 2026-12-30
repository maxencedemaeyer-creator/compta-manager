# Idées DIY (appli transposable)

La réserve de liens DIY (bricolage, déco, récup…) de Julie : jumelle de « Patrons et modèles » (`src/apps/patrons/`),
mêmes fonctions, avec ses propres liens et ses propres catégories. Allure : panneau d'atelier perforé (petits trous sur
fond crème), orange terre cuite.
- **Valider** : pastille verte « Validé » sur les projets faits et réussis (onglet « Validés »).
- **Catégories** : un nom + une couleur, créées par Julie ; filtre en haut de la galerie.
- **Taille des images** (en haut à droite) : grande (par défaut), moyenne ou petite ; retenue sur l'appareil.
- Photo remplaçable, nom, notes, suppression.
- **Menu Partager de l'iPhone** : un raccourci Apple ouvre `<base>?lien=<lien encodé>` ; l'appli l'ajoute toute seule
  (`AjoutRapide.jsx` : sans code PIN, ne montre rien de la réserve ; 30 liens max). Raccourci : recevoir les URL et le texte → « Encoder l'URL » → « Ouvrir les URL ».

## Fichiers
- `DiyApp.jsx` (galerie), `Affichage.jsx` (taille des images), `Ajout.jsx`, `Fiche.jsx`, `Categories.jsx`, `Visuel.jsx`, `Habillage.jsx` (styles et couleurs).
- `acces.js` : **seul** fichier qui parle à Firebase et au serveur. `liens.js`, `image.js` : outils.
- Titre et photo des liens : `/api/apercu-lien.js`, partagé avec « Patrons et modèles » (code dans `src/apps/patrons/serveur/apercu.js`).

## Copier sur un autre site
1. Copier `src/apps/diy/`, `api/apercu-lien.js` et `src/apps/patrons/serveur/apercu.js` (+ `origineAutorisee` et
   `freinAntiRobot` de `api/_lecture.js` ; adapter le nom de domaine), et dans `vercel.json` :
   `"api/apercu-lien.js": { "maxDuration": 30 }`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, Tailwind 3.4. Police : Instrument Serif.
3. Firestore : `utilisateurs/julie/diy_liens` et `utilisateurs/julie/diy_categories` (constante `DOSSIER` de
   `acces.js`), utilisateur anonyme connecté ; `acces.js` importe `auth` et `db` de `src/firebase/config.js`.
4. Une route : `<Route path="/diy/*" element={<DiyApp base="/diy" retour="/" />} />`.
