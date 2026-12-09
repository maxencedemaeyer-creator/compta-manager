import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { CLASSES_PAR_DEFAUT, COLLECTION_REPONSES, DOC_CONFIG } from './reglages.js'
import { QUESTIONS_PAR_DEFAUT } from './questionnaire.js'

// =============================================================
//  ENQUÊTE ÉVAL : SEUL fichier qui parle à Firebase.
//  Pour installer l'appli sur un autre site : adapter l'import de `auth` / `db` ci-dessus
//  (ou remplacer ce fichier par un autre stockage : mêmes fonctions exportées).
//
//  Firestore :
//   • enqueteEvalConfig/questionnaire : { questions, classes, passation }
//   • enqueteEvalReponses/<id>        : une réponse d'élève (avec une copie du questionnaire)
// =============================================================

export function idReponse(passation, classe, prenom, nom) {
  const net = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return [net(passation) || 'sans', net(classe), net(prenom), net(nom)].join('_')
}

// Connexion anonyme à Firebase (déjà faite par le site en général : on réutilise)
export function useConnexion() {
  const [pret, setPret] = useState(!!auth.currentUser)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (u) => { if (u) setPret(true) })
    if (!auth.currentUser) signInAnonymously(auth).catch((e) => setErreur(e.message || 'Connexion impossible'))
    return stop
  }, [])
  return { pret, erreur }
}

const CONFIG_DEFAUT = { questions: QUESTIONS_PAR_DEFAUT, classes: CLASSES_PAR_DEFAUT, passation: '' }

function lireConfig(donnees) {
  const d = donnees || {}
  return {
    questions: Array.isArray(d.questions) && d.questions.length ? d.questions : QUESTIONS_PAR_DEFAUT,
    classes: Array.isArray(d.classes) && d.classes.length ? d.classes : CLASSES_PAR_DEFAUT,
    passation: typeof d.passation === 'string' ? d.passation : '',
  }
}

// Questionnaire + classes + nom de la passation, en direct. Si Firebase tarde, les questions de départ.
export function useConfig(pret) {
  const [config, setConfig] = useState(CONFIG_DEFAUT)
  const [charge, setCharge] = useState(false)
  useEffect(() => {
    const secours = setTimeout(() => setCharge(true), 6000)
    return () => clearTimeout(secours)
  }, [])
  useEffect(() => {
    if (!pret) return
    return onSnapshot(doc(db, ...DOC_CONFIG), (snap) => {
      setConfig(lireConfig(snap.exists() ? snap.data() : null))
      setCharge(true)
    }, () => setCharge(true))
  }, [pret])
  return { config, charge }
}

export async function lireConfigUneFois() {
  const snap = await getDoc(doc(db, ...DOC_CONFIG))
  return lireConfig(snap.exists() ? snap.data() : null)
}

export function enregistrerConfig(config) {
  return setDoc(doc(db, ...DOC_CONFIG), { ...config, updatedAt: serverTimestamp() })
}

// Toutes les réponses, en direct (espace enseignant)
export function useReponses(pret) {
  const [reponses, setReponses] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    if (!pret) return
    return onSnapshot(collection(db, COLLECTION_REPONSES), (snap) => {
      setReponses(snap.docs.map((d) => {
        const x = d.data()
        return { id: d.id, ...x, date: x.date || null }
      }))
      setChargement(false)
    }, (e) => { setErreur(e.message); setChargement(false) })
  }, [pret])
  return { reponses, chargement, erreur }
}

// Envoie la réponse d'un élève. Le questionnaire du moment est recopié avec la réponse :
// les données restent compréhensibles même si les questions sont modifiées après.
export function envoyerReponse({ nom, prenom, classe, passation, reponses, questionnaire }) {
  const id = idReponse(passation, classe, prenom, nom)
  return setDoc(doc(db, COLLECTION_REPONSES, id), {
    nom, prenom, classe, passation: passation || '',
    date: new Date().toISOString(),
    reponses,
    questionnaire,
    envoyeLe: serverTimestamp(),
  }).then(() => id)
}

export function supprimerReponse(id) {
  return deleteDoc(doc(db, COLLECTION_REPONSES, id))
}
