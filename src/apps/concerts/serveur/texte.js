const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', ccedil: 'ç', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—' }

export function decoder(texte) {
  return texte.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, code) => {
    if (code[0] !== '#') return ENTITES[code.toLowerCase()] ?? tout
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
  })
}

export const sansCdata = (t) => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')

// Texte lisible : balises retirées (y compris celles écrites en entités), espaces regroupés
export function nettoyer(brut) {
  const texte = decoder(sansCdata(brut || '')).replace(/<[^>]*>/g, ' ')
  return decoder(texte).replace(/\s+/g, ' ').trim()
}
