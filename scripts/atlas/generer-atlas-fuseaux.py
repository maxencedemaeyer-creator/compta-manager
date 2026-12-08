#!/usr/bin/env python3
"""
Génère src/data/atlas-fuseaux.json : les fuseaux horaires LÉGAUX actuels, pour les séries « Monde » et « Europe » de l'ATLAS.

Source : timezone-boundary-builder (version « now », © contributeurs d'OpenStreetMap, licence ODbL), lue via le paquet
npm « geo-tz » : voir scripts/atlas/extraire-fuseaux.cjs, qui produit un gros fichier de morceaux (tuiles.json, ~85 Mo,
pas dans le dépôt). Chaque zone IANA y est ramenée à son décalage standard actuel (l'heure « d'hiver »,
sans l'heure d'été) ; les zones de même décalage sont fusionnées : un fuseau = un décalage (UTC+1, UTC+5:30…).
Un correctif à la main : le Maroc et le Sahara occidental sont en UTC+1.
Les mers sont découpées en tranches nautiques de 15° (comme le fait le droit maritime).

Sortie : { monde: [...], europe: [...] }, chaque fuseau : { z: décalage en heures, p: contours (lon, lat), lab: [[lon, lat], ...] }
  - monde : tout le globe, simplifié (0,05°)
  - europe : seulement le cadre de l'Europe, plus fin (0,01°), pour les zooms forts
  - lab : où écrire le nom, d'abord sur terre, dans les plus grands morceaux

Nécessite shapely.   Lancer :  python3 -I scripts/atlas/generer-atlas-fuseaux.py chemin/vers/tuiles.json
"""
import json
import os
import sys
from collections import defaultdict

from shapely import set_precision
from shapely.geometry import Polygon, box, shape
from shapely.geometry.polygon import orient
from shapely.ops import polylabel, unary_union

RACINE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SORTIE = os.path.join(RACINE, 'src', 'data', 'atlas-fuseaux.json')
CADRE_EUROPE = box(-35, 22, 85, 78)
# Zone où écrire les noms sur la carte de l'Europe (un peu plus petite que ce que la carte montre : pas de nom collé au bord)
CADRE_NOMS_EUROPE = box(-20, 33, 60, 68)
# UTC+1 couvre l'Europe centrale, la Scandinavie du sud et le nord de l'Afrique : le centre de son plus grand morceau tombe en mer.
# Emplacements choisis à la main (Bavière, Pologne, France, Espagne), essayés avant les autres.
NOMS_EUROPE_A_LA_MAIN = {1: [[11.6, 48.1], [18.5, 51.6], [2.6, 46.2], [-3.4, 40.2]]}


def morceaux(g):
    if g.is_empty:
        return []
    return [g] if isinstance(g, Polygon) else [q for q in g.geoms if isinstance(q, Polygon)]


def contours(g, tol, minimum, chiffres):
    g = set_precision(g.simplify(tol, preserve_topology=True), 10 ** -chiffres)
    polys = [orient(q, sign=-1.0) for q in morceaux(g) if q.area > minimum]  # d3-geo : anneau extérieur dans le sens horaire
    return [[[[round(x, chiffres), round(y, chiffres)] for x, y in r.coords] for r in [q.exterior, *q.interiors]] for q in polys]


def etiquettes(g):
    polys = sorted(morceaux(g), key=lambda q: -q.area)[:4]
    return [[round(polylabel(q, tolerance=0.05).x, 2), round(polylabel(q, tolerance=0.05).y, 2)] for q in polys if q.area > 0.05]


def main(chemin):
    par_zone = defaultdict(list)
    for f in json.load(open(chemin, encoding='utf-8')):
        g = shape(f['g'])
        if not g.is_valid:
            g = g.buffer(0)
        par_zone[f['z']].append(g)
    terre = {z: unary_union([set_precision(q, 1e-5).buffer(1e-4) for q in gs]) for z, gs in par_zone.items()}
    # Correction : la source classe le Maroc et le Sahara occidental (Africa/Casablanca) en UTC+0 ; ils sont en UTC+1 toute l'année
    # (sauf pendant le ramadan). Contour : celui du Maroc de atlas-europe.json (Sahara occidental compris).
    ma = [e for e in json.load(open(os.path.join(RACINE, 'src', 'data', 'atlas-europe.json'), encoding='utf-8'))['pays'] if e['id'] == 'ma'][0]
    ma = unary_union([Polygon(p[0], p[1:]) for poly in ma['p'] for p in [poly]]).buffer(0.05)
    maroc = terre[0.0].intersection(ma) if 0.0 in terre else None
    if maroc is not None and not maroc.is_empty:
        terre[0.0] = terre[0.0].difference(ma)
        terre[1.0] = unary_union([terre[1.0], maroc]) if 1.0 in terre else maroc
    # Mers : ce que la terre ne couvre pas, en tranches nautiques de 15° (UTC-12 … UTC+12)
    mers = box(-180, -90, 180, 90).difference(unary_union(list(terre.values())).buffer(0.03))
    mer = {}
    for k in range(-12, 13):
        bande = box(max(-180, 15 * k - 7.5), -90, min(180, 15 * k + 7.5), 90)
        m = mers.intersection(bande)
        if not m.is_empty:
            mer[float(k)] = m
    monde, europe = [], []
    for z in sorted(set(terre) | set(mer)):
        t = terre.get(z)
        tout = unary_union([x for x in (t, mer.get(z)) if x is not None])
        lab = etiquettes(t) if t is not None else etiquettes(mer[z])
        monde.append({'z': z, 'p': contours(tout, 0.05, 0.02, 2), 'lab': lab})
        e = tout.intersection(CADRE_EUROPE)
        if not e.is_empty and e.area > 0.5:
            et = t.intersection(CADRE_NOMS_EUROPE) if t is not None else None
            lab_e = etiquettes(et) if et is not None and not et.is_empty else etiquettes(e.intersection(CADRE_NOMS_EUROPE) if not e.intersection(CADRE_NOMS_EUROPE).is_empty else e)
            europe.append({'z': z, 'p': contours(e, 0.01, 0.002, 2), 'lab': NOMS_EUROPE_A_LA_MAIN.get(z, []) + lab_e})
    json.dump({'monde': monde, 'europe': europe}, open(SORTIE, 'w', encoding='utf-8'), separators=(',', ':'))
    print('fuseaux monde :', [m['z'] for m in monde])
    print('Europe :', [e['z'] for e in europe], '·', os.path.getsize(SORTIE) // 1024, 'Ko')


main(sys.argv[1])
