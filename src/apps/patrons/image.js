// Réduit une image (640 px max) pour la garder dans Firebase : l'aperçu reste
// visible même si le site d'origine supprime ou déplace sa photo.
const COTE = 640
const POIDS_MAX = 300000 // caractères (un document Firebase est limité à 1 Mo)

export function miniature(source) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onerror = () => reject(new Error('Impossible de lire cette photo.'))
    img.onload = () => {
      if (img.width < 2 || img.height < 2) return reject(new Error('Image vide.'))
      // Images très hautes (Pinterest) : on se règle sur la largeur
      const echelle = Math.min(1, COTE / img.width, (COTE * 2) / img.height)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * echelle))
      canvas.height = Math.max(1, Math.round(img.height * echelle))
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff' // logos et dessins sans fond
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      let resultat = ''
      for (const q of [0.8, 0.65, 0.5, 0.35]) {
        resultat = canvas.toDataURL('image/webp', q)
        if (!resultat.startsWith('data:image/webp')) resultat = canvas.toDataURL('image/jpeg', q)
        if (resultat.length <= POIDS_MAX) break
      }
      resolve(resultat)
    }
    img.src = source
  })
}
