#!/usr/bin/env python3
"""Télécharge les autoroutes belges (OpenStreetMap, ODbL) via Overpass -> sources/osm_autoroutes.json.
Format : {"routes": [{"ref": "E40", "l": [[lon, lat], ...]}, ...]} (même forme que l'extrait Natural Earth)."""
import json, os, sys, time, urllib.request, urllib.parse

MIROIRS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter',
           'https://overpass.kumi.systems/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter']
# bbox élargie (S, O, N, E) ; le script principal découpe à la frontière
# autoroutes + ringroads belges (R0, R1… : pas toujours des autoroutes au sens strict, souvent highway=trunk)
BBOX = '(49.4,2.4,51.6,6.5)'
REQ = ('[out:json][timeout:180];(way["highway"="motorway"]' + BBOX + ';'
       'way["highway"~"^(trunk|primary)$"]["ref"~"^R ?[0-9]+$"]' + BBOX + ';);out geom tags;')
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources', 'osm_autoroutes.json')

data = None
for url in [u for _ in range(8) for u in MIROIRS]:  # les miroirs sont instables : on réessaie
    try:
        req = urllib.request.Request(url, urllib.parse.urlencode({'data': REQ}).encode(), {'User-Agent': 'atlas-generator'})
        data = json.load(urllib.request.urlopen(req, timeout=200))
        if data.get('elements'):
            print('ok', url, len(data['elements']), 'tronçons')
            break
    except Exception as e:
        print('échec', url, str(e)[:60])
        time.sleep(3)
if not data or not data.get('elements'):
    sys.exit('aucun miroir Overpass disponible')

routes = []
for el in data['elements']:
    if el.get('type') != 'way' or not el.get('geometry'):
        continue
    refs = [r.replace(' ', '') for r in (el.get('tags', {}).get('ref') or '').split(';') if r.strip()]
    ref = next((r for r in refs if r.startswith('E')), refs[0] if refs else '')  # on préfère la route européenne
    routes.append({'ref': ref, 'l': [[round(p['lon'], 5), round(p['lat'], 5)] for p in el['geometry']]})
with open(SORTIE, 'w') as f:
    json.dump({'source': 'OpenStreetMap contributors (ODbL), Overpass', 'routes': routes}, f, separators=(',', ':'))
print('écrit', SORTIE, len(routes), 'tronçons', os.path.getsize(SORTIE) // 1024, 'Ko')
