# Patrons et modèles (appli transposable)

La réserve de liens couture de Julie : elle colle un lien (ou toute une discussion WhatsApp), l'appli va chercher
la photo et le titre, et le range dans une galerie. Même allure que l'appli Couture, en Vichy bleu.
- **Valider** : pastille verte « Validé » sur les patrons faits et fonctionnels (onglet « Validés »).
- **Catégories** : un nom + une couleur, créées par Julie ; filtre en haut de la galerie.
- **Taille des images** (en haut à droite) : grande (par défaut), moyenne ou petite ; retenue sur l'appareil.
- Photo remplaçable (certains sites, ex. Instagram ou Etsy, peuvent refuser l'aperçu automatique), nom, notes, suppression.

- **Menu Partager de l'iPhone** : un raccourci Apple ouvre `<base>?lien=<lien encodé>` ; l'appli l'ajoute toute seule
  (`AjoutRapide.jsx` : sans code PIN, ne montre rien de la réserve ; 30 liens max). Raccourci : recevoir les URL et le texte → « Encoder l'URL » → « Ouvrir les URL ».

## Fichiers
- `PatronsApp.jsx` (galerie), `Affichage.jsx` (taille des images), `Ajout.jsx`, `Fiche.jsx`, `Categories.jsx`, `Visuel.jsx`, `Habillage.jsx` (styles et couleurs).
- `acces.js` : **seul** fichier qui parle à Firebase et au serveur. `liens.js`, `image.js` : outils.
- `serveur/apercu.js` : lecture de la page (titre + image), appelée par `/api/apercu-lien.js`.

## Copier sur un autre site
1. Copier `src/apps/patrons/` et `api/apercu-lien.js` (+ `origineAutorisee` et `freinAntiRobot` de `api/_lecture.js` ;
   adapter le nom de domaine), et dans `vercel.json` : `"api/apercu-lien.js": { "maxDuration": 30 }`.
2. Dépendances npm : `react`, `react-router-dom`, `lucide-react`, `firebase`, Tailwind 3.4. Police : Instrument Serif.
3. Firestore : `utilisateurs/julie/patrons_liens` et `utilisateurs/julie/patrons_categories` (constante `DOSSIER` de
   `acces.js`), utilisateur anonyme connecté ; `acces.js` importe `auth` et `db` de `src/firebase/config.js`.
4. Une route : `<Route path="/patrons/*" element={<PatronsApp base="/patrons" retour="/" />} />`.
