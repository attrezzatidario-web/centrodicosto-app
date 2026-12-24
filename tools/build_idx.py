"""Indice di ricerca dell'Inventario (inv-search.js / scatole.js): tutti i cataloghi cat-*.json in un file solo, senza prezzi.
Uso (dalla cartella del repo): python3 tools/build_idx.py   ->  idx-cataloghi.json
Da rifare ogni volta che si aggiunge o si cambia un catalogo (e alzare IDX_V in scatole.js). Rende anche unici i numeri di articolo tra un catalogo e l'altro.
Riga: [id, nome, codici colore/versione, classe, foto di copertina (come nel catalogo)]; m = prefisso/suffisso delle foto per fornitore."""
import json, glob, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
CAP = 160
# Lo stesso numero di articolo può esistere in due cataloghi (es. 70186: chiavi Benman e stufa Vinco). Nel gestionale i prezzi sono cercati per numero:
# con numeri uguali il prezzo di un prodotto finiva sull'altro (v352). Il primo fornitore dell'elenco tiene il numero, agli altri si aggiunge un punto («70186.»).
PRIMA = ['payper', 'jrc', 'ffg', 'benman', 'hugo', 'usag', 'dewalt', 'stanley', 'milwaukee', 'bullvit', 'fischer', 'portwest', 'sola', 'promit', 'electraline', 'kapro', 'metrica']
def numeri_unici():
    F = {os.path.basename(f)[4:-5]: f for f in glob.glob(os.path.join(root, 'cat-*.json')) if not f.endswith('-det.json')}
    visti, dump = {}, lambda d: json.dumps(d, separators=(',', ':'), ensure_ascii=False)
    for k in sorted(F, key=lambda k: (PRIMA.index(k) if k in PRIMA else 99, k)):
        j = json.load(open(F[k], encoding='utf-8')); cambi = {}
        for it in j.get('items') or []:
            if not isinstance(it, dict) or not it.get('id'): continue
            i = str(it['id'])
            while i in visti and visti[i] != k: i += '.'
            if i != str(it['id']): cambi[str(it['id'])] = i; it['id'] = i
            visti[i] = k
        if not cambi: continue
        open(F[k], 'w', encoding='utf-8').write(dump(j)); print(k, 'numeri resi unici:', len(cambi), list(cambi.values())[:4])
        det = F[k][:-5] + '-det.json'
        if os.path.exists(det): D = json.load(open(det, encoding='utf-8')); open(det, 'w', encoding='utf-8').write(dump({cambi.get(x, x): v for x, v in D.items()}))
numeri_unici()
out = {}; meta = {}
for f in sorted(glob.glob(os.path.join(root, 'cat-*.json'))):
    if f.endswith('-det.json'): continue
    k = os.path.basename(f)[4:-5]
    try: j = json.load(open(f, encoding='utf-8'))
    except Exception as e: print('salto', k, e); continue
    L = []
    for it in j.get('items') or []:
        if not isinstance(it, dict) or not it.get('c') or not it.get('id'): continue
        codes = ' '.join(str(c[0]) for c in it['c'] if c and c[0])[:CAP]
        cv = next((c for c in it['c'] if len(c) > 1 and str(c[1]).upper() in ('BIANCO', 'WHITE')), it['c'][0])
        im = str(cv[4]) if len(cv) > 4 and cv[4] and not str(cv[4]).startswith('data:') else ''
        L.append([str(it['id']), str(it.get('n') or ''), codes, str(it.get('cl') or it.get('sc') or ''), im])
    out[k] = L
    if j.get('imgPre') or j.get('imgSuf'): meta[k] = {'pre': j.get('imgPre', ''), 'suf': j.get('imgSuf', '')}
s = json.dumps({'v': 2, 's': out, 'm': meta}, separators=(',', ':'), ensure_ascii=False)
open(os.path.join(root, 'idx-cataloghi.json'), 'w', encoding='utf-8').write(s)
print('fornitori', len(out), 'articoli', sum(len(v) for v in out.values()), 'KB', len(s.encode()) // 1024)
