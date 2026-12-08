import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { CATEGORIES, FORMULES, SOUS_APPS } from './catalogue.js'
import { EMBLEMES, ILLUSTRATIONS } from './Illustrations.jsx'

// =============================================================
//  La page d'accueil de Mathématics : le titre, le ruban de formules,
//  puis les sous-applis rangées par catégorie.
// =============================================================
const LETTRES = [
  ['M', '#3b82f6', '#1e3a8a', -4],
  ['a', '#ec4899', '#831843', 3],
  ['t', '#f59e0b', '#92400e', -2],
  ['h', '#10b981', '#065f46', 4],
  ['é', '#8b5cf6', '#4c1d95', -3],
  ['m', '#06b6d4', '#155e75', 2],
  ['a', '#ef4444', '#7f1d1d', -4],
  ['t', '#84cc16', '#3f6212', 3],
  ['i', '#3b82f6', '#1e3a8a', -2],
  ['c', '#f472b6', '#831843', 4],
  ['s', '#f59e0b', '#92400e', -3],
]

// Les symboles qui flottent derrière la page
const SYMBOLES = [
  ['π', 6, 10, 5.2, '#8b5cf6', 0], ['+', 18, 38, 3.6, '#3b82f6', 1.2], ['×', 3, 62, 4.4, '#ec4899', 0.6],
  ['√', 12, 84, 5, '#10b981', 2], ['∠', 88, 12, 4.6, '#f59e0b', 0.4], ['÷', 94, 40, 4, '#06b6d4', 1.6],
  ['=', 84, 66, 4.8, '#ef4444', 0.9], ['△', 76, 88, 5, '#8b5cf6', 2.2], ['%', 30, 6, 3.4, '#84cc16', 1.4],
  ['○', 52, 92, 4.2, '#3b82f6', 0.2], ['□', 68, 6, 3.8, '#ec4899', 1.8], ['²', 40, 78, 4.4, '#f59e0b', 1],
  ['∞', 60, 52, 3.6, '#06b6d4', 2.4], ['7', 22, 56, 3.8, '#10b981', 0.8], ['½', 92, 82, 4, '#f472b6', 1.5],
]

function Decor() {
  return (
    <div className="mx-decor" aria-hidden="true">
      {SYMBOLES.map(([s, x, y, taille, c, delai], i) => (
        <span key={i} className="mx-symbole" style={{ left: `${x}%`, top: `${y}%`, fontSize: `${taille}rem`, color: c, animationDelay: `${-delai * 3}s` }}>
          {s}
        </span>
      ))}
      {/* un rapporteur et une équerre, en filigrane */}
      <svg className="mx-rapporteur" viewBox="0 0 220 120">
        <path d="M10 110 A100 100 0 0 1 210 110 Z" fill="rgba(99,102,241,.07)" stroke="#6366f1" strokeWidth="3" strokeOpacity=".35" />
        {Array.from({ length: 19 }, (_, i) => {
          const a = Math.PI - (i * Math.PI) / 18
          const r1 = i % 3 === 0 ? 78 : 88
          return <line key={i} x1={110 + Math.cos(a) * r1} y1={110 - Math.sin(a) * r1} x2={110 + Math.cos(a) * 98} y2={110 - Math.sin(a) * 98} stroke="#6366f1" strokeOpacity=".45" strokeWidth="2" />
        })}
      </svg>
      <svg className="mx-equerre" viewBox="0 0 160 160">
        <polygon points="8,152 8,8 152,152" fill="rgba(245,158,11,.1)" stroke="#f59e0b" strokeOpacity=".5" strokeWidth="4" strokeLinejoin="round" />
        <polygon points="38,122 38,64 96,122" fill="none" stroke="#f59e0b" strokeOpacity=".4" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

function Carte({ app, base, cat }) {
  const Art = ILLUSTRATIONS[app.illustration]
  return (
    <Link to={`${base}/${app.chemin}`} className="mx-carte" style={{ '--c1': cat.couleurs[0], '--c2': cat.couleurs[1], '--ombre': cat.ombre, '--fond': cat.fond }}>
      <div className="mx-carte-art">
        {app.nouveau && <span className="mx-nouveau">Nouveau !</span>}
        {Art && <Art />}
      </div>
      <div className="mx-carte-corps">
        <h3>{app.nom}</h3>
        <p>{app.description}</p>
        <div className="mx-carte-pied">
          <span className="mx-tags">
            {app.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
          <span className="mx-ouvrir">
            Ouvrir <ArrowRight size={18} />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function Accueil({ base, retour }) {
  const aller = (id) => document.getElementById(`mx-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const ruban = [...FORMULES, ...FORMULES]

  return (
    <div className="mx">
      <Decor />

      <header className="mx-haut">
        <Link to={retour} className="mx-retour" aria-label="Retour à l’accueil">
          <ArrowLeft size={22} />
        </Link>
        <nav className="mx-nav" aria-label="Catégories">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => aller(c.id)} style={{ '--c1': c.couleurs[0], '--c2': c.couleurs[1] }}>
              {c.nom}
            </button>
          ))}
        </nav>
      </header>

      <section className="mx-hero">
        <p className="mx-sur">
          <Sparkles size={16} /> Primaire &amp; début du secondaire
        </p>
        <h1 className="mx-logo" aria-label="Mathématics">
          {LETTRES.map(([l, c, d, r], i) => (
            <span key={i} aria-hidden="true" style={{ '--c': c, '--d': d, '--r': `${r}deg`, '--i': i }}>
              {l}
            </span>
          ))}
        </h1>
        <p className="mx-slogan">Voir, manipuler, comprendre. Les maths en grand, pour toute la classe !</p>
      </section>

      <div className="mx-ruban" aria-hidden="true">
        <div className="mx-ruban-piste">
          {ruban.map((f, i) => (
            <span key={i}>
              {f} <i>✦</i>
            </span>
          ))}
        </div>
      </div>

      <main className="mx-contenu">
        {CATEGORIES.map((cat) => {
          const apps = SOUS_APPS.filter((a) => a.categorie === cat.id)
          const Emb = EMBLEMES[cat.id]
          return (
            <section key={cat.id} id={`mx-${cat.id}`} className="mx-cat" style={{ '--c1': cat.couleurs[0], '--c2': cat.couleurs[1], '--ombre': cat.ombre, '--fond': cat.fond }}>
              <div className="mx-cat-titre">
                <div className="mx-emb">
                  <Emb />
                </div>
                <div>
                  <h2>{cat.nom}</h2>
                  <p>{cat.sous}</p>
                </div>
                <span className="mx-compte">
                  {apps.length ? `${apps.length} appli${apps.length > 1 ? 's' : ''}` : 'bientôt'}
                </span>
              </div>
              <div className="mx-grille">
                {apps.map((a) => (
                  <Carte key={a.id} app={a} base={base} cat={cat} />
                ))}
                {apps.length === 0 && (
                  <div className="mx-carte mx-carte-vide">
                    <Sparkles size={30} />
                    <strong>De nouvelles applis arrivent</strong>
                    <span>Cette étagère se remplit petit à petit.</span>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </main>

      <footer className="mx-pied">Mathématics · des petites applis pour la classe</footer>
    </div>
  )
}
