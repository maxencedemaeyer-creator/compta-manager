// Extrait les fuseaux horaires actuels du paquet npm « geo-tz » (données de timezone-boundary-builder, ODbL,
// © contributeurs d'OpenStreetMap) et écrit, pour chaque morceau de carte, son décalage standard actuel (en heures).
// Usage (dans un dossier de travail, hors du projet) :  npm install geo-tz@8.1.11 && node extraire-fuseaux.cjs
// Produit ../tuiles.json (~85 Mo), lu ensuite par generer-atlas-fuseaux.py.
const fs = require('fs'); const Pbf = require('pbf'); const geobuf = require('geobuf')
const D = 'node_modules/geo-tz/data/'
const idx = JSON.parse(fs.readFileSync(D + 'timezones-now.geojson.index.json'))
const fd = fs.openSync(D + 'timezones-now.geojson.geo.dat', 'r')
const feats = []
let tuiles = 0
function lire(pos, len) { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, pos); return geobuf.decode(new Pbf(b)) }
// L'arbre est un quadtree : 'a' = nord-est, 'b' = nord-ouest, 'c' = sud-ouest, 'd' = sud-est.
// Une feuille est soit une tuile avec des contours (à lire), soit une liste d'index de fuseaux (tuile entièrement dans un fuseau : un rectangle).
function marche(n, h, b, g, d) {
  if (!n || typeof n !== 'object') return
  if (Array.isArray(n)) {
    if (n.length === 1) feats.push({ tz: idx.timezones[n[0]], g: { type: 'Polygon', coordinates: [[[g, b], [d, b], [d, h], [g, h], [g, b]]] } })
    return
  }
  if (n.pos >= 0 && n.len) { tuiles++; for (const f of lire(n.pos, n.len).features) feats.push({ tz: f.properties.tzid, g: f.geometry }); return }
  const mh = (h + b) / 2, mg = (g + d) / 2
  if (n.a) marche(n.a, h, mh, mg, d)
  if (n.b) marche(n.b, h, mh, g, mg)
  if (n.c) marche(n.c, mh, b, g, mg)
  if (n.d) marche(n.d, mh, b, mg, d)
}
marche(idx.lookup, 90, -90, -180, 180)
console.log('tuiles', tuiles, 'morceaux', feats.length)
// décalage standard actuel (le plus petit entre janvier et juillet : l'heure « d'hiver »)
const dec = (tz, d) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(d).find((p) => p.type === 'timeZoneName').value; const m = f.match(/GMT([+-])(\d\d):?(\d\d)?/); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] + (+(m[3] || 0)) / 60) : 0 }
const cache = {}
for (const f of feats) {
  if (!(f.tz in cache)) { try { cache[f.tz] = Math.min(dec(f.tz, new Date('2026-01-15T12:00:00Z')), dec(f.tz, new Date('2026-07-15T12:00:00Z'))) } catch { cache[f.tz] = null } }
  f.z = cache[f.tz]
}
fs.writeFileSync('../tuiles.json', JSON.stringify(feats.filter((f) => f.z !== null)))
console.log('zones', [...new Set(Object.values(cache))].sort((a, b) => a - b).join(' '), 'inconnues', Object.entries(cache).filter(([, v]) => v === null).map(([k]) => k).join())
for (const t of ['Europe/Moscow', 'Europe/Istanbul', 'Asia/Damascus', 'Africa/Casablanca', 'Europe/Kaliningrad', 'Asia/Almaty', 'Europe/Dublin', 'Asia/Yekaterinburg']) console.log(t, cache[t])
