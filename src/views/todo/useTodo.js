import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import { usePin } from '../../context/PinContext.jsx'
import { withTimeout } from '../../utils/withTimeout.js'

// =============================================================
//  À faire (Firebase) : SEUL point d'accès aux données de l'appli.
//  Collection partagée entre les profils : todo/{id}
//  { titre, description, qui ('maxence'|'julie'|'les-deux'),
//    echeance ('AAAA-MM-JJ' ou ''), rdv (bool), rdvDebut, rdvFin,
//    liens ([{ url }]), nbPieces, fait (bool), faitLe, faitPar,
//    creePar, creeLe, majLe }
//  Pièces jointes : todo/{id}/pieces/{pieceId}
//    { nom, type, estImage, data (data URL), taille, creeLe }
//  Maxence et Julie voient exactement les mêmes tâches (temps réel).
// =============================================================
const TODO = 'todo'
const enMs = (t) => (t?.toMillis ? t.toMillis() : 0)

export function useTodo() {
  const { authReady, profilId } = usePin()
  const [taches, setTaches] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!authReady) return
    setChargement(true)
    return onSnapshot(
      collection(db, TODO),
      (snap) => {
        setTaches(snap.docs.map((d) => {
          const data = d.data()
          // Une tâche tout juste créée n'a pas encore sa date serveur : on la place en haut
          return { id: d.id, ...data, creeLeMs: enMs(data.creeLe) || Date.now() }
        }))
        setChargement(false)
      },
      (err) => {
        console.error('Erreur Firestore (todo) :', err)
        setErreur('Impossible de charger la liste.')
        setChargement(false)
      }
    )
  }, [authReady])

  async function ecrirePieces(id, pieces) {
    for (const p of pieces) {
      await withTimeout(
        addDoc(collection(db, TODO, id, 'pieces'), {
          nom: p.nom,
          type: p.type,
          estImage: p.estImage,
          data: p.data,
          taille: p.taille,
          creeLe: serverTimestamp(),
        }),
        30000
      )
    }
  }

  // pieces : fichiers déjà préparés (voir piecesUtils.preparerFichier)
  async function ajouter(champs, pieces = []) {
    const ref = await withTimeout(
      addDoc(collection(db, TODO), {
        ...champs,
        nbPieces: pieces.length,
        fait: false,
        creePar: profilId,
        creeLe: serverTimestamp(),
        majLe: serverTimestamp(),
      })
    )
    await ecrirePieces(ref.id, pieces)
  }

  async function modifier(id, champs, { ajoutees = [], retirees = [], nbPiecesAvant = 0 } = {}) {
    const nbPieces = Math.max(0, nbPiecesAvant - retirees.length + ajoutees.length)
    await withTimeout(updateDoc(doc(db, TODO, id), { ...champs, nbPieces, majLe: serverTimestamp() }))
    for (const pieceId of retirees) await withTimeout(deleteDoc(doc(db, TODO, id, 'pieces', pieceId)))
    await ecrirePieces(id, ajoutees)
  }

  async function basculerFait(tache) {
    const fait = !tache.fait
    await modifier(tache.id, fait ? { fait, faitLe: serverTimestamp(), faitPar: profilId } : { fait, faitLe: null, faitPar: null })
  }

  async function supprimer(id) {
    const pieces = await withTimeout(getDocs(collection(db, TODO, id, 'pieces')))
    for (const d of pieces.docs) await withTimeout(deleteDoc(d.ref))
    await withTimeout(deleteDoc(doc(db, TODO, id)))
  }

  return { taches, chargement, erreur, profilId, ajouter, modifier, basculerFait, supprimer }
}

// Pièces jointes d'une tâche (chargées seulement quand on ouvre la tâche)
export function usePieces(tacheId) {
  const { authReady } = usePin()
  const [pieces, setPieces] = useState([])
  const [chargement, setChargement] = useState(!!tacheId)

  useEffect(() => {
    if (!authReady || !tacheId) {
      setPieces([])
      setChargement(false)
      return
    }
    setChargement(true)
    return onSnapshot(
      collection(db, TODO, tacheId, 'pieces'),
      (snap) => {
        setPieces(snap.docs.map((d) => ({ id: d.id, ...d.data(), creeLeMs: enMs(d.data().creeLe) || Date.now() })).sort((a, b) => a.creeLeMs - b.creeLeMs))
        setChargement(false)
      },
      () => setChargement(false)
    )
  }, [authReady, tacheId])

  return { pieces, chargement }
}
