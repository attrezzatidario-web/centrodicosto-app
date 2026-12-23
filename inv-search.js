/* Ricerca dell'Inventario in tutti i fornitori (v345). Gira in un Worker: lo schermo non si blocca mai mentre si scrive.
   Riceve: { t:'init', url } → scarica idx-cataloghi.json e prepara le chiavi; { t:'q', id, q, sups, cur, gf, lim, xs } → risultati.
   Risponde: { t:'ready', ks } / { t:'r', id, total, cnt, rows:[[k, id, nome, classe, foto]], miss } / { t:'err' }. */
'use strict';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
let IDX = null, META = {}, KEYS = {}, ready = null;

function prep(k) {
  if (KEYS[k]) return KEYS[k];
  const L = IDX[k] || [], key = new Array(L.length), nn = new Array(L.length), nid = new Array(L.length);
  for (let i = 0; i < L.length; i++) {
    const r = L[i];
    key[i] = ' ' + norm(`${r[1]} ${r[0]} ${r[3]} ${r[2]}`) + ' ';
    nn[i] = norm(r[1]).replace(/^[^a-z]+/, '');
    nid[i] = norm(r[0]);
  }
  return (KEYS[k] = { key, nn, nid });
}

function init(url) {
  if (ready) return ready;
  ready = fetch(url).then(r => { if (!r.ok) throw new Error('indice'); return r.json(); }).then(j => {
    IDX = (j && j.s) || {}; META = (j && j.m) || {};
    Object.keys(IDX).forEach(prep); // tutto pronto prima della prima ricerca
    return Object.keys(IDX);
  }).catch(e => { ready = null; throw e; });
  return ready;
}

function search(m) {
  const words = norm(m.q).split(/\s+/).filter(Boolean), digits = /\d/.test(words.join(''));
  const xs = m.xs || {}, cnt = {}, miss = [], hits = [];
  (m.sups || []).forEach(k => {
    const L = IDX[k];
    if (!L || !L.length) { miss.push(k); return; }
    const P = KEYS[k] || prep(k), mine = k === m.cur ? 0 : 1;
    for (let i = 0; i < L.length; i++) {
      const kk = P.key[i], x = xs[k + '|' + L[i][0]] || '';
      let ok = true;
      for (let w = 0; w < words.length; w++) { const ww = words[w]; if (kk.indexOf(ww) < 0 && x.indexOf(ww) < 0) { ok = false; break; } }
      if (!ok) continue;
      cnt[k] = (cnt[k] || 0) + 1;
      if (m.gf && m.gf !== k) continue;
      const nn = P.nn[i];
      const sc = digits && words.some(w => P.nid[i] === w || kk.indexOf(' ' + w + ' ') >= 0) ? 0 : nn.startsWith(words[0]) ? 1 : words.every(w => nn.indexOf(w) >= 0) ? 2 : 3;
      hits.push([sc, mine, nn, k, i]);
    }
  });
  const total = hits.length;
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
  const rows = hits.slice(0, m.lim || 30).map(h => {
    const r = IDX[h[3]][h[4]], mt = META[h[3]] || {};
    const im = r[4] ? (/^https?:/.test(r[4]) ? r[4] : (mt.pre || '') + r[4] + (mt.suf || '')) : '';
    return [h[3], r[0], r[1], r[3], im, r[4] || ''];
  });
  return { total, cnt, rows, miss };
}

self.onmessage = e => {
  const m = e.data || {};
  if (m.t === 'init') { init(m.url).then(ks => self.postMessage({ t: 'ready', ks }), () => self.postMessage({ t: 'err' })); return; }
  if (m.t === 'q') {
    init(m.url).then(() => { const r = search(m); r.t = 'r'; r.id = m.id; self.postMessage(r); }, () => self.postMessage({ t: 'err', id: m.id }));
  }
};
