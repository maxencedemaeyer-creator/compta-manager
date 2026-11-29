import { parserPhrase } from './logique.js'

// =============================================================
//  Phrases des volets « Retrouve » et « Trie ».
//  Chaque CC est entouré d'accolades avec sa catégorie : {texte|catégorie}
//  Catégories : lieu, temps, maniere, cause, but, condition, consequence, opposition
//
//  Règles pour ajouter une phrase :
//   - la phrase doit rester correcte quand on enlève le(s) CC ;
//   - si le CC est en début de phrase, il porte la majuscule et est suivi d'une virgule ;
//   - ne pas laisser dans la phrase un autre CC non balisé (sinon l'élève le cherchera en vain).
// =============================================================
const SOURCES = [
  // ---------- 📍 lieu ----------
  'Je dors {dans le canapé|lieu}.',
  'L’inspectrice cherche des indices {dans la bibliothèque|lieu}.',
  '{Dans la cuisine|lieu}, la cuisinière prépare le dîner.',
  'Le jardinier range les outils {derrière la serre|lieu}.',
  'Un étrange bruit résonne {dans le grenier|lieu}.',
  'Le majordome attend {devant la porte du salon|lieu}.',
  '{Sur la table du salon|lieu}, un vieux chandelier brille.',
  'Les invités se promènent {dans le parc du manoir|lieu}.',
  'Le colonel fume sa pipe {sur la terrasse|lieu}.',
  'Mon chien joue {au fond du jardin|lieu}.',
  'La comtesse lit {près de la fenêtre|lieu}.',

  // ---------- ⏰ temps ----------
  '{Hier soir|temps}, un cri a retenti dans le manoir.',
  'Le détective arrive {à minuit|temps}.',
  'Les invités dînent {à huit heures|temps}.',
  '{Pendant la nuit|temps}, la tempête a secoué les volets.',
  'La cuisinière se lève {tous les jours|temps}.',
  'Le colonel a disparu {après le dîner|temps}.',
  '{Dimanche dernier|temps}, nous avons visité un vieux château.',
  'L’inspectrice interroge les témoins {demain matin|temps}.',
  'Je ferai mes devoirs {après l’école|temps}.',
  'Le jardinier a vu une ombre {la nuit dernière|temps}.',

  // ---------- 🎭 manière ----------
  'Le chat marche {sans faire de bruit|maniere}.',
  'Le détective examine la serrure {avec une loupe|maniere}.',
  '{À pas de loup|maniere}, le voleur s’approche du coffre.',
  'La comtesse parle {d’une voix tremblante|maniere}.',
  'Les enfants rangent leur chambre {en chantant|maniere}.',
  'Le majordome ouvre la porte {avec précaution|maniere}.',
  'Le vent souffle {très fort|maniere}.',
  'Le cuisinier court {à toute vitesse|maniere}.',
  'Elle écrit sa lettre {avec un stylo plume|maniere}.',
  'Il referme le livre {d’un geste lent|maniere}.',

  // ---------- 🔍 cause ----------
  'Le match est annulé {à cause de la pluie|cause}.',
  'La comtesse tremble {de peur|cause}.',
  'Le jardinier est en retard {parce qu’il a perdu ses clés|cause}.',
  '{Grâce à une empreinte|cause}, l’inspectrice a trouvé le coupable.',
  'Le chat se cache {parce qu’il a entendu un bruit|cause}.',
  'Les invités sont partis {à cause de l’orage|cause}.',
  '{Comme il neigeait|cause}, nous sommes restés au manoir.',
  'Le colonel est pâle {de fatigue|cause}.',

  // ---------- 🎯 but ----------
  'L’inspectrice interroge les témoins {pour découvrir la vérité|but}.',
  'Le voleur éteint la lumière {afin de ne pas être vu|but}.',
  'Nous partons tôt {pour arriver à l’heure|but}.',
  'Le jardinier arrose les roses {afin qu’elles fleurissent|but}.',
  '{Pour retrouver la clé|but}, tout le monde fouille le salon.',
  'Le majordome fait sonner la cloche {pour appeler les invités|but}.',
  'Elle prend une loupe {pour mieux voir les empreintes|but}.',
  'Il a fermé la fenêtre {afin de ne pas prendre froid|but}.',

  // ---------- 🔑 condition ----------
  '{S’il pleut demain|condition}, nous resterons au manoir.',
  'Tu pourras entrer {à condition de frapper|condition}.',
  '{En cas d’orage|condition}, ferme les volets.',
  '{Si tu trouves la clé|condition}, tu ouvriras le coffre.',
  'Le détective résoudra l’enquête {s’il trouve un témoin|condition}.',
  '{Si vous avez peur|condition}, restez près de moi.',
  'Nous irons au parc {si le soleil brille|condition}.',
  'Vous pourrez partir {à condition de dire la vérité|condition}.',

  // ---------- 💥 conséquence ----------
  'La tempête s’est levée, {si bien que le bateau n’a pas pu partir|consequence}.',
  'Le chat a renversé le vase, {de sorte que l’eau coule partout|consequence}.',
  'Il a oublié ses clés, {si bien qu’il a dormi dehors|consequence}.',
  'Le colonel a crié, {de sorte que tout le monde s’est réveillé|consequence}.',
  'La lumière s’est éteinte, {si bien que nous sommes restés dans le noir|consequence}.',
  'Le pont s’est effondré, {si bien que le village est isolé|consequence}.',
  'Le feu s’est éteint, {si bien que la pièce est devenue glaciale|consequence}.',
  'Il a neigé, {si bien que les routes sont bloquées|consequence}.',

  // ---------- ⚔️ opposition ----------
  '{Malgré la pluie|opposition}, les invités sont arrivés.',
  'Le chat dort {même s’il y a du bruit|opposition}.',
  '{Bien qu’il soit très fatigué|opposition}, le détective continue l’enquête.',
  'Le jardinier travaille {malgré la chaleur|opposition}.',
  '{Même s’il a peur|opposition}, le garçon entre dans la cave.',
  'Nous sortons {malgré l’orage|opposition}.',
  'Elle a gagné {bien qu’elle ait commencé en retard|opposition}.',
  '{Contrairement à son frère|opposition}, Léa déteste le chocolat.',

  // ---------- phrases à deux CC ----------
  '{Hier soir|temps}, le chat dormait {sur le canapé|lieu}.',
  'Le détective cherche {à la cave|lieu} {avec une lampe|maniere}.',
  '{Ce soir|temps}, nous mangerons {dans la véranda|lieu}.',
  'Le voleur est entré {par la fenêtre|lieu} {pendant la nuit|temps}.',
  '{Malgré la pluie|opposition}, nous avons joué {dans le parc|lieu}.',
  'Il a fermé la porte {à clé|maniere} {parce qu’il avait peur|cause}.',
  '{S’il fait beau|condition}, nous déjeunerons {sur la terrasse|lieu}.',
  'Le colonel est parti {en colère|maniere} {à cause du bruit|cause}.',
]

export const PHRASES = SOURCES.map((source, n) => ({ id: `p${n}`, ...parserPhrase(source) }))
