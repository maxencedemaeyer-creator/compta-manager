// =============================================================
//  Appli « Lis-moi » : reconnaissance du texte d'une photo
//  Moteur principal (déc. 2026) : PaddleOCR PP-OCRv6 (ocrPaddle.js), gratuit,
//  open source, sur la tablette elle-même (rien n'est envoyé ailleurs), puis
//  analyse de la page (analysePage.js) : colonnes, ordre de lecture, parasites
//  retirés (n° de page, en-têtes…), lignes gardées comme sur la feuille.
//  lecteurOcr.js suit la courbe des lignes et aplatit la page (livre ouvert, feuille pliée).
//  Banc d'essai sur photos simulées et vraies photos : voir scripts/lecture/banc-ocr/.
//  Secours : Tesseract (l'ancien moteur) si PaddleOCR ne peut pas démarrer
//  (très vieille tablette, mémoire insuffisante…).
// =============================================================
import { nettoyerTexte } from './lecture.js'
import { texteDepuisOcr } from './miseEnPage.js'
import { analyserPage } from './analysePage.js'
import { ajouterBlancs } from './blancs.js'
import { corrigerLecture } from './corrigerLecture.js'
import { chargerPaddle, lirePaddle, paddleDejaGarde } from './ocrPaddle.js'
import { chargerDictionnaireSons } from './phonemes.js'

// Photo → image redressée (sens du téléphone) et réduite (plus rapide, aussi précis)
async function preparerImage(file, coteMax = 2800) {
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

async function reconnaitrePaddle(canvas, onProgression) {
  // dictionnaire français (déjà utilisé par les « sons en couleur ») : mots coupés en fin de ligne, mots douteux
  const dico = chargerDictionnaireSons().catch(() => null)
  const premiere = !(await paddleDejaGarde())
  const etapeChargement = premiere ? 'Première fois : je télécharge le lecteur de texte (~35 Mo, une seule fois)' : 'Je prépare le lecteur de texte'
  const debut = premiere ? 0.6 : 0.1
  onProgression(0, etapeChargement)
  await chargerPaddle((p) => onProgression(p * debut, etapeChargement))
  onProgression(debut, 'Je lis le texte')
  // (sens de la photo, page courbée, taille des lettres : tout se passe dans lecteurOcr.js)
  let ocr = await lirePaddle(canvas, { onAvance: (p) => onProgression(debut + (0.96 - debut) * p, 'Je lis le texte') })
  onProgression(0.97, 'Je remets la page en forme')
  const mots = await dico
  // lettres peu sûres : le dictionnaire français départage (« foret » / « forêt »)
  ocr = corrigerLecture(ocr, mots)
  // lignes à compléter « ____ », pointillés, cases à cocher : le moteur ne les lit pas,
  // on les cherche dans l'image elle-même (si ça rate, on garde la lecture telle quelle)
  try {
    ocr = ajouterBlancs(ocr, ocr)
  } catch (e) {
    console.warn('Lignes à compléter non cherchées :', e)
  }
  const r = analyserPage(ocr, { dico: mots })
  onProgression(1)
  return { texte: r.texte, confiance: scoreDe(ocr) * 100, douteux: r.douteux, rotation: ocr.rotation, page: r.page, retires: r.retires, temps: ocr.temps, moteur: 'paddle' }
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
