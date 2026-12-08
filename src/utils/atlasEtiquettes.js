// =============================================================
//  Placement des noms : aucun ne doit en recouvrir un autre.
//  items : [{ cle, ordre, candidats: [{ x, y, w, h, … }] }] — le plus petit `ordre` passe d'abord,
//  et prend le premier emplacement libre ; s'il n'y en a pas, son nom n'est pas affiché
//  (il apparaîtra en zoomant, quand il y aura la place).
//  obstacles : [{ x0, y0, x1, y1 }] déjà occupés (points, symboles).
// =============================================================
export function placerEtiquettes(items, obstacles = [], marge = 0) {
  const occupe = [...obstacles]
  const resultat = []
  for (const it of [...items].sort((a, b) => a.ordre - b.ordre)) {
    for (const c of it.candidats) {
      const x0 = c.x - c.w / 2 - marge
      const x1 = c.x + c.w / 2 + marge
      const y0 = c.y - c.h / 2 - marge
      const y1 = c.y + c.h / 2 + marge
      if (occupe.some((q) => x0 < q.x1 && x1 > q.x0 && y0 < q.y1 && y1 > q.y0)) continue
      occupe.push({ x0, y0, x1, y1 })
      const { candidats, ...reste } = it
      resultat.push({ ...reste, ...c })
      break
    }
  }
  return resultat
}
