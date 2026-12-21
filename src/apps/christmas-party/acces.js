import { useEffect, useState } from 'react'
import {
  arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocs, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { COLLECTION_PARTIES, DOC_ACTUELLE, DOC_HISTORIQUE, DOC_QUESTIONS } from './reglages.js'
import { lireBanque } from './questions.js'

// =============================================================
//  CHRISTMAS PARTY : SEUL fichier qui parle à Firebase.
//  Pour installer l'appli sur un autre site : adapter l'import de `auth` / `db` ci-dessus.
//  Collections : voir reglages.js.
// =============================================================

const partie = (code) => doc(db, COLLECTION_PARTIES, code)

// Connexion anonyme (les invités n'ont pas de code PIN)
export function useConnexion() {
  const [uid, setUid] = useState(auth.currentUser?.uid || null)
  const [erreur, setErreur] = useState('')
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (u) => setUid(u?.uid || null))
    if (!auth.currentUser) signInAnonymously(auth).catch((e) => setErreur(e.message || 'Connexion impossible'))
    return stop
  }, [])
  return { pret: !!uid, uid, erreur }
}

function useDoc(ref, actif, lire = (d) => d) {
  const [val, setVal] = useState(undefined)
  const chemin = ref?.path
  useEffect(() => {
    if (!actif || !ref) return
    return onSnapshot(ref, (s) => setVal(s.exists() ? lire(s.data()) : null), (e) => { console.error('Party :', chemin, e); setVal(null) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chemin, actif])
  return val
}

// ---------- Banque de questions ----------
export function useBanque(pret) {
  const [etat, setEtat] = useState({ banque: lireBanque(null), supprimees: [], charge: false })
  useEffect(() => {
    if (!pret) return
    return onSnapshot(doc(db, ...DOC_QUESTIONS), (s) => {
      const d = s.exists() ? s.data() : null
      setEtat({ banque: lireBanque(d), supprimees: d?.supprimees || [], charge: true })
    }, () => setEtat((e) => ({ ...e, charge: true })))
  }, [pret])
  return etat
}

export function enregistrerBanque(liste, supprimees) {
  return setDoc(doc(db, ...DOC_QUESTIONS), { liste, supprimees, modifieLe: Date.now() })
}

// ---------- Historique : questions déjà jouées lors des parties précédentes ----------
export async function lireHistorique() {
  try {
    const d = await getDoc(doc(db, ...DOC_HISTORIQUE))
    return d.exists() ? d.data().ids || [] : []
  } catch {
    return []
  }
}

export function noterHistorique(ids) {
  if (!ids.length) return Promise.resolve()
  return setDoc(doc(db, ...DOC_HISTORIQUE), { ids: arrayUnion(...ids) }, { merge: true }).catch(() => {})
}

// ---------- Parties ----------
export function usePartie(code, pret) {
  return useDoc(code ? partie(code) : null, pret && !!code)
}

// Relecture directe sur le serveur (téléphone resté en retard)
export async function lirePartieServeur(code) {
  const d = await getDocFromServer(partie(code))
  return d.exists() ? d.data() : null
}

export function useActuelle(pret) {
  const v = useDoc(doc(db, ...DOC_ACTUELLE), pret, (d) => d.code || null)
  return v
}

export function definirActuelle(code) {
  return setDoc(doc(db, ...DOC_ACTUELLE), { code, le: Date.now() })
}

export async function creerPartie(code, donnees) {
  const ref = partie(code)
  const deja = await getDoc(ref)
  if (deja.exists()) throw new Error('code déjà pris')
  await setDoc(ref, { code, creeLe: Date.now(), ...donnees })
  await definirActuelle(code)
}

export function majPartie(code, patch) {
  return updateDoc(partie(code), { ...patch, majLe: Date.now() })
}

export const supprimer = deleteField

export async function listerParties() {
  const s = await getDocs(query(collection(db, COLLECTION_PARTIES), orderBy('creeLe', 'desc'), limit(12)))
  return s.docs.map((d) => d.data())
}

export async function supprimerPartie(code) {
  const batch = writeBatch(db)
  for (const sous of ['joueurs', 'reponses']) {
    const s = await getDocs(collection(db, COLLECTION_PARTIES, code, sous))
    s.docs.forEach((d) => batch.delete(d.ref))
  }
  batch.delete(partie(code))
  await batch.commit()
}

// ---------- Joueurs ----------
export function useJoueurs(code, pret) {
  const [liste, setListe] = useState([])
  useEffect(() => {
    if (!pret || !code) return
    return onSnapshot(collection(db, COLLECTION_PARTIES, code, 'joueurs'), (s) => {
      setListe(s.docs.map((d) => ({ uid: d.id, ...d.data() })).filter((j) => !j.retire).sort((a, b) => (a.rejointLe || 0) - (b.rejointLe || 0)))
    })
  }, [code, pret])
  return liste
}

export function rejoindre(code, uid, joueur) {
  return setDoc(doc(db, COLLECTION_PARTIES, code, 'joueurs', uid), { ...joueur, retire: false, rejointLe: Date.now() }, { merge: true })
}

export function majJoueur(code, uid, patch) {
  return setDoc(doc(db, COLLECTION_PARTIES, code, 'joueurs', uid), patch, { merge: true })
}

export function retirerJoueur(code, uid) {
  return updateDoc(doc(db, COLLECTION_PARTIES, code, 'joueurs', uid), { retire: true })
}

// ---------- Réponses ----------
// Réponses du défi i (tentative t) en direct
export function useReponses(code, i, t, pret) {
  const [liste, setListe] = useState([])
  useEffect(() => {
    setListe([])
    if (!pret || !code || !Number.isInteger(i)) return
    return onSnapshot(query(collection(db, COLLECTION_PARTIES, code, 'reponses'), where('i', '==', i)), (s) => {
      setListe(s.docs.map((d) => d.data()).filter((r) => r.t === t).sort((a, b) => (a.recuLe || 0) - (b.recuLe || 0)))
    })
  }, [code, i, t, pret])
  return liste
}

export function repondre(code, i, t, uid, donnees) {
  return setDoc(doc(db, COLLECTION_PARTIES, code, 'reponses', `${i}_${t}_${uid}`), { i, t, uid, ...donnees, recuLe: Date.now() }, { merge: true })
}

export async function lireReponses(code, i, t) {
  const s = await getDocs(query(collection(db, COLLECTION_PARTIES, code, 'reponses'), where('i', '==', i)))
  return s.docs.map((d) => d.data()).filter((r) => r.t === t)
}

export { deleteDoc }
