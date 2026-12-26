// ESSAI TEMPORAIRE : le serveur du site peut-il lire les agendas publiés par la Ville de Bruxelles ?
const PAGES = ['ing-arena', 'la-madeleine', 'cirque-royal', 'king-baudouin-stadium']

export async function essaiVille(page, lire = fetch) {
  if (!PAGES.includes(page)) return { etat: 'page-inconnue' }
  try {
    const rep = await lire(`https://www.brussels.be/${page}`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RevueDePresse/1.0)' }, signal: AbortSignal.timeout(15000) })
    const html = await rep.text()
    return { etat: 'lu', http: rep.status, taille: html.length, html: (/<main[\s\S]*<\/main>/.exec(html)?.[0] || html).slice(0, 200000) }
  } catch (e) {
    return { etat: 'injoignable', cause: String(e.cause?.code || e.name) }
  }
}
