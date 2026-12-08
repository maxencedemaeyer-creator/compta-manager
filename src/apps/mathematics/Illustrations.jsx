// =============================================================
//  Les petits dessins de Mathématics (SVG, sans image) :
//  emblèmes des catégories (96×96) et illustrations des sous-applis (240×150).
// =============================================================
const T = { fontFamily: "'Chewy', system-ui, sans-serif" }

// ---------- emblèmes des catégories ----------
export function EmblemeNombres() {
  const bloc = (x, y, rot, c, d, t) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x="-19" y="-19" width="38" height="38" rx="9" fill={d} transform="translate(0 4)" />
      <rect x="-19" y="-19" width="38" height="38" rx="9" fill={c} stroke="#fff" strokeWidth="3" />
      <text y="9" textAnchor="middle" fontSize="28" fill="#fff" style={T}>{t}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      {bloc(26, 58, -10, '#3b82f6', '#1e3a8a', '1')}
      {bloc(50, 36, 6, '#06b6d4', '#155e75', '2')}
      {bloc(72, 62, -4, '#6366f1', '#312e81', '3')}
    </svg>
  )
}
export function EmblemeGeometrie() {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <polygon points="30,14 56,58 4,58" fill="#4c1d95" transform="translate(0 4)" />
      <polygon points="30,14 56,58 4,58" fill="#a78bfa" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="66" cy="38" r="22" fill="#9d174d" transform="translate(0 4)" />
      <circle cx="66" cy="38" r="22" fill="#f472b6" stroke="#fff" strokeWidth="3" />
      <rect x="40" y="56" width="34" height="34" rx="6" fill="#92400e" transform="translate(0 4)" />
      <rect x="40" y="56" width="34" height="34" rx="6" fill="#fbbf24" stroke="#fff" strokeWidth="3" />
    </svg>
  )
}
export function EmblemeGrandeurs() {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <g transform="rotate(-28 48 48)">
        <rect x="6" y="34" width="84" height="28" rx="7" fill="#92400e" transform="translate(0 4)" />
        <rect x="6" y="34" width="84" height="28" rx="7" fill="#fbbf24" stroke="#fff" strokeWidth="3" />
        {Array.from({ length: 11 }, (_, i) => (
          <line key={i} x1={14 + i * 7.2} x2={14 + i * 7.2} y1="34" y2={i % 5 === 0 ? 50 : 44} stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
        ))}
      </g>
      <circle cx="74" cy="20" r="12" fill="#b91c1c" transform="translate(0 3)" />
      <circle cx="74" cy="20" r="12" fill="#f87171" stroke="#fff" strokeWidth="3" />
      <text x="74" y="26" textAnchor="middle" fontSize="16" fill="#fff" style={T}>kg</text>
    </svg>
  )
}
export function EmblemeAutres() {
  const etoile = 'M48 8 L58 36 L88 38 L64 56 L72 86 L48 69 L24 86 L32 56 L8 38 L38 36 Z'
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <path d={etoile} fill="#065f46" transform="translate(0 4)" />
      <path d={etoile} fill="#34d399" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="80" cy="14" r="5" fill="#a3e635" stroke="#fff" strokeWidth="2" />
      <circle cx="14" cy="78" r="4" fill="#fbbf24" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}
export const EMBLEMES = { nombres: EmblemeNombres, geometrie: EmblemeGeometrie, grandeurs: EmblemeGrandeurs, autres: EmblemeAutres }

// ---------- illustrations des sous-applis (240 × 150) ----------
function Abaques() {
  const lignes = [
    { y: 34, c: '#f472b6', n: 7 },
    { y: 62, c: '#38bdf8', n: 5 },
    { y: 90, c: '#fbbf24', n: 8 },
    { y: 118, c: '#34d399', n: 4 },
  ]
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <rect x="26" y="12" width="188" height="130" rx="16" fill="#92400e" transform="translate(0 5)" />
      <rect x="26" y="12" width="188" height="130" rx="16" fill="#fef3c7" stroke="#b45309" strokeWidth="6" />
      {lignes.map((l, r) => (
        <g key={l.y}>
          <line x1="40" x2="200" y1={l.y} y2={l.y} stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
          {Array.from({ length: l.n }, (_, i) => (
            <g key={i}>
              <circle cx={50 + i * 17} cy={l.y + 2} r="10" fill="rgba(0,0,0,.18)" />
              <circle cx={50 + i * 17} cy={l.y} r="10" fill={l.c} stroke="#fff" strokeWidth="2.5" />
              <circle cx={47 + i * 17} cy={l.y - 3} r="3" fill="#fff" opacity=".7" />
            </g>
          ))}
          {r === 0 && <line x1="152" x2="152" y1="20" y2="134" stroke="#ef4444" strokeWidth="3" strokeDasharray="5 5" />}
        </g>
      ))}
    </svg>
  )
}

function SolidesFigures() {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <rect x="14" y="14" width="212" height="126" rx="22" fill="#312e81" transform="translate(0 6)" />
      <rect x="14" y="14" width="212" height="126" rx="22" fill="#eef2ff" stroke="#4338ca" strokeWidth="5" />
      <rect x="26" y="32" width="92" height="96" rx="16" fill="#ffedd5" stroke="#ea580c" strokeWidth="4" />
      <rect x="124" y="32" width="90" height="96" rx="16" fill="#e0f2fe" stroke="#0284c7" strokeWidth="4" />
      {/* un cube */}
      <g strokeLinejoin="round" strokeWidth="2.6" stroke="#9a3412">
        <polygon points="46,70 78,70 90,58 58,58" fill="#fed7aa" />
        <polygon points="46,70 78,70 78,102 46,102" fill="#fb923c" />
        <polygon points="78,70 90,58 90,90 78,102" fill="#c2410c" />
      </g>
      {/* un triangle et un disque */}
      <polygon points="152,100 182,100 167,62" fill="#fbbf24" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="194" cy="96" r="13" fill="#38bdf8" stroke="#075985" strokeWidth="3" />
      <rect x="136" y="48" width="22" height="22" rx="3" fill="#a78bfa" stroke="#5b21b6" strokeWidth="3" />
      <g>
        <rect x="46" y="14" width="52" height="22" rx="11" fill="#ea580c" stroke="#fff" strokeWidth="2.5" />
        <text x="72" y="31" textAnchor="middle" fontSize="15" fill="#fff" style={T}>3D</text>
        <rect x="142" y="14" width="52" height="22" rx="11" fill="#0284c7" stroke="#fff" strokeWidth="2.5" />
        <text x="168" y="31" textAnchor="middle" fontSize="15" fill="#fff" style={T}>2D</text>
      </g>
    </svg>
  )
}

export const ILLUSTRATIONS = { abaques: Abaques, solidesFigures: SolidesFigures }
