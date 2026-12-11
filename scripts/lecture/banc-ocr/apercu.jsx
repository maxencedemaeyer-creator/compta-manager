// Aperçu (développement seulement) : le vrai composant de lecture, sur une photo du banc d'essai
import { createRoot } from 'react-dom/client'
import { useMemo } from 'react'
import TexteLisible from '/src/components/lecture/TexteLisible.jsx'
import { preparerFeuille } from '/src/components/lecture/Feuille.jsx'
import { decouperMots } from '/src/utils/lecture.js'
import { analyserPage } from '/src/utils/analysePage.js'
import { ajouterBlancs } from '/src/utils/blancs.js'
import { ESPACEMENTS, FONDS, INTERLIGNES, POLICES, ZOOMS } from '/src/components/lecture/reglages.js'
import { TAILLES_TEXTE } from '/src/config/lectureVoix.js'

const q = new URLSearchParams(location.search)
const photo = q.get('photo') || 'conte__photo.jpg'
const reglages = { police: q.get('police') || 'lexend', interligne: q.get('interligne') || 'large', espacement: q.get('espacement') || 'confort', taille: Number(q.get('taille') ?? 1), disposition: q.get('disposition') || 'feuille' }

function Apercu({ ocr }) {
  const r = useMemo(() => analyserPage(ocr), [ocr])
  const { paragraphes, infos } = useMemo(() => decouperMots(r.texte), [r.texte])
  const feuille = { v: 1, pages: [r.page] }
  const blocs = useMemo(() => preparerFeuille(paragraphes, infos, feuille), [paragraphes, infos])
  window.apercuInfo = { blocs: blocs?.length, exact: blocs?.every((b) => b.exact), texte: r.texte }
  const fond = FONDS.creme
  return (
    <div style={{ background: fond.page, minHeight: '100vh', padding: 16, fontFamily: 'Lexend' }}>
      <main className={reglages.disposition === 'feuille' ? 'mx-auto max-w-6xl' : 'mx-auto max-w-3xl'}>
        <section className="rounded-[2rem] px-5 py-6 sm:px-9 sm:py-8" style={{ background: fond.carte }}>
          <TexteLisible
            paragraphes={paragraphes}
            infos={infos}
            selection={{ a: null, b: null }}
            motActif={-1}
            phraseActive={null}
            onToucherMot={() => {}}
            taillePx={TAILLES_TEXTE[reglages.taille]}
            famille={POLICES[reglages.police].famille}
            interligne={INTERLIGNES[reglages.interligne].valeur}
            espacement={ESPACEMENTS[reglages.espacement]}
            couleur={fond.texte}
            feuille={reglages.disposition === 'feuille' && blocs ? { blocs, pages: feuille.pages } : null}
            zoom={ZOOMS[reglages.taille]}
          />
        </section>
      </main>
    </div>
  )
}
// lignes à compléter : cherchées dans l'image gardée par cache.mjs (comme dans l'appli)
const avecBlancs = async (ocr) => {
  const r = await fetch(`/scripts/lecture/banc-ocr/sortie/${photo}.gris`)
  if (!r.ok) return ocr
  const b = new Uint8Array(await r.arrayBuffer())
  const v = new DataView(b.buffer)
  return ajouterBlancs({ largeur: v.getUint32(0, true), hauteur: v.getUint32(4, true), gris: b.subarray(8) }, ocr)
}
fetch(`/scripts/lecture/banc-ocr/sortie/${photo}.paddle.json`).then((r) => r.json()).then(avecBlancs).then((ocr) => {
  createRoot(document.getElementById('racine')).render(<Apercu ocr={ocr} />)
  setTimeout(() => (window.apercuPret = true), 1500)
})
