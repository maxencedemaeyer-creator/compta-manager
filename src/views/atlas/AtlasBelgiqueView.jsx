import { Fragment, useState } from 'react'
import { Building2, Car, Layers, Ship, TrainFront, Waves } from 'lucide-react'
import Chargement from '../../components/Chargement.jsx'
import CarteAtlas from '../../components/atlas/CarteAtlas.jsx'
import { ColonneAtlas, Ligne, Titre } from '../../components/atlas/Commandes.jsx'
import { useAtlasBelgique } from '../../hooks/useAtlasBelgique.js'
import { usePleinEcran } from '../../hooks/usePleinEcran.js'
import { COUCHES, EAUX, RESEAUX, TYPES_VILLES } from '../../utils/atlas.js'

// =============================================================
//  ATLAS · Belgique
//  Une carte et, à gauche, de petits menus repliés : Découpage · Villes · Hydrographie ·
//  Activité humaine. Tout se coche séparément et se superpose (villes + rivières + autoroutes
//  + noms…). Seul le découpage (régions, communautés, provinces, communes…) est un choix
//  unique, car deux découpages ne tiennent pas sur les mêmes zones. La colonne peut se
//  réduire à une bande d'icônes. Rien ne se déroule par-dessus la carte.
//  Fond clair, traits nets : pensé pour la projection.
// =============================================================

// Pictogramme et échantillon de trait de chaque réseau (les mêmes que sur la carte)
const LOGOS_RESEAUX = {
  rail: { Icone: TrainFront, couleur: '#4b5563', trait: (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true"><line x1="1" y1="5" x2="33" y2="5" stroke="#4b5563" strokeWidth="3" /><line x1="1" y1="5" x2="33" y2="5" stroke="#fff" strokeWidth="1.4" strokeDasharray="4 5" /></svg>
  ) },
  autoroutes: { Icone: Car, couleur: '#ea580c', trait: (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true"><line x1="1" y1="5" x2="33" y2="5" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" /></svg>
  ) },
  rings: { Icone: Car, couleur: '#1d4ed8', trait: (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true"><line x1="1" y1="5" x2="33" y2="5" stroke="#1d4ed8" strokeWidth="4" strokeLinecap="round" /></svg>
  ) },
  navigables: { Icone: Ship, couleur: '#0e8fa0', trait: (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true"><line x1="1" y1="5" x2="33" y2="5" stroke="#0e8fa0" strokeWidth="5" strokeLinecap="round" /><line x1="1" y1="5" x2="33" y2="5" stroke="#fff" strokeWidth="1.5" /></svg>
  ) },
}

export default function AtlasBelgiqueView() {
  const { carte, atlas, erreur } = useAtlasBelgique()
  const { racine, pleinEcran, basculer: basculerPleinEcran } = usePleinEcran()
  const [couche, setCouche] = useState('vierge')
  const [noms, setNoms] = useState(true)
  const [villes, setVilles] = useState({ bruxelles: false, chefsLieux: false, importantes: false })
  const [nomsVilles, setNomsVilles] = useState(true)
  const [eau, setEau] = useState('aucune')
  const [mer, setMer] = useState(false)
  const [reseaux, setReseaux] = useState({ rail: false, autoroutes: false, rings: false, navigables: false })
  const [selection, setSelection] = useState(null)

  if (erreur) {
    return <div className="min-h-dvh flex items-center justify-center bg-[#f4f6f8] text-slate-700">La carte n’a pas pu être chargée. Recharge la page.</div>
  }
  if (!carte || !atlas) return <Chargement message="Chargement de la carte…" />

  const sections = [
    {
      id: 'decoupage',
      nom: 'Découpage',
      icone: Layers,
      compte: couche !== 'vierge' ? 1 : 0,
      contenu: (
        <>
          <Titre>Couches</Titre>
          {COUCHES.map((c) => (
            <Ligne
              key={c.id}
              actif={couche === c.id}
              titre={c.nom}
              aide={c.aide}
              onClick={() => {
                setCouche(c.id)
                setSelection(null)
              }}
            />
          ))}
          <Titre>Noms</Titre>
          <Ligne carre actif={noms} titre="Noms des zones" aide="Affichés ou masqués" onClick={() => setNoms((n) => !n)} />
        </>
      ),
    },
    {
      id: 'villes',
      nom: 'Villes',
      icone: Building2,
      compte: Object.values(villes).filter(Boolean).length,
      contenu: (
        <>
          {TYPES_VILLES.map((t) => (
            <Ligne key={t.id} carre actif={villes[t.id]} titre={t.nom} aide={t.aide} onClick={() => setVilles((v) => ({ ...v, [t.id]: !v[t.id] }))} />
          ))}
          <Ligne carre actif={!nomsVilles} titre="Masquer les noms" aide="Garder seulement les points" onClick={() => setNomsVilles((n) => !n)} />
        </>
      ),
    },
    {
      id: 'eau',
      nom: 'Hydrographie',
      icone: Waves,
      compte: (eau !== 'aucune' ? 1 : 0) + (mer ? 1 : 0),
      contenu: (
        <>
          {EAUX.map((e) => (
            <Ligne key={e.id} actif={eau === e.id} titre={e.nom} aide={e.aide} onClick={() => setEau(e.id)} />
          ))}
          <Ligne carre actif={mer} titre="Mer du Nord" onClick={() => setMer((m) => !m)} />
        </>
      ),
    },
    {
      id: 'activite',
      nom: 'Activité humaine',
      icone: TrainFront,
      compte: Object.values(reseaux).filter(Boolean).length,
      contenu: (
        <>
          {RESEAUX.map((r) => (
            <Fragment key={r.id}>
              <Ligne carre logo={LOGOS_RESEAUX[r.id]} actif={reseaux[r.id]} titre={r.nom} aide={r.aide} onClick={() => setReseaux((x) => ({ ...x, [r.id]: !x[r.id] }))} />
              {r.id === 'rings' && reseaux.rings && (
                <ul className="ml-9 mb-1 mt-0.5 space-y-0.5" aria-label="Légende des rings">
                  {(atlas.reseaux.rings || []).map((g) => (
                    <li key={g.ref} className="flex items-center gap-2 text-[12px] leading-tight text-slate-700">
                      <span className="shrink-0 w-9 rounded bg-blue-700 px-1 py-px text-center text-[11px] font-extrabold text-white">{g.ref}</span>
                      <span className="truncate">{g.ville}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Fragment>
          ))}
        </>
      ),
    },
  ]

  return (
    <div ref={racine} className="h-dvh flex bg-[#f4f6f8] text-slate-900 overflow-hidden">
      <ColonneAtlas
        titre="Belgique"
        largeur="w-64"
        sections={sections}
        pleinEcran={pleinEcran}
        onPleinEcran={basculerPleinEcran}
        introduction="Ouvre un menu et coche ce que tu veux voir : tout peut s’afficher en même temps."
        pied="Rivières © contributeurs d’OpenStreetMap (ODbL) · Communes : Statbel"
      />

      <main className="flex-1 min-w-0 p-2">
        <CarteAtlas
          carte={carte}
          atlas={atlas}
          couche={couche}
          noms={noms}
          villes={villes}
          nomsVilles={nomsVilles}
          eau={eau}
          mer={mer}
          reseaux={reseaux}
          selection={selection}
          onSelection={setSelection}
        />
      </main>
    </div>
  )
}
