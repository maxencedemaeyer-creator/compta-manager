import { strToU8, zipSync } from 'fflate'
import {
  CATEGORIES, anneeDe, anneesCouvertes, aujourdhui, categorie, categoriesDe, coutMensuelActuel, depensesPrevues, estEnCours, nomFrequence,
  prixAffiche, tarifsTries, totalAnnee,
} from '../depenses/depensesCalc.js'
import { estPonctuel, personne } from '../revenus/revenusCalc.js'
import { analyseComplete } from '../analyse/analyseCalc.js'

// =============================================================
//  Compta Maison : export Excel (.xlsx) et JSON, sans bibliothèque en plus
//  (fflate est déjà dans le site). Feuilles prêtes à être relues
//  (par un humain, un tableau croisé dynamique… ou Claude) :
//   • « Lisez-moi »          : contenu du fichier et règles de calcul
//   • « Dépenses (postes) »  : une ligne par poste
//   • « Tarifs »             : historique des prix des postes fixes
//   • « Factures variables » : chaque facture réelle
//   • « Revenus »            : une ligne par revenu
//   • « Historique revenus » : historique des montants
//   • « Échéances »          : chaque paiement / versement, passé et prévu (format long)
//   • « Mois par mois »      : revenus, factures, solde
//   • « Analyse »            : indicateurs et pistes de l'onglet Analyse
// =============================================================

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const propre = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
const r2 = (x) => (Number.isFinite(x) ? Math.round(x * 100) / 100 : null)

function colonne(i) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

function feuilleXml(lignes, largeur = 18) {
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
  const cols = larg ? `<cols><col min="1" max="${larg}" width="${largeur}" customWidth="1"/></cols>` : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${lignesXml}</sheetData></worksheet>`
}

// feuilles = [{ nom, lignes: [[...], ...], largeur? }] (la 1re ligne = en-têtes)
export function fabriquerXlsx(feuilles) {
  const noms = feuilles.map((f, i) => esc(f.nom.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || `Feuille${i + 1}`))
  const fichiers = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${feuilles.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${noms.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${feuilles.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${feuilles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF9"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'),
  }
  feuilles.forEach((f, i) => { fichiers[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(feuilleXml(f.lignes, f.largeur)) })
  return zipSync(fichiers, { level: 6 })
}

// ---------- Contenu des feuilles ----------
const nomsCategories = (p) => categoriesDe(p).map((id) => categorie(id).nom).join(' ; ')

export function construireFeuilles(postes, revenus, auj = aujourdhui()) {
  const annee = anneeDe(auj)
  const parNom = (a, b) => String(a.nom || '').localeCompare(String(b.nom || ''))
  const ps = [...postes].sort((a, b) => categoriesDe(a)[0].localeCompare(categoriesDe(b)[0]) || parNom(a, b))
  const rs = [...revenus].sort(parNom)
  const statut = (p) => (estEnCours(p, auj) ? 'en cours' : p.debut && p.debut > auj ? 'pas encore commencé' : 'terminé')

  const dep = [['ID', 'Nom', 'Catégorie principale', 'Toutes les catégories', 'À qui je paie', 'Mode', 'Fréquence', 'Début', 'Fin (dernier paiement)', 'Statut',
    'Montant actuel par échéance (€)', 'Coût mensuel actuel (€)', `Total ${annee} (payé + à venir, €)`, `Total ${annee + 1} prévu (€)`, 'Nombre de tarifs', 'Nombre de factures', 'Note']]
  for (const p of ps) {
    dep.push([p.id, p.nom || '', categorie(categoriesDe(p)[0]).nom, nomsCategories(p), p.beneficiaire || '', p.mode === 'variable' ? 'variable (factures réelles)' : 'fixe',
      p.mode === 'variable' ? '' : nomFrequence(p.frequence), p.debut || '', p.fin || '', statut(p),
      p.mode === 'variable' ? null : r2(prixAffiche(p, auj)), r2(coutMensuelActuel(p, auj)), r2(totalAnnee(p, annee, auj)), r2(totalAnnee(p, annee + 1, auj)),
      (p.tarifs || []).length, (p.releves || []).length, p.note || ''])
  }

  const tarifs = [['ID poste', 'Poste', 'À partir du', 'Montant par échéance (€)', 'Variation vs tarif précédent (%)']]
  for (const p of ps) {
    if (p.mode === 'variable') continue
    tarifsTries(p).forEach((t, i, l) => tarifs.push([p.id, p.nom || '', t.depuis, r2(t.montant), i && l[i - 1].montant ? r2(((t.montant - l[i - 1].montant) / l[i - 1].montant) * 100) : null]))
  }

  const factures = [['ID poste', 'Poste', 'Catégorie', 'Date', 'Montant (€)', 'Statut', 'Note']]
  for (const p of ps) {
    if (p.mode !== 'variable') continue
    for (const f of [...(p.releves || [])].sort((a, b) => a.date.localeCompare(b.date))) {
      factures.push([p.id, p.nom || '', categorie(categoriesDe(p)[0]).nom, f.date, r2(f.montant), f.date <= auj ? 'payée' : 'à venir', f.note || ''])
    }
  }

  const rev = [['ID', 'Nom', 'Qui gagne', 'Type', 'Fréquence', 'Début', 'Fin (dernier versement)', 'Statut', 'Montant actuel par versement (€)', `Total ${annee} (perçu + à venir, €)`, `Total ${annee + 1} prévu (€)`, 'Note']]
  for (const r of rs) {
    rev.push([r.id, r.nom || '', personne(r.quiGagne).nom, estPonctuel(r) ? 'prime / divers (non lissé)' : 'régulier', nomFrequence(r.frequence), r.debut || '', r.fin || '', statut(r),
      r2(prixAffiche(r, auj)), r2(totalAnnee(r, annee, auj)), r2(totalAnnee(r, annee + 1, auj)), r.note || ''])
  }

  const histoRev = [['ID revenu', 'Revenu', 'Qui gagne', 'À partir du', 'Montant par versement (€)']]
  for (const r of rs) tarifsTries(r).forEach((t) => histoRev.push([r.id, r.nom || '', personne(r.quiGagne).nom, t.depuis, r2(t.montant)]))

  // Échéances : toutes les années couvertes, jusqu'à l'année prochaine
  const premiere = Math.min(annee, ...anneesCouvertes(postes, auj), ...revenus.map((r) => (r.debut ? anneeDe(r.debut) : annee)))
  const ech = [['Date', 'Année', 'Mois', 'Sens', 'Nom', 'Catégorie / qui gagne', 'Montant (€)', 'Statut', 'ID']]
  const lignesEch = []
  for (let a = premiere; a <= annee + 1; a++) {
    for (const p of postes) for (const d of depensesPrevues(p, a, auj)) lignesEch.push([d.date, a, d.date.slice(0, 7), 'dépense', p.nom || '', categorie(categoriesDe(p)[0]).nom, r2(d.montant), d.prevu ? 'prévu' : 'payé', p.id])
    for (const r of revenus) for (const d of depensesPrevues(r, a, auj)) lignesEch.push([d.date, a, d.date.slice(0, 7), estPonctuel(r) ? 'revenu (prime)' : 'revenu', r.nom || '', personne(r.quiGagne).nom, r2(d.montant), d.prevu ? 'prévu' : 'perçu', r.id])
  }
  ech.push(...lignesEch.sort((x, y) => x[0].localeCompare(y[0])))

  const parMois = new Map()
  for (const l of lignesEch) {
    const m = parMois.get(l[2]) || { rev: 0, primes: 0, dep: 0, prevu: false }
    if (l[3] === 'dépense') m.dep += l[6]
    else { m.rev += l[6]; if (l[3] === 'revenu (prime)') m.primes += l[6] }
    if (l[7] === 'prévu') m.prevu = true
    parMois.set(l[2], m)
  }
  const mois = [['Mois', 'Revenus (€)', 'dont primes (€)', 'Factures (€)', 'Solde (€)', 'Contient du prévu']]
  for (const [cle, m] of [...parMois.entries()].sort((a, b) => a[0].localeCompare(b[0]))) mois.push([cle, r2(m.rev), r2(m.primes), r2(m.dep), r2(m.rev - m.dep), m.prevu ? 'oui' : 'non'])

  const an = analyseComplete(postes, revenus, auj)
  const b = an.bilan
  const analyse = [['Indicateur', 'Valeur', 'Unité', 'Explication'],
    ['Date de l’export', auj, '', ''],
    ['Score santé financière', an.sante.score, '/100', an.sante.verdict],
    ...an.sante.parts.map((p) => [`  Critère : ${p.nom}`, p.points, `/${p.max}`, p.explication]),
    [`Revenus ${annee}`, r2(b.totalRev), '€', 'année entière, perçu + à venir'],
    ['  dont réguliers', r2(b.reguliers), '€', ''],
    ['  dont primes et divers', r2(b.primes), '€', ''],
    [`Factures ${annee}`, r2(b.totalDep), '€', 'année entière, payé + à venir'],
    ['  dont essentielles', r2(b.essentielles), '€', 'logement, énergie, assurances, taxes, santé, enfant'],
    [`Vie quotidienne ${annee} (estimée)`, r2(b.vie.annuel), '€', 'non suivie dans l’appli : courses, essence, bébé, vêtements, santé, cadeaux, sorties, vacances'],
    ...b.vie.lignes.map((v) => [`  ${v.nom}`, r2(v.mensuel), '€ / mois', v.indique ? 'montant indiqué' : 'estimation']),
    [`Épargne estimée ${annee}`, r2(b.epargne), '€', 'revenus − factures − vie quotidienne'],
    ['Taux d’épargne estimé', r2(b.tauxEpargne), '% des revenus', 'objectif 10 à 20 %'],
    ['Dépenses totales', r2(b.tauxCharges), '% des revenus', 'factures + vie quotidienne'],
    ['Factures seules', r2(b.tauxFactures), '% des revenus', ''],
    ['Inflation perso (12 mois)', r2(an.inflation.pct), '%', 'même panier de factures, aujourd’hui vs il y a 12 mois'],
    ['Économies chiffrées', r2(an.gainPotentiel), '€ / an', 'somme des pistes chiffrées'],
    [],
    ['Répartition des factures', 'Montant (€)', '% des revenus', 'Repère indicatif (%)'],
    ...an.repartition.map((c) => [c.nom, r2(c.valeur), r2(c.part), c.repere ?? '']),
    [],
    ['Piste d’économie', 'Enjeu (€ / an)', 'Type', 'Résumé'],
    ...an.pistes.map((p) => [p.titre, p.gainAnnuel === null ? '' : r2(p.gainAnnuel), p.type, p.resume]),
    [],
    ['Prospective (inflation Bureau du Plan, salaires indexés)', 'Revenus (€)', 'Factures (€)', 'Vie quotidienne (€)', 'Épargne (€)', 'Inflation (%)'],
    ...an.prospective.map((p) => [String(p.annee), r2(p.totalRev), r2(p.totalFactures), r2(p.vie), r2(p.solde), p.inflation]),
  ]

  const lisezMoi = [['Compta Maison : export des données'],
    [`Exporté le ${auj}. Données partagées de Maxence et Julie.`],
    [''],
    ['Feuilles'],
    ['• Dépenses (postes) : une ligne par poste de dépense (facture récurrente ou suivie).'],
    ['• Tarifs : historique des prix des postes fixes (chaque tarif vaut « à partir du … »).'],
    ['• Factures variables : chaque facture réelle des postes variables (énergie, eau…).'],
    ['• Revenus / Historique revenus : idem pour les revenus.'],
    ['• Échéances : chaque paiement et versement, passé (payé/perçu) et prévu, une ligne par mouvement.'],
    ['• Mois par mois : revenus, factures et solde par mois.'],
    ['• Analyse : indicateurs, pistes d’économie et prospective de l’onglet Analyse.'],
    [''],
    ['Règles de calcul'],
    ['• Poste fixe : paiements recalculés depuis la date de début, la fréquence et l’historique des tarifs. Début et fin inclus.'],
    ['• Poste variable : factures réelles ; les mois futurs sont estimés avec le coût mensuel moyen des 12 derniers mois.'],
    ['• Montant lissé par mois = total de l’année entière (déjà payé + à venir) ÷ 12.'],
    ['• Primes et divers : jamais lissés, comptés à part.'],
    ['• L’appli suit les factures et frais, pas la vie quotidienne : celle-ci est estimée dans la feuille Analyse (2 montants indiqués, le reste estimé).'],
    [`• Catégories : ${CATEGORIES.map((c) => c.nom).join(', ')}.`],
  ]

  return [
    { nom: 'Lisez-moi', lignes: lisezMoi, largeur: 110 },
    { nom: 'Dépenses (postes)', lignes: dep },
    { nom: 'Tarifs', lignes: tarifs },
    { nom: 'Factures variables', lignes: factures },
    { nom: 'Revenus', lignes: rev },
    { nom: 'Historique revenus', lignes: histoRev },
    { nom: 'Échéances', lignes: ech },
    { nom: 'Mois par mois', lignes: mois },
    { nom: 'Analyse', lignes: analyse, largeur: 34 },
  ]
}

// Données brutes (JSON), sans les horodatages Firestore
export function donneesBrutes(postes, revenus, auj = aujourdhui()) {
  const net = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !['creeLe', 'majLe'].includes(k)))
  return { exporteLe: auj, appli: 'Compta Maison', postes: postes.map(net), revenus: revenus.map(net) }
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
