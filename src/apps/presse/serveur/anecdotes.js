// =============================================================
//  « Le saviez-vous ? » : les anecdotes du jour de l'accueil de
//  Wikipédia, vérifiées et sourcées par ses contributeurs.
//  Page en texte wiki, une anecdote par ligne « * … ».
// =============================================================
const ADRESSE = 'https://fr.wikipedia.org/wiki/'

export function lireAnecdotes(texte, source, maintenant = new Date()) {
  return texte
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .filter((l) => l.startsWith('*'))
    .map((ligne) => {
      const brut = ligne.replace(/^\*+\s*/, '').replace(/\[\[(?:Fichier|File|Image):(?:[^[\]]|\[\[[^\]]*\]\])*\]\]/gi, '').replace(/''\((?:photo|portrait|illustration)[^)]*\)''/gi, '')
      // L'article principal est en gras
      const gras = brut.match(/'''[^[]*\[\[([^\]|]+)/) || brut.match(/\[\[([^\]|]+)/)
      const titre = brut
        .replace(/\{\{\s*(?:s|sp|siècle)-?\s*\|\s*([IVX]+)[^}]*\}\}/gi, '$1e siècle')
        .replace(/\{\{[^{}|]*\|([^{}|]*)[^{}]*\}\}/g, '$1')
        .replace(/\{\{[^{}]*\}\}/g, '')
        .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
        .replace(/'{2,}|<[^>]+>/g, '')
        .replace(/&nbsp;|\s+/g, ' ')
        .trim()
      return gras && titre ? { titre: titre.slice(0, 400), resume: '', lien: ADRESSE + encodeURIComponent(gras[1].trim().replace(/ /g, '_')), media: source.nom, rubrique: source.rubrique, paru: maintenant.toISOString(), image: '' } : null
    })
    .filter(Boolean)
}
