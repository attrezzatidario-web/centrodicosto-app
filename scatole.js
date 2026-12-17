/* Scatole inventario (v303): prodotti JRC, Payper e Linea libera (a mano) → foglio A4 verticale da attaccare sulla scatola.
   Stato salvato sul dispositivo (localStorage «cdc_box»). Apertura: window.CDC_BOX.open() dal pulsante in Preventivi. */
(function () {
  'use strict';
  const SUP = [
    { k: 'jrc', n: 'JRC', file: 'cat-jrc.json', logo: 'logo-jrc.svg' },
    { k: 'payper', n: 'Payper', file: 'cat-payper.json', logo: 'logo-payper.svg' },
    { k: 'libera', n: 'Linea libera', file: null }
  ];
  const supN = k => (SUP.find(s => s.k === k) || {}).n || '';
  const SZ_ORD = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', 'XXXL', '4XL', '5XL', '6XL', '7XL', '8XL', 'TU', 'UNICA'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const cap = s => { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ''; };
  const szRank = s => { const i = SZ_ORD.indexOf(String(s).toUpperCase()); if (i >= 0) return i; const n = parseFloat(s); return isNaN(n) ? 900 : 100 + n; };
  const tot = items => items.reduce((a, r) => a + (+r.q || 0), 0);
  const fmtD = t => new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const IC = {
    back: '<path d="M15 18l-6-6 6-6"/>', box: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>', pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  const ic = (k, c) => `<svg class="${c || 'bx-i'}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const KEY = 'cdc_box';

  let S = load(), cats = {}, loading = {}, root = null;
  let sup = 'jrc', q = '', cl = '', lim = 36, det = null, dCol = '', qty = {}, view = 'box', mob = false, fr = [{ s: '', q: '' }];

  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    d = d && typeof d === 'object' ? d : {};
    const fix = a => (Array.isArray(a) ? a : []).map(r => (r.f === 'accesso' ? { ...r, f: 'libera' } : r));
    return { n: Math.max(1, parseInt(d.n, 10) || 1), items: fix(d.items), names: Array.isArray(d.names) ? d.names : [], cols: Array.isArray(d.cols) ? d.cols : [], hist: (Array.isArray(d.hist) ? d.hist : []).map(h => ({ ...h, items: fix(h.items) })) };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* spazio pieno o navigazione privata */ } }

  function loadCat(k) {
    const s = SUP.find(x => x.k === k); if (!s || !s.file) return Promise.resolve(null);
    if (cats[k]) return Promise.resolve(cats[k]);
    if (!loading[k]) loading[k] = fetch(s.file).then(r => { if (!r.ok) throw new Error('catalogo'); return r.json(); }).then(j => {
      j.items.forEach(it => { it._k = norm(`${it.n} ${it.id} ${it.cl || ''} ${it.sc || ''} ${(it.c || []).map(c => c[0] + ' ' + c[1]).join(' ')}`); });
      j._cls = [...new Set(j.items.map(it => it.cl).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
      cats[k] = j; return j;
    }).catch(e => { loading[k] = null; throw e; });
    return loading[k];
  }
  const imgOf = (cat, c) => c && c[4] ? (/^https?:/.test(c[4]) ? c[4] : (cat.imgPre || '') + c[4]) : '';
  const thumb = (src, alt, cls) => src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" decoding="async" data-ph="${esc(String(alt || '?').charAt(0).toUpperCase())}">` : `<span class="${cls} bx-ph">${esc(String(alt || '?').charAt(0).toUpperCase())}</span>`;

  const rowKey = r => [r.f, r.id || '', norm(r.n), norm(r.c), norm(r.s)].join('|');
  function addRow(r) {
    r.q = Math.max(0, Math.round(+r.q || 0)); if (!r.q) return;
    const ex = S.items.find(x => rowKey(x) === rowKey(r));
    if (ex) ex.q += r.q; else S.items.push(r);
  }
  // righe raggruppate per prodotto + colore, taglie in ordine
  function groups(items) {
    const G = new Map();
    items.forEach((r, i) => { const k = [r.f, r.id || '', norm(r.n), norm(r.c)].join('|'); if (!G.has(k)) G.set(k, { f: r.f, id: r.id, n: r.n, c: r.c, img: r.img, rows: [] }); G.get(k).rows.push({ ...r, _i: i }); });
    const out = [...G.values()];
    out.forEach(g => g.rows.sort((a, b) => szRank(a.s) - szRank(b.s) || String(a.s).localeCompare(String(b.s), 'it')));
    return out.sort((a, b) => String(a.n).localeCompare(String(b.n), 'it') || String(a.c).localeCompare(String(b.c), 'it'));
  }
  const inBox = id => S.items.filter(r => r.id === id && r.f === sup).reduce((a, r) => a + r.q, 0);

  function toast(m) { if (!root) return; root.querySelectorAll('.bx-toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'bx-toast'; t.textContent = m; root.appendChild(t); setTimeout(() => t.remove(), 2400); }

  /* ---------------- stile ---------------- */
  const CSS = `
  .bx{position:fixed;inset:0;z-index:46;background:var(--bg,#f6f6f4);color:var(--ink,#18181b);font-family:var(--font,system-ui);display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
  .bx *{box-sizing:border-box}
  .bx button{font:inherit;cursor:pointer;color:inherit}
  .bx-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .bx-b{height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:500;white-space:nowrap;transition:background .15s,border-color .15s}
  .bx-b:hover{border-color:#cfcfc9}
  .bx-b.pri{background:var(--accent,#3362ab);border-color:var(--accent,#3362ab);color:#fff}
  .bx-b.pri:hover{filter:brightness(1.06)}
  .bx-b.gh{border-color:transparent;background:transparent}
  .bx-b.gh:hover{background:rgba(0,0,0,.05)}
  .bx-b:disabled{opacity:.4;cursor:default;filter:none}
  .bx-ib{width:38px;padding:0}
  .bx-top{display:flex;align-items:center;gap:14px;padding:12px 20px;padding-top:max(12px,env(safe-area-inset-top));background:var(--surface,#fff);border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-tt{flex:1;min-width:0}
  .bx-tt small{display:block;font-size:12px;color:var(--muted,#8a8a93);letter-spacing:.2px}
  .bx-tt b{display:block;font-size:17px;font-weight:600;letter-spacing:-.2px}
  .bx-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 420px;min-height:0}
  .bx-l{display:flex;flex-direction:column;min-height:0;min-width:0}
  .bx-tools{padding:16px 20px 10px;display:flex;flex-direction:column;gap:12px;min-width:0}
  .bx-sups{display:flex;gap:8px;flex-wrap:wrap}
  .bx-sup{height:48px;min-width:132px;padding:0 16px;border-radius:12px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;font-weight:600;color:var(--ink-2,#52525b);transition:border-color .15s,box-shadow .15s}
  .bx-sup img{height:26px;width:26px;object-fit:contain;border-radius:6px}
  .bx-sup.on{border-color:var(--ink,#18181b);box-shadow:inset 0 0 0 1px var(--ink,#18181b);color:var(--ink,#18181b)}
  .bx-sup .bx-i{width:20px;height:20px}
  .bx-srch{position:relative}
  .bx-srch .bx-i{position:absolute;left:12px;top:12px;color:var(--muted,#8a8a93)}
  .bx-srch input{width:100%;height:42px;border:1px solid var(--line,#e7e7e3);border-radius:11px;padding:0 14px 0 40px;font:inherit;font-size:15px;background:var(--surface,#fff);color:var(--ink,#18181b);outline:none}
  .bx-srch input:focus{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-cls{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
  .bx-cls::-webkit-scrollbar{display:none}
  .bx-cl{flex:none;height:30px;padding:0 12px;border-radius:999px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);font-size:13px;color:var(--ink-2,#52525b)}
  .bx-cl.on{background:var(--ink,#18181b);border-color:var(--ink,#18181b);color:var(--surface,#fff)}
  .bx-meta{font-size:12.5px;color:var(--muted,#8a8a93);padding:0 20px 8px}
  .bx-grid{flex:1;overflow:auto;padding:4px 20px 24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px;align-content:start;grid-auto-rows:max-content}
  .bx-card{height:auto;min-width:0;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);border-radius:14px;overflow:hidden;text-align:left;padding:0;display:flex;flex-direction:column;transition:border-color .15s,box-shadow .15s;position:relative}
  .bx-card:hover{border-color:#cfcfc9;box-shadow:0 6px 20px rgba(0,0,0,.06)}
  .bx-card .im{width:100%;aspect-ratio:1/1;background:#fff;display:flex;align-items:center;justify-content:center;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-card .im img{width:86%;height:86%;object-fit:contain}
  .bx-card .im .bx-ph{width:56px;height:56px;font-size:22px}
  .bx-card .tx{display:block;width:100%;padding:10px 12px 12px}
  .bx-card b{display:block;font-size:14px;font-weight:600;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-card small{display:block;font-size:12px;color:var(--muted,#8a8a93);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-card .dots{display:block;margin-top:8px;font-size:11.5px;color:var(--muted,#8a8a93)}
  .bx-badge{position:absolute;top:8px;right:8px;background:var(--accent,#3362ab);color:#fff;font-size:11.5px;font-weight:600;border-radius:999px;padding:3px 8px}
  .bx-more{grid-column:1/-1;display:flex;justify-content:center;padding:8px}
  .bx-ph{display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab);font-weight:600;border-radius:10px}
  .bx-empty{grid-column:1/-1;color:var(--muted,#8a8a93);font-size:14px;text-align:center;padding:48px 16px;line-height:1.5}
  .bx-free{flex:1;overflow:auto;padding:4px 20px 24px}
  .bx-fc{background:var(--surface,#fff);border:1px solid var(--line,#e7e7e3);border-radius:14px;padding:20px;max-width:760px}
  .bx-fc h3{margin:0 0 4px;font-size:16px;font-weight:600}
  .bx-fc p{margin:0 0 16px;font-size:13px;color:var(--muted,#8a8a93)}
  .bx-fg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .bx-f{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:500;color:var(--ink-2,#52525b)}
  .bx-f.w{grid-column:1/-1}
  .bx-f input,.bx-sl-r input{height:42px;border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:var(--surface,#fff);color:var(--ink,#18181b);outline:none;min-width:0;width:100%}
  .bx-f input:focus,.bx-sl-r input:focus{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-sl{margin-top:18px}
  .bx-sl-h,.bx-sl-r{display:grid;grid-template-columns:1fr 150px 38px;gap:10px}
  .bx-sl-h{font-size:12.5px;font-weight:500;color:var(--ink-2,#52525b);padding:0 2px 6px}
  .bx-sl-r{margin-bottom:8px;align-items:center}
  .bx-fa{display:flex;justify-content:space-between;gap:10px;margin-top:14px;flex-wrap:wrap}
  .bx-r{display:flex;flex-direction:column;min-height:0;background:var(--surface,#fff);border-left:1px solid var(--line,#e7e7e3)}
  .bx-rh{padding:18px 20px 16px;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-lab{font-size:11.5px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--muted,#8a8a93)}
  .bx-nr{display:flex;align-items:center;justify-content:space-between;margin-top:6px}
  .bx-nr .n{font-size:40px;font-weight:700;letter-spacing:-1px;line-height:1}
  .bx-step{display:flex;align-items:center;border:1px solid var(--line,#e7e7e3);border-radius:10px;overflow:hidden;background:var(--surface,#fff)}
  .bx-step button{width:34px;height:34px;border:0;background:transparent;font-size:17px;line-height:1}
  .bx-step button:hover{background:rgba(0,0,0,.05)}
  .bx-step input{width:46px;height:34px;border:0;border-left:1px solid var(--line,#e7e7e3);border-right:1px solid var(--line,#e7e7e3);text-align:center;font:inherit;font-size:15px;font-weight:600;background:transparent;color:var(--ink,#18181b);outline:none;-moz-appearance:textfield}
  .bx-step input::-webkit-inner-spin-button,.bx-step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
  .bx-kp{display:flex;gap:18px;margin-top:12px;font-size:13px;color:var(--ink-2,#52525b)}
  .bx-kp b{font-weight:600;color:var(--ink,#18181b)}
  .bx-rows{flex:1;overflow:auto;padding:6px 20px}
  .bx-g{padding:14px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-gh{display:flex;gap:12px;align-items:center}
  .bx-gh .gi{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid var(--line,#e7e7e3);flex:none}
  .bx-gh .gi.bx-ph{font-size:16px;background:var(--accent-soft,#eaf0fa)}
  .bx-gh .t{flex:1;min-width:0}
  .bx-gh b{display:block;font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-gh small{font-size:12.5px;color:var(--muted,#8a8a93)}
  .bx-gh .q{font-size:14px;font-weight:600;white-space:nowrap}
  .bx-sz{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0 56px}
  .bx-szc{display:flex;align-items:center;gap:6px;border:1px solid var(--line,#e7e7e3);border-radius:9px;padding:3px 4px 3px 10px;font-size:13px}
  .bx-szc span{font-weight:600;min-width:20px}
  .bx-szc .bx-step{border:0;background:var(--bg,#f6f6f4)}
  .bx-szc .bx-step button{width:26px;height:28px;font-size:15px}
  .bx-szc .bx-step input{width:36px;height:28px;border:0;font-size:14px}
  .bx-del{width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:var(--muted,#8a8a93);display:flex;align-items:center;justify-content:center;flex:none}
  .bx-del:hover{background:var(--danger-soft,#fde8e8);color:var(--danger,#e22726)}
  .bx-rempty{text-align:center;padding:56px 20px;color:var(--muted,#8a8a93);font-size:14px;line-height:1.55}
  .bx-rempty .bx-i{width:40px;height:40px;stroke-width:1.3;margin-bottom:10px;color:#c4c4be}
  .bx-rf{padding:14px 20px;padding-bottom:max(14px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);display:grid;grid-template-columns:auto 1fr;gap:8px}
  .bx-rf .pri{grid-column:1/-1;height:46px;font-size:15px}
  .bx-hr{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-hr .nb{width:46px;height:46px;border-radius:10px;background:var(--bg,#f6f6f4);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex:none}
  .bx-hr .t{flex:1;min-width:0}.bx-hr .t b{font-size:14px;font-weight:600}.bx-hr small{display:block;color:var(--muted,#8a8a93);font-size:12.5px}
  .bx-ov{position:fixed;inset:0;z-index:48;background:rgba(15,15,20,.38);display:flex;justify-content:flex-end;animation:bxf .18s ease}
  .bx-dr{width:min(620px,100%);height:100%;background:var(--surface,#fff);display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,.12);animation:bxs .22s cubic-bezier(.2,.8,.2,1)}
  @keyframes bxf{from{opacity:0}}@keyframes bxs{from{transform:translateX(24px);opacity:.6}}
  .bx-dh{display:flex;align-items:center;gap:10px;padding:14px 18px;padding-top:max(14px,env(safe-area-inset-top));border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-dh .t{flex:1;min-width:0}.bx-dh small{display:block;font-size:12px;color:var(--muted,#8a8a93)}.bx-dh b{font-size:16px;font-weight:600}
  .bx-db{flex:1;overflow:auto;padding:18px}
  .bx-hero{display:grid;grid-template-columns:200px 1fr;gap:18px;align-items:start}
  .bx-hero .im{aspect-ratio:1/1;border:1px solid var(--line,#e7e7e3);border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .bx-hero .im img{width:90%;height:90%;object-fit:contain}
  .bx-hero .im .bx-ph{width:72px;height:72px;font-size:28px}
  .bx-hero h3{margin:0;font-size:20px;font-weight:600;letter-spacing:-.3px}
  .bx-hero p{margin:6px 0 0;font-size:13px;color:var(--ink-2,#52525b);line-height:1.5}
  .bx-spec{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .bx-spec span{font-size:12px;background:var(--bg,#f6f6f4);border-radius:7px;padding:4px 8px;color:var(--ink-2,#52525b)}
  .bx-sec{margin-top:22px}
  .bx-sec h4{margin:0 0 10px;font-size:11.5px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--muted,#8a8a93);display:flex;justify-content:space-between}
  .bx-sec h4 em{font-style:normal;text-transform:none;letter-spacing:0;color:var(--ink,#18181b);font-weight:600}
  .bx-cols{display:flex;flex-wrap:wrap;gap:8px}
  .bx-col{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px 0 4px;border:1px solid var(--line,#e7e7e3);border-radius:10px;background:var(--surface,#fff);font-size:13px}
  .bx-col img,.bx-col .bx-ph{width:32px;height:32px;border-radius:7px;object-fit:contain;background:#fff;font-size:12px}
  .bx-col.on{border-color:var(--accent,#3362ab);box-shadow:inset 0 0 0 1px var(--accent,#3362ab);font-weight:600}
  .bx-col i{font-style:normal;font-size:11px;font-weight:600;background:var(--accent,#3362ab);color:#fff;border-radius:999px;padding:1px 6px}
  .bx-mx{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}
  .bx-mc{border:1px solid var(--line,#e7e7e3);border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px;transition:border-color .15s,background .15s}
  .bx-mc>span{font-size:14px;font-weight:600}
  .bx-mc.has{border-color:var(--accent,#3362ab);background:var(--accent-soft,#eaf0fa)}
  .bx-mc .bx-step{width:100%}.bx-mc .bx-step button{width:32px}.bx-mc .bx-step input{flex:1;width:auto;min-width:0}
  .bx-df{padding:14px 18px;padding-bottom:max(14px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);display:flex;align-items:center;gap:10px}
  .bx-df .t{flex:1;font-size:13px;color:var(--ink-2,#52525b)}.bx-df .t b{font-size:16px;color:var(--ink,#18181b)}
  .bx-df .pri{height:44px;padding:0 20px}
  .bx-mbar{display:none}
  .bx-toast{position:fixed;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);background:var(--ink,#18181b);color:var(--surface,#fff);padding:11px 18px;border-radius:11px;font-size:14px;z-index:49;box-shadow:0 8px 24px rgba(0,0,0,.18);animation:bxf .2s;max-width:90vw;text-align:center}
  .bx button,.bx input{touch-action:manipulation}
  @media (min-width:761px) and (max-width:1180px){
    .bx-main{grid-template-columns:minmax(0,1fr) 372px}
    .bx-r .bx-szc .bx-step button{width:34px}.bx-r .bx-szc .bx-step input{width:36px}.bx-r .bx-szc{padding-left:10px}
    .bx-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
    .bx-sups{flex-wrap:nowrap}.bx-sup{flex:1;min-width:0;padding:0 8px;white-space:nowrap;gap:8px}
    .bx-rh{padding:14px 16px}.bx-rows{padding:4px 16px}.bx-rf{padding:12px 16px}
    .bx-nr .n{font-size:34px}
    .bx-sz{margin-left:0}
    .bx-dr{width:min(560px,100%)}
  }
  @media (pointer:coarse){
    .bx-b{height:44px}.bx-ib{width:44px}
    .bx-step button{width:44px;height:44px;font-size:20px}
    .bx-step input{height:44px;width:52px;font-size:17px}
    .bx-szc{padding:4px 4px 4px 12px}.bx-szc span{font-size:15px;min-width:26px}
    .bx-szc .bx-step button{width:38px;height:38px;font-size:18px}
    .bx-szc .bx-step input{width:42px;height:38px;font-size:16px}
    .bx-cl{height:36px;padding:0 14px;font-size:14px}
    .bx-col{height:46px}
    .bx-del{width:40px;height:40px}
    .bx-srch input,.bx-f input,.bx-sl-r input{height:46px;font-size:16px}
    .bx-mx{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
    .bx-mc .bx-step button{width:44px}
    .bx-mc>span{font-size:16px}
  }
  @media (max-width:760px){
    .bx-main{grid-template-columns:1fr}
    .bx-r{display:none;position:fixed;inset:0;z-index:47;border-left:0;padding-top:env(safe-area-inset-top)}
    .bx.mob .bx-r{display:flex}
    .bx-mbar{display:flex;align-items:center;gap:8px;padding:10px 14px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);background:var(--surface,#fff)}
    .bx-mbar .t{flex:1;font-size:13px;color:var(--ink-2,#52525b)}.bx-mbar .t b{display:block;font-size:15px;color:var(--ink,#18181b)}
    .bx-top{padding:10px 14px}.bx-top .hm{display:none}
    .bx-tools{padding:12px 14px 8px}.bx-meta{padding:0 14px 6px}.bx-grid{padding:4px 14px 20px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.bx-free{padding:4px 14px 20px}
    .bx-sup{min-width:0;flex:1;height:44px;padding:0 8px;font-size:13.5px}
    .bx-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .bx-card .im{aspect-ratio:4/3}
    .bx-card .tx{padding:9px 10px 10px}
    .bx-dr{width:100%}
    .bx-db{padding:14px}
    .bx-hero{grid-template-columns:92px 1fr;gap:12px;align-items:center}.bx-hero h3{font-size:17px}
    .bx-hero p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px;margin-top:4px}
    .bx-spec{display:none}
    .bx-sec{margin-top:18px}
    .bx-cols{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px 2px}
    .bx-cols::-webkit-scrollbar{display:none}
    .bx-col{flex:none}
    .bx-mx{grid-template-columns:1fr;gap:8px}
    .bx-mc{flex-direction:row;justify-content:space-between;padding:6px 6px 6px 16px}
    .bx-mc>span{font-size:17px}
    .bx-mc .bx-step{width:auto}.bx-mc .bx-step input{flex:none;width:60px}
    .bx-df{gap:10px}.bx-df .pri{flex:1;height:50px;font-size:16px}
    .bx-rh{padding:14px 16px}.bx-rows{padding:4px 16px}.bx-rf{padding:12px 16px;padding-bottom:max(12px,env(safe-area-inset-bottom))}
    .bx-sz{margin-left:0}
    .bx-rf .pri{height:50px}
    .bx-sup{white-space:nowrap;gap:6px}.bx-sup img{width:22px;height:22px}.bx-sup .bx-i{width:17px;height:17px}
    .bx-df .bx-b:not(.pri){display:none}
    .bx-df .t{flex:none;min-width:84px}
    .bx-fg{grid-template-columns:1fr}
    .bx-sl-h,.bx-sl-r{grid-template-columns:1fr 100px 38px}
  }
  #bx-print{display:none}
  @media print{
    @page{size:A4 portrait;margin:11mm 12mm}
    html,body{background:#fff!important}
    body>*:not(#bx-print){display:none!important}
    #bx-print{display:block!important;color:#000;font-family:"Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .bxp-h{display:grid;grid-template-columns:1fr auto;align-items:stretch;border:2.5pt solid #000;border-radius:3mm;overflow:hidden}
    .bxp-l{padding:5mm 6mm;display:flex;flex-direction:column;justify-content:space-between}
    .bxp-k{font-size:10pt;font-weight:700;letter-spacing:2pt;text-transform:uppercase}
    .bxp-s{font-size:11pt;margin-top:2mm}
    .bxp-m{display:flex;gap:9mm;margin-top:5mm}
    .bxp-m div{font-size:8.5pt;text-transform:uppercase;letter-spacing:1pt;color:#333}
    .bxp-m b{display:block;font-size:17pt;letter-spacing:0;color:#000;text-transform:none;margin-top:1mm}
    .bxp-r{background:#000;color:#fff;min-width:62mm;padding:4mm 7mm;display:flex;flex-direction:column;align-items:center;justify-content:center}
    .bxp-r small{font-size:10pt;font-weight:700;letter-spacing:2.5pt}
    .bxp-r b{font-size:84pt;font-weight:800;line-height:.95;letter-spacing:-2pt}
    .bxp-t{width:100%;border-collapse:collapse;margin-top:7mm}
    .bxp-t th{font-size:8.5pt;font-weight:700;letter-spacing:1.2pt;text-transform:uppercase;text-align:left;padding:0 3mm 2.5mm;border-bottom:1.6pt solid #000}
    .bxp-t td{font-size:13pt;padding:2.6mm 3mm;border-bottom:.6pt solid #bbb;vertical-align:middle}
    .bxp-t tr.g td{border-top:1.2pt solid #000}
    .bxp-t tbody tr.g:first-child td{border-top:0}
    .bxp-t td.p{font-weight:700;width:46%}
    .bxp-t td.p small{display:block;font-size:8.5pt;font-weight:400;color:#444;margin-top:.6mm}
    .bxp-t td.c{width:24%}
    .bxp-t td.s,.bxp-t th.s{width:12%;text-align:center}
    .bxp-t td.s{font-weight:700}
    .bxp-t td.q,.bxp-t th.q{text-align:right;width:18%}
    .bxp-t td.q{font-size:17pt;font-weight:800}
    .bxp-t tr{page-break-inside:avoid}
    .bxp-t tfoot td{border-bottom:0;border-top:1.6pt solid #000;font-weight:800;font-size:13pt;padding-top:3mm}
    .bxp-f{margin-top:6mm;font-size:8.5pt;color:#555;display:flex;justify-content:space-between}
  }`;

  /* ---------------- disegno ---------------- */
  function render() {
    if (!root) return;
    root.className = 'bx' + (mob ? ' mob' : '');
    root.innerHTML = `
      <header class="bx-top">
        <button type="button" class="bx-b" data-bx="close" aria-label="Torna ai Preventivi">${ic('back')}<span class="hm">Preventivi</span></button>
        <div class="bx-tt"><small>Inventario</small><b>Scatole</b></div>
        <button type="button" class="bx-b gh hm" data-bx="hist">${ic('hist')}Scatole stampate${S.hist.length ? ` · ${S.hist.length}` : ''}</button>
      </header>
      <div class="bx-main">
        <section class="bx-l">
          <div class="bx-tools">
            <div class="bx-sups" role="tablist">${SUP.map(s => `<button type="button" role="tab" aria-selected="${s.k === sup}" class="bx-sup${s.k === sup ? ' on' : ''}" data-bxsup="${s.k}">${s.logo ? `<img src="${s.logo}" alt="">${esc(s.n)}` : `${ic('pen')}${esc(s.n)}`}</button>`).join('')}</div>
            ${sup === 'libera' ? '' : `<div class="bx-srch">${ic('search')}<input id="bx-q" type="search" placeholder="Cerca per nome, codice o colore" value="${esc(q)}" autocomplete="off"></div><div class="bx-cls" id="bx-cls"></div>`}
          </div>
          ${sup === 'libera' ? freeHtml() : '<div class="bx-meta" id="bx-meta">&nbsp;</div><div class="bx-grid" id="bx-grid"><div class="bx-empty">Carico il catalogo…</div></div>'}
        </section>
        <aside class="bx-r" id="bx-r">${sideHtml()}</aside>
      </div>
      <div class="bx-mbar" id="bx-mbar">${mbarHtml()}</div>`;
    if (sup !== 'libera') grid();
  }
  const mbarHtml = () => `<div class="t"><b>Scatola ${S.n}</b>${tot(S.items)} pezzi · ${groups(S.items).length} articoli</div><button type="button" class="bx-b gh bx-ib" data-bx="hist" aria-label="Scatole stampate">${ic('hist')}</button><button type="button" class="bx-b pri" data-bx="mob">${ic('box')}Apri scatola</button>`;

  const sideHtml = () => (view === 'hist' ? histHtml() : boxHtml());
  function boxHtml() {
    const G = groups(S.items), n = tot(S.items), has = S.items.length;
    return `<div class="bx-rh">
        <div style="display:flex;justify-content:space-between;align-items:center;min-height:30px"><span class="bx-lab">Scatola in preparazione</span>${mob ? `<button type="button" class="bx-b gh bx-ib" data-bx="mob" aria-label="Chiudi">${ic('x')}</button>` : ''}</div>
        <div class="bx-nr"><span class="n">N. ${S.n}</span>
          <div class="bx-step" title="Numero della scatola"><button type="button" data-bx="nm" aria-label="Numero precedente">−</button><input type="number" inputmode="numeric" min="1" value="${S.n}" id="bx-num" aria-label="Numero scatola"><button type="button" data-bx="np" aria-label="Numero successivo">+</button></div></div>
        <div class="bx-kp"><span><b>${n}</b> pezzi</span><span><b>${G.length}</b> ${G.length === 1 ? 'articolo' : 'articoli'}</span><span><b>${S.items.length}</b> righe</span></div>
      </div>
      <div class="bx-rows">${has ? G.map(g => `<div class="bx-g">
          <div class="bx-gh">${thumb(g.img, g.n, 'gi')}<div class="t"><b>${esc(g.n)}</b><small>${esc(g.c || 'Senza colore')} · ${esc(supN(g.f))}${g.id ? ' · ' + esc(g.id) : ''}</small></div><span class="q">${tot(g.rows)} pz</span>
            <button type="button" class="bx-del" data-bxgdel="${g.rows.map(r => r._i).join(',')}" aria-label="Togli l'articolo" title="Togli l'articolo">${ic('trash')}</button></div>
          <div class="bx-sz">${g.rows.map(r => `<div class="bx-szc"><span>${esc(r.s || 'TU')}</span><div class="bx-step"><button type="button" data-bxrq="${r._i}" data-d="-1" aria-label="Meno">−</button><input type="number" inputmode="numeric" min="0" value="${r.q}" data-bxri="${r._i}" aria-label="Pezzi taglia ${esc(r.s)}"><button type="button" data-bxrq="${r._i}" data-d="1" aria-label="Più">+</button></div></div>`).join('')}</div>
        </div>`).join('') : `<div class="bx-rempty">${ic('box')}<br>La scatola ${S.n} è vuota.<br>Scegli un articolo e scrivi i pezzi per taglia.</div>`}</div>
      <div class="bx-rf">
        <button type="button" class="bx-b" data-bx="clear"${has ? '' : ' disabled'}>${ic('trash')}Svuota</button>
        <button type="button" class="bx-b" data-bx="print"${has ? '' : ' disabled'}>${ic('print')}Stampa foglio</button>
        <button type="button" class="bx-b pri" data-bx="printnext"${has ? '' : ' disabled'}>${ic('print')}Stampa e prepara la scatola ${S.n + 1}</button>
      </div>`;
  }
  function histHtml() {
    const H = S.hist.map((h, i) => ({ ...h, _i: i })).sort((a, b) => b.n - a.n);
    return `<div class="bx-rh"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bx-lab">Scatole stampate</span><button type="button" class="bx-b gh" data-bx="hist">Torna alla scatola ${S.n}</button></div>
        <div class="bx-kp"><span><b>${H.length}</b> scatole</span><span><b>${H.reduce((a, h) => a + tot(h.items), 0)}</b> pezzi in tutto</span></div></div>
      <div class="bx-rows">${H.length ? H.map(h => `<div class="bx-hr"><span class="nb">${h.n}</span><div class="t"><b>Scatola ${h.n}</b><small>${fmtD(h.t)} · ${groups(h.items).length} articoli · ${tot(h.items)} pezzi</small></div>
          <button type="button" class="bx-b bx-ib" data-bxhp="${h._i}" title="Ristampa" aria-label="Ristampa">${ic('print')}</button><button type="button" class="bx-b bx-ib" data-bxho="${h._i}" title="Riapri e modifica" aria-label="Riapri e modifica">${ic('pen')}</button></div>`).join('') : `<div class="bx-rempty">${ic('hist')}<br>Nessuna scatola stampata su questo dispositivo.</div>`}</div>`;
  }

  async function grid() {
    const el = root.querySelector('#bx-grid'); if (!el) return;
    const k = sup; let cat;
    try { cat = await loadCat(k); } catch (e) { el.innerHTML = '<div class="bx-empty">Catalogo non disponibile: controlla la connessione e riprova.</div>'; return; }
    if (!root || k !== sup || !root.contains(el)) return;
    const ce = root.querySelector('#bx-cls');
    if (ce) ce.innerHTML = `<button type="button" class="bx-cl${cl ? '' : ' on'}" data-bxcl="">Tutti</button>${cat._cls.map(c => `<button type="button" class="bx-cl${cl === c ? ' on' : ''}" data-bxcl="${esc(c)}">${esc(cap(c))}</button>`).join('')}`;
    const words = norm(q).split(/\s+/).filter(Boolean);
    const res = cat.items.filter(it => (!cl || it.cl === cl) && words.every(w => it._k.includes(w)));
    const m = root.querySelector('#bx-meta'); if (m) m.textContent = `${res.length} ${res.length === 1 ? 'articolo' : 'articoli'} ${supN(k)}${cl ? ' · ' + cap(cl) : ''}`;
    el.innerHTML = res.length ? res.slice(0, lim).map(it => cardHtml(cat, it)).join('') + (res.length > lim ? `<div class="bx-more"><button type="button" class="bx-b" data-bx="more">Mostra altri (${res.length - lim})</button></div>` : '') : '<div class="bx-empty">Nessun articolo trovato.<br>Prova con un altro nome o codice.</div>';
  }
  function cardHtml(cat, it) {
    const n = inBox(it.id), ns = (it.sz || []).length || 1;
    return `<button type="button" class="bx-card" data-bxopen="${esc(it.id)}">${n ? `<span class="bx-badge">${n} pz</span>` : ''}
      <span class="im">${thumb(imgOf(cat, it.c[0]), it.n, '')}</span>
      <span class="tx"><b>${esc(it.n)}</b><small>${esc(it.id)} · ${esc(cap(it.sc || it.cl))}</small><span class="dots">${it.c.length} ${it.c.length === 1 ? 'colore' : 'colori'} · ${ns} ${ns === 1 ? 'taglia' : 'taglie'}</span></span></button>`;
  }
  function refreshBadges() {
    if (!root) return;
    root.querySelectorAll('.bx-card[data-bxopen]').forEach(b => { const n = inBox(b.dataset.bxopen); let bd = b.querySelector('.bx-badge'); if (n) { if (!bd) { bd = document.createElement('span'); bd.className = 'bx-badge'; b.prepend(bd); } bd.textContent = n + ' pz'; } else if (bd) bd.remove(); });
  }

  /* ---------- scheda articolo (pannello laterale) ---------- */
  function openDet(id) {
    const cat = cats[sup], it = cat && cat.items.find(x => x.id === id); if (!it) return;
    det = it; dCol = it.c[0][0]; qty = {};
    const ov = document.createElement('div'); ov.className = 'bx-ov'; ov.id = 'bx-ov'; root.appendChild(ov);
    drawDet();
  }
  function closeDet() { det = null; qty = {}; const o = root && root.querySelector('#bx-ov'); if (o) o.remove(); }
  function sizesOf(it, c) { const sz = it.sz && it.sz.length ? it.sz : ['TU']; const idx = c[3] && c[3].length ? c[3] : sz.map((_, i) => i); return idx.map(i => sz[i]).filter(Boolean); }
  const selN = () => Object.values(qty).reduce((a, v) => a + v, 0);
  function drawDet() {
    const ov = root.querySelector('#bx-ov'), it = det, cat = cats[sup]; if (!ov || !it) return;
    const c = it.c.find(x => x[0] === dCol) || it.c[0], sz = sizesOf(it, c), sel = selN();
    const inCol = cc => S.items.filter(r => r.f === sup && r.id === it.id && r.cc === cc).reduce((a, r) => a + r.q, 0);
    const spec = [it.comp, it.gsm, it.cl && cap(it.cl)].filter(Boolean);
    ov.innerHTML = `<div class="bx-dr" role="dialog" aria-label="${esc(it.n)}">
      <div class="bx-dh"><div class="t"><small>${esc(supN(sup))} · ${esc(it.id)}</small><b>${esc(it.n)}</b></div><button type="button" class="bx-b gh bx-ib" data-bx="dclose" aria-label="Chiudi">${ic('x')}</button></div>
      <div class="bx-db">
        <div class="bx-hero"><div class="im">${thumb(imgOf(cat, c), it.n, '')}</div>
          <div><h3>${esc(it.n)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}${spec.length ? `<div class="bx-spec">${spec.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div></div>
        <div class="bx-sec"><h4>Colore <em>${esc(cap(c[1]))}</em></h4>
          <div class="bx-cols">${it.c.map(x => { const n = inCol(x[0]); return `<button type="button" class="bx-col${x[0] === c[0] ? ' on' : ''}" data-bxcol="${esc(x[0])}">${thumb(imgOf(cat, x), x[1], '')}${esc(cap(x[1]))}${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div></div>
        <div class="bx-sec" id="bx-msec"><h4>Pezzi per taglia <em>${sel ? sel + ' da aggiungere' : ''}</em></h4>
          <div class="bx-mx">${sz.map(s => { const v = qty[s] || 0; return `<div class="bx-mc${v ? ' has' : ''}"><span>${esc(s)}</span><div class="bx-step"><button type="button" data-bxsq="${esc(s)}" data-d="-1" aria-label="Meno">−</button><input type="number" inputmode="numeric" min="0" value="${v || ''}" placeholder="0" data-bxsi="${esc(s)}" aria-label="Pezzi taglia ${esc(s)}"><button type="button" data-bxsq="${esc(s)}" data-d="1" aria-label="Più">+</button></div></div>`; }).join('')}</div></div>
      </div>
      <div class="bx-df"><div class="t" id="bx-dsum"></div>
        <button type="button" class="bx-b" data-bx="dclose">Chiudi</button>
        <button type="button" class="bx-b pri" data-bx="add">${ic('plus')}Aggiungi alla scatola ${S.n}</button></div>
    </div>`;
    updDetSum();
  }
  function updDetSum() {
    const it = det; if (!it || !root) return;
    const c = it.c.find(x => x[0] === dCol) || it.c[0], sel = selN();
    const s = root.querySelector('#bx-dsum'); if (s) s.innerHTML = sel ? `<b>${sel} ${sel === 1 ? 'pezzo' : 'pezzi'}</b><br>${esc(cap(c[1]))}` : 'Scrivi i pezzi di almeno una taglia';
    const b = root.querySelector('[data-bx="add"]'); if (b) b.disabled = !sel;
    const h = root.querySelector('#bx-msec h4 em'); if (h) h.textContent = sel ? sel + ' da aggiungere' : '';
  }

  /* ---------- linea libera ---------- */
  function freeHtml() {
    return `<div class="bx-free"><form class="bx-fc" id="bx-free" autocomplete="off">
      <h3>Linea libera</h3><p>Per gli articoli che non sono nei cataloghi: scrivi prodotto e colore, poi una riga per ogni taglia.</p>
      <div class="bx-fg">
        <label class="bx-f w">Prodotto<input name="n" list="bx-dl-n" required placeholder="es. Pantalone multitasche"></label>
        <label class="bx-f">Colore<input name="c" list="bx-dl-c" placeholder="es. Blu navy"></label>
        <label class="bx-f"><span>Codice <span style="color:var(--muted,#8a8a93);font-weight:400">(facoltativo)</span></span><input name="cod" placeholder="es. PT-204"></label>
      </div>
      <div class="bx-sl"><div class="bx-sl-h"><span>Taglia</span><span>Pezzi</span><span></span></div><div id="bx-sl">${slHtml()}</div></div>
      <div class="bx-fa"><button type="button" class="bx-b" data-bx="slAdd">${ic('plus')}Aggiungi taglia</button><button type="submit" class="bx-b pri" id="bx-fsub">Aggiungi alla scatola ${S.n}</button></div>
      <datalist id="bx-dl-n">${S.names.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <datalist id="bx-dl-c">${S.cols.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    </form></div>`;
  }
  const slHtml = () => fr.map((r, i) => `<div class="bx-sl-r"><input data-fs="${i}" value="${esc(r.s)}" placeholder="es. L oppure 44" aria-label="Taglia"><input data-fq="${i}" type="number" inputmode="numeric" min="1" value="${esc(r.q)}" placeholder="0" aria-label="Pezzi"><button type="button" class="bx-del" data-fdel="${i}" aria-label="Togli la riga"${fr.length < 2 ? ' disabled style="opacity:.3"' : ''}>${ic('x')}</button></div>`).join('');
  function redrawSl(focusLast) { const el = root.querySelector('#bx-sl'); if (!el) return; el.innerHTML = slHtml(); if (focusLast) { const ins = el.querySelectorAll('[data-fs]'); ins[ins.length - 1].focus(); } }

  /* ---------- stampa ---------- */
  function printBox(box) {
    const G = groups(box.items), n = tot(box.items);
    let el = document.getElementById('bx-print'); if (!el) { el = document.createElement('div'); el.id = 'bx-print'; document.body.appendChild(el); }
    const sups = [...new Set(G.map(g => supN(g.f)))].join(' · ');
    el.innerHTML = `<div class="bxp-h"><div class="bxp-l"><div><div class="bxp-k">Inventario · contenuto scatola</div><div class="bxp-s">${esc(sups)}</div></div>
        <div class="bxp-m"><div>Pezzi<b>${n}</b></div><div>Articoli<b>${G.length}</b></div><div>Data<b>${fmtD(box.t || Date.now())}</b></div></div></div>
        <div class="bxp-r"><small>SCATOLA N.</small><b>${box.n}</b></div></div>
      <table class="bxp-t"><thead><tr><th>Nome prodotto</th><th>Colore</th><th class="s">Taglia</th><th class="q">Quantità</th></tr></thead>
      <tbody>${G.map(g => g.rows.map((r, i) => `<tr class="${i ? '' : 'g'}">${i ? '<td class="p"></td><td class="c"></td>' : `<td class="p">${esc(g.n)}<small>${esc([supN(g.f), g.id].filter(Boolean).join(' · '))}</small></td><td class="c">${esc(g.c || '—')}</td>`}<td class="s">${esc(r.s || 'TU')}</td><td class="q">${r.q}</td></tr>`).join('')).join('')}</tbody>
      <tfoot><tr><td colspan="3">Totale pezzi nella scatola ${box.n}</td><td class="q">${n}</td></tr></tfoot></table>
      <div class="bxp-f"><span>Scatola ${box.n} · ${G.length} articoli · ${n} pezzi</span><span>Stampato il ${new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</span></div>`;
    window.print();
  }
  function remember(box) {
    S.hist = S.hist.filter(h => h.n !== box.n); S.hist.push(JSON.parse(JSON.stringify(box)));
    if (S.hist.length > 400) S.hist = S.hist.slice(-400);
  }

  function reSide() {
    if (!root) return;
    const r = root.querySelector('#bx-r'); if (r) { const sc = r.querySelector('.bx-rows'), top = sc ? sc.scrollTop : 0; r.innerHTML = sideHtml(); const s2 = r.querySelector('.bx-rows'); if (s2) s2.scrollTop = top; }
    const m = root.querySelector('#bx-mbar'); if (m) m.innerHTML = mbarHtml();
    const fb = root.querySelector('#bx-fsub'); if (fb) fb.textContent = `Aggiungi alla scatola ${S.n}`;
    refreshBadges();
  }
  function setNum(v) { S.n = Math.max(1, parseInt(v, 10) || 1); save(); reSide(); }

  /* ---------- eventi ---------- */
  function onClick(e) {
    if (e.target.id === 'bx-ov') { closeDet(); return; }
    const b = e.target.closest('button'); if (!b || !root.contains(b) || b.disabled) return;
    const d = b.dataset;
    if (d.bxsup) { if (d.bxsup === sup) return; sup = d.bxsup; q = ''; cl = ''; lim = 36; render(); return; }
    if (d.bxcl != null) { cl = d.bxcl; lim = 36; grid(); return; }
    if (d.bxopen) { openDet(d.bxopen); return; }
    if (d.bxcol) { dCol = d.bxcol; qty = {}; drawDet(); return; }
    if (d.bxsq) { const s = d.bxsq; qty[s] = Math.max(0, (qty[s] || 0) + (+d.d)); const c = b.closest('.bx-mc'); c.querySelector('input').value = qty[s] || ''; c.classList.toggle('has', !!qty[s]); updDetSum(); return; }
    if (d.bxrq) { const r = S.items[+d.bxrq]; if (!r) return; r.q = Math.max(0, r.q + (+d.d)); if (!r.q) S.items.splice(+d.bxrq, 1); save(); reSide(); return; }
    if (d.bxgdel) { d.bxgdel.split(',').map(Number).sort((a, z) => z - a).forEach(i => S.items.splice(i, 1)); save(); reSide(); return; }
    if (d.bxhp) { const h = S.hist[+d.bxhp]; if (h) printBox(h); return; }
    if (d.bxho) { const h = S.hist[+d.bxho]; if (!h) return; if (S.items.length && !confirm(`Nella scatola ${S.n} ci sono già degli articoli: li sostituisco con il contenuto della scatola ${h.n}?`)) return; S.items = JSON.parse(JSON.stringify(h.items)); S.n = h.n; view = 'box'; save(); reSide(); toast(`Scatola ${h.n} riaperta: modificala e ristampala`); return; }
    if (d.fdel) { fr.splice(+d.fdel, 1); if (!fr.length) fr = [{ s: '', q: '' }]; redrawSl(); return; }
    switch (d.bx) {
      case 'close': close(); break;
      case 'more': lim += 36; grid(); break;
      case 'hist': view = view === 'hist' ? 'box' : 'hist'; if (view === 'hist' && window.matchMedia('(max-width:760px)').matches) { mob = true; root.classList.add('mob'); } reSide(); break;
      case 'mob': mob = !mob; view = 'box'; root.classList.toggle('mob', mob); reSide(); break;
      case 'nm': setNum(S.n - 1); break;
      case 'np': setNum(S.n + 1); break;
      case 'dclose': closeDet(); break;
      case 'slAdd': fr.push({ s: '', q: '' }); redrawSl(true); break;
      case 'clear': if (confirm(`Svuoto la scatola ${S.n}? Gli articoli scelti verranno tolti.`)) { S.items = []; save(); reSide(); } break;
      case 'add': {
        const it = det; if (!it) return;
        const c = it.c.find(x => x[0] === dCol) || it.c[0], cat = cats[sup];
        const ents = Object.entries(qty).filter(([, v]) => v > 0); if (!ents.length) return;
        ents.forEach(([s, v]) => addRow({ f: sup, id: it.id, n: it.n, c: cap(c[1]), cc: c[0], img: imgOf(cat, c), s, q: v }));
        const n = ents.reduce((a, [, v]) => a + v, 0);
        try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* niente */ }
        save(); qty = {}; drawDet(); reSide(); toast(`${n} ${n === 1 ? 'pezzo aggiunto' : 'pezzi aggiunti'} alla scatola ${S.n}`); break;
      }
      case 'print': case 'printnext': {
        if (!S.items.length) return;
        const box = { n: S.n, t: Date.now(), items: JSON.parse(JSON.stringify(S.items)) };
        remember(box); save();
        const next = d.bx === 'printnext';
        let fired = false;
        const done = () => { if (fired) return; fired = true; window.removeEventListener('afterprint', done); if (next && S.n === box.n) { S.items = []; S.n = box.n + 1; save(); reSide(); toast(`Scatola ${box.n} stampata · ora prepari la scatola ${S.n}`); } else reSide(); };
        window.addEventListener('afterprint', done);
        printBox(box);
        setTimeout(done, 1500);
        break;
      }
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'bx-q') { q = t.value; lim = 36; grid(); return; }
    if (t.dataset.bxsi != null) { const s = t.dataset.bxsi; qty[s] = Math.max(0, parseInt(t.value, 10) || 0); t.closest('.bx-mc').classList.toggle('has', !!qty[s]); updDetSum(); return; }
    if (t.dataset.fs != null) { fr[+t.dataset.fs].s = t.value; return; }
    if (t.dataset.fq != null) { fr[+t.dataset.fq].q = t.value; }
  }
  function onChange(e) {
    const t = e.target;
    if (t.id === 'bx-num') { setNum(t.value); return; }
    if (t.dataset.bxri != null) { const i = +t.dataset.bxri, r = S.items[i]; if (!r) return; r.q = Math.max(0, parseInt(t.value, 10) || 0); if (!r.q) S.items.splice(i, 1); save(); reSide(); }
  }
  function onSubmit(e) {
    if (e.target.id !== 'bx-free') return; e.preventDefault();
    const f = e.target.elements, n = f.n.value.trim(), c = cap(f.c.value), id = f.cod.value.trim();
    const rows = fr.map(r => ({ s: String(r.s || '').trim().toUpperCase(), q: parseInt(r.q, 10) || 0 })).filter(r => r.q > 0);
    if (!n) { f.n.focus(); return; }
    if (!rows.length) { toast('Scrivi i pezzi di almeno una taglia'); const x = root.querySelector('[data-fq]'); if (x) x.focus(); return; }
    rows.forEach(r => addRow({ f: 'libera', id, n, c, s: r.s, q: r.q }));
    if (!S.names.some(x => norm(x) === norm(n))) S.names.unshift(n); S.names = S.names.slice(0, 300);
    if (c && !S.cols.some(x => norm(x) === norm(c))) S.cols.unshift(c); S.cols = S.cols.slice(0, 150);
    save(); reSide();
    const k = rows.reduce((a, r) => a + r.q, 0);
    toast(`${k} ${k === 1 ? 'pezzo' : 'pezzi'} di «${n}» aggiunti alla scatola ${S.n}`);
    fr = [{ s: '', q: '' }]; f.n.value = ''; f.c.value = ''; f.cod.value = ''; redrawSl();
    const dn = root.querySelector('#bx-dl-n'); if (dn) dn.innerHTML = S.names.map(x => `<option value="${esc(x)}">`).join('');
    const dc = root.querySelector('#bx-dl-c'); if (dc) dc.innerHTML = S.cols.map(x => `<option value="${esc(x)}">`).join('');
    f.n.focus();
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { if (det) closeDet(); else if (mob) { mob = false; root.classList.remove('mob'); } else close(); return; }
    const t = e.target;
    // Invio sui pezzi dell'ultima taglia della linea libera = nuova riga taglia
    if (e.key === 'Enter' && t.dataset && t.dataset.fq != null && +t.dataset.fq === fr.length - 1 && fr[fr.length - 1].q) { e.preventDefault(); fr.push({ s: '', q: '' }); redrawSl(true); }
  }

  function openBox() {
    if (root) return;
    if (!document.getElementById('bx-css')) { const st = document.createElement('style'); st.id = 'bx-css'; st.textContent = CSS; document.head.appendChild(st); }
    S = load(); view = 'box'; mob = false; det = null; qty = {}; fr = [{ s: '', q: '' }];
    root = document.createElement('div'); root.setAttribute('aria-label', 'Scatole inventario');
    document.body.appendChild(root);
    root.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.ph != null) { const s = document.createElement('span'); s.className = (t.className ? t.className + ' ' : '') + 'bx-ph'; s.textContent = t.dataset.ph; t.replaceWith(s); } }, true);
    root.addEventListener('focusin', e => { const t = e.target; if (t.tagName === 'INPUT' && t.type === 'number') setTimeout(() => { try { t.select(); } catch (x) { /* niente */ } }, 0); });
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    render();
  }
  function close() {
    if (!root) return;
    document.removeEventListener('keydown', onKey);
    root.remove(); root = null; det = null; document.documentElement.style.overflow = '';
  }
  window.CDC_BOX = { open: openBox, close };
})();
