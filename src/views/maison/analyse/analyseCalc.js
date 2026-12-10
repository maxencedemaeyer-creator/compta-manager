// =============================================================
//  Compta Maison › Analyse (« le conseiller ») : calculs purs.
//  Page uniquement consultative : tout est déduit des dépenses
//  (maisonPostes) et des revenus (maisonRevenus) déjà encodés.
//  Aucune donnée n'est enregistrée ici.
//
//  Rappel : l'appli suit les FACTURES et frais de la maison, pas les
//  courses du quotidien. Ce qui reste après les factures est donc le
//  « reste à vivre » (courses, loisirs, imprévus) ET l'épargne.
// =============================================================

import {
  CATEGORIES, FREQUENCES, ajouterMois, anneeDe, aujourdhui, categorie, categoriePrincipale, changements, coutMensuelActuel,
  depenses, equivalentMensuel, estActif, estEnCours, grouper, moisEntre, prixA, tarifsTries, toutesDepenses, toutesDepensesPrevues, total,
} from '../depenses/depensesCalc.js'
import { arrondi } from '../commun/format.js'
import { PERSONNES, estPonctuel, recettesPercues, toutesRecettes } from '../revenus/revenusCalc.js'

// Repère d'inflation : objectif de la Banque centrale européenne (2 %/an)
export const REPERE_INFLATION = 2
// Dépenses « essentielles » (difficiles à couper) : le reste est « modulable »
export const ESSENTIELLES = ['logement', 'energie', 'assurances', 'taxes', 'sante', 'enfant']
// Repères indicatifs : part des revenus au-delà de laquelle une catégorie pèse lourd
export const REPERES_CATEGORIE = { logement: 33, energie: 8, transport: 12, abonnements: 4, assurances: 8 }
// Taux de charges (factures ÷ revenus) : sain ≤ 50 % (règle 50/30/20), tendu au-delà de 65 %
export const SEUILS_CHARGES = { sain: 50, tendu: 65 }

const parAn = (freq) => (FREQUENCES.find((f) => f.id === freq) || FREQUENCES[0]).parAn
const borner = (x, a, b) => Math.min(b, Math.max(a, x))
const pct = (a, b) => (b ? ((a - b) / b) * 100 : null)
const premierDuMois = (date) => `${date.slice(0, 7)}-01`

// ---------- Bilan de l'année en cours (année ENTIÈRE : passé + à venir) ----------
export function bilanAnnee(postes, revenus, annee, auj = aujourdhui()) {
  const rev = toutesRecettes(revenus, annee, auj)
  const dep = toutesDepensesPrevues(postes, annee, auj)
  const idsPrimes = new Set(revenus.filter(estPonctuel).map((r) => r.id))
  const totalRev = total(rev)
  const primes = total(rev.filter((d) => idsPrimes.has(d.revenu)))
  const reguliers = arrondi(totalRev - primes)
  const totalDep = total(dep)
  const essentielles = total(dep.filter((d) => ESSENTIELLES.includes(d.categorie)))
  const revMensuel = reguliers / 12
  const depMensuel = totalDep / 12
  return {
    annee, rev, dep, totalRev, primes, reguliers, totalDep, essentielles,
    revMensuel, depMensuel,
    resteAVivre: revMensuel - depMensuel, // par mois, sans compter les primes
    solde: totalRev - totalDep,
    tauxCharges: totalRev ? (totalDep / totalRev) * 100 : null,
    tauxChargesReguliers: reguliers ? (totalDep / reguliers) * 100 : null,
    partPrimes: totalRev ? (primes / totalRev) * 100 : 0,
  }
}

// ---------- Série mois par mois : 11 mois passés, le mois en cours, 12 mois à venir ----------
export function serieMensuelle(postes, revenus, auj = aujourdhui(), avant = 11, apres = 12) {
  const debut = ajouterMois(premierDuMois(auj), -avant)
  const fin = ajouterMois(premierDuMois(auj), apres)
  const idsPrimes = new Set(revenus.filter(estPonctuel).map((r) => r.id))
  const dep = []
  const rev = []
  for (let a = anneeDe(debut); a <= anneeDe(fin); a++) {
    dep.push(...toutesDepensesPrevues(postes, a, auj))
    rev.push(...toutesRecettes(revenus, a, auj))
  }
  const gDep = grouper(dep, true)
  const gRev = grouper(rev, true)
  const gPrimes = grouper(rev.filter((d) => idsPrimes.has(d.revenu)), true)
  const moisCourant = auj.slice(0, 7)
  let cumul = 0
  return Array.from({ length: avant + apres + 1 }, (_, i) => {
    const cle = ajouterMois(debut, i).slice(0, 7)
    const r = gRev[cle] || 0
    const d = gDep[cle] || 0
    const futur = cle > moisCourant
    if (cle >= moisCourant) cumul += r - d // épargne cumulée à partir de ce mois-ci
    return { cle, rev: r, dep: d, primes: gPrimes[cle] || 0, solde: arrondi(r - d), prevu: futur, courant: cle === moisCourant, cumul: futur || cle === moisCourant ? arrondi(cumul) : null }
  })
}

// Mois « lourds » à venir : factures nettement au-dessus du montant lissé → à provisionner
export function moisLourds(serie, depMensuel, seuil = 1.25) {
  return serie
    .filter((m) => (m.prevu || m.courant) && depMensuel > 0 && m.dep > depMensuel * seuil)
    .map((m) => ({ ...m, depassement: arrondi(m.dep - depMensuel) }))
}

// ---------- Inflation personnelle : le même « panier » de factures, aujourd'hui vs il y a 12 mois ----------
export function inflationPerso(postes, auj = aujourdhui()) {
  const ilYa = ajouterMois(auj, -12)
  const ilYa2 = ajouterMois(auj, -24)
  const lignes = []
  for (const p of postes) {
    if (!estEnCours(p, auj)) continue
    let avant = 0
    let apres = 0
    if (p.mode === 'variable') {
      const toutes = depenses(p, auj)
      if (!toutes.length || toutes[0].date > ilYa) continue
      const recentes = toutes.filter((d) => d.date > ilYa)
      const anciennes = toutes.filter((d) => d.date > ilYa2 && d.date <= ilYa)
      if (!recentes.length || !anciennes.length) continue
      const moisAnciens = Math.min(12, Math.max(1, moisEntre(anciennes[0].date, ilYa) + 1))
      avant = total(anciennes) / moisAnciens
      apres = total(recentes) / 12
    } else {
      if (!p.debut || p.debut > ilYa || parAn(p.frequence) === 0) continue
      avant = equivalentMensuel(prixA(p, ilYa), p.frequence)
      apres = equivalentMensuel(prixA(p, auj), p.frequence)
    }
    if (avant <= 0) continue
    lignes.push({ poste: p, categorie: categoriePrincipale(p), avant, apres, pct: pct(apres, avant), effetAnnuel: arrondi((apres - avant) * 12) })
  }
  const parCategorie = CATEGORIES.map((c) => {
    const l = lignes.filter((x) => x.categorie === c.id)
    const avant = l.reduce((s, x) => s + x.avant, 0)
    const apres = l.reduce((s, x) => s + x.apres, 0)
    return { ...c, avant, apres, pct: pct(apres, avant), effetAnnuel: arrondi((apres - avant) * 12), nombre: l.length }
  }).filter((c) => c.nombre > 0)
  const avant = lignes.reduce((s, x) => s + x.avant, 0)
  const apres = lignes.reduce((s, x) => s + x.apres, 0)
  return {
    pct: avant ? pct(apres, avant) : null,
    effetAnnuel: arrondi((apres - avant) * 12),
    lignes: lignes.sort((a, b) => b.effetAnnuel - a.effetAnnuel),
    parCategorie: parCategorie.sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0)),
  }
}

// ---------- Fuites et pistes d'économie ----------
// Chaque piste : { id, type, ton ('alerte'|'conseil'|'bonne'), titre, resume, gainAnnuel (€/an ou null), poste?, details[], actions[] }
export function opportunites(postes, revenus, auj = aujourdhui()) {
  const sortie = []
  const enCours = postes.filter((p) => estEnCours(p, auj))
  const ilYa = ajouterMois(auj, -12)
  const nomPoste = (p) => p.nom || 'Poste sans nom'

  // 1. Hausses de tarif au-dessus de l'inflation (12 derniers mois) et hausses déjà annoncées
  for (const p of postes) {
    if (p.mode === 'variable' || !estActif(p, auj) || !parAn(p.frequence)) continue
    for (const c of changements(p)) {
      if (c.pct <= REPERE_INFLATION || c.depuis <= ilYa) continue
      const annoncee = c.depuis > auj
      const gain = arrondi((c.apres - c.avant) * parAn(p.frequence))
      sortie.push({
        id: `hausse-${p.id}-${c.id}`, type: 'hausse', ton: 'alerte', poste: p, gainAnnuel: gain,
        titre: `${nomPoste(p)} : ${annoncee ? 'hausse annoncée' : 'hausse'} de ${c.pct.toLocaleString('fr-BE', { maximumFractionDigits: 1 })} %`,
        resume: `${annoncee ? 'À partir du' : 'Depuis le'} ${c.depuis.split('-').reverse().join('/')} · +${Math.round(gain)} €/an`,
        details: [
          `Le tarif passe de ${c.avant.toLocaleString('fr-BE')} € à ${c.apres.toLocaleString('fr-BE')} € par échéance.`,
          `C’est plus que le repère d’inflation (${REPERE_INFLATION} %/an) : la hausse dépasse la simple indexation.`,
        ],
        actions: [
          'Appeler le fournisseur : demander le geste « client fidèle » ou le retour à l’ancien tarif.',
          'Comparer avec deux ou trois offres concurrentes (un devis suffit souvent pour négocier).',
          'Vérifier si une formule plus simple couvre les mêmes besoins.',
        ],
      })
    }
  }

  // 2. Factures variables qui dérivent (12 derniers mois vs les 12 précédents, à saison égale)
  for (const l of inflationPerso(postes, auj).lignes) {
    if (l.poste.mode !== 'variable' || l.pct === null || l.pct <= 10) continue
    sortie.push({
      id: `derive-${l.poste.id}`, type: 'derive', ton: 'alerte', poste: l.poste, gainAnnuel: l.effetAnnuel,
      titre: `${nomPoste(l.poste)} : consommation en hausse de ${Math.round(l.pct)} %`,
      resume: `+${Math.round(l.effetAnnuel)} €/an par rapport à l’année d’avant`,
      details: [
        `Moyenne des 12 derniers mois : ${Math.round(l.apres)} €/mois, contre ${Math.round(l.avant)} €/mois l’année précédente.`,
        'Comparer 12 mois avec 12 mois neutralise l’effet des saisons (hiver, été).',
      ],
      actions: l.poste.categories?.includes('energie') || categoriePrincipale(l.poste) === 'energie'
        ? ['Relever les compteurs : la hausse vient-elle du prix ou de la consommation ?', 'Vérifier l’acompte mensuel : trop bas, il prépare une grosse régularisation.', 'Comparer les fournisseurs (outil de comparaison du régulateur, ex. CREG).']
        : ['Regarder la dernière facture en détail : prix unitaire ou quantité ?', 'Vérifier qu’aucune option n’a été ajoutée sans être voulue.'],
    })
  }

  // 3. Contrats jamais revus depuis longtemps (assurances, énergie, abonnements)
  for (const p of enCours) {
    if (p.mode === 'variable' || !['assurances', 'energie', 'abonnements'].includes(categoriePrincipale(p))) continue
    const t = tarifsTries(p)
    const dernier = t.length ? t[t.length - 1].depuis : p.debut
    if (!dernier) continue
    const ans = Math.floor(moisEntre(dernier, auj) / 12)
    if (ans < 3) continue
    const annuel = arrondi(coutMensuelActuel(p, auj) * 12)
    sortie.push({
      id: `ancien-${p.id}`, type: 'ancien', ton: 'conseil', poste: p, gainAnnuel: null,
      titre: `${nomPoste(p)} : contrat inchangé depuis ${ans} ans`,
      resume: `${Math.round(annuel)} €/an · à comparer au marché`,
      details: [
        'Les anciens contrats sont rarement les plus avantageux : les nouvelles offres visent les nouveaux clients.',
        `Un écart de 10 % représenterait ici environ ${Math.round(annuel * 0.1)} € par an.`,
      ],
      actions: ['Demander un devis à un concurrent, puis appeler le fournisseur actuel avec ce chiffre.', 'Revoir les garanties / options réellement utiles.'],
    })
  }

  // 4. Assurances payées en plusieurs fois : frais de fractionnement
  for (const p of enCours) {
    if (p.mode === 'variable' || categoriePrincipale(p) !== 'assurances' || !['mensuel', 'bimestriel', 'trimestriel'].includes(p.frequence)) continue
    const annuel = arrondi(coutMensuelActuel(p, auj) * 12)
    sortie.push({
      id: `fraction-${p.id}`, type: 'fractionnement', ton: 'conseil', poste: p, gainAnnuel: null,
      titre: `${nomPoste(p)} : payée en plusieurs fois`,
      resume: `${Math.round(annuel)} €/an · le paiement annuel est souvent moins cher`,
      details: ['Beaucoup d’assureurs ajoutent des frais de fractionnement quand la prime est payée par mois ou par trimestre.', 'Avec le montant lissé mis de côté chaque mois, le paiement annuel devient indolore.'],
      actions: ['Demander à l’assureur le prix en paiement annuel.', 'Si c’est moins cher : passer à l’annuel à la prochaine échéance.'],
    })
  }

  // 5. Abonnements : à passer en revue dès qu'il y en a plusieurs
  const abos = enCours.filter((p) => categoriePrincipale(p) === 'abonnements')
  if (abos.length >= 3) {
    const annuel = arrondi(abos.reduce((s, p) => s + coutMensuelActuel(p, auj), 0) * 12)
    const lignes = abos.map((p) => ({ p, a: arrondi(coutMensuelActuel(p, auj) * 12) })).sort((a, b) => b.a - a.a)
    sortie.push({
      id: 'abonnements', type: 'abonnements', ton: 'conseil', gainAnnuel: null,
      titre: `${abos.length} abonnements en cours`,
      resume: `${Math.round(annuel)} €/an au total · le plus petit coûte ${Math.round(lignes[lignes.length - 1].a)} €/an`,
      details: lignes.map(({ p, a }) => `${nomPoste(p)} : ${Math.round(a)} €/an`),
      actions: ['Pour chacun : « l’ai-je utilisé ce mois-ci ? »', 'Alterner les plateformes de streaming plutôt que tout cumuler.', 'Vérifier les formules famille / duo pour regrouper.'],
    })
  }

  // 6. Plusieurs contrats chez le même fournisseur : négocier un ensemble
  const parFournisseur = new Map()
  for (const p of enCours) {
    const b = (p.beneficiaire || '').trim()
    if (b) parFournisseur.set(b, [...(parFournisseur.get(b) || []), p])
  }
  for (const [nom, liste] of parFournisseur) {
    if (liste.length < 2) continue
    const annuel = arrondi(liste.reduce((s, p) => s + coutMensuelActuel(p, auj), 0) * 12)
    sortie.push({
      id: `groupe-${nom}`, type: 'groupe', ton: 'conseil', gainAnnuel: null,
      titre: `${liste.length} contrats chez ${nom}`,
      resume: `${Math.round(annuel)} €/an chez le même fournisseur`,
      details: liste.map((p) => `${nomPoste(p)} : ${Math.round(coutMensuelActuel(p, auj) * 12)} €/an`),
      actions: ['Demander une remise multi-contrats (ou une offre groupée).', 'À l’inverse, vérifier que chaque contrat reste compétitif pris seul.'],
    })
  }

  // 7. Crédits / engagements qui se terminent : du budget libéré à affecter
  for (const p of enCours) {
    if (p.mode === 'variable' || !p.fin || p.fin <= auj || moisEntre(auj, p.fin) > 24) continue
    const mensuel = coutMensuelActuel(p, auj)
    if (mensuel <= 0) continue
    sortie.push({
      id: `fin-${p.id}`, type: 'liberation', ton: 'bonne', poste: p, gainAnnuel: null,
      titre: `${nomPoste(p)} se termine bientôt`,
      resume: `${Math.round(mensuel)} €/mois libérés après le ${p.fin.split('-').reverse().join('/')}`,
      details: [`Dernier paiement le ${p.fin.split('-').reverse().join('/')} : ensuite, ${Math.round(mensuel * 12)} € par an redeviennent disponibles.`],
      actions: ['Décider dès maintenant où ira ce montant (épargne, projet), avant qu’il ne se dilue dans le quotidien.', 'Programmer un ordre permanent vers l’épargne à la même date.'],
    })
  }

  // 8. Budget qui dépend des primes
  const annee = anneeDe(auj)
  const b = bilanAnnee(postes, revenus, annee, auj)
  if (b.primes > 0 && b.reguliers > 0 && b.totalDep > b.reguliers) {
    sortie.push({
      id: 'primes', type: 'primes', ton: 'alerte', gainAnnuel: null,
      titre: 'Les factures dépassent les revenus réguliers',
      resume: `Il faut ${Math.round(b.totalDep - b.reguliers)} € de primes pour boucler ${annee}`,
      details: [`Revenus réguliers ${Math.round(b.reguliers)} € · factures ${Math.round(b.totalDep)} € · primes ${Math.round(b.primes)} €.`, 'Une prime peut disparaître : idéalement, les factures tiennent dans les revenus réguliers.'],
      actions: ['Traiter en priorité les pistes « hausse » et « dérive » ci-dessus.', 'Garder les primes pour l’épargne et les projets.'],
    })
  }

  const ordreTon = { alerte: 0, conseil: 1, bonne: 2 }
  return sortie.sort((a, b2) => (b2.gainAnnuel ?? -1) - (a.gainAnnuel ?? -1) || ordreTon[a.ton] - ordreTon[b2.ton])
}

// ---------- Répartition des factures de l'année, en % des revenus, avec repères ----------
export function repartition(bilan) {
  const base = bilan.totalRev || 0
  return CATEGORIES.map((c) => {
    const valeur = total(bilan.dep.filter((d) => d.categorie === c.id))
    const part = base ? (valeur / base) * 100 : null
    const repere = REPERES_CATEGORIE[c.id] ?? null
    return { ...c, valeur, part, repere, depasse: repere !== null && part !== null && part > repere, essentielle: ESSENTIELLES.includes(c.id) }
  }).filter((c) => c.valeur > 0).sort((a, b) => b.valeur - a.valeur)
}

// ---------- Revenus : qui gagne, primes, effet ciseau ----------
export function analyseRevenus(postes, revenus, auj = aujourdhui()) {
  const annee = anneeDe(auj)
  const rev = toutesRecettes(revenus, annee, auj)
  const totalRev = total(rev)
  const parPersonne = PERSONNES.map((p) => {
    const v = total(rev.filter((d) => d.personne === p.id))
    return { ...p, valeur: v, part: totalRev ? (v / totalRev) * 100 : 0 }
  }).filter((p) => p.valeur > 0)
  // Effet ciseau : évolution des 12 derniers mois réellement perçus/payés vs les 12 précédents
  const ilYa = ajouterMois(auj, -12)
  const ilYa2 = ajouterMois(auj, -24)
  const dans = (l, a, b) => total(l.filter((d) => d.date > a && d.date <= b))
  const percu = recettesPercues(revenus, auj)
  const paye = toutesDepenses(postes, auj)
  const revRecent = dans(percu, ilYa, auj)
  const revAvant = dans(percu, ilYa2, ilYa)
  const depRecent = dans(paye, ilYa, auj)
  const depAvant = dans(paye, ilYa2, ilYa)
  const comparable = revAvant > 0 && depAvant > 0
  return {
    parPersonne,
    totalRev,
    evolutionRevenus: comparable ? pct(revRecent, revAvant) : null,
    evolutionDepenses: comparable ? pct(depRecent, depAvant) : null,
    revRecent, revAvant, depRecent, depAvant,
  }
}

// ---------- Prospective : les années à venir, avec hypothèses (non enregistrées) ----------
// inflation : % par an appliqué aux factures au-delà de l'année en cours
// indexation : true = les revenus réguliers suivent l'inflation (indexation automatique des salaires)
export function prospective(postes, revenus, auj = aujourdhui(), { inflation = REPERE_INFLATION, indexation = true, annees = 5 } = {}) {
  const a0 = anneeDe(auj)
  const idsPrimes = new Set(revenus.filter(estPonctuel).map((r) => r.id))
  let cumul = 0
  return Array.from({ length: annees + 1 }, (_, k) => {
    const annee = a0 + k
    const facteur = Math.pow(1 + inflation / 100, k)
    const rev = toutesRecettes(revenus, annee, auj)
    const dep = toutesDepensesPrevues(postes, annee, auj)
    const primes = total(rev.filter((d) => idsPrimes.has(d.revenu)))
    const reguliers = total(rev) - primes
    const totalDep = arrondi(total(dep) * facteur)
    const totalRev = arrondi((indexation ? reguliers * facteur : reguliers) + primes)
    // fins d'engagements cette année-là (budget libéré)
    const fins = postes.filter((p) => p.fin && anneeDe(p.fin) === annee && p.fin > auj && p.mode !== 'variable')
      .map((p) => ({ nom: p.nom, mensuel: coutMensuelActuel(p, auj), fin: p.fin }))
      .filter((f) => f.mensuel > 0)
    cumul += totalRev - totalDep
    return { annee, totalRev, totalDep, solde: arrondi(totalRev - totalDep), cumul: arrondi(cumul), fins }
  })
}

// ---------- Score de santé financière (0–100) ----------
export function scoreSante({ bilan, inflation, lourds, revenusA }) {
  const parts = []
  const add = (id, nom, points, max, explication) => parts.push({ id, nom, points: Math.round(borner(points, 0, max)), max, explication })

  const tc = bilan.tauxCharges
  add('charges', 'Poids des factures', tc === null ? 0 : 40 * (1 - (tc - 40) / 40), 40,
    tc === null ? 'Aucun revenu encodé cette année.' : `Les factures prennent ${Math.round(tc)} % des revenus (idéal ≤ ${SEUILS_CHARGES.sain} %, tendu au-delà de ${SEUILS_CHARGES.tendu} %).`)
  add('solde', 'Année à l’équilibre', bilan.totalRev ? (bilan.solde >= 0 ? 20 : 20 * (1 + bilan.solde / Math.max(1, bilan.totalDep) * 5)) : 0, 20,
    bilan.solde >= 0 ? 'Les revenus couvrent les factures de l’année.' : 'Les factures de l’année dépassent les revenus.')
  const inf = inflation.pct
  add('inflation', 'Coût de la vie maîtrisé', inf === null ? 10 : 15 * (1 - (inf - REPERE_INFLATION) / 8), 15,
    inf === null ? 'Pas encore assez d’historique (12 mois) pour mesurer.' : `Vos factures ont évolué de ${inf.toLocaleString('fr-BE', { maximumFractionDigits: 1 })} % en un an (repère ${REPERE_INFLATION} %).`)
  add('primes', 'Indépendance aux primes', 10 * (1 - (bilan.partPrimes - 10) / 20), 10,
    `Les primes et divers font ${Math.round(bilan.partPrimes)} % des revenus de l’année.`)
  const maxPart = Math.max(0, ...revenusA.parPersonne.filter((p) => p.id !== 'couple').map((p) => p.part))
  add('diversite', 'Deux sources de revenus', revenusA.parPersonne.length ? 5 * (1 - (maxPart - 70) / 30) : 0, 5,
    revenusA.parPersonne.length ? `La plus grosse source pèse ${Math.round(maxPart)} % des revenus.` : 'Aucun revenu encodé.')
  add('mois', 'Mois sans à-coups', 10 - lourds.length * 2.5, 10,
    lourds.length ? `${lourds.length} mois à venir dépassent nettement le montant lissé.` : 'Aucun mois à venir ne dépasse nettement le montant lissé.')

  const score = parts.reduce((s, p) => s + p.points, 0)
  const verdict = score >= 80 ? 'Très solide' : score >= 65 ? 'Solide' : score >= 50 ? 'Correct, à surveiller' : score >= 35 ? 'Fragile' : 'Sous tension'
  return { score, verdict, parts }
}

// ---------- Tout en un : ce que la page affiche ----------
export function analyseComplete(postes, revenus, auj = aujourdhui(), hypotheses) {
  const annee = anneeDe(auj)
  const bilan = bilanAnnee(postes, revenus, annee, auj)
  const serie = serieMensuelle(postes, revenus, auj)
  const lourds = moisLourds(serie, bilan.depMensuel)
  const inflation = inflationPerso(postes, auj)
  const revenusA = analyseRevenus(postes, revenus, auj)
  const pistes = opportunites(postes, revenus, auj)
  const sante = scoreSante({ bilan, inflation, lourds, revenusA })
  return {
    annee, bilan, serie, lourds, inflation, revenus: revenusA, pistes, sante,
    repartition: repartition(bilan),
    prospective: prospective(postes, revenus, auj, hypotheses),
    gainPotentiel: arrondi(pistes.reduce((s, p) => s + (p.gainAnnuel || 0), 0)),
    // Coussin de sécurité conseillé : 3 à 6 mois de factures
    coussin: { min: arrondi(bilan.depMensuel * 3), max: arrondi(bilan.depMensuel * 6) },
    nomCategorie: (id) => categorie(id).nom,
  }
}
