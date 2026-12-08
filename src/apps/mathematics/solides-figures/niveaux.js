import { DIAGRAMMES } from './diagrammes.js'
import { FORMES } from './formes.jsx'
import { chaineDe, geometrie } from './outils.js'

// =============================================================
//  Le programme (Référentiel de mathématiques 2022, FWB) : ce qui est au programme
//  de chaque année (3 à 6). Un diagramme « préparé » pour un niveau :
//   - masque les boîtes pas encore vues (`masque: true`, on garde leur géométrie),
//   - retire les formes pas encore vues, et range celles dont la boîte est masquée
//     dans la boîte visible la plus précise qui les contient,
//   - retire des étapes les boîtes masquées (et les étapes devenues vides),
//   - prend la définition adaptée au niveau (`definitions: { 3: …, 5: … }`).
//  Voir src/apps/mathematics/programme/.
// =============================================================
export const NIVEAUX = [3, 4, 5, 6]
export const NIVEAU_MAX = 6

// Niveau d'une boîte : celui qu'on a écrit, sinon 3 ; une intersection prend le niveau de ses deux boîtes (sauf si on précise : le carré est vu en 3e, avant le losange).
function niveauxEnsembles(d) {
  const parId = new Map(d.ensembles.map((e) => [e.id, e]))
  const memo = new Map()
  const nv = (e) => {
    if (memo.has(e.id)) return memo.get(e.id)
    let v = e.niveau
    if (v === undefined) v = e.inter ? Math.max(...e.inter.map((i) => nv(parId.get(i)))) : 3
    memo.set(e.id, v)
    return v
  }
  d.ensembles.forEach(nv)
  return memo
}

// Le diagramme existe-t-il à ce niveau ? (sa boîte racine doit être au programme)
export function disponible(d, niveau) {
  const racine = d.ensembles.find((e) => !e.parents && !e.inter)
  return (racine.niveau ?? 3) <= niveau
}

const choisir = (defs, niveau, parDefaut) => {
  if (!defs) return parDefaut
  const cles = Object.keys(defs).map(Number).filter((k) => k <= niveau).sort((a, b) => b - a)
  return cles.length ? defs[cles[0]] : parDefaut
}

export function preparer(d, niveau = NIVEAU_MAX) {
  const nv = niveauxEnsembles(d)
  const masque = (e) => nv.get(e.id) > niveau
  const ensembles = d.ensembles.map((e) => {
    const m = masque(e)
    const zoomOk = e.zoom && disponible(DIAGRAMMES[e.zoom], niveau)
    const copie = { ...e, masque: m }
    if (e.zoom && !zoomOk) delete copie.zoom
    return copie
  })
  const base = { ...d, ensembles }
  const parId = new Map(ensembles.map((e) => [e.id, e]))

  const etapes = d.etapes
    .map((et) => ({
      ...et,
      ensembles: et.ensembles.filter((id) => !parId.get(id).masque),
      definition: choisir(et.definitions, niveau, et.definition),
    }))
    .filter((et) => et.ensembles.length)

  const formes = []
  for (const f of d.formes) {
    if ((FORMES[f.forme].niveau ?? 3) > niveau) continue
    const maison = chaineDe(base, f.maison).find((e) => !e.masque)
    if (maison) formes.push({ ...f, maison: maison.id })
  }
  return { ...base, etapes, formes, niveau }
}

// Les boîtes visibles qui contiennent le point (utile aux tests)
export function visiblesSous(d, pt) {
  const { rect } = geometrie(d)
  return d.ensembles.filter((e) => !e.masque && pt.x >= rect(e).x && pt.x <= rect(e).x + rect(e).w && pt.y >= rect(e).y && pt.y <= rect(e).y + rect(e).h)
}
