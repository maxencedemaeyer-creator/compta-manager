// =============================================================
//  Appli « Lis-moi » : fichiers du moteur de lecture des photos (PaddleOCR)
//  Les modèles PP-OCRv6 (open source, Apache-2.0, gratuits) viennent de npm
//  (@deepailab/ocr-detector et @deepailab/ocr-recognizer : copies exactes
//  de ceux de RapidOCR). Ils sont emballés au format attendu par
//  @paddleocr/paddleocr-js (un .tar avec inference.onnx + inference.yml),
//  puis servis par le site lui-même sous /lecture/ocr/ (aucun appel ailleurs).
//  Appelé par vite.config.js (développement et construction).
// =============================================================
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const RACINE = fileURLToPath(new URL('../../', import.meta.url))
const dossier = (paquet) => join(RACINE, 'node_modules', paquet)

// « v1 » : à changer si les modèles changent (les tablettes les gardent en mémoire)
export const DOSSIER_OCR = 'lecture/ocr/v1'
export const NOM_DET = 'PP-OCRv6_small_det'
export const NOM_REC = 'PP-OCRv6_small_rec'

// ---------- Petit écrivain de .tar (format ustar, sans compression) ----------
function entete(nom, taille) {
  const h = Buffer.alloc(512)
  const ecrire = (texte, pos, long) => h.write(texte, pos, long, 'ascii')
  const octal = (n, long) => n.toString(8).padStart(long - 1, '0') + '\0'
  ecrire(nom, 0, 100)
  ecrire(octal(0o644, 8), 100, 8)
  ecrire(octal(0, 8), 108, 8)
  ecrire(octal(0, 8), 116, 8)
  ecrire(octal(taille, 12), 124, 12)
  ecrire(octal(0, 12), 136, 12)
  ecrire('        ', 148, 8) // somme de contrôle : des espaces pendant le calcul
  ecrire('0', 156, 1)
  ecrire('ustar\0', 257, 6)
  ecrire('00', 263, 2)
  let somme = 0
  for (const o of h) somme += o
  ecrire(somme.toString(8).padStart(6, '0') + '\0 ', 148, 8)
  return h
}

export function creerTar(fichiers) {
  const morceaux = []
  for (const [nom, contenu] of fichiers) {
    morceaux.push(entete(nom, contenu.length), contenu)
    const reste = contenu.length % 512
    if (reste) morceaux.push(Buffer.alloc(512 - reste))
  }
  morceaux.push(Buffer.alloc(1024))
  return Buffer.concat(morceaux)
}

// ---------- Liste des caractères, rangée dans le modèle de RapidOCR ----------
// (métadonnée ONNX « character » : un caractère par ligne)
function lireVarint(buf, pos) {
  let valeur = 0
  let decalage = 0
  for (;;) {
    const o = buf[pos++]
    valeur += (o & 0x7f) * 2 ** decalage
    if (!(o & 0x80)) return [valeur, pos]
    decalage += 7
  }
}
export function caracteresDuModele(onnx) {
  const cle = Buffer.concat([Buffer.from([0x0a, 9]), Buffer.from('character')])
  const i = onnx.lastIndexOf(cle)
  if (i < 0 || onnx[i + cle.length] !== 0x12) throw new Error('Liste des caractères introuvable dans le modèle.')
  const [long, debut] = lireVarint(onnx, i + cle.length + 1)
  return onnx.subarray(debut, debut + long).toString('utf8').split('\n')
}

// ---------- Les fichiers à servir ----------
export function fichiersOcr() {
  const det = readFileSync(join(dossier('@deepailab/ocr-detector'), 'PP-OCRv6_det_small.onnx'))
  const rec = readFileSync(join(dossier('@deepailab/ocr-recognizer'), 'PP-OCRv6_rec_small.onnx'))
  const ymlDet = {
    model_name: NOM_DET,
    PreProcess: {
      transform_ops: [
        { DecodeImage: { channel_first: false, img_mode: 'BGR' } },
        { DetResizeForTest: { resize_long: 960 } },
        { NormalizeImage: { mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225], scale: '1./255.', order: 'hwc' } },
        { ToCHWImage: null },
        { KeepKeys: { keep_keys: ['image', 'shape'] } },
      ],
    },
    PostProcess: { name: 'DBPostProcess', thresh: 0.3, box_thresh: 0.6, max_candidates: 1000, unclip_ratio: 1.5 },
  }
  const ymlRec = {
    model_name: NOM_REC,
    PreProcess: {
      transform_ops: [
        { DecodeImage: { channel_first: false, img_mode: 'BGR' } },
        { RecResizeImg: { image_shape: [3, 48, 320] } },
        { KeepKeys: { keep_keys: ['image'] } },
      ],
    },
    PostProcess: { name: 'CTCLabelDecode', character_dict: caracteresDuModele(rec) },
  }
  // Le YAML accepte le JSON tel quel
  const tar = (onnx, yml) => creerTar([['inference.onnx', onnx], ['inference.yml', Buffer.from(JSON.stringify(yml))]])
  // Moteur de calcul (ONNX Runtime) : la version utilisée à l'intérieur de @paddleocr/paddleocr-js
  const ort = dossier('ort-paddle')
  return {
    [`${DOSSIER_OCR}/det.tar`]: () => tar(det, ymlDet),
    [`${DOSSIER_OCR}/rec.tar`]: () => tar(rec, ymlRec),
    [`${DOSSIER_OCR}/ort/ort-wasm-simd-threaded.jsep.mjs`]: () => readFileSync(join(ort, 'dist/ort-wasm-simd-threaded.jsep.mjs')),
    [`${DOSSIER_OCR}/ort/ort-wasm-simd-threaded.jsep.wasm`]: () => readFileSync(join(ort, 'dist/ort-wasm-simd-threaded.jsep.wasm')),
  }
}
