import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowLeftRight, Camera, Check, Copy, Languages, X } from 'lucide-react'
import { LANGUES, attributsLangue, cibleDepuis, langueChoisie, langueDe, lignesATraduire, retenirLangue } from '../../utils/traducteur.js'
import { BoutonEcouter, ChoixLangue, Erreur, useTraduction } from '../../components/lecture/traduction.jsx'
import { chargerPolices } from '../../components/lecture/reglages.js'
import EcranAnalyse from '../../components/lecture/EcranAnalyse.jsx'
import Recadrage from '../../components/lecture/Recadrage.jsx'
import { PAS_DE_TEXTE } from '../../hooks/useLecture.js'

// =============================================================
//  Lis-moi — « Traduire » : écrire (ou photographier) un texte, le lire dans l'autre langue
//  Neuf langues, dans tous les sens (utils/traducteur.js) : le texte part au service de
//  traduction, rien n'est enregistré.
// =============================================================
const LIMITE = 5000

export default function TraduireView() {
  const [de, setDe] = useState('fr')
  const [vers, setVers] = useState(() => cibleDepuis('fr', langueChoisie()))
  const [texte, setTexte] = useState('')
  const [copie, setCopie] = useState(false)
  const [recadrage, setRecadrage] = useState(null)
  const [analyse, setAnalyse] = useState(null)
  const photo = useRef(null)
  const { lignes, enCours, erreur, reessayer } = useTraduction(texte, de, vers, true, 800)
  const resultat = lignes.map((l) => (l.puce ? `${l.puce} ` : '') + (l.cible ?? '…')).join('\n')

  useEffect(() => {
    chargerPolices()
  }, [])

  // la langue se devine toute seule dès qu'il y a une phrase (l'élève n'a rien à régler)
  const devinee = texte.trim().split(/\s+/).length >= 4 ? langueDe(texte) : de
  const proposee = devinee === 'pt' && de === 'pt-br' ? de : devinee // (les deux portugais se ressemblent trop)

  const choisirDe = (l) => {
    setDe(l)
    if (l === vers) setVers(de)
  }
  const choisirVers = (l) => {
    setVers(l)
    if (l === de) setDe(vers)
    if (l !== 'fr') retenirLangue(l)
  }

  const echanger = () => {
    const t = enCours || !lignes.length ? texte : resultat
    setDe(vers)
    setVers(de)
    setTexte(t)
  }

  const lirePhoto = async (file) => {
    setAnalyse({ file, progression: 0, erreur: null })
    try {
      const { reconnaitreTexte } = await import('../../utils/ocr.js')
      const r = await reconnaitreTexte(file, (p, etape) => setAnalyse((a) => (a ? { ...a, progression: p, etape: etape ?? a.etape } : a)))
      const lu = lignesATraduire(r.texte)
        .map((l) => (l.puce ? `${l.puce} ` : '') + l.source)
        .join('\n')
      if (!/\p{L}{2}/u.test(lu)) throw Object.assign(new Error("Je n'ai pas trouvé de texte."), { code: PAS_DE_TEXTE })
      const l = langueDe(lu)
      setDe(l)
      setVers(cibleDepuis(l, l === vers ? de : vers))
      setTexte(lu.slice(0, LIMITE))
      setAnalyse(null)
    } catch (e) {
      setAnalyse((a) => (a ? { ...a, erreur: e } : a))
    }
  }

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(resultat)
      setCopie(true)
      setTimeout(() => setCopie(false), 1500)
    } catch {
      /* copie refusée par le navigateur */
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#fbf7f0] text-indigo-950" style={{ fontFamily: "'Lexend', system-ui, sans-serif" }}>
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-8">
        <Link to="/lecture" className="inline-flex h-11 items-center gap-1.5 text-sm text-indigo-950/50 hover:text-indigo-950">
          <ArrowLeft size={16} /> Lis-moi
        </Link>
        <header className="mt-2 flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
            <Languages size={30} />
          </span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Traduire</h1>
            <p className="text-indigo-950/55">Écris ou photographie un texte.</p>
          </div>
        </header>

        <div className="mt-6 flex items-center gap-2">
          <ChoixLangue valeur={de} onChange={choisirDe} label="Langue du texte" className="h-12 flex-1 px-3 text-base sm:text-lg" />
          <button
            onClick={echanger}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 transition active:scale-95"
            aria-label="Changer le sens de la traduction"
          >
            <ArrowLeftRight size={22} />
          </button>
          <ChoixLangue valeur={vers} onChange={choisirVers} label="Traduire en" className="h-12 flex-1 px-3 text-base sm:text-lg" />
        </div>

        {proposee !== de && (
          <button
            onClick={() => choisirDe(proposee)}
            className="mt-3 w-full rounded-2xl bg-amber-100 px-4 py-3 text-left text-sm text-amber-950 ring-1 ring-amber-300/60"
          >
            Ce texte a l’air écrit en {LANGUES[proposee].nom.toLowerCase()} : <b>touche ici pour changer la langue</b>
          </button>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section className="flex flex-col rounded-[2rem] bg-white p-4 shadow-sm ring-1 ring-indigo-950/5">
            <textarea
              value={texte}
              onChange={(e) => setTexte(e.target.value.slice(0, LIMITE))}
              {...attributsLangue(de)}
              placeholder={LANGUES[de].invite}
              aria-label="Texte à traduire"
              className="min-h-[11rem] w-full flex-1 resize-none bg-transparent px-2 pt-1 text-xl leading-relaxed outline-none placeholder:text-indigo-950/30 sm:min-h-[18rem]"
            />
            <div className="mt-2 flex items-center gap-2">
              <button onClick={() => photo.current?.click()} className="flex h-11 items-center gap-2 rounded-full bg-indigo-50 px-4 font-semibold text-indigo-700 active:bg-indigo-100">
                <Camera size={19} /> Photo
              </button>
              <BoutonEcouter texte={texte} langue={de} />
              <span className="flex-1" />
              {texte && (
                <button onClick={() => setTexte('')} className="flex h-11 w-11 items-center justify-center rounded-full text-indigo-950/50 active:bg-indigo-50" aria-label="Effacer le texte">
                  <X size={20} />
                </button>
              )}
            </div>
          </section>

          <section className="flex flex-col rounded-[2rem] bg-emerald-50 p-4 shadow-sm ring-1 ring-emerald-900/10" aria-live="polite">
            <div className="min-h-[11rem] flex-1 px-2 pt-1 text-xl leading-relaxed sm:min-h-[18rem]">
              <Erreur message={erreur} onReessayer={reessayer} />
              {texte.trim() ? (
                <p {...attributsLangue(vers)} className={`whitespace-pre-wrap transition-opacity ${enCours ? 'opacity-50' : ''}`}>
                  {resultat || (enCours ? '…' : '')}
                </p>
              ) : (
                <p className="text-indigo-950/30">Traduction</p>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <BoutonEcouter texte={enCours ? '' : resultat} langue={vers} />
              <button
                onClick={copier}
                disabled={!resultat || enCours}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold text-indigo-700 disabled:opacity-40"
              >
                {copie ? <Check size={18} /> : <Copy size={18} />} {copie ? 'Copié' : 'Copier'}
              </button>
            </div>
          </section>
        </div>
        <p className="mt-6 text-center text-xs text-indigo-950/40">
          Traduction automatique : elle peut se tromper.
          <br />
          Le texte est envoyé à un service de traduction sur internet (Mistral). N’écris pas de nom de famille ni d’adresse.
        </p>
      </div>

      <input
        ref={photo}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) setRecadrage(f)
        }}
      />
      {recadrage && (
        <Recadrage
          file={recadrage}
          onAnnuler={() => setRecadrage(null)}
          onValider={(f) => {
            setRecadrage(null)
            lirePhoto(f)
          }}
        />
      )}
      {analyse && (
        <EcranAnalyse
          file={analyse.file}
          progression={analyse.progression}
          etape={analyse.etape}
          erreur={analyse.erreur}
          onFermer={() => setAnalyse(null)}
          onReprendre={() => {
            setAnalyse(null)
            photo.current?.click()
          }}
        />
      )}
    </div>
  )
}
