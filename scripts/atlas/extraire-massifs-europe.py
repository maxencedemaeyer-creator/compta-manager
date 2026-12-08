#!/usr/bin/env python3
"""
Extrait les contours des massifs (Pyrénées, Alpes, Caucase, Oural) de Natural Earth
« Geography regions polygons » (domaine public) et écrit src/utils/atlasEuropeMassifs.js.

    curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_geography_regions_polys.geojson
    python3 -I scripts/atlas/extraire-massifs-europe.py ne_10m_geography_regions_polys.geojson

Nécessite shapely ≥ 2 (pip install shapely).
"""
import json
import os
import sys

from shapely.geometry import shape

RACINE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SORTIE = os.path.join(RACINE, 'src', 'utils', 'atlasEuropeMassifs.js')
NOMS = {'PYRENEES': 'pyrenees', 'ALPS': 'alpes', 'CAUCASUS MTS.': 'caucase', 'URAL MOUNTAINS': 'oural'}

donnees = json.load(open(sys.argv[1]))
zones = {}
for f in donnees['features']:
    id_ = NOMS.get(f['properties']['NAME'])
    if not id_:
        continue
    g = shape(f['geometry']).simplify(0.04, preserve_topology=True)
    anneau = list(g.exterior.coords)[:-1]
    zones[id_] = [[round(x, 2), round(y, 2)] for x, y in anneau]

with open(SORTIE, 'w') as out:
    out.write('// Contours des massifs (longitude, latitude) : Natural Earth, « Geography regions », domaine public.\n')
    out.write('// Généré par scripts/atlas/extraire-massifs-europe.py\n')
    out.write('export const ZONES_MASSIFS = {\n')
    for k in ('pyrenees', 'alpes', 'caucase', 'oural'):
        out.write(f"  {k}: {json.dumps(zones[k], separators=(',', ':'))},\n")
    out.write('}\n')
print({k: len(v) for k, v in zones.items()})
