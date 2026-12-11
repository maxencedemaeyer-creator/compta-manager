// =============================================================
//  Banc d'essai OCR : transforme une page « parfaite » en photo d'élève
//  (perspective, feuille de travers, page courbée d'un livre, page voisine,
//  ombre de la main ou du téléphone, lumière faible et jaune, flou, bruit, JPEG).
//  Tourne dans le navigateur (canvas), appelé par generer.mjs.
// =============================================================

// Homographie qui envoie les 4 points src sur les 4 points dst
function homographie(src, dst) {
  const A = []
  const b = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i]
    const [u, v] = dst[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    b.push(u)
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    b.push(v)
  }
  // élimination de Gauss
  const n = 8
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    ;[b[c], b[p]] = [b[p], b[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = A[r][c] / A[c][c]
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]
      b[r] -= f * b[c]
    }
  }
  const h = b.map((v, i) => v / A[i][i])
  return [...h, 1]
}

function alea(graine) {
  let s = graine >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

async function charger(url) {
  const img = await createImageBitmap(await (await fetch(url)).blob())
  const c = new OffscreenCanvas(img.width, img.height)
  const x = c.getContext('2d')
  x.drawImage(img, 0, 0)
  return { l: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data }
}

/**
 * p : { L, H (sortie), coins: [[x,y]×4] (hg, hd, bd, bg) en fraction de la sortie,
 *       courbure (px), lumiere (0..1), degrade: {x, y, force}, ombre: {x, y, r, force},
 *       reflet: {x, y, r, force}, teinte: [r,g,b] (multiplicateurs), bruit, flou, qualite, fond: [r,g,b], graine }
 */
export async function simulerPhoto(urlPage, p, urlVoisine) {
  const page = await charger(urlPage)
  const voisine = urlVoisine ? await charger(urlVoisine) : null
  const { L, H } = p
  const rnd = alea(p.graine || 7)
  const dst = p.coins.map(([x, y]) => [x * L, y * H])
  const Hinv = homographie(dst, [
    [0, 0],
    [page.l, 0],
    [page.l, page.h],
    [0, page.h],
  ])
  const sortie = new ImageData(L, H)
  const o = sortie.data
  const echantillon = (img, x, y, k) => {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = x - x0
    const fy = y - y0
    const i = (y0 * img.l + x0) * 4 + k
    const w = img.l * 4
    return (img.d[i] * (1 - fx) + img.d[i + 4] * fx) * (1 - fy) + (img.d[i + w] * (1 - fx) + img.d[i + w + 4] * fx) * fy
  }
  const fond = p.fond || [120, 96, 70]
  const ecart = 30 // espace (en px de page) entre les deux pages d'un livre
  for (let v = 0; v < H; v++) {
    for (let u = 0; u < L; u++) {
      const z = Hinv[6] * u + Hinv[7] * v + 1
      let x = (Hinv[0] * u + Hinv[1] * v + Hinv[2]) / z
      let y = (Hinv[3] * u + Hinv[4] * v + Hinv[5]) / z
      // page courbée (livre ouvert) : les lignes se bombent, plus près du pli
      if (p.courbure) y += p.courbure * Math.pow(1 - Math.min(1, Math.max(0, x / page.l)), 2) * Math.sin((Math.PI * y) / page.h)
      const j = (v * L + u) * 4
      let rgb
      if (x >= 0 && y >= 0 && x < page.l - 1 && y < page.h - 1) {
        rgb = [echantillon(page, x, y, 0), echantillon(page, x, y, 1), echantillon(page, x, y, 2)]
        // ombre du pli
        if (p.courbure) {
          const pli = Math.max(0, 1 - x / 160)
          rgb = rgb.map((c) => c * (1 - 0.45 * pli * pli))
        }
      } else if (voisine && x < 0 && x > -ecart) {
        rgb = [40, 35, 30]
      } else if (voisine && x <= -ecart && y >= 0 && y < voisine.h - 1) {
        const xv = voisine.l + x + ecart
        rgb = xv >= 0 && xv < voisine.l - 1 ? [echantillon(voisine, xv, y, 0), echantillon(voisine, xv, y, 1), echantillon(voisine, xv, y, 2)] : fond
      } else {
        const n = (rnd() - 0.5) * 18
        rgb = fond.map((c) => c + n)
      }
      // éclairage : niveau général, dégradé, ombre (main, téléphone)
      let l = p.lumiere ?? 1
      if (p.degrade) l *= 1 - p.degrade.force * Math.max(0, Math.min(1, (u / L) * p.degrade.x + (v / H) * p.degrade.y))
      if (p.ombre) {
        const d = Math.hypot(u / L - p.ombre.x, v / H - p.ombre.y) / p.ombre.r
        if (d < 1.4) l *= 1 - p.ombre.force * Math.max(0, Math.min(1, 1.4 - d))
      }
      const t = p.teinte || [1, 1, 1]
      const bruit = p.bruit ? (rnd() + rnd() + rnd() - 1.5) * p.bruit : 0
      // reflet (lampe, fenêtre sur papier glacé) : la page tire vers le blanc, l'encre pâlit
      let r = 0
      if (p.reflet) {
        const d = Math.hypot(u / L - p.reflet.x, (v / H - p.reflet.y) * 1.6) / p.reflet.r
        if (d < 1) r = p.reflet.force * (1 - d * d)
      }
      o[j] = rgb[0] * l * t[0] * (1 - r) + 255 * r + bruit
      o[j + 1] = rgb[1] * l * t[1] * (1 - r) + 255 * r + bruit
      o[j + 2] = rgb[2] * l * t[2] * (1 - r) + 255 * r + bruit
      o[j + 3] = 255
    }
  }
  let c = new OffscreenCanvas(L, H)
  c.getContext('2d').putImageData(sortie, 0, 0)
  if (p.flou) {
    const c2 = new OffscreenCanvas(L, H)
    const x2 = c2.getContext('2d')
    x2.filter = `blur(${p.flou}px)`
    x2.drawImage(c, 0, 0)
    c = c2
  }
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: p.qualite ?? 0.85 })
  return new Promise((r) => {
    const f = new FileReader()
    f.onload = () => r(f.result)
    f.readAsDataURL(blob)
  })
}
