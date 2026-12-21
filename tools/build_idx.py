"""Indice di ricerca dell'Inventario (scatole.js): tutti i cataloghi cat-*.json in un file solo, senza prezzi.
Uso (dalla cartella del repo): python3 tools/build_idx.py   ->  idx-cataloghi.json
Da rifare ogni volta che si aggiunge o si cambia un catalogo."""
import json, glob, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
CAP = 160
out = {}
for f in sorted(glob.glob(os.path.join(root, 'cat-*.json'))):
    if f.endswith('-det.json'): continue
    k = os.path.basename(f)[4:-5]
    try: j = json.load(open(f, encoding='utf-8'))
    except Exception as e: print('salto', k, e); continue
    L = []
    for it in j.get('items') or []:
        if not isinstance(it, dict) or not it.get('c') or not it.get('id'): continue
        codes = ' '.join(str(c[0]) for c in it['c'] if c and c[0])[:CAP]
        L.append([str(it['id']), str(it.get('n') or ''), codes, str(it.get('cl') or it.get('sc') or '')])
    out[k] = L
s = json.dumps({'v': 1, 's': out}, separators=(',', ':'), ensure_ascii=False)
open(os.path.join(root, 'idx-cataloghi.json'), 'w', encoding='utf-8').write(s)
print('fornitori', len(out), 'articoli', sum(len(v) for v in out.values()), 'KB', len(s.encode()) // 1024)
