// =============================================================
//  Appli « Lis-moi » : un petit jardin qui pousse pendant la lecture de la photo
//  (pour patienter sans rien à lire). La plante EST la barre de progression :
//  graine → tige → feuilles → bouton → fleur qui s'ouvre à la fin.
//  Autour : un arrosoir qui arrose, une abeille qui vole, une coccinelle qui se
//  promène, le soleil qui tourne, des nuages qui passent.
//  Respecte « réduire les animations » de la tablette (tout reste, sans bouger).
// =============================================================

const CSS = `
@keyframes lmj-soleil { to { transform: rotate(360deg) } }
@keyframes lmj-nuage { from { transform: translateX(-90px) } to { transform: translateX(380px) } }
@keyframes lmj-balance { 0%,100% { transform: rotate(-2.5deg) } 50% { transform: rotate(2.5deg) } }
@keyframes lmj-arrosoir { 0%,15%,85%,100% { transform: rotate(0deg) } 30%,70% { transform: rotate(28deg) } }
@keyframes lmj-goutte { 0%,28% { transform: translate(0,0); opacity: 0 } 32% { opacity: 1 } 70% { transform: translate(14px,58px); opacity: 1 } 72%,100% { transform: translate(14px,58px); opacity: 0 } }
@keyframes lmj-abeille-x { 0%,100% { transform: translateX(-70px) } 50% { transform: translateX(70px) } }
@keyframes lmj-abeille-y { 0%,100% { transform: translateY(-14px) } 50% { transform: translateY(14px) } }
@keyframes lmj-abeille-sens { 0%,49.9% { transform: scaleX(1) } 50%,100% { transform: scaleX(-1) } }
@keyframes lmj-aile { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(0.35) } }
@keyframes lmj-coccinelle { 0% { transform: translateX(0) scaleX(1) } 47% { transform: translateX(96px) scaleX(1) } 50% { transform: translateX(96px) scaleX(-1) } 97% { transform: translateX(0) scaleX(-1) } 100% { transform: translateX(0) scaleX(1) } }
@keyframes lmj-pattes { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-1.2px) } }
@keyframes lmj-eclat { 0% { transform: scale(0) rotate(0deg); opacity: 0 } 40% { opacity: 1 } 100% { transform: scale(1.4) rotate(90deg); opacity: 0 } }
@keyframes lmj-saut { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
@media (prefers-reduced-motion: reduce) { .lmj * { animation: none !important } }
`

// transform-box limité aux éléments animés (sinon il fausse les attributs transform)
const anim = (a, origine = 'center') => ({ animation: a, transformBox: 'fill-box', transformOrigin: origine })

export default function AttenteJardin({ progression = 0 }) {
  const p = Math.max(0, Math.min(1, progression))
  const sol = 168 // haut de la terre du pot
  const hTige = 8 + 92 * Math.min(1, p / 0.85) // la tige pousse jusqu'à 85 %
  const haut = sol - hTige
  const yTige = (f) => sol - hTige * f
  const ouverture = Math.max(0, Math.min(1, (p - 0.82) / 0.18)) // la fleur s'ouvre à la fin
  const finie = p >= 0.995
  const feuille = (seuil) => ({
    transform: `scale(${p >= seuil ? 1 : 0})`,
    transition: 'transform 700ms cubic-bezier(.34,1.56,.64,1)',
  })

  return (
    <div className="lmj w-full max-w-sm overflow-hidden rounded-3xl shadow-xl shadow-indigo-950/15" aria-hidden>
      <style>{CSS}</style>
      <svg viewBox="0 0 320 200" className="block w-full">
        <defs>
          <linearGradient id="lmj-ciel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfe3ff" />
            <stop offset="1" stopColor="#eef8ff" />
          </linearGradient>
          <linearGradient id="lmj-pot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2784c" />
            <stop offset="1" stopColor="#b9532d" />
          </linearGradient>
        </defs>

        {/* ciel, soleil, nuages */}
        <rect width="320" height="200" fill="url(#lmj-ciel)" />
        <g transform="translate(272 38)">
          <g style={anim('lmj-soleil 14s linear infinite')}>
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={i} x="-2.5" y="-31" width="5" height="11" rx="2.5" fill="#ffc93c" transform={`rotate(${i * 36})`} />
            ))}
          </g>
          <circle r="17" fill="#ffd54a" />
          <circle cx="-5" cy="-3" r="2" fill="#7a4b00" />
          <circle cx="5" cy="-3" r="2" fill="#7a4b00" />
          <path d="M-6 5 Q0 10 6 5" stroke="#7a4b00" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
        <g style={anim('lmj-nuage 26s linear infinite')} opacity="0.95">
          <ellipse cx="40" cy="40" rx="24" ry="11" fill="#fff" />
          <ellipse cx="56" cy="34" rx="16" ry="12" fill="#fff" />
          <ellipse cx="26" cy="36" rx="12" ry="9" fill="#fff" />
        </g>
        <g style={anim('lmj-nuage 38s linear -17s infinite')} opacity="0.8">
          <ellipse cx="40" cy="70" rx="18" ry="8" fill="#fff" />
          <ellipse cx="52" cy="65" rx="12" ry="9" fill="#fff" />
        </g>

        {/* colline */}
        <ellipse cx="160" cy="222" rx="230" ry="44" fill="#8fd16a" />
        <ellipse cx="60" cy="214" rx="120" ry="30" fill="#a4de7f" />

        {/* fleurs du fond */}
        {[
          [34, 186, '#ff8fb1'],
          [282, 188, '#b79cff'],
          [304, 182, '#ffcf5c'],
        ].map(([x, y, c]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <line y2="10" stroke="#4f9a3a" strokeWidth="2" />
            <circle r="4.5" fill={c} />
            <circle r="1.8" fill="#fff6c2" />
          </g>
        ))}

        {/* la plante (= la progression) */}
        <g
          style={{
            ...anim('lmj-balance 3.2s ease-in-out infinite'),
            transformOrigin: 'center bottom',
          }}
        >
          <path
            d={`M160 ${sol} C 156 ${yTige(0.66)}, 164 ${yTige(0.33)}, 160 ${haut}`}
            stroke="#3f9b3c"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            style={{ transition: 'd 600ms ease' }}
          />
          <g transform={`translate(160 ${yTige(0.3)}) rotate(-25)`}>
            <path d="M0 0 C 10 -12, 30 -10, 34 0 C 26 8, 10 8, 0 0 Z" fill="#59c14f" style={feuille(0.22)} />
          </g>
          <g transform={`translate(160 ${yTige(0.52)}) scale(-1 1) rotate(-25)`}>
            <path d="M0 0 C 10 -12, 30 -10, 34 0 C 26 8, 10 8, 0 0 Z" fill="#4cb043" style={feuille(0.42)} />
          </g>
          <g transform={`translate(160 ${yTige(0.72)}) rotate(-30)`}>
            <path d="M0 0 C 8 -10, 24 -8, 27 0 C 20 6, 8 6, 0 0 Z" fill="#59c14f" style={feuille(0.62)} />
          </g>

          {/* bouton puis fleur */}
          <g transform={`translate(160 ${haut})`} style={{ transition: 'transform 600ms ease' }}>
            <g
              style={{
                transform: `scale(${p >= 0.72 ? 1 : 0})`,
                transition: 'transform 600ms cubic-bezier(.34,1.56,.64,1)',
              }}
            >
              {Array.from({ length: 8 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="0"
                  cy={-6 - 7 * ouverture}
                  rx={4 + 3 * ouverture}
                  ry={7 + 5 * ouverture}
                  fill={i % 2 ? '#ff7aa8' : '#ff9bbd'}
                  transform={`rotate(${i * 45 + (1 - ouverture) * 20})`}
                  style={{ transition: 'all 500ms ease' }}
                />
              ))}
              <circle r={5 + 4 * ouverture} fill="#ffd23f" style={{ transition: 'r 500ms ease' }} />
              {ouverture > 0.6 && (
                <g>
                  <circle cx="-3" cy="-1.5" r="1.4" fill="#6b3d00" />
                  <circle cx="3" cy="-1.5" r="1.4" fill="#6b3d00" />
                  <path d="M-3 2.5 Q0 5 3 2.5" stroke="#6b3d00" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                </g>
              )}
            </g>
            {finie &&
              [0, 72, 144, 216, 288].map((a, i) => (
                <g key={a} transform={`rotate(${a}) translate(0 -30)`}>
                  <path
                    d="M0 -5 L1.5 -1.5 L5 0 L1.5 1.5 L0 5 L-1.5 1.5 L-5 0 L-1.5 -1.5 Z"
                    fill="#ffd23f"
                    style={anim(`lmj-eclat 1.2s ease-out ${i * 0.15}s infinite`)}
                  />
                </g>
              ))}
          </g>
        </g>

        {/* pot */}
        <g style={finie ? anim('lmj-saut 0.6s ease-in-out 3') : undefined}>
          <path d="M136 166 L184 166 L178 196 L142 196 Z" fill="url(#lmj-pot)" />
          <rect x="132" y="160" width="56" height="10" rx="4" fill="#ec8a5e" />
          <ellipse cx="160" cy="166" rx="22" ry="3" fill="#6b4226" />
          <circle cx="151" cy="181" r="2" fill="#7a3417" />
          <circle cx="169" cy="181" r="2" fill="#7a3417" />
          <path d="M154 187 Q160 191 166 187" stroke="#7a3417" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>

        {/* arrosoir qui arrose */}
        {!finie && (
          <g transform="translate(96 106)">
            <g
              style={{
                ...anim('lmj-arrosoir 3.6s ease-in-out infinite'),
                transformOrigin: 'left bottom',
              }}
            >
              <rect x="0" y="6" width="26" height="20" rx="5" fill="#5aa9e6" />
              <path d="M26 12 L44 2 L46 6 L28 18 Z" fill="#5aa9e6" />
              <ellipse cx="46" cy="4" rx="3" ry="5" fill="#3d8bd0" transform="rotate(-30 46 4)" />
              <path d="M4 6 Q13 -8 22 6" stroke="#3d8bd0" strokeWidth="3" fill="none" />
            </g>
            {[0, 0.25, 0.5].map((d) => (
              <ellipse key={d} cx="48" cy="12" rx="1.8" ry="2.6" fill="#5aa9e6" style={anim(`lmj-goutte 3.6s ease-in ${d}s infinite`)} />
            ))}
          </g>
        )}

        {/* abeille */}
        <g transform="translate(176 48)">
          <g style={anim('lmj-abeille-x 7s ease-in-out infinite')}>
            <g style={anim('lmj-abeille-y 1.9s ease-in-out infinite')}>
              <g style={anim('lmj-abeille-sens 7s linear -1.75s infinite')}>
                <ellipse cx="-2" cy="-7" rx="5" ry="6" fill="#e8f6ff" opacity="0.9" style={anim('lmj-aile 0.12s linear infinite')} />
                <ellipse cx="4" cy="-7" rx="4" ry="5" fill="#e8f6ff" opacity="0.9" style={anim('lmj-aile 0.12s linear infinite')} />
                <ellipse rx="9" ry="6.5" fill="#ffcc2e" />
                <rect x="-3.5" y="-6" width="2.6" height="12" fill="#3b2a12" />
                <rect x="1.5" y="-6" width="2.6" height="12" fill="#3b2a12" />
                <circle cx="7.5" cy="-1" r="1.3" fill="#3b2a12" />
                <path d="M-9 0 L-12 0" stroke="#3b2a12" strokeWidth="1.5" />
              </g>
            </g>
          </g>
        </g>

        {/* coccinelle */}
        <g transform="translate(196 184)">
          <g style={anim('lmj-coccinelle 12s linear infinite')}>
            <g style={anim('lmj-pattes 0.3s linear infinite')}>
              <circle cx="7" cy="-1" r="3" fill="#2b2b2b" />
              <ellipse cx="0" cy="0" rx="7" ry="5.5" fill="#e83b3b" />
              <line x1="0" y1="-5.5" x2="0" y2="5.5" stroke="#2b2b2b" strokeWidth="1" />
              <circle cx="-3" cy="-2" r="1.3" fill="#2b2b2b" />
              <circle cx="3" cy="-2" r="1.3" fill="#2b2b2b" />
              <circle cx="-2.5" cy="2.2" r="1.1" fill="#2b2b2b" />
              <circle cx="2.5" cy="2.2" r="1.1" fill="#2b2b2b" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
