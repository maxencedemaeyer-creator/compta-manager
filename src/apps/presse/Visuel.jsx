import { useState } from 'react'

// =============================================================
//  Visuel d'une info : la photo du média, sinon un dessin propre à
//  la rubrique (Google Actualités ne donne pas de photo).
// =============================================================
export const TEINTES = {
  belgique: { fond: '#e09f00', trait: '#fff0c2', texte: '#8a5a00' },
  monde: { fond: '#2563eb', trait: '#9cc2ff', texte: '#1d4ed8' },
  trail: { fond: '#0f7a4f', trait: '#7ee2b4', texte: '#0b6b44' },
  sport: { fond: '#e5383b', trait: '#ffc2b8', texte: '#c1272a' },
}
export const teinte = (rubrique) => TEINTES[rubrique] || TEINTES.monde

const MOTIFS = {
  // Courbes de niveau
  trail: [18, 32, 46, 60, 74, 88].map((r) => <path key={r} d={`M${70 - r} 62c0-${r * 0.7} ${r * 0.5}-${r * 0.9} ${r}-${r * 0.8}s${r * 1.1} ${r * 0.2} ${r} ${r * 0.8}-${r * 0.5} ${r * 0.7}-${r} ${r * 0.7}-${r}-${r * 0.1}-${r}-${r * 0.7}z`} />),
  // Couloirs de piste
  sport: [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-10 ${30 + i * 13}H62a${52 - i * 8} ${52 - i * 8} 0 0 0 ${52 - i * 8}-${52 - i * 8}V-20`} />),
  // Méridiens
  monde: [<circle key="c" cx="78" cy="56" r="50" />, ...[16, 34].map((r) => <ellipse key={r} cx="78" cy="56" rx={r} ry="50" />), ...[32, 56, 80].map((y) => <path key={y} d={`M${78 - Math.sqrt(2500 - (y - 56) ** 2)} ${y}H${78 + Math.sqrt(2500 - (y - 56) ** 2)}`} />)],
  // Atomium
  belgique: [
    <path key="l" d="M70 14 102 34 102 72 70 92 38 72 38 34zM70 14V92M38 34 102 72M102 34 38 72" />,
    ...[[70, 14], [102, 34], [102, 72], [70, 92], [38, 72], [38, 34], [70, 53]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill={TEINTES.belgique.fond} />),
  ],
}

export default function Visuel({ image, rubrique, className = '', prioritaire = false }) {
  const [enPanne, setEnPanne] = useState(null)
  const t = teinte(rubrique)
  return (
    <div className={`overflow-hidden ${className}`} style={{ background: t.fond }} aria-hidden="true">
      {image && enPanne !== image ? (
        <img src={image} alt="" loading={prioritaire ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setEnPanne(image)} className="h-full w-full object-cover" />
      ) : (
        <svg viewBox="0 0 120 106" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none" stroke={t.trait} strokeWidth="1">{MOTIFS[rubrique] || MOTIFS.monde}</svg>
      )}
    </div>
  )
}
