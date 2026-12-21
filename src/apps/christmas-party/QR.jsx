import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// QR code en SVG (net à toutes les tailles)
export default function QR({ texte, taille = 240, couleur = '#0f172a', classe = '' }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let vivant = true
    QRCode.toString(texte || ' ', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: couleur, light: '#00000000' } })
      .then((s) => vivant && setSvg(s))
      .catch(() => {})
    return () => { vivant = false }
  }, [texte, couleur])
  return <div className={classe} style={{ width: taille, height: taille }} dangerouslySetInnerHTML={{ __html: svg }} />
}
