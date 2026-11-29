# Prompt d'import — à coller dans Claude Code

Ouvre Claude Code à la racine de ton projet, mets le dossier `atlas-paquet` quelque part accessible (par exemple à la racine du projet, que tu supprimeras après), puis colle ce qui suit :

---

Je veux importer à l'identique l'application **Atlas** (cartes de géographie à projeter en classe) créée sur le site d'un collègue. Tout est dans le dossier `atlas-paquet/` : lis d'abord `atlas-paquet/MANIFESTE.md`, il décrit le contenu, les dépendances et ce que l'appli attend du site.

Étapes, dans cet ordre :

1. **Explore mon projet** : stack, routeur, comment les applis sont déclarées dans le lanceur, `tailwind.config`, éventuel écran de chargement et éventuelle protection par PIN/connexion. Dis-moi en quelques lignes ce que tu as trouvé avant de copier quoi que ce soit.
2. **Copie** le contenu de `atlas-paquet/fichiers/` à la racine du projet, en gardant les mêmes chemins. Ne copie `scripts/atlas/` que si je te le demande. Avant d'écraser un fichier qui existe déjà, montre-moi la différence et demande-moi.
3. **Fichiers partagés** (`atlas-paquet/fichiers-partages/`) : copie `communos.js` et `communos-communes.json` s'ils n'existent pas (sinon compare-les). Pour `Chargement.jsx` : si mon site a déjà un écran de chargement, utilise-le et adapte l'import des vues Atlas ; sinon crée-en un simple.
4. **Installe** les dépendances npm manquantes listées dans le manifeste (`d3-geo`, `d3-geo-projection`, `lucide-react`, `react-router-dom`…), et ajoute `shadow-soft` à ma config Tailwind si elle n'existe pas.
5. **Branche** Atlas dans mon site : les 4 routes (`/atlas`, `/atlas/belgique`, `/atlas/monde`, `/atlas/europe`), une tuile « Atlas » dans mon lanceur, et corrige les adresses `/maxence/atlas` écrites en dur (`src/config/atlas.js` et `src/views/atlas/*.jsx`, ainsi que le lien de retour vers l'accueil dans `AtlasView.jsx`) pour qu'elles correspondent à mon site. Entoure les routes de ma protection habituelle si j'en ai une.
6. **Vérifie** : `npx vitest run src/utils/__tests__/atlas`, puis `npm run build`. Corrige ce qui casse sans toucher à la logique des cartes (`src/utils/atlas*.js`, `src/data/atlas-*.json`) : l'objectif est une copie identique.
7. **Résume** ce que tu as copié, ce que tu as adapté et pourquoi, et ce que je dois vérifier à la main (ouvrir `/atlas` et les 3 séries, tester sur la tablette).

Ne commit pas : je relirai d'abord.
