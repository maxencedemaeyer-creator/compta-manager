import { useState } from 'react'
import { AUX, COMPOSES, NOM_AUX, NOM_TEMPS, TEMPS } from './donnees.js'
import { colle, creerAux, creerPP, creerQuelTemps, creerTri, tempsAux } from './logique.js'
import { Bulle, BoutonSuivant, C_AUX, C_PP, C_SIMPLE, Choix, Ecran, FormeVerbale, Manche, Phrase, etatChoix } from './ui.jsx'

// =============================================================
//  Les quatre volets du jeu (+ le mémo).
//  Chaque exercice : on touche une réponse ; si c'est faux, le bouton
//  se barre, une aide apparaît et on peut réessayer. Une étoile = juste
//  du premier coup.
// =============================================================

// Petit morceau coloré dans les aides
const Aux = ({ children }) => <strong style={{ color: '#be185d' }}>{children}</strong>
const PP = ({ children }) => <strong style={{ color: '#4d7c0f' }}>{children}</strong>

// Indices pour reconnaître un temps simple
const INDICE_SIMPLE = {
  present: 'ce qui se passe maintenant (je grimpe, nous construisons…)',
  imparfait: 'terminaisons -ais, -ait, -ions, -iez, -aient',
  ps: 'temps du récit : -a, -it, -ut, -èrent, -irent… (il dessina, ils ouvrirent)',
  futur: 'demain : -rai, -ras, -ra, -rons, -rez, -ront',
  cond: 'si… : -rais, -rait, -rions, -riez, -raient',
  subj: 'il vient après « Il faut que… »',
}

// ---------- 1. Simple ou composé ? ----------
function ExTri({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)
  const bonne = ex.type
  const choisir = (o) => {
    if (ok || fausses.includes(o)) return
    if (o === bonne) setOk(true)
    else setFausses((f) => [...f, o])
  }
  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Le verbe encadré est-il à un <strong className="text-cyan-200">temps simple</strong> ou à un <strong className="text-pink-200">temps composé</strong> ?
      </p>
      <div className="mt-4 min-h-[6.5rem] sm:min-h-[8rem] flex items-center justify-center">
        <FormeVerbale f={ex} devoile={ok} />
      </div>
      <div className="mt-4 grid sm:grid-cols-2 gap-3 sm:gap-4">
        <Choix etat={etatChoix('simple', bonne, fausses, ok)} onClick={() => choisir('simple')} className="text-left">
          <span className="block tp-mot text-2xl sm:text-3xl" style={{ color: fausses.includes('simple') ? undefined : C_SIMPLE }}>
            Temps simple
          </span>
          <span className="block text-sm sm:text-base font-medium opacity-75">1 seul mot : le verbe conjugué</span>
        </Choix>
        <Choix etat={etatChoix('compose', bonne, fausses, ok)} onClick={() => choisir('compose')} className="text-left">
          <span className="block tp-mot text-2xl sm:text-3xl" style={{ color: fausses.includes('compose') ? undefined : C_AUX }}>
            Temps composé
          </span>
          <span className="block text-sm sm:text-base font-medium opacity-75">2 mots : auxiliaire + participe passé</span>
        </Choix>
      </div>
      <div className="mt-4 space-y-3 min-h-[4rem]">
        {fausses.length > 0 && !ok && (
          <Bulle ton="ko">
            {ex.piege ? (
              <>
                Attention au piège ! <strong>« {ex.v} »</strong> est bien le verbe {NOM_AUX[ex.piege]}… mais regarde : y a-t-il un <PP>participe passé</PP> juste après ?
              </>
            ) : ex.type === 'compose' ? (
              <>
                Compte les mots du verbe : <Aux>{ex.aux}</Aux> + <PP>{ex.pp}</PP>. Le premier est une forme de <strong>{NOM_AUX[ex.verbe.aux]}</strong>…
              </>
            ) : (
              <>Compte les mots du verbe : il n’y en a qu’un seul. Y a-t-il un auxiliaire ?</>
            )}
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              {ex.type === 'compose' ? (
                <>
                  <Aux>{ex.aux}</Aux> = auxiliaire {NOM_AUX[ex.verbe.aux]} + <PP>{ex.pp}</PP> = participe passé de <em>{ex.verbe.inf}</em>. C’est un <strong>temps composé</strong> : {NOM_TEMPS[ex.temps]}.
                </>
              ) : ex.piege ? (
                <>
                  Bien vu ! Ici, <strong>{NOM_AUX[ex.piege]}</strong> est employé <strong>tout seul</strong>, comme un verbe ordinaire : pas de participe passé. C’est un <strong>temps simple</strong> : {NOM_TEMPS[ex.temps]}.
                </>
              ) : (
                <>
                  Un seul mot, pas d’auxiliaire : c’est un <strong>temps simple</strong> ({NOM_TEMPS[ex.temps]}).
                </>
              )}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(fausses.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

// ---------- 2. L'auxiliaire ----------
function ExAux({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)
  const choisir = (o) => {
    if (ok || fausses.includes(o)) return
    if (o === ex.bonne) setOk(true)
    else setFausses((f) => [...f, o])
  }
  const dernierFaux = fausses[fausses.length - 1]
  const mauvaisAux = dernierFaux && AUX[ex.verbe.aux === 'avoir' ? 'etre' : 'avoir'][ex.tempsAux][ex.sujet.p] === dernierFaux
  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Complète avec le bon <strong style={{ color: C_AUX }}>auxiliaire</strong>. Temps demandé : <strong className="text-amber-200 text-xl sm:text-2xl">{NOM_TEMPS[ex.temps]}</strong>
      </p>
      <div className="mt-4">
        <Phrase>
          {ex.avant}{' '}
          {ok ? (
            <span className="tp-pop inline-block rounded-xl px-2" style={{ color: C_AUX, background: `${C_AUX}22` }}>
              {ex.aux}
            </span>
          ) : (
            <span className="inline-block min-w-[3em] border-b-4 border-dashed border-white/50 text-transparent">…</span>
          )}{' '}
          <span style={{ color: C_PP }}>{ex.pp}</span> {ex.apres}
        </Phrase>
      </div>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {ex.options.map((o) => (
          <Choix key={o} etat={etatChoix(o, ex.bonne, fausses, ok)} onClick={() => choisir(o)} className="tp-mot text-[clamp(1.4rem,4.5vh,2.5rem)]">
            {o}
          </Choix>
        ))}
      </div>
      <div className="mt-4 space-y-3 min-h-[4rem]">
        {fausses.length > 0 && !ok && (
          <Bulle ton="ko">
            {mauvaisAux ? (
              <>
                Bon temps, mais mauvais auxiliaire : <em>{ex.verbe.inf}</em> se conjugue avec <strong>{NOM_AUX[ex.verbe.aux]}</strong>.
              </>
            ) : (
              <>
                Le {NOM_TEMPS[ex.temps]} = auxiliaire <strong>{NOM_AUX[ex.verbe.aux]}</strong> à l’<strong>{NOM_TEMPS[ex.tempsAux]}</strong> + participe passé.
              </>
            )}
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              <Aux>{ex.aux}</Aux> = {NOM_AUX[ex.verbe.aux]} à l’{NOM_TEMPS[ex.tempsAux]} → {NOM_TEMPS[ex.temps]}.
              {ex.verbe.aux === 'etre' && <span className="block text-base mt-1">💡 Avec être, le participe s’accorde avec le sujet : « {ex.pp} ».</span>}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(fausses.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

// ---------- 3. Le participe passé ----------
const genre = (sujet) => `${sujet.f ? 'féminin' : 'masculin'} ${sujet.pl ? 'pluriel' : 'singulier'}`
function AidePP({ ex }) {
  const pp = ex.verbe.pp
  if (ex.verbe.aux === 'etre' && ex.pp !== pp) {
    return (
      <>
        Avec l’auxiliaire <strong>être</strong>, le participe passé s’<strong>accorde avec le sujet</strong> « {ex.sujet.t} » ({genre(ex.sujet)}).
      </>
    )
  }
  const ici = `${ex.aux} `
  if (pp.endsWith('é'))
    return (
      <>
        -é ou -er ? Remplace par le verbe <em>mordre</em> : on dirait « {ici}<strong>mordu</strong> », pas « {ici}mordre ». Donc c’est le <PP>participe passé en -é</PP>.
      </>
    )
  if (pp.endsWith('t'))
    return (
      <>
        Lettre muette ? Mets le participe au féminin : « une chose {pp}<strong>e</strong> » → on entend la lettre finale.
      </>
    )
  if (pp.endsWith('i'))
    return (
      <>
        Mets le participe au féminin : « une chose {pp}<strong>e</strong> » → on n’entend ni t ni s : le participe finit par <strong>-i</strong>.
      </>
    )
  return (
    <>
      Ce participe passé se termine par <strong>-u</strong> (comme <em>vendu</em>, <em>mordu</em>). Ce n’est pas un verbe en -er : pas de -é !
    </>
  )
}
function ExPP({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)
  const choisir = (o) => {
    if (ok || fausses.includes(o)) return
    if (o === ex.bonne) setOk(true)
    else setFausses((f) => [...f, o])
  }
  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Choisis le bon <strong style={{ color: C_PP }}>participe passé</strong> du verbe <strong className="text-amber-200 text-xl sm:text-2xl">{ex.verbe.inf}</strong>
      </p>
      <div className="mt-4">
        <Phrase>
          {ex.avant}
          {colle(ex.avant) ? '' : ' '}
          <span style={{ color: C_AUX }}>{ex.aux}</span>{' '}
          {ok ? (
            <span className="tp-pop inline-block rounded-xl px-2" style={{ color: C_PP, background: `${C_PP}22` }}>
              {ex.pp}
            </span>
          ) : (
            <span className="inline-block min-w-[4em] border-b-4 border-dashed border-white/50 text-transparent">…</span>
          )}{' '}
          {ex.apres}
        </Phrase>
      </div>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {ex.options.map((o) => (
          <Choix key={o} etat={etatChoix(o, ex.bonne, fausses, ok)} onClick={() => choisir(o)} className="tp-mot text-[clamp(1.4rem,4.5vh,2.5rem)]">
            {o}
          </Choix>
        ))}
      </div>
      <div className="mt-4 space-y-3 min-h-[4rem]">
        {fausses.length > 0 && !ok && (
          <Bulle ton="ko">
            <AidePP ex={ex} />
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              <Aux>{ex.aux}</Aux> + <PP>{ex.pp}</PP> : {NOM_TEMPS[ex.temps]}.
              {ex.verbe.aux === 'etre' ? (
                <span className="block text-base mt-1">💡 Auxiliaire être : le participe s’accorde avec le sujet « {ex.sujet.t} » ({genre(ex.sujet)}).</span>
              ) : (
                <span className="block text-base mt-1">💡 Auxiliaire avoir : le participe ne s’accorde pas avec le sujet.</span>
              )}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(fausses.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

// ---------- 4. Quel est ce temps ? ----------
function ExTemps({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)
  const choisir = (o) => {
    if (ok || fausses.includes(o)) return
    if (o === ex.temps) setOk(true)
    else setFausses((f) => [...f, o])
  }
  const compose = ex.type === 'compose'
  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        À quel <strong className="text-amber-200">temps</strong> est conjugué le verbe encadré ?
      </p>
      <div className="mt-4 min-h-[6.5rem] sm:min-h-[8rem] flex items-center justify-center">
        <FormeVerbale f={ex} devoile={ok || fausses.length > 0} cacheTemps={!ok} />
      </div>
      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        {ex.options.map((o) => (
          <Choix key={o} etat={etatChoix(o, ex.temps, fausses, ok)} onClick={() => choisir(o)} className="text-lg sm:text-2xl">
            {NOM_TEMPS[o]}
          </Choix>
        ))}
      </div>
      <div className="mt-4 space-y-3 min-h-[4rem]">
        {fausses.length > 0 && !ok && (
          <Bulle ton="ko">
            {compose ? (
              <>
                <p>
                  1. Deux mots → c’est un <strong>temps composé</strong>.
                </p>
                <p>
                  2. L’auxiliaire <Aux>{ex.aux}</Aux> est à l’<strong>{NOM_TEMPS[ex.tempsAux]}</strong>.
                </p>
                <p>3. Quel temps composé fabrique-t-il ? (regarde le mémo)</p>
              </>
            ) : (
              <>
                <p>
                  Un seul mot → c’est un <strong>temps simple</strong>.
                </p>
                <p>Indice : {INDICE_SIMPLE[ex.temps]}.</p>
              </>
            )}
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              {compose ? (
                <>
                  Auxiliaire à l’{NOM_TEMPS[ex.tempsAux]} + participe passé = <strong>{NOM_TEMPS[ex.temps]}</strong>.
                </>
              ) : (
                <>
                  Temps simple : <strong>{NOM_TEMPS[ex.temps]}</strong>.{ex.piege && <> Ici, {NOM_AUX[ex.piege]} est seul : ce n’est pas un auxiliaire.</>}
                </>
              )}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(fausses.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

export const Tri = () => <Manche creer={() => creerTri(10)} Exercice={ExTri} />
export const Auxiliaire = () => <Manche creer={() => creerAux(8)} Exercice={ExAux} />
export const Participe = () => <Manche creer={() => creerPP(8)} Exercice={ExPP} />
export const QuelTemps = () => <Manche creer={() => creerQuelTemps(10)} Exercice={ExTemps} />

// ---------- Le mémo (à projeter) ----------
const PRONOMS = { avoir: ['j’', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'], etre: ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'] }
const PRONOMS_SUBJ = { avoir: ['que j’', 'que tu', 'qu’il/elle', 'que nous', 'que vous', 'qu’ils/elles'], etre: ['que je', 'que tu', 'qu’il/elle', 'que nous', 'que vous', 'qu’ils/elles'] }
const pronomDe = (aux, t, i) => {
  if (t === 'subj') return PRONOMS_SUBJ[aux][i]
  if (aux === 'etre' && i === 0 && t === 'imparfait') return 'j’'
  return PRONOMS[aux][i]
}

function Tableau({ aux }) {
  return (
    <div className="overflow-x-auto rounded-2xl border-2 bg-white/80" style={{ borderColor: C_AUX }}>
      <table className="w-full text-left text-sm sm:text-base">
        <caption className="text-left px-3 pt-2 tp-mot text-xl sm:text-2xl font-bold text-pink-700">{aux === 'avoir' ? 'AVOIR' : 'ÊTRE'}</caption>
        <thead>
          <tr className="text-slate-500">
            {TEMPS.map((t) => (
              <th key={t.id} className="px-2 py-1 font-semibold align-bottom">
                {t.nom}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <tr key={i} className="border-t border-slate-200">
              {TEMPS.map((t) => {
                const p = pronomDe(aux, t.id, i)
                return (
                  <td key={t.id} className="px-2 py-0.5 whitespace-nowrap">
                    <span className="text-slate-500">
                      {p}
                      {p.endsWith('’') ? '' : ' '}
                    </span>
                    <strong className="text-pink-700">{AUX[aux][t.id][i]}</strong>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Memo() {
  return (
    <div className="tp-papier rounded-3xl shadow-2xl text-slate-800 px-4 sm:px-8 py-6 space-y-5">
      <h3 className="tp-mot text-2xl sm:text-3xl font-bold text-indigo-950">Le mémo : temps simple ou temps composé ?</h3>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-cyan-400 bg-cyan-50 px-4 py-3">
          <p className="font-black text-cyan-800 text-lg">Temps simple = 1 mot</p>
          <p className="tp-mot text-xl mt-1">
            Nous <strong className="text-cyan-700">grimpions</strong>.
          </p>
          <p className="text-sm text-slate-600 mt-1">Attention : « il a faim », « nous étions en retard » → avoir / être tout seuls = temps simple !</p>
        </div>
        <div className="rounded-2xl border-2 border-pink-400 bg-pink-50 px-4 py-3">
          <p className="font-black text-pink-800 text-lg">Temps composé = 2 mots</p>
          <p className="tp-mot text-xl mt-1">
            Nous <strong className="text-pink-600">avions</strong> <strong className="text-lime-700">grimpé</strong>.
          </p>
          <p className="text-sm text-slate-600 mt-1">
            <span className="text-pink-700 font-bold">auxiliaire avoir ou être</span> + <span className="text-lime-700 font-bold">participe passé</span>. Avec être, le participe s’accorde avec le sujet (elles sont descendu<strong>es</strong>).
          </p>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-indigo-200 bg-white/80 overflow-hidden">
        <p className="px-4 pt-3 font-black text-indigo-950 text-lg">Le temps de l’auxiliaire donne le nom du temps composé</p>
        <table className="w-full text-sm sm:text-base mt-2">
          <tbody>
            {COMPOSES.map((c) => (
              <tr key={c.id} className="border-t border-indigo-100">
                <td className="px-4 py-1.5">
                  auxiliaire à l’<strong className="text-pink-700">{NOM_TEMPS[c.aux]}</strong>
                </td>
                <td className="px-2 text-slate-400">→</td>
                <td className="px-4 py-1.5 font-bold text-indigo-900">{c.nom}</td>
                <td className="px-4 py-1.5 text-slate-500 hidden sm:table-cell">
                  {exempleMemo(c.id)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3">
        <Tableau aux="avoir" />
        <Tableau aux="etre" />
      </div>
    </div>
  )
}
function exempleMemo(id) {
  const aux = AUX.avoir[tempsAux(id)][3]
  return `${tempsAux(id) === 'subj' ? 'que ' : ''}nous ${aux} dessiné`
}

