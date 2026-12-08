# Programme de référence des applis Mathématics

Toutes les applis de `src/apps/mathematics/` suivent le **Référentiel de mathématiques 2022**
de la Fédération Wallonie-Bruxelles (Pacte pour un enseignement d'excellence).

- `MATH_Referentiel_2022.pdf` : le document officiel (copie du PDF fourni).
- `geometrie-par-annee.md` : résumé du champ 1 « Des objets de l'espace à la géométrie » (P3 → P6).

## Règles à respecter quand on crée une appli
- Vocabulaire du référentiel : **parallélépipède rectangle** (pas « pavé droit »), **non-polyèdre**, **acutangle / rectangle / obtusangle**, **scalène / isocèle / équilatéral**.
- Ne montrer, par année (P3 à P6), que ce qui est au programme de l'année (voir `solides-figures/niveaux.js` : champ `niveau` des boîtes et des formes).
- Pour retrouver une page : `pdftotext -layout MATH_Referentiel_2022.pdf` puis chercher le champ voulu (champ 1 = solides et figures, ~p. 20 ; programmes par année plus loin).
