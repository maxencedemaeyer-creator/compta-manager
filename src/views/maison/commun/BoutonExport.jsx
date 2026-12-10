import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, FileJson, FileSpreadsheet } from 'lucide-react'
import { useDepenses } from '../depenses/useDepenses.js'
import { useRevenus } from '../revenus/useRevenus.js'
import { aujourdhui } from './format.js'
import { TYPE_XLSX, construireFeuilles, donneesBrutes, fabriquerXlsx, telecharger } from './exportExcel.js'

// Bouton « Exporter les données » (en-tête de Compta Maison) : Excel lisible ou JSON brut
export default function BoutonExport() {
  const { postes, chargement: chD } = useDepenses()
  const { revenus, chargement: chR } = useRevenus()
  const [ouvert, setOuvert] = useState(false)
  const [erreur, setErreur] = useState('')
  const zone = useRef(null)

  useEffect(() => {
    if (!ouvert) return
    const clic = (e) => !zone.current?.contains(e.target) && setOuvert(false)
    document.addEventListener('mousedown', clic)
    return () => document.removeEventListener('mousedown', clic)
  }, [ouvert])

  const pret = !chD && !chR
  const auj = aujourdhui()
  const exporter = (format) => {
    setErreur('')
    try {
      if (format === 'xlsx') telecharger(`compta-maison-${auj}.xlsx`, fabriquerXlsx(construireFeuilles(postes, revenus, auj)), TYPE_XLSX)
      else telecharger(`compta-maison-${auj}.json`, JSON.stringify(donneesBrutes(postes, revenus, auj), null, 2), 'application/json')
      setOuvert(false)
    } catch (e) {
      console.error('Export Compta Maison :', e)
      setErreur('L’export a échoué.')
    }
  }

  return (
    <div ref={zone} className="relative">
      <button
        type="button" disabled={!pret} onClick={() => setOuvert((v) => !v)} aria-expanded={ouvert}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        <Download size={15} />
        <span className="hidden sm:inline">Exporter les données</span>
        <span className="sm:hidden">Exporter</span>
        <ChevronDown size={14} className={`transition-transform ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && (
        <div className="absolute right-0 z-40 mt-1.5 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <button type="button" onClick={() => exporter('xlsx')} className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-slate-50">
            <FileSpreadsheet size={18} className="mt-0.5 shrink-0 text-green-700" />
            <span>
              <span className="block text-sm font-semibold text-slate-800">Excel (.xlsx)</span>
              <span className="block text-xs text-slate-500">Postes, tarifs, factures, revenus, chaque échéance, mois par mois et l’analyse</span>
            </span>
          </button>
          <button type="button" onClick={() => exporter('json')} className="flex w-full items-start gap-2.5 border-t border-slate-100 px-3.5 py-2.5 text-left hover:bg-slate-50">
            <FileJson size={18} className="mt-0.5 shrink-0 text-violet-700" />
            <span>
              <span className="block text-sm font-semibold text-slate-800">Données brutes (.json)</span>
              <span className="block text-xs text-slate-500">Sauvegarde complète, telle qu’enregistrée</span>
            </span>
          </button>
          <p className="border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-500">{postes.length} postes · {revenus.length} revenus</p>
        </div>
      )}
      {erreur && <p className="absolute right-0 mt-1 text-xs text-red-600">{erreur}</p>}
    </div>
  )
}
