import { useCallback, useEffect, useState } from 'react'

// =============================================================
//  ABAQUES : réglages d'affichage, retenus d'une séance à l'autre
//  (enregistrés dans le navigateur de l'ordinateur de la classe)
//
//  Pour les lignes « symboles » et « noms » :
//   'tout' = toutes les colonnes, 'ref' = seulement l'unité de référence
//   (comme la feuille), 'rien' = masqué (on peut révéler colonne par colonne).
// =============================================================
const CLE = 'abaques:reglages'

export const REGLAGES_PAR_DEFAUT = {
  titre: true,
  classes: true,
  symboles: 'tout',
  noms: 'tout',
  equiv: false,
  lunette: true,
  corps: true,
  couleurs: 'feuille', // 'feuille' | 'arc' | 'aucune'
  grandeur: 'masses', // l'abaque affiché dans l'onglet Grandeurs : 'masses' | 'longueurs' | 'capacites'
}

function lire() {
  try {
    return { ...REGLAGES_PAR_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || '{}') }
  } catch {
    return REGLAGES_PAR_DEFAUT
  }
}

export function useReglages() {
  const [reglages, setReglages] = useState(lire)

  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(reglages))
    } catch {
      /* stockage indisponible : les réglages ne sont simplement pas retenus */
    }
  }, [reglages])

  const changer = useCallback((morceau) => setReglages((r) => ({ ...r, ...morceau })), [])
  const reinitialiser = useCallback(() => setReglages(REGLAGES_PAR_DEFAUT), [])
  return { reglages, changer, reinitialiser }
}
