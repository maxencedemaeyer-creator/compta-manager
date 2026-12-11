import { Minus, Plus, Rabbit, Turtle, X } from 'lucide-react'
import { TAILLES_TEXTE, VITESSES } from '../../config/lectureVoix.js'
import { ESPACEMENTS, FONDS, INTERLIGNES, POLICES } from './reglages.js'
import { SONS } from '../../utils/phonemes.js'

// =============================================================
//  Appli « Lis-moi » : panneau « Aa » (réglages du texte et de la lecture)
//  Police, vitesse de lecture, taille, interligne, espacement, fond doux, sons en couleur, focus, texte simple.
//  Le texte derrière change en direct.
// =============================================================
function Titre({ children }) {
  return <p className="mb-2 mt-4 px-1 text-xs font-semibold uppercase tracking-wider text-indigo-950/45 first:mt-0">{children}</p>
}

function Segments({ options, valeur, onChange }) {
  return (
    <div className="flex rounded-2xl bg-indigo-50/80 p-1">
      {Object.entries(options).map(([id, o]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex-1 rounded-xl px-2 py-2.5 text-sm font-semibold transition ${valeur === id ? 'bg-white text-indigo-700 shadow' : 'text-indigo-950/55'}`}
        >
          {o.nom}
        </button>
      ))}
    </div>
  )
}

export default function PanneauAffichage({ reglages, changer, onFermer, onChangerVitesse, sonsChargement = false, feuilleDispo = false }) {
  const commeFeuille = feuilleDispo && reglages.disposition !== 'adapte'
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center" onClick={onFermer}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-[2rem] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl shadow-indigo-950/30 ring-1 ring-indigo-950/5"
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-lg font-bold text-indigo-950">Réglages du texte et de la lecture</p>
          <button onClick={onFermer} className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700" aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        {feuilleDispo && (
          <>
            <Titre>Disposition</Titre>
            <Segments
              options={{ feuille: { nom: 'Comme la feuille' }, adapte: { nom: 'Texte adapté' } }}
              valeur={commeFeuille ? 'feuille' : 'adapte'}
              onChange={(id) => changer({ disposition: id })}
            />
            <p className="mt-1.5 px-1 text-xs text-indigo-950/50">
              {commeFeuille
                ? 'Les mêmes lignes et la même place que sur la feuille. « Taille » = zoom de la page.'
                : 'Le texte en grand, qui va à la ligne selon l’écran.'}
            </p>
          </>
        )}

        <Titre>Police</Titre>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(POLICES).map(([id, p]) => (
            <button
              key={id}
              onClick={() => changer({ police: id })}
              className={`rounded-2xl px-2 py-3 text-center transition ${reglages.police === id ? 'bg-indigo-600 text-white' : 'bg-indigo-50/70 text-indigo-950'}`}
            >
              <span className="block text-2xl" style={{ fontFamily: p.famille }}>
                Aa
              </span>
              <span className={`block text-xs ${reglages.police === id ? 'text-white/80' : 'text-indigo-950/55'}`}>{p.detail}</span>
            </button>
          ))}
        </div>

        <Titre>Vitesse de lecture</Titre>
        <div className="flex rounded-2xl bg-indigo-50/80 p-1">
          {VITESSES.map((v) => (
            <button
              key={v.id}
              onClick={() => (onChangerVitesse ? onChangerVitesse(v.id) : changer({ vitesse: v.id }))}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition ${
                reglages.vitesse === v.id ? 'bg-white text-indigo-700 shadow' : 'text-indigo-950/55'
              }`}
            >
              {v.id === 'lent' && <Turtle size={16} className="shrink-0" />}
              {v.id === 'rapide' && <Rabbit size={16} className="shrink-0" />}
              {v.nom}
            </button>
          ))}
        </div>

        <Titre>{commeFeuille ? 'Taille (zoom de la page)' : 'Taille'}</Titre>
        <div className="flex items-center gap-3 rounded-2xl bg-indigo-50/80 p-1.5">
          <button
            onClick={() => changer({ taille: Math.max(0, reglages.taille - 1) })}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-indigo-700 shadow"
            aria-label="Plus petit"
          >
            <Minus size={20} />
          </button>
          <div className="flex flex-1 items-end justify-center gap-1.5">
            {TAILLES_TEXTE.map((t, i) => (
              <span
                key={t}
                className={`rounded-full ${i <= reglages.taille ? 'bg-indigo-600' : 'bg-indigo-200'}`}
                style={{ width: 8, height: 8 + i * 5 }}
              />
            ))}
          </div>
          <button
            onClick={() => changer({ taille: Math.min(TAILLES_TEXTE.length - 1, reglages.taille + 1) })}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-indigo-700 shadow"
            aria-label="Plus grand"
          >
            <Plus size={20} />
          </button>
        </div>

        {commeFeuille && reglages.taille >= 2 && (
          <p className="mt-2 px-1 text-sm text-indigo-900/70">La page est plus large que l’écran : fais-la glisser sur le côté. Pour un très grand texte, choisis « Texte adapté ».</p>
        )}

        <Titre>Espace entre les lignes</Titre>
        <Segments options={INTERLIGNES} valeur={reglages.interligne} onChange={(id) => changer({ interligne: id })} />

        <Titre>Espace entre les lettres et les mots</Titre>
        <Segments options={ESPACEMENTS} valeur={reglages.espacement} onChange={(id) => changer({ espacement: id })} />

        <Titre>Couleur du fond</Titre>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(FONDS).map(([id, f]) => (
            <button key={id} onClick={() => changer({ fond: id })} className="flex flex-col items-center gap-1.5">
              <span
                className={`flex h-12 w-full items-center justify-center rounded-2xl text-lg font-semibold ring-2 transition ${
                  reglages.fond === id ? 'ring-indigo-600' : 'ring-indigo-950/10'
                }`}
                style={{ background: f.carte, color: f.texte }}
              >
                Aa
              </span>
              <span className="text-xs text-indigo-950/60">{f.nom}</span>
            </button>
          ))}
        </div>

        <Titre>Aide à la lecture</Titre>
        <button
          onClick={() => changer({ couleursSons: !reglages.couleursSons })}
          role="switch"
          aria-checked={!!reglages.couleursSons}
          className="w-full rounded-2xl bg-indigo-50/80 px-4 py-3 text-left"
        >
          <span className="flex items-center gap-3">
            <span className="flex-1">
              <span className="block font-semibold text-indigo-950">Sons en couleur{sonsChargement ? '…' : ''}</span>
              <span className="block text-sm text-indigo-950/55">Les sons des cartes de la classe, seulement quand on les entend</span>
            </span>
            <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${reglages.couleursSons ? 'bg-indigo-600' : 'bg-indigo-200'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${reglages.couleursSons ? 'left-6' : 'left-1'}`} />
            </span>
          </span>
          <span className="mt-2.5 flex flex-wrap gap-1.5">
            {SONS.map((s) => (
              <span key={s.id} className="rounded-lg bg-white px-2 py-0.5 text-sm font-bold" style={{ color: s.color }}>
                {s.label}
              </span>
            ))}
          </span>
        </button>

        <Titre>Concentration</Titre>
        <button
          onClick={() => changer({ focus: !reglages.focus })}
          className="flex w-full items-center gap-3 rounded-2xl bg-indigo-50/80 px-4 py-3 text-left"
        >
          <span className="flex-1">
            <span className="block font-semibold text-indigo-950">Focus sur la phrase lue</span>
            <span className="block text-sm text-indigo-950/55">Le reste du texte s’estompe pendant la lecture</span>
          </span>
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${reglages.focus ? 'bg-indigo-600' : 'bg-indigo-200'}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${reglages.focus ? 'left-6' : 'left-1'}`} />
          </span>
        </button>

        {!commeFeuille && <Titre>Mise en page</Titre>}
        {!commeFeuille && (
        <button
          onClick={() => changer({ texteSimple: !reglages.texteSimple })}
          className="flex w-full items-center gap-3 rounded-2xl bg-indigo-50/80 px-4 py-3 text-left"
        >
          <span className="flex-1">
            <span className="block font-semibold text-indigo-950">Texte simple</span>
            <span className="block text-sm text-indigo-950/55">Sans titres ni listes : le texte à la suite</span>
          </span>
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${reglages.texteSimple ? 'bg-indigo-600' : 'bg-indigo-200'}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${reglages.texteSimple ? 'left-6' : 'left-1'}`} />
          </span>
        </button>
        )}
      </div>
    </div>
  )
}
