// =============================================================
//  Appli « Lis-moi » : reconnaissance du texte d'une photo
//  Moteur principal (déc. 2026) : PaddleOCR PP-OCRv6 (ocrPaddle.js), gratuit,
//  open source, sur la tablette elle-même (rien n'est envoyé ailleurs), puis
//  analyse de la page (analysePage.js) : colonnes, ordre de lecture, parasites
//  retirés (n° de page, en-têtes…), lignes gardées comme sur la feuille.
//  Banc d'essai (photos simulées) : 0,5 % d'erreurs de lettres contre 26 % avec
//  l'ancien moteur (voir scripts/lecture/banc-ocr/).
//  Secours : Tesseract (l'ancien moteur) si PaddleOCR ne peut pas démarrer
//  (très vieille tablette, mémoire insuffisante…).
// =============================================================
import { nettoyerTexte } from './lecture.js'
import { texteDepuisOcr } from './miseEnPage.js'
import { analyserPage } from './analysePage.js'
import { ajouterBlancs, grisDepuisRGBA } from './blancs.js'
import { chargerPaddle, lirePaddle, paddleDejaGarde } from './ocrPaddle.js'
import { chargerDictionnaireSons } from './phonemes.js'

// Photo → image redressée (sens du téléphone) et réduite (plus rapide, aussi précis)
async function preparerImage(file, coteMax = 2200) {
  let img
  if (typeof createImageBitmap === 'function') {
    try {
      img = await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      img = null
    }
  }
  if (!img) {
    img = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('Impossible de lire la photo.'))
      i.src = url
    })
  }
  const echelle = Math.min(1, coteMax / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * echelle)
  canvas.height = Math.round(img.height * echelle)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

function tournerCanvas(source, sens) {
  const c = document.createElement('canvas')
  const demi = sens === 2
  c.width = demi ? source.width : source.height
  c.height = demi ? source.height : source.width
  const ctx = c.getContext('2d')
  ctx.translate(c.width / 2, c.height / 2)
  ctx.rotate((sens * Math.PI) / 2)
  ctx.drawImage(source, -source.width / 2, -source.height / 2)
  return c
}

// Reconnaît le texte d'une photo. onProgression(0 → 1, étape).
// Renvoie { texte, confiance, douteux: [mots], rotation, page (géométrie pour « Comme la feuille »), moteur }
// rotation : 0, 1, -1 ou 2 quarts de tour appliqués à la photo pour la lire.
export async function reconnaitreTexte(file, onProgression = () => {}) {
  return reconnaitreImage(await preparerImage(file), onProgression)
}

// Même chose à partir d'une image déjà dessinée (ex. page d'un PDF scanné)
export async function reconnaitreImage(canvas, onProgression = () => {}) {
  try {
    return await reconnaitrePaddle(canvas, onProgression)
  } catch (e) {
    console.warn('PaddleOCR indisponible, ancien moteur (Tesseract) :', e)
    return reconnaitreTesseract(canvas, onProgression)
  }
}

// ---------- PaddleOCR ----------
const lettresDe = (ocr) => ocr.lignes.reduce((t, l) => t + (l.texte.match(/\p{L}/gu) || []).length, 0)
const scoreDe = (ocr) => {
  const n = lettresDe(ocr)
  if (!n) return 0
  return ocr.lignes.reduce((t, l) => t + l.score * (l.texte.match(/\p{L}/gu) || []).length, 0) / n
}
// lignes verticales (photo couchée) : la plupart des cadres sont plus hauts que larges
const couchee = (ocr) => {
  // texte vertical lu lettre par lettre : beaucoup de petits cadres de 1 à 3 lettres
  const lettres = ocr.lignes.map((l) => (l.texte.match(/\p{L}/gu) || []).length).sort((a, b) => a - b)
  if (lettres.length >= 12 && lettres[lettres.length >> 1] <= 3) return true
  const longues = ocr.lignes.filter((l) => l.texte.length >= 4)
  if (longues.length < 2) return false
  // (cadre englobant : le moteur range les coins dans le sens où il a lu, pas toujours pareil)
  const verticales = longues.filter((l) => {
    const xs = l.poly.map((p) => p[0])
    const ys = l.poly.map((p) => p[1])
    return Math.max(...ys) - Math.min(...ys) > (Math.max(...xs) - Math.min(...xs)) * 1.5
  })
  return verticales.length > longues.length * 0.5
}

async function reconnaitrePaddle(canvas, onProgression) {
  // dictionnaire français (déjà utilisé par les « sons en couleur ») : mots coupés en fin de ligne, mots douteux
  const dico = chargerDictionnaireSons().catch(() => null)
  const premiere = !(await paddleDejaGarde())
  let attente = null
  const etapeChargement = premiere ? 'Première fois : je télécharge le lecteur de texte (~55 Mo, une seule fois)' : 'Je prépare le lecteur de texte'
  const onChargement = (p) => onProgression(p * (premiere ? 0.6 : 0.1), etapeChargement)
  onProgression(0, etapeChargement)

  // Progression pendant la lecture elle-même (le moteur ne la donne pas) : avance douce
  const debutLecture = premiere ? 0.6 : 0.1
  const avancer = (de, a, etape, dureeMs = 9000) => {
    clearInterval(attente)
    const t0 = Date.now()
    onProgression(de, etape)
    attente = setInterval(() => {
      const f = 1 - Math.exp(-(Date.now() - t0) / dureeMs)
      onProgression(de + (a - de) * f, etape)
    }, 250)
  }
  try {
    await chargerPaddle(onChargement)
    avancer(debutLecture, 0.9, 'Je lis le texte')
    let ocr = await lirePaddle(canvas)
    let rotation = 0
    let lue = canvas // l'image dans le sens où elle a été lue (pour les lignes à compléter)
    if (couchee(ocr)) {
      avancer(debutLecture, 0.92, 'La photo est couchée : je la tourne')
      const essais = []
      for (const sens of [1, -1]) {
        const c = tournerCanvas(canvas, sens)
        essais.push({ sens, c, ocr: await lirePaddle(c) })
      }
      const meilleur = essais.sort((a, b) => scoreDe(b.ocr) * lettresDe(b.ocr) - scoreDe(a.ocr) * lettresDe(a.ocr))[0]
      ocr = meilleur.ocr
      rotation = meilleur.sens
      lue = meilleur.c
    } else if (lettresDe(ocr) > 10 && scoreDe(ocr) < 0.72) {
      // peut-être à l'envers
      avancer(debutLecture, 0.92, 'Texte difficile : j’essaie la photo à l’envers')
      const c = tournerCanvas(canvas, 2)
      const envers = await lirePaddle(c)
      if (scoreDe(envers) > scoreDe(ocr) + 0.1) {
        ocr = envers
        rotation = 2
        lue = c
      }
    }
    avancer(0.94, 0.99, 'Je remets la page en forme', 800)
    // lignes à compléter « ____ », pointillés, cases à cocher : le moteur ne les lit pas,
    // on les cherche dans l'image elle-même (si ça rate, on garde la lecture telle quelle)
    try {
      const d = lue.getContext('2d').getImageData(0, 0, lue.width, lue.height).data
      ocr = ajouterBlancs({ gris: grisDepuisRGBA(d, lue.width, lue.height), largeur: lue.width, hauteur: lue.height }, ocr)
    } catch (e) {
      console.warn('Lignes à compléter non cherchées :', e)
    }
    const r = analyserPage(ocr, { dico: await dico })
    return { texte: r.texte, confiance: scoreDe(ocr) * 100, douteux: r.douteux, rotation, page: r.page, retires: r.retires, moteur: 'paddle' }
  } finally {
    clearInterval(attente)
    onProgression(1)
  }
}

// ---------- Ancien moteur : Tesseract (secours) ----------
let travailleur = null
let suivreProgression = () => {}

function obtenirTesseract() {
  if (!travailleur) {
    travailleur = import('tesseract.js').then(({ createWorker }) =>
      createWorker('fra', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') suivreProgression(m.progress)
        },
      })
    )
    travailleur.catch(() => {
      travailleur = null
    })
  }
  return travailleur
}

// Mots dont Tesseract n'est pas sûr (confiance < 55) : on les soulignera
// pour que l'élève ou l'enseignant les vérifie d'un coup d'œil.
const SEUIL_DOUTE = 55
const MOT = /[\p{L}\p{N}]+(?:['’\-‐][\p{L}\p{N}]+)*/gu
function motsDouteux(data) {
  const douteux = new Set()
  for (const bloc of data.blocks || [])
    for (const para of bloc.paragraphs || [])
      for (const ligne of para.lines || [])
        for (const mot of ligne.words || []) {
          if (mot.confidence >= SEUIL_DOUTE) continue
          for (const m of (mot.text || '').match(MOT) || []) if (/\p{L}/u.test(m) && m.length >= 2) douteux.add(m)
        }
  return [...douteux].slice(0, 60)
}

async function reconnaitreTesseract(canvas, onProgression = () => {}) {
  const worker = await obtenirTesseract()

  const essayer = async (image, part, total, etape) => {
    suivreProgression = (p) => onProgression(Math.min(0.99, (part + p) / total), etape)
    const { data } = await worker.recognize(image, { rotateAuto: true }, { text: true, blocks: true })
    // mise en page gardée (titres, listes, répliques) grâce aux positions des lignes
    let texte = ''
    try {
      texte = texteDepuisOcr(data)
    } catch (e) {
      console.warn('Mise en page non reconnue :', e)
    }
    if (!texte) texte = nettoyerTexte(data.text)
    return { texte, confiance: data.confidence || 0, douteux: motsDouteux(data) }
  }

  let meilleur = { ...(await essayer(canvas, 0, 1)), rotation: 0 }
  if (meilleur.confiance < 55 || meilleur.texte.length < 25) {
    for (const [i, sens] of [1, -1].entries()) {
      const essai = await essayer(tournerCanvas(canvas, sens), i, 2, 'Texte difficile : j’essaie en tournant l’image')
      if (essai.confiance > meilleur.confiance + 10 && essai.texte.length >= meilleur.texte.length * 0.6) {
        meilleur = { ...essai, rotation: sens }
      }
    }
  }
  suivreProgression = () => {}
  onProgression(1)
  return { ...meilleur, page: null, moteur: 'tesseract' }
}
