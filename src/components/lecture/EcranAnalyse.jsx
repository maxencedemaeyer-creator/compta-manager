import { useEffect, useState } from 'react'
import { Camera, FileText, X } from 'lucide-react'
import AttenteJardin from './AttenteJardin.jsx'
import { PAS_DE_TEXTE } from '../../hooks/useLecture.js'
import { typeFichier } from '../../utils/document.js'

// =============================================================
//  Appli « Lis-moi » : écran pendant la reconnaissance du texte
//  Pendant la lecture : un petit jardin animé, sans aucun mot (la fleur qui
//  pousse est la progression) + la photo en vignette. En cas d'erreur : la
//  photo et le message.
// =============================================================
export default function EcranAnalyse({ file, progression, etape, erreur, onReprendre, onFermer }) {
  const [url, setUrl] = useState(null)

  const estImage = file && typeFichier(file) === 'image'

  useEffect(() => {
    if (!file || !estImage) return
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file, estImage])

  const pourcent = Math.round((progression || 0) * 100)
  const pasDeTexte = erreur?.code === PAS_DE_TEXTE

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#fbf7f0]/95 px-6 backdrop-blur-sm">
      {!erreur ? (
        <div className="flex w-full max-w-sm flex-col items-center" role="status" aria-label={`Lecture du texte : ${pourcent} %`}>
          <div className="relative w-full">
            <AttenteJardin progression={progression || 0} />
            {estImage && url && (
              <img
                src={url}
                alt=""
                className="absolute -bottom-4 -left-3 h-20 w-16 rotate-[-8deg] rounded-lg border-4 border-white object-cover shadow-lg"
              />
            )}
          </div>
          <div className="mt-8 h-3 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-400 transition-[width] duration-300"
              style={{ width: `${Math.max(4, pourcent)}%` }}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-950/20">
            {estImage ? (
              url && <img src={url} alt="" className="max-h-[50dvh] w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-3 px-6 py-12">
                <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-lg shadow-indigo-600/30">
                  <FileText size={40} />
                </span>
                <p className="max-w-full truncate text-center font-semibold text-indigo-950">{file?.name}</p>
              </div>
            )}
          </div>

          <div className="mt-8 w-full max-w-sm text-center">
            <p className="text-xl font-bold text-indigo-950">{pasDeTexte ? 'Je n’ai pas trouvé de texte' : 'Oups, ça n’a pas marché'}</p>
            <p className="mt-2 text-indigo-950/60">
              {pasDeTexte
                ? estImage
                  ? 'Reprends la photo bien à plat, de près, avec de la lumière et sans reflet.'
                  : 'Ce document ne contient pas de texte lisible.'
                : erreur.message}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={onFermer}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 font-semibold text-indigo-900 shadow"
              >
                <X size={18} /> Fermer
              </button>
              <button
                onClick={onReprendre}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/30"
              >
                {estImage ? <Camera size={18} /> : <FileText size={18} />} {estImage ? 'Reprendre' : 'Autre fichier'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
