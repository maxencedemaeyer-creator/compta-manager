import { useEffect, useRef, useState } from 'react'
import { arrayRemove, collection, deleteDoc, doc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { cleDeLien, nomDuSite } from './liens.js'
import { miniature } from './image.js'

// =============================================================
//  Patrons et modèles : SEUL fichier qui parle à Firebase
//  (dossier utilisateurs/julie) et au serveur (/api/apercu-lien).
//  - patrons_liens/{id}      : { url, site, titre (écrit par Julie), titreSite,
//                                image (miniature), photoPerso, note, valide,
//                                categories[], apercu: 'attente' | 'fait', creeLe }
//  - patrons_categories/{id} : { nom, couleur, creeLe }
// =============================================================
const DOSSIER = ['utilisateurs', 'julie']
const LIENS = 'patrons_liens'
const CATEGORIES = 'patrons_categories'
const col = (nom) => collection(db, ...DOSSIER, nom)
const ref = (nom, id) => doc(db, ...DOSSIER, nom, id)

const enMs = (t) => (t?.toMillis ? t.toMillis() : Date.now() + 1000)

function limite(promesse) {
  return Promise.race([
    promesse,
    new Promise((_, non) => setTimeout(() => non(new Error('Pas de connexion pour le moment. Vérifie internet et réessaie.')), 15000)),
  ])
}

function useCollection(nom, trier) {
  const [etat, setEtat] = useState({ liste: [], chargement: true, erreur: '' })
  useEffect(() => {
    let arreter = () => {}
    const fin = onAuthStateChanged(auth, (user) => {
      arreter()
      if (!user) return
      arreter = onSnapshot(
        col(nom),
        (snap) => setEtat({ liste: snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(trier), chargement: false, erreur: '' }),
        (err) => {
          console.error(`Erreur Firestore (${nom}) :`, err)
          setEtat((e) => ({ ...e, chargement: false, erreur: 'Impossible de charger tes modèles. Réessaie dans un instant.' }))
        }
      )
    })
    return () => {
      fin()
      arreter()
    }
  }, [nom, trier])
  return etat
}

const recentsDabord = (a, b) => enMs(b.creeLe) - enMs(a.creeLe) || (a.rang || 0) - (b.rang || 0)
const parNom = (a, b) => a.nom.localeCompare(b.nom, 'fr')
export const usePatrons = () => useCollection(LIENS, recentsDabord)
export const useCategories = () => useCollection(CATEGORIES, parNom)

// ---------- Modèles ----------

// Ajoute des liens (sauf ceux déjà là). Renvoie { ajoutes: [id], existant }.
export async function ajouterLiens(urls, dejaLa) {
  const connus = new Map(dejaLa.map((p) => [cleDeLien(p.url), p]))
  const nouveaux = urls.filter((u) => !connus.has(cleDeLien(u)))
  const ajoutes = []
  for (let i = 0; i < nouveaux.length; i += 400) {
    const lot = writeBatch(db)
    nouveaux.slice(i, i + 400).forEach((url, k) => {
      const r = doc(col(LIENS))
      ajoutes.push(r.id)
      lot.set(r, {
        url,
        site: nomDuSite(url),
        titre: '',
        titreSite: '',
        image: '',
        photoPerso: false,
        note: '',
        valide: false,
        categories: [],
        apercu: 'attente',
        rang: i + k,
        creeLe: serverTimestamp(),
      })
    })
    await limite(lot.commit())
  }
  return { ajoutes, existant: nouveaux.length ? null : connus.get(cleDeLien(urls[0])) }
}

export const modifierPatron = (id, champs) => limite(updateDoc(ref(LIENS, id), champs))
export const supprimerPatron = (id) => limite(deleteDoc(ref(LIENS, id)))

export async function mettrePhoto(id, fichier) {
  const adresse = URL.createObjectURL(fichier)
  try {
    await modifierPatron(id, { image: await miniature(adresse), photoPerso: true })
  } finally {
    URL.revokeObjectURL(adresse)
  }
}

// Titre et image d'un lien, demandés au serveur ; null = serveur occupé, à réessayer plus tard
async function lireApercu(url) {
  const rep = await fetch('/api/apercu-lien', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  if (!rep.ok && rep.status !== 400) return null
  const infos = rep.ok ? await rep.json() : {}
  return { titreSite: infos.titre || '', image: infos.image ? await miniature(infos.image).catch(() => '') : '' }
}

// ---------- Ajout sans code PIN (menu Partager, voir AjoutRapide.jsx) ----------
// Ne lit que les modèles qui ont exactement ces liens : rien d'autre de la réserve n'est chargé.
const connexion = () =>
  new Promise((oui) => {
    const fin = onAuthStateChanged(auth, (user) => {
      if (!user) return
      oui()
      setTimeout(() => fin())
    })
  })

export async function ajouterSansCode(urls) {
  await limite(connexion())
  const snap = await limite(getDocs(query(col(LIENS), where('url', 'in', urls))))
  return ajouterLiens(urls, snap.docs.map((d) => ({ id: d.id, ...d.data() })))
}

// Complète le modèle tout juste ajouté. Page fermée avant la fin : l'appli reprendra à l'ouverture.
export async function completerApercu(id, url) {
  const infos = await lireApercu(url)
  if (infos) await modifierPatron(id, { apercu: 'fait', titreSite: infos.titreSite, ...(infos.image ? { image: infos.image } : {}) })
  return infos
}

// Va chercher l'image et le titre des modèles qui n'en ont pas encore, deux à la fois.
// Si l'appli est fermée en route, ça reprend à la prochaine ouverture.
// Renvoie l'ensemble des id en cours de recherche.
export function useApercus(patrons) {
  const actuels = useRef(patrons)
  actuels.current = patrons
  const essayes = useRef(new Set())
  const actifs = useRef(0)
  const [enCours, setEnCours] = useState(() => new Set())

  useEffect(() => {
    const marquer = (id, oui) =>
      setEnCours((avant) => {
        const s = new Set(avant)
        if (oui) s.add(id)
        else s.delete(id)
        return s
      })

    async function traiter(p) {
      essayes.current.add(p.id)
      actifs.current += 1
      marquer(p.id, true)
      try {
        // Serveur occupé ou en panne : le modèle reste « en attente », nouvel essai à la prochaine ouverture
        const infos = await lireApercu(p.url)
        if (!infos) return
        const maintenant = actuels.current.find((x) => x.id === p.id)
        if (!maintenant) return // supprimé entre-temps
        const champs = { apercu: 'fait', titreSite: infos.titreSite }
        if (infos.image && !maintenant.photoPerso) champs.image = infos.image
        await modifierPatron(p.id, champs)
      } catch (err) {
        console.error('Aperçu du lien :', err)
      } finally {
        actifs.current -= 1
        marquer(p.id, false)
        lancer()
      }
    }
    function lancer() {
      for (const p of actuels.current) {
        if (actifs.current >= 2) return
        if (p.apercu === 'attente' && !essayes.current.has(p.id)) traiter(p)
      }
    }
    lancer()
  }, [patrons])

  return enCours
}

// ---------- Catégories ----------
export async function enregistrerCategorie({ id, nom, couleur }) {
  const r = id ? ref(CATEGORIES, id) : doc(col(CATEGORIES))
  await limite(setDoc(r, { nom: nom.trim(), couleur, ...(id ? {} : { creeLe: serverTimestamp() }) }, { merge: true }))
  return r.id
}

// Les modèles de la catégorie sont gardés, ils perdent juste la pastille
export async function supprimerCategorie(id) {
  const snap = await limite(getDocs(query(col(LIENS), where('categories', 'array-contains', id))))
  const lot = writeBatch(db)
  snap.docs.slice(0, 450).forEach((d) => lot.update(d.ref, { categories: arrayRemove(id) }))
  lot.delete(ref(CATEGORIES, id))
  await limite(lot.commit())
}
