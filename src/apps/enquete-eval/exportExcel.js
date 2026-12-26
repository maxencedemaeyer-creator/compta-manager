import { strToU8, zipSync } from 'fflate'
import { BLOCS, ECHELLES, INDICES, TYPES, codeReponse, compteDansIndice, nomIndice, scienceIndice, sensIndice, texteReponse, COMPOSITES } from './questionnaire.js'
import { PROFILS, arrondi, fiabilites, lectureAlpha, matriceIndices, questionsUtiles, repartition } from './analyse.js'
import { REFERENCES, REFS_METHODE, citationApa, refsCourtes } from './references.js'

// =============================================================
//  ENQUÊTE ÉVAL : export Excel (.xlsx), CSV et JSON, sans bibliothèque en plus.
//  Les données sont rangées pour être reprises telles quelles :
//   • « Réponses »        : une ligne par élève, une colonne par question (codes 1-5, 0-10…)
//   • « Réponses (long) » : une ligne par élève ET par question (idéal tableau croisé dynamique)
//   • « Indices »         : les indices 0-100 et le profil de chaque élève
//   • « Questions »       : le dictionnaire : texte élève ↔ formulation scientifique, construit, références, codage
//   • « Construits »      : définition scientifique de chaque indice + fiabilité (α de Cronbach)
//   • « Résumé »          : répartition des réponses par question (prêt pour un graphique)
//   • « Corrélations »    : matrice des indices
//   • « Références »      : bibliographie complète (APA 7)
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
  const questions = questionsUtiles(lignes, questionsActuelles)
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

  const long = [[...entete, ...base, 'Question', 'Bloc', 'Construit (bloc)', 'Formulation scientifique', 'Code', 'Réponse']]
  for (const l of ordre) {
    for (const q of questions) {
      const v = l.reponses?.[q.id]
      if (v === undefined || v === null || v === '') continue
      long.push([...idCols(l), ...baseVals(l), q.id, BLOCS[q.bloc]?.nom || q.bloc, BLOCS[q.bloc]?.sci?.construit || '', q.sci?.formulation || '', codeReponse(q, v), texteReponse(q, v)])
    }
  }

  const ind = [[...entete, ...base, ...INDICES.map((b) => `Indice ${nomIndice(b)} (0-100)`), 'Profil', 'Pression forte', 'Taux de réponse (%)', 'Durée (s)', 'Trop rapide', 'Contrôle d’attention', 'Mêmes réponses partout', 'Réponse douteuse']]
  for (const l of ordre) {
    const qa = l.qualite || {}
    ind.push([...idCols(l), ...baseVals(l), ...INDICES.map((b) => arrondi(l.ind[b])), l.profil ? PROFILS[l.profil].nom : '', l.pressionForte ? 'oui' : 'non',
      qa.taux === null || qa.taux === undefined ? null : arrondi(qa.taux * 100), qa.dureeSec ?? null, qa.tropRapide === null || qa.tropRapide === undefined ? '' : qa.tropRapide ? 'oui' : 'non', qa.attention === null || qa.attention === undefined ? '' : qa.attention ? 'réussi' : 'raté', qa.lignesDroites ? 'oui' : 'non', qa.douteuse ? 'oui' : 'non'])
  }

  const dico = [['Question', 'Bloc', 'Construit du bloc', 'Type', 'Texte (lu par l’élève)', 'Construit (item)', 'Formulation scientifique', 'Note méthodologique', 'Références', 'Codage', 'Dans un indice', 'Supprimée du questionnaire']]
  for (const q of questions) {
    dico.push([q.id, BLOCS[q.bloc]?.nom || q.bloc, BLOCS[q.bloc]?.sci?.construit || '', TYPES[q.type] || q.type, q.texte, q.sci?.construit || '', q.sci?.formulation || '', q.sci?.note || '', refsCourtes(q.sci?.refs), codageTexte(q), compteDansIndice(q) ? 'oui' : 'non', q.supprimee ? 'oui' : 'non'])
  }

  const fia = fiabilites(lignes, questions)
  const construits = [['Indice', 'Nom', 'Construit scientifique', 'Définition opérationnelle', 'Cadre théorique', 'Sens du score', 'Blocs agrégés', 'Items (k)', 'Identifiants des items', 'α de Cronbach', 'Lecture de α', 'n (réponses complètes)', 'Références']]
  for (const f of fia) {
    const sci = scienceIndice(f.cle) || {}
    construits.push([f.cle, nomIndice(f.cle), sci.construit || '', sci.definition || '', sci.cadre || '', sensIndice(f.cle), (COMPOSITES[f.cle]?.blocs || [f.cle]).join(' + '), f.k, f.items.map((q) => q.id).join(', '), f.alpha === null ? null : arrondi(f.alpha, 2), lectureAlpha(f.alpha), f.n, refsCourtes(sci.refs)])
  }

  const utilisees = new Set(REFS_METHODE)
  for (const q of questions) (q.sci?.refs || []).forEach((r) => utilisees.add(r))
  for (const c of INDICES) (scienceIndice(c)?.refs || []).forEach((r) => utilisees.add(r))
  const biblio = [['Clé', 'Référence (APA 7)', 'Rôle']]
  for (const cle of [...utilisees].sort((a, b) => citationApa(a).localeCompare(citationApa(b)))) {
    biblio.push([cle, citationApa(cle), REFS_METHODE.includes(cle) ? 'méthodologie' : REFERENCES[cle] ? 'construit / item' : 'ajoutée à la main'])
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
    { nom: 'Construits', lignes: construits },
    { nom: 'Résumé', lignes: resume },
    { nom: 'Corrélations', lignes: corr },
    { nom: 'Références', lignes: biblio },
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
