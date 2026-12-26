import { RUBRIQUES } from './reglages.js'

const MAX_UNE = 5

// « À la une » : les infos les plus importantes, 2 au plus par rubrique. À importance égale,
// on alterne les rubriques, en prenant dans chacune celles qui ont une photo d'abord.
export function choisirUne(infos) {
  const tri = [...infos].sort((a, b) => b.importance - a.importance || !!b.image - !!a.image)
  const compte = {}
  return tri
    .map((info) => ({ info, tour: (compte[info.rubrique] = (compte[info.rubrique] || 0) + 1) }))
    .filter(({ tour }) => tour <= 2)
    .sort((a, b) => b.info.importance - a.info.importance || a.tour - b.tour)
    .slice(0, MAX_UNE)
    .map(({ info }) => info)
}

export const nomRubrique = (id) => RUBRIQUES.find((r) => r.id === id)?.nom || ''
