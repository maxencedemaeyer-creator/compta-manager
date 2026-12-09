import { strToU8, zipSync } from 'fflate'
import { BLOCS, BLOCS_INDICE, ECHELLES, INDICES, TYPES, codeReponse, nomIndice, texteReponse } from './questionnaire.js'
import { PROFILS, arrondi, matriceIndices, questionsConnues, repartition } from './analyse.js'

// =============================================================
//  ENQUÊTE ÉVAL : export Excel (.xlsx), CSV et JSON, sans bibliothèque en plus.
//  Les données sont rangées pour être reprises telles quelles :
//   • « Réponses »        : une ligne par élève, une colonne par question (codes 1-5, 0-10…)
//   • « Réponses (long) » : une ligne par élève ET par question (idéal tableau croisé dynamique)
//   • « Indices »         : les indices 0-100 et le profil de chaque élève
//   • « Questions »       : le dictionnaire (id, texte, type, codage) pour comprendre les colonnes
//   • « Résumé »          : répartition des réponses par question (prêt pour un graphique)
//   • « Corrélations »    : matrice des indices
// =============================================================

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Caractères interdits en XML 1.0
const propre = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

function colonne(i) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

function feuilleXml(lignes) {
  const lignesXml = lignes.map((cells, r) => {
    const cs = cells.map((v, c) => {
      if (v === null || v === undefined || v === '') return ''
      const ref = `${colonne(c)}${r + 1}`
      const style = r === 0 ? ' s="1"' : ''
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`
      return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${esc(propre(v))}</t></is></c>`
    }).join('')
    return `<row r="${r + 1}">${cs}</row>`
  }).join('')
  const larg = Math.max(0, ...lignes.map((l) => l.length))
  const cols = larg ? `<cols><col min="1" max="${larg}" width="16" customWidth="1"/></cols>` : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${lignesXml}</sheetData></worksheet>`
}

// feuilles = [{ nom, lignes: [[...], ...] }] (la 1re ligne = en-têtes)
export function fabriquerXlsx(feuilles) {
  const noms = feuilles.map((f, i) => esc(f.nom.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || `Feuille${i + 1}`))
  const fichiers = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${feuilles.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${noms.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${feuilles.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${feuilles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF9"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'),
  }
  feuilles.forEach((f, i) => { fichiers[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(feuilleXml(f.lignes)) })
  return zipSync(fichiers, { level: 6 })
}

// ---------- Contenu des feuilles ----------
function codageTexte(q) {
  if (q.type === 'echelle') return (ECHELLES[q.echelle]?.libelles || []).map((l, i) => `${i + 1} = ${l}`).join(' ; ')
  if (q.type === 'curseur') return '0 (pas du tout) à 10 (très très)'
  if (q.type === 'choix') return (q.options || []).map((o, i) => `${i + 1} = ${o}`).join(' ; ')
  if (q.type === 'multi') return `Cases cochées : ${(q.options || []).join(' ; ')}`
  return 'Texte libre'
}

export function construireFeuilles(lignes, questionsActuelles, { anonymiser = false } = {}) {
  const questions = questionsConnues(lignes, questionsActuelles)
  const ordre = [...lignes].sort((a, b) => String(a.classe).localeCompare(String(b.classe)) || String(a.nom).localeCompare(String(b.nom)) || String(a.prenom).localeCompare(String(b.prenom)))
  const code = new Map(ordre.map((l, i) => [l.id, `E${String(i + 1).padStart(3, '0')}`]))
  const ident = (l) => (anonymiser ? [code.get(l.id), '', ''] : [code.get(l.id), l.nom, l.prenom])
  const entete = anonymiser ? ['Code élève'] : ['Code élève', 'Nom', 'Prénom']
  const idCols = anonymiser ? (l) => [code.get(l.id)] : ident
  const base = ['Passation', 'Date', 'Classe', 'Niveau']
  const baseVals = (l) => [l.passation || '', l.date ? String(l.date).slice(0, 10) : '', l.classe, l.niveau]

  const wide = [[...entete, ...base, ...questions.map((q) => q.id)]]
  for (const l of ordre) {
    wide.push([...idCols(l), ...baseVals(l), ...questions.map((q) => {
      const v = l.reponses?.[q.id]
      if (q.type === 'texte') return v || ''
      if (q.type === 'multi') return Array.isArray(v) ? v.join(' ; ') : ''
      return codeReponse(q, v)
    })])
  }

  const long = [[...entete, ...base, 'Question', 'Bloc', 'Code', 'Réponse']]
  for (const l of ordre) {
    for (const q of questions) {
      const v = l.reponses?.[q.id]
      if (v === undefined || v === null || v === '') continue
      long.push([...idCols(l), ...baseVals(l), q.id, BLOCS[q.bloc]?.nom || q.bloc, codeReponse(q, v), texteReponse(q, v)])
    }
  }

  const ind = [[...entete, ...base, ...INDICES.map((b) => `Indice ${nomIndice(b)} (0-100)`), 'Profil', 'Pression forte']]
  for (const l of ordre) {
    ind.push([...idCols(l), ...baseVals(l), ...INDICES.map((b) => arrondi(l.ind[b])), l.profil ? PROFILS[l.profil].nom : '', l.pressionForte ? 'oui' : 'non'])
  }

  const dico = [['Question', 'Bloc', 'Type', 'Texte', 'Codage', 'Dans un indice', 'Supprimée du questionnaire']]
  for (const q of questions) {
    dico.push([q.id, BLOCS[q.bloc]?.nom || q.bloc, TYPES[q.type] || q.type, q.texte, codageTexte(q), BLOCS_INDICE.includes(q.bloc) && q.scoreBloc !== false && (q.type === 'echelle' || q.type === 'curseur' || (q.type === 'choix' && q.ordonne)) ? 'oui' : 'non', q.supprimee ? 'oui' : 'non'])
  }

  const resume = [['Question', 'Texte', 'Réponse', 'Nombre', 'Pourcentage', 'Nombre de répondants']]
  for (const q of questions) {
    if (q.type === 'texte') continue
    const { parts, total } = repartition(lignes, q)
    for (const p of parts) resume.push([q.id, q.texte, p.libelle, p.n, arrondi(p.pct), total])
  }

  const m = matriceIndices(lignes)
  const corr = [['Spearman (ρ)', ...INDICES.map(nomIndice)]]
  INDICES.forEach((b, i) => corr.push([nomIndice(b), ...m[i].map((c) => (c ? arrondi(c.rho, 2) : null))]))

  return [
    { nom: 'Réponses', lignes: wide },
    { nom: 'Réponses (long)', lignes: long },
    { nom: 'Indices', lignes: ind },
    { nom: 'Questions', lignes: dico },
    { nom: 'Résumé', lignes: resume },
    { nom: 'Corrélations', lignes: corr },
  ]
}

// ---------- CSV / JSON / téléchargement ----------
export function versCsv(lignes) {
  const cell = (v) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // Séparateur « ; » et BOM : s'ouvre correctement dans Excel en français
  return '﻿' + lignes.map((l) => l.map(cell).join(';')).join('\r\n')
}

export function telecharger(nom, contenu, type) {
  const blob = new Blob([contenu], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
