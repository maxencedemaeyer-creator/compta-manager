// ESSAI TEMPORAIRE : montre ce que Ticketmaster donne vraiment pour la Belgique (prix, complets, salles),
// avant de l'ajouter à l'onglet Concerts. Clé : variable Vercel TICKETMASTER_API_KEY, jamais renvoyée.
const ADRESSE = 'https://app.ticketmaster.com/discovery/v2/events.json'

const compter = (liste) => liste.reduce((n, x) => ({ ...n, [x || '?']: (n[x || '?'] || 0) + 1 }), {})

export async function essaiTicketmaster({ page = 0, artiste = '' } = {}, lire = fetch) {
  const cle = process.env.TICKETMASTER_API_KEY?.trim()
  if (!cle) return { etat: 'cle-manquante' }
  const params = new URLSearchParams({ apikey: cle, countryCode: 'BE', classificationName: 'music', size: '200', page: String(Number(page) || 0), sort: 'date,asc', locale: '*' })
  if (artiste) params.set('keyword', String(artiste).slice(0, 60))
  let rep
  try {
    rep = await lire(`${ADRESSE}?${params}`, { signal: AbortSignal.timeout(12000) })
  } catch {
    return { etat: 'injoignable' } // pas le message d'origine : il pourrait contenir l'adresse, donc la clé
  }
  if (!rep.ok) return { etat: 'refus', http: rep.status }
  const d = await rep.json()
  const concerts = (d._embedded?.events || []).map((e) => ({
    nom: e.name, jour: e.dates?.start?.localDate, statut: e.dates?.status?.code, salle: e._embedded?.venues?.[0]?.name, ville: e._embedded?.venues?.[0]?.city?.name,
    prix: e.priceRanges, vente: e.sales?.public?.startDateTime, preventes: e.sales?.presales?.length || 0, style: e.classifications?.[0]?.genre?.name, artistes: (e._embedded?.attractions || []).map((a) => a.name),
    champs: Object.keys(e),
  }))
  return { etat: 'ok', total: d.page?.totalElements, pages: d.page?.totalPages, avecPrix: concerts.filter((c) => c.prix?.length).length, statuts: compter(concerts.map((c) => c.statut)), salles: compter(concerts.map((c) => c.salle)), concerts }
}
