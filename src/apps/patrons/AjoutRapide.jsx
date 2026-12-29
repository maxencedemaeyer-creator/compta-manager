import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Images, Loader2, RotateCcw } from 'lucide-react'
import { Erreur, StylesPatrons, boutonBlanc, boutonBleu } from './Habillage.jsx'
import Visuel from './Visuel.jsx'
import { ajouterSansCode, completerApercu } from './acces.js'
import { extraireLiens, nomDuSite, titreAffiche } from './liens.js'

// =============================================================
//  Ajout depuis le menu Partager de l'iPhone, SANS code PIN.
//  Cette page ajoute le lien et montre seulement ce lien :
//  la réserve elle-même reste derrière le code.
// =============================================================
const LIENS_MAX = 30

export default function AjoutRapide({ partage, onOuvrir }) {
  const [urls] = useState(() => extraireLiens(partage).slice(0, LIENS_MAX))
  const [etat, setEtat] = useState('envoi') // envoi | ajoute | deja | erreur
  const [erreur, setErreur] = useState('')
  const [apercu, setApercu] = useState(null)
  const [cherche, setCherche] = useState(false)
  const lance = useRef(false)

  const ajouter = useCallback(async () => {
    if (!urls.length) {
      setErreur('Je n’ai pas trouvé de lien dans ce partage.')
      return setEtat('erreur')
    }
    setEtat('envoi')
    setErreur('')
    let ajoutes
    try {
      ajoutes = (await ajouterSansCode(urls)).ajoutes
    } catch (err) {
      setErreur(err.message || "L'ajout n'a pas marché. Réessaie.")
      return setEtat('erreur')
    }
    setEtat(ajoutes.length ? 'ajoute' : 'deja')
    if (ajoutes.length !== 1 || urls.length !== 1) return // plusieurs liens : l'appli cherchera les photos
    setCherche(true)
    try {
      setApercu(await completerApercu(ajoutes[0], urls[0]))
    } catch (err) {
      console.error('Aperçu du lien :', err)
    } finally {
      setCherche(false)
    }
  }, [urls])

  useEffect(() => {
    if (lance.current) return
    lance.current = true
    ajouter()
  }, [ajouter])

  const patron = urls.length === 1 ? { url: urls[0], site: nomDuSite(urls[0]), ...apercu } : null
  const titre = { envoi: 'J’ajoute ton modèle…', ajoute: 'C’est ajouté ! 🎉', deja: 'Tu l’avais déjà !', erreur: 'Oups…' }[etat]

  return (
    <div className="patrons-app min-h-dvh patrons-vichy text-blue-950 flex flex-col items-center justify-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <StylesPatrons />
      <div className="w-full max-w-sm text-center">
        <h1 role="status" className="patrons-titre text-[2.75rem] leading-tight">{titre}</h1>
        {etat === 'envoi' && <Loader2 size={36} className="mx-auto mt-6 animate-spin text-blue-600" />}
        {(etat === 'ajoute' || etat === 'deja') && (
          <>
            {patron ? (
              <div className="patrons-apparait mt-5 rounded-[1.4rem] bg-white p-1.5 ring-1 ring-blue-100 shadow-sm">
                <div className="h-64 rounded-[1.1rem] overflow-hidden bg-blue-50"><Visuel patron={patron} cherche={cherche} /></div>
                <p className="px-2 pt-2.5 pb-1.5 font-semibold line-clamp-2 [overflow-wrap:anywhere]">{titreAffiche(patron)}</p>
              </div>
            ) : (
              <p className="mt-3 text-lg">{urls.length} liens sont dans ta réserve.</p>
            )}
            <p className="mt-5 flex items-center justify-center gap-2 font-medium text-green-800">
              <Check size={20} /> Tu peux fermer cette page.
            </p>
          </>
        )}
        {etat === 'erreur' && (
          <>
            <Erreur>{erreur}</Erreur>
            {urls.length > 0 && (
              <button onClick={ajouter} className={`${boutonBleu} w-full mt-5`}><RotateCcw size={18} /> Réessayer</button>
            )}
          </>
        )}
        {etat !== 'envoi' && (
          <button onClick={onOuvrir} className={`${boutonBlanc} w-full mt-5 py-3.5 text-base`}><Images size={18} /> Ouvrir ma réserve</button>
        )}
      </div>
    </div>
  )
}
