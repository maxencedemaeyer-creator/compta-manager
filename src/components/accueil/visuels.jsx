import { useId } from 'react'
import '@fontsource/bebas-neue/latin-400.css'

// =============================================================
//  Visuels des applications sur l'accueil (et dans Paramètres).
//  Un dessin par appli, dans un carré 64 × 64 qui remplit la
//  pastille : chaque appli a sa propre identité au premier coup
//  d'œil. Une appli absente d'ici garde l'icône Lucide sur son
//  dégradé (voir AppIcone.jsx).
//  Pour ajouter un visuel : une fonction ci-dessous + une entrée
//  dans VISUELS (clé = id de l'appli dans src/config/apps.js).
// =============================================================

// Identifiant unique (sans « : ») pour les dégradés d'un même dessin
function useIds(appli) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (nom) => `visuel-${appli}-${nom}-${base}`
}

function Carre({ children }) {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      {children}
    </svg>
  )
}

function Fond({ id, de, a, angle = 'diag' }) {
  const coords = angle === 'vertical' ? { x1: 0, y1: 0, x2: 0, y2: 1 } : { x1: 0, y1: 0, x2: 1, y2: 1 }
  return (
    <>
      <defs>
        <linearGradient id={id} {...coords}>
          <stop offset="0" stopColor={de} />
          <stop offset="1" stopColor={a} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${id})`} />
    </>
  )
}

function Presse() {
  const id = useIds('presse')
  return (
    <Carre>
      <Fond id={id('f')} de="#78716c" a="#292524" />
      <g transform="rotate(-6 32 32)">
        <rect x="13" y="11" width="38" height="44" rx="2" fill="#faf7f0" />
        <rect x="18" y="16" width="28" height="6" fill="#1c1917" />
        <path d="M18 25.5h28M18 27.5h28" stroke="#1c1917" strokeWidth="0.8" />
        <rect x="18" y="31" width="13" height="11" fill="#be123c" />
        <path d="M34 32h12M34 36h12M34 40h9M18 46h28M18 50h20" stroke="#a8a29e" strokeWidth="1.8" />
      </g>
    </Carre>
  )
}

// Concerts : scène sombre, faisceaux et micro au contour néon
function Concerts() {
  const id = useIds('concerts')
  return (
    <Carre>
      <defs>
        <linearGradient id={id('n')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff2ee6" /><stop offset=".5" stopColor="#8b5cff" /><stop offset="1" stopColor="#00e5ff" /></linearGradient>
      </defs>
      <Fond id={id('f')} de="#2a1158" a="#0b0620" />
      <path d="M6 0h12l16 64H2z" fill="#ff2ee6" opacity=".2" />
      <path d="M46 0h12l4 64H30z" fill="#00e5ff" opacity=".2" />
      <g transform="rotate(28 32 32)">
        <path d="M27.5 29h9l-2 26h-5z" fill="#f5f3ff" />
        <circle cx="32" cy="20" r="11" fill={`url(#${id('n')})`} />
        <path d="M23 15.5h18M21.5 20h21M23 24.5h18M27.5 10.5v19M32 9v22M36.5 10.5v19" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" />
        <rect x="25" y="28.5" width="14" height="4" rx="2" fill="#fff" />
      </g>
    </Carre>
  )
}

function Compta() {
  const id = useIds('compta')
  return (
    <Carre>
      <Fond id={id('f')} de="#10b981" a="#065f46" />
      <g transform="rotate(-14 30 28)">
        <rect x="8" y="16" width="42" height="24" rx="3" fill="#d1fae5" />
        <rect x="11" y="19" width="36" height="18" rx="2" fill="none" stroke="#34d399" strokeWidth="1.5" />
        <circle cx="29" cy="28" r="6.5" fill="#059669" />
        <text x="29" y="31.6" textAnchor="middle" fontSize="10" fontWeight="800" fill="#ecfdf5" fontFamily="system-ui, sans-serif">€</text>
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse cx="45" cy={55 - i * 5 + 2} rx="11" ry="4" fill="#b45309" />
          <ellipse cx="45" cy={55 - i * 5} rx="11" ry="4" fill={i === 3 ? '#fde047' : '#fbbf24'} />
        </g>
      ))}
    </Carre>
  )
}

function Genealogie() {
  const id = useIds('genealogie')
  return (
    <Carre>
      <Fond id={id('f')} de="#fff7ed" a="#fdba74" />
      <g stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M32 56 V36" />
        <path d="M32 40 C32 32 20 32 18 24" />
        <path d="M32 40 C32 32 44 32 46 24" />
        <path d="M32 38 V18" />
      </g>
      <ellipse cx="32" cy="57" rx="14" ry="3" fill="#9a3412" opacity="0.35" />
      <circle cx="18" cy="22" r="7.5" fill="#fb7185" stroke="#fff" strokeWidth="2" />
      <circle cx="46" cy="22" r="7.5" fill="#f97316" stroke="#fff" strokeWidth="2" />
      <circle cx="32" cy="13" r="7.5" fill="#e11d48" stroke="#fff" strokeWidth="2" />
      <circle cx="32" cy="43" r="5.5" fill="#fbbf24" stroke="#fff" strokeWidth="2" />
    </Carre>
  )
}

function Projection() {
  const id = useIds('projection')
  return (
    <Carre>
      <Fond id={id('f')} de="#1e1b4b" a="#5b21b6" />
      <polygon points="20,46 27,10 58,10 58,34 20,51" fill="#fde68a" opacity="0.22" />
      <rect x="27" y="10" width="31" height="24" rx="1.5" fill="#fff" />
      <rect x="29" y="12" width="27" height="20" fill="#c4b5fd" />
      <circle cx="49" cy="17" r="3" fill="#fbbf24" />
      <polygon points="29,32 37,20 44,32" fill="#6d28d9" />
      <polygon points="38,32 46,23 56,32" fill="#8b5cf6" />
      <rect x="5" y="42" width="20" height="13" rx="3.5" fill="#e5e7eb" />
      <circle cx="19" cy="48.5" r="4.5" fill="#1f2937" />
      <circle cx="19" cy="48.5" r="2" fill="#fbbf24" />
      <rect x="8" y="45" width="5" height="2" rx="1" fill="#9ca3af" />
    </Carre>
  )
}

function Atlas() {
  const id = useIds('atlas')
  return (
    <Carre>
      <Fond id={id('f')} de="#e0f2fe" a="#38bdf8" />
      <defs>
        <linearGradient id={id('o')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#075985" />
        </linearGradient>
        <clipPath id={id('c')}>
          <circle cx="32" cy="32" r="23" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="23" fill={`url(#${id('o')})`} />
      <g clipPath={`url(#${id('c')})`} fill="#4ade80">
        <path d="M14 18 q7 -8 15 -3 q5 4 -2 9 q-2 7 -9 5 q-8 -2 -4 -11z" />
        <path d="M36 28 q9 -5 14 2 q3 9 -4 13 q-5 7 -9 0 q-5 -7 -1 -15z" />
        <path d="M20 40 q5 -3 8 2 q0 6 -5 6 q-5 -2 -3 -8z" />
        <path d="M40 10 q6 -2 10 3 q-4 3 -10 -3z" />
      </g>
      <g fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1">
        <ellipse cx="32" cy="32" rx="10" ry="23" />
        <ellipse cx="32" cy="32" rx="23" ry="8" />
        <line x1="32" y1="9" x2="32" y2="55" />
      </g>
      <circle cx="32" cy="32" r="23" fill="none" stroke="#0c4a6e" strokeOpacity="0.4" strokeWidth="1.5" />
      <ellipse cx="24" cy="20" rx="7" ry="4" fill="#fff" opacity="0.3" transform="rotate(-30 24 20)" />
    </Carre>
  )
}

function Mathematics() {
  const id = useIds('mathematics')
  return (
    <Carre>
      <Fond id={id('f')} de="#6d28d9" a="#1e3a8a" />
      <polygon points="11,29 21.5,10 32,29" fill="#facc15" />
      <circle cx="45" cy="19.5" r="9.5" fill="#f472b6" />
      <rect x="11" y="36" width="18" height="18" rx="2.5" fill="#22d3ee" />
      <g stroke="#fff" strokeWidth="4.5" strokeLinecap="round">
        <line x1="45" y1="37" x2="45" y2="53" />
        <line x1="37" y1="45" x2="53" y2="45" />
      </g>
    </Carre>
  )
}

function Jeux() {
  const id = useIds('jeux')
  return (
    <Carre>
      <Fond id={id('f')} de="#1e1b4b" a="#4a044e" />
      <defs>
        <linearGradient id={id('m')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d946ef" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path
        d="M15 22 h34 a11 11 0 0 1 10 15 l-3 8 a6 6 0 0 1 -10 2 l-5 -6 h-18 l-5 6 a6 6 0 0 1 -10 -2 l-3 -8 a11 11 0 0 1 10 -15z"
        fill={`url(#${id('m')})`}
      />
      <g fill="#fff">
        <rect x="15" y="29" width="4" height="12" rx="1" />
        <rect x="11" y="33" width="12" height="4" rx="1" />
      </g>
      <circle cx="44" cy="29.5" r="2.6" fill="#fde047" />
      <circle cx="49.5" cy="35" r="2.6" fill="#4ade80" />
      <circle cx="44" cy="40.5" r="2.6" fill="#f87171" />
      <circle cx="38.5" cy="35" r="2.6" fill="#60a5fa" />
    </Carre>
  )
}

function CoursFrancais() {
  const id = useIds('coursfrancais')
  return (
    <Carre>
      <Fond id={id('f')} de="#fbbf24" a="#e11d48" />
      <rect x="11" y="9" width="38" height="46" rx="4" fill="#fff" />
      <line x1="19" y1="9" x2="19" y2="55" stroke="#f87171" strokeWidth="1.2" />
      {[20, 28, 36, 44].map((y) => (
        <line key={y} x1="11" y1={y} x2="49" y2={y} stroke="#bfdbfe" strokeWidth="1" />
      ))}
      <text x="33" y="40" textAnchor="middle" fontSize="21" fontWeight="700" fill="#6d28d9" fontFamily="Georgia, 'Times New Roman', serif">
        Aa
      </text>
      <g transform="rotate(40 50 46)">
        <rect x="46" y="30" width="7" height="24" rx="1" fill="#facc15" />
        <rect x="46" y="30" width="7" height="4" fill="#f472b6" />
        <polygon points="46,54 53,54 49.5,60" fill="#fde68a" />
        <polygon points="48.3,57.5 50.7,57.5 49.5,60" fill="#374151" />
      </g>
    </Carre>
  )
}

function Jardin() {
  const id = useIds('jardin')
  return (
    <Carre>
      <Fond id={id('f')} de="#e0f2fe" a="#bbf7d0" angle="vertical" />
      <circle cx="51" cy="13" r="6.5" fill="#facc15" />
      <path d="M0 47 Q16 42 32 46 T64 45 V64 H0Z" fill="#78350f" />
      <path d="M0 52 Q20 49 40 52 T64 51" stroke="#92400e" strokeWidth="1.5" fill="none" />
      <path d="M32 47 C32 40 32 34 32 27" stroke="#15803d" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M32 35 C23 35 16 29 15 21 C24 21 31 26 32 35Z" fill="#22c55e" />
      <path d="M32 29 C39 29 47 23 48 14 C39 14 32 20 32 29Z" fill="#4ade80" />
    </Carre>
  )
}

function Coach() {
  const id = useIds('coach')
  return (
    <Carre>
      <Fond id={id('f')} de="#0ea5e9" a="#3730a3" />
      <path
        d="M32 54 C14 42 8 32 8 23 C8 15 14 10 21 10 C26 10 30 13 32 17 C34 13 38 10 43 10 C50 10 56 15 56 23 C56 32 50 42 32 54Z"
        fill="#f43f5e"
      />
      <path
        d="M4 34 H18 L22 25 L27 44 L33 18 L38 36 L41 31 H60"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Carre>
  )
}

function Cave() {
  const id = useIds('cave')
  return (
    <Carre>
      <Fond id={id('f')} de="#881337" a="#3f0713" />
      <rect x="17" y="7" width="6" height="14" rx="1" fill="#14532d" />
      <rect x="16.5" y="7" width="7" height="4" rx="1" fill="#b91c1c" />
      <path d="M14 28 Q14 21 20 20 Q26 21 26 28 V55 a2 2 0 0 1 -2 2 H16 a2 2 0 0 1 -2 -2Z" fill="#166534" />
      <rect x="15" y="35" width="10" height="11" rx="1" fill="#fef3c7" />
      <rect x="17" y="38" width="6" height="1.5" fill="#9f1239" />
      <rect x="17" y="41" width="6" height="1" fill="#d6a46c" />
      <path d="M33 20 H53 Q53 39 43 39 Q33 39 33 20Z" fill="#fff" fillOpacity="0.18" stroke="#fff" strokeWidth="1.5" />
      <path d="M34.2 27 H51.8 Q50.8 37.8 43 37.8 Q35.2 37.8 34.2 27Z" fill="#dc2626" />
      <line x1="43" y1="39" x2="43" y2="53" stroke="#fff" strokeWidth="2" />
      <line x1="36" y1="54" x2="50" y2="54" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </Carre>
  )
}

function Cuisine() {
  const id = useIds('cuisine')
  return (
    <Carre>
      <Fond id={id('f')} de="#fed7aa" a="#fb923c" />
      <g stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.95">
        <path d="M22 23 q-3 -4 0 -8 q3 -4 0 -8" />
        <path d="M32 23 q-3 -4 0 -8 q3 -4 0 -8" />
        <path d="M42 23 q-3 -4 0 -8 q3 -4 0 -8" />
      </g>
      <rect x="3" y="32" width="10" height="4" rx="2" fill="#991b1b" />
      <rect x="51" y="32" width="10" height="4" rx="2" fill="#991b1b" />
      <rect x="11" y="29" width="42" height="24" rx="5" fill="#dc2626" />
      <rect x="8" y="26" width="48" height="6" rx="3" fill="#b91c1c" />
      <rect x="15" y="35" width="6" height="13" rx="3" fill="#fff" opacity="0.25" />
    </Carre>
  )
}

// Le logo rouge de Marvel (bloc rouge, lettres blanches condensées)
function Marvel() {
  return (
    <Carre>
      <rect width="64" height="64" fill="#ec1d24" />
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontSize="29"
        textLength="56"
        lengthAdjust="spacingAndGlyphs"
        fill="#fff"
        fontFamily="'Bebas Neue', Impact, 'Arial Narrow', sans-serif"
        letterSpacing="-0.5"
      >
        MARVEL
      </text>
    </Carre>
  )
}

function Labo() {
  const id = useIds('labo')
  return (
    <Carre>
      <Fond id={id('f')} de="#7c3aed" a="#2e1065" />
      <path d="M27 9 V25 L15 47 a5 5 0 0 0 4.5 7.5 h25 a5 5 0 0 0 4.5 -7.5 L37 25 V9" fill="#fff" fillOpacity="0.16" />
      <path d="M20.5 38 h23 l5.5 9.5 a4.5 4.5 0 0 1 -4 6.5 h-26 a4.5 4.5 0 0 1 -4 -6.5z" fill="#a3e635" />
      <path d="M27 9 V25 L15 47 a5 5 0 0 0 4.5 7.5 h25 a5 5 0 0 0 4.5 -7.5 L37 25 V9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <line x1="24" y1="9" x2="40" y2="9" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="29" cy="46" r="2" fill="#ecfccb" />
      <circle cx="36" cy="49" r="1.4" fill="#ecfccb" />
      <circle cx="33" cy="31" r="2" fill="#bef264" />
      <circle cx="30" cy="24" r="1.4" fill="#bef264" />
      <circle cx="35" cy="18" r="1.1" fill="#bef264" />
    </Carre>
  )
}

function EnqueteEval() {
  const id = useIds('enqueteeval')
  return (
    <Carre>
      <Fond id={id('f')} de="#38bdf8" a="#3730a3" />
      <g fill="none" strokeWidth="7">
        <path d="M11 40 A21 21 0 0 1 21.5 21.8" stroke="#4ade80" />
        <path d="M21.5 21.8 A21 21 0 0 1 42.5 21.8" stroke="#fbbf24" />
        <path d="M42.5 21.8 A21 21 0 0 1 53 40" stroke="#f43f5e" />
      </g>
      <line x1="32" y1="40" x2="42.5" y2="27.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="40" r="4.5" fill="#fff" />
      <rect x="14" y="49" width="36" height="5" rx="2.5" fill="#fff" fillOpacity="0.3" />
      <rect x="14" y="49" width="22" height="5" rx="2.5" fill="#fbbf24" />
    </Carre>
  )
}

function Lecture() {
  const id = useIds('lecture')
  return (
    <Carre>
      <Fond id={id('f')} de="#6366f1" a="#4c1d95" />
      <g stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M25 15 q7 -5 14 0" />
        <path d="M20 10 q12 -8 24 0" />
      </g>
      <path d="M7 24 Q19 19 31 24 V53 Q19 48 7 53Z" fill="#fff" />
      <path d="M33 24 Q45 19 57 24 V53 Q45 48 33 53Z" fill="#e0e7ff" />
      <g stroke="#a5b4fc" strokeWidth="1.5" strokeLinecap="round">
        <line x1="11" y1="30" x2="27" y2="28" />
        <line x1="11" y1="35" x2="27" y2="33" />
        <line x1="11" y1="40" x2="24" y2="38.5" />
        <line x1="37" y1="28" x2="53" y2="30" />
        <line x1="37" y1="33" x2="53" y2="35" />
        <line x1="37" y1="38" x2="50" y2="39.5" />
      </g>
    </Carre>
  )
}

function Couture() {
  const id = useIds('couture')
  return (
    <Carre>
      <Fond id={id('f')} de="#fce7f3" a="#f472b6" />
      <rect x="20" y="17" width="20" height="30" fill="#be185d" />
      <g stroke="#f9a8d4" strokeWidth="1" opacity="0.8">
        {[21, 25, 29, 33, 37, 41, 45].map((y) => (
          <line key={y} x1="20" y1={y} x2="40" y2={y - 3} />
        ))}
      </g>
      <rect x="16" y="11" width="28" height="6" rx="2" fill="#c08457" />
      <rect x="16" y="47" width="28" height="6" rx="2" fill="#c08457" />
      <path d="M40 34 C48 36 46 48 52 50" stroke="#be185d" strokeWidth="1.6" fill="none" />
      <line x1="58" y1="8" x2="47" y2="56" stroke="#6b7280" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="56.6" cy="14" rx="1" ry="2.2" fill="#fce7f3" transform="rotate(13 56.6 14)" />
    </Carre>
  )
}

// Patrons : Vichy bleu, pièce de patron en papier (pointillés), aiguille et fil
function Patrons() {
  const id = useIds('patrons')
  return (
    <Carre>
      <Fond id={id('f')} de="#dbeafe" a="#60a5fa" />
      <g fill="#2563eb" opacity="0.16">
        {[0, 16, 32, 48].map((v) => (
          <g key={v}>
            <rect x={v} width="8" height="64" />
            <rect y={v} width="64" height="8" />
          </g>
        ))}
      </g>
      <path d="M17 10 L25 10 Q31 19 37 10 L45 10 L49 24 L43 28 L46 54 L16 54 L19 28 L13 24 Z" fill="#fffdf5" stroke="#1d4ed8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M20 14 L24 14 Q31 23 38 14 L42 14 L45 22.5 L39.5 26 L42.5 50.5 L19.5 50.5 L22.5 26 L17 22.5 Z" fill="none" stroke="#3b82f6" strokeWidth="1.2" strokeDasharray="2.6 2" />
      <path d="M31 28 V45 M28.5 31 L31 28 L33.5 31 M28.5 42 L31 45 L33.5 42" fill="none" stroke="#1d4ed8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M57 13 C47 22 60 32 50 38 C44 42 47 50 38 47" fill="none" stroke="#be185d" strokeWidth="1.5" />
      <line x1="58" y1="9" x2="50" y2="57" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="57.2" cy="14" rx="0.8" ry="2" fill="#dbeafe" transform="rotate(9 57.2 14)" />
    </Carre>
  )
}

// Idées DIY : panneau d'atelier perforé, nichoir fait maison et marteau
function Diy() {
  const id = useIds('diy')
  return (
    <Carre>
      <Fond id={id('f')} de="#ffedd5" a="#fb923c" />
      <g fill="#9a3412" opacity="0.3">
        {[8, 20, 32, 44, 56].map((x) => [8, 20, 32, 44, 56].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
      </g>
      <path d="M32 7 L49 24 V54 H15 V24 Z" fill="#fffaf2" stroke="#9a3412" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="32" cy="29" r="5.5" fill="#7c2d12" />
      <path d="M28 45 h8" stroke="#c2410c" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="rotate(38 44 42)">
        <rect x="41.8" y="31" width="4.6" height="29" rx="2.2" fill="#b45309" stroke="#fffaf2" strokeWidth="1.2" />
        <path d="M35 25 H50 Q54 25 55.5 30 L50 32.5 H35 Z" fill="#475569" stroke="#fffaf2" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    </Carre>
  )
}

// Piano Tab : touches de piano, main gauche en bleu et main droite en orange
function PianoTab() {
  const id = useIds('piano-tab')
  const touches = ['#1d4fa8', '#fff', '#1d4fa8', '#ff9d2e', '#fff', '#ff9d2e']
  return (
    <Carre>
      <Fond id={id('f')} de="#334155" a="#0f172a" />
      {touches.map((c, i) => (
        <g key={i}>
          <rect x={5 + i * 9} y="13" width="8.6" height="39" rx="1.4" fill={c} />
          {c !== '#fff' && <circle cx={9.3 + i * 9} cy="45" r="2.7" fill="#fff" />}
        </g>
      ))}
      {[0, 1, 3, 4].map((i) => (
        <rect key={i} x={11.2 + i * 9} y="13" width="5.4" height="22" rx="1" fill="#0b1020" />
      ))}
    </Carre>
  )
}

function Todo() {
  const id = useIds('todo')
  return (
    <Carre>
      <Fond id={id('f')} de="#4ade80" a="#047857" />
      <rect x="12" y="8" width="40" height="49" rx="5" fill="#fff" />
      <rect x="25" y="5" width="14" height="6" rx="2" fill="#047857" />
      {[18, 30, 42].map((y, i) => (
        <g key={y}>
          {i < 2 ? (
            <>
              <rect x="17" y={y} width="9" height="9" rx="2" fill="#10b981" />
              <path d={`M19 ${y + 4.6} l2.2 2.2 l3.8 -4.4`} stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <rect x="17.8" y={y + 0.8} width="7.4" height="7.4" rx="1.8" fill="none" stroke="#f472b6" strokeWidth="1.6" />
          )}
          <rect x="30" y={y + 3} width={i === 2 ? 14 : 17} height="3" rx="1.5" fill={i < 2 ? '#d1d5db' : '#9ca3af'} />
        </g>
      ))}
    </Carre>
  )
}

function Maison() {
  const id = useIds('maison')
  return (
    <Carre>
      <Fond id={id('f')} de="#7dd3fc" a="#0d9488" />
      <rect x="16" y="30" width="32" height="24" fill="#fff7ed" />
      <polygon points="11,32 32,13 53,32" fill="#f97316" stroke="#f97316" strokeWidth="2" strokeLinejoin="round" />
      <rect x="40" y="16" width="5" height="9" fill="#c2410c" />
      <rect x="28" y="40" width="8" height="14" rx="1" fill="#0f766e" />
      <rect x="19" y="35" width="7" height="7" rx="1" fill="#fde047" />
      <circle cx="49" cy="49" r="8.5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.8" />
      <text x="49" y="52.8" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#92400e" fontFamily="system-ui, sans-serif">€</text>
    </Carre>
  )
}

function Requetes() {
  const id = useIds('requetes')
  return (
    <Carre>
      <Fond id={id('f')} de="#d946ef" a="#4f46e5" />
      <path
        d="M12 11 h40 a6 6 0 0 1 6 6 v20 a6 6 0 0 1 -6 6 h-22 l-11 9 v-9 h-7 a6 6 0 0 1 -6 -6 v-20 a6 6 0 0 1 6 -6z"
        fill="#fff"
      />
      <circle cx="32" cy="24" r="7" fill="#facc15" />
      <rect x="29" y="30" width="6" height="5" rx="1" fill="#a1a1aa" />
      <g stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round">
        <line x1="32" y1="13.5" x2="32" y2="15" />
        <line x1="22" y1="24" x2="23.5" y2="24" />
        <line x1="40.5" y1="24" x2="42" y2="24" />
        <line x1="25" y1="17" x2="26" y2="18" />
        <line x1="39" y1="17" x2="38" y2="18" />
      </g>
    </Carre>
  )
}


// Christmas Party : fond clair, boule de Noël en dégradé (rouge → or → vert) et étincelles
function ChristmasParty() {
  return (
    <Carre>
      <defs>
        <linearGradient id="cp-fond" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7ed" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
        <linearGradient id="cp-boule" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e11d48" /><stop offset=".55" stopColor="#f59e0b" /><stop offset="1" stopColor="#10b981" /></linearGradient>
      </defs>
      <rect width="64" height="64" fill="url(#cp-fond)" />
      <rect x="28.5" y="13" width="7" height="6" rx="1.5" fill="#0f172a" />
      <path d="M32 9.5c-2.2 0-3.5 1.6-3.5 3.5h7c0-1.9-1.3-3.5-3.5-3.5z" fill="none" stroke="#0f172a" strokeWidth="1.6" />
      <circle cx="32" cy="37" r="18" fill="url(#cp-boule)" />
      <path d="M15 34c6 4 28 4 34 0" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="25" cy="29" rx="4.5" ry="3" fill="#fff" fillOpacity=".55" transform="rotate(-30 25 29)" />
      <path d="M52 12l1.3 3.2 3.2 1.3-3.2 1.3L52 21l-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#f59e0b" />
      <path d="M11 47l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#e11d48" />
    </Carre>
  )
}

export const VISUELS = {
  presse: Presse,
  concerts: Concerts,
  'christmas-party': ChristmasParty,
  compta: Compta,
  genealogie: Genealogie,
  projection: Projection,
  atlas: Atlas,
  mathematics: Mathematics,
  jeux: Jeux,
  'cours-francais': CoursFrancais,
  jardin: Jardin,
  coach: Coach,
  cave: Cave,
  cuisine: Cuisine,
  marvel: Marvel,
  labo: Labo,
  'enquete-eval': EnqueteEval,
  lecture: Lecture,
  couture: Couture,
  patrons: Patrons,
  diy: Diy,
  'piano-tab': PianoTab,
  todo: Todo,
  maison: Maison,
  requetes: Requetes,
}
