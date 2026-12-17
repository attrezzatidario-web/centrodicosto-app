/* Scatole inventario (v301): carrello di prodotti Accesso, JRC, Payper → foglio A4 verticale da attaccare sulla scatola.
   Stato salvato sul dispositivo (localStorage «cdc_box»). Apertura: window.CDC_BOX.open() dal pulsante in Preventivi. */
(function () {
  'use strict';
  const SUP = [
    { k: 'accesso', n: 'Accesso', file: null },
    { k: 'jrc', n: 'JRC', file: 'cat-jrc.json' },
    { k: 'payper', n: 'Payper', file: 'cat-payper.json' }
  ];
  const SZ_ORD = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', 'XXXL', '4XL', '5XL', '6XL', '7XL', 'TU', 'UNICA'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cap = s => { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ''; };
  const KEY = 'cdc_box';
  let S = load(), cats = {}, loading = {}, root = null, sup = 'jrc', q = '', lim = 40, open = '', col = '', qty = {}, showHist = false, mobCart = false;

  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    d = d && typeof d === 'object' ? d : {};
    return { n: Math.max(1, parseInt(d.n, 10) || 1), items: Array.isArray(d.items) ? d.items : [], names: Array.isArray(d.names) ? d.names : [], cols: Array.isArray(d.cols) ? d.cols : [], hist: Array.isArray(d.hist) ? d.hist : [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* spazio pieno o modalità privata */ } }

  function loadCat(k) {
    const s = SUP.find(x => x.k === k); if (!s || !s.file) return Promise.resolve(null);
    if (cats[k]) return Promise.resolve(cats[k]);
    if (!loading[k]) loading[k] = fetch(s.file).then(r => { if (!r.ok) throw new Error('catalogo'); return r.json(); }).then(j => {
      j.items.forEach(it => { it._k = norm(`${it.n} ${it.id} ${it.cl || ''} ${it.sc || ''} ${(it.c || []).map(c => c[0] + ' ' + c[1]).join(' ')}`); });
      cats[k] = j; return j;
    }).catch(e => { loading[k] = null; throw e; });
    return loading[k];
  }
  const imgOf = (cat, c) => c && c[4] ? (/^https?:/.test(c[4]) ? c[4] : (cat.imgPre || '') + c[4]) : '';
  const szRank = s => { const i = SZ_ORD.indexOf(String(s).toUpperCase()); if (i >= 0) return i; const n = parseFloat(s); return isNaN(n) ? 900 : 100 + n; };
  const tot = items => items.reduce((a, r) => a + (+r.q || 0), 0);
  function sorted(items) {
    return items.slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'it') || String(a.c).localeCompare(String(b.c), 'it') || ((a.si ?? szRank(a.s)) - (b.si ?? szRank(b.s))));
  }
  function addRow(r) {
    r.q = Math.max(0, Math.round(+r.q || 0)); if (!r.q) return;
    const k = [r.f, r.id || '', norm(r.n), norm(r.c), norm(r.s)].join('|');
    const ex = S.items.find(x => [x.f, x.id || '', norm(x.n), norm(x.c), norm(x.s)].join('|') === k);
    if (ex) ex.q += r.q; else S.items.push(r);
  }
  function toast(m) { const t = document.createElement('div'); t.className = 'bx-toast'; t.textContent = m; root.appendChild(t); setTimeout(() => t.remove(), 2200); }

  /* ---------- interfaccia ---------- */
  const CSS = `
  .bx{position:fixed;inset:0;z-index:46;background:var(--bg,#f6f6f4);color:var(--ink,#18181b);font-family:var(--font,system-ui);display:flex;flex-direction:column}
  .bx button{font:inherit;cursor:pointer}
  .bx-top{display:flex;align-items:center;gap:10px;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid var(--line,#e7e7e3);background:var(--surface,#fff)}
  .bx-top h2{font-size:17px;font-weight:600;margin:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bx-btn{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);color:var(--ink,#18181b);border-radius:10px;height:36px;padding:0 12px;font-size:14px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
  .bx-btn.pri{background:var(--accent,#3362ab);border-color:var(--accent,#3362ab);color:#fff}
  .bx-btn:disabled{opacity:.45;cursor:default}
  .bx-btn.ghost{border-color:transparent;background:transparent}
  .bx-btn.dan{color:var(--danger,#e22726)}
  .bx-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 400px;min-height:0}
  .bx-l{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--line,#e7e7e3)}
  .bx-tabs{display:flex;gap:6px;padding:12px 16px 0}
  .bx-tab{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);border-radius:999px;height:34px;padding:0 16px;font-size:14px;color:var(--ink-2,#52525b)}
  .bx-tab.on{background:var(--ink,#18181b);border-color:var(--ink,#18181b);color:var(--surface,#fff)}
  .bx-q{margin:10px 16px;position:relative}
  .bx-q input{width:100%;box-sizing:border-box;height:40px;border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:var(--surface,#fff);color:var(--ink,#18181b)}
  .bx-list{flex:1;overflow:auto;padding:0 16px 16px}
  .bx-it{background:var(--surface,#fff);border:1px solid var(--line,#e7e7e3);border-radius:12px;margin-bottom:8px;overflow:hidden}
  .bx-it.on{border-color:var(--accent,#3362ab)}
  .bx-ih{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;padding:8px 12px;text-align:left;color:inherit}
  .bx-ih img,.bx-ph{width:48px;height:48px;object-fit:contain;border-radius:8px;background:#fff;flex:none}
  .bx-ph{display:flex;align-items:center;justify-content:center;background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab);font-weight:600}
  .bx-ih b{display:block;font-weight:600;font-size:15px}
  .bx-ih small{color:var(--muted,#8a8a93);font-size:12.5px}
  .bx-ib{padding:4px 12px 12px;border-top:1px solid var(--line,#e7e7e3)}
  .bx-lab{font-size:12px;color:var(--muted,#8a8a93);margin:10px 0 6px}
  .bx-cols{display:flex;flex-wrap:wrap;gap:6px}
  .bx-col{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);color:var(--ink,#18181b);border-radius:8px;height:32px;padding:0 10px;font-size:13px}
  .bx-col.on{border-color:var(--accent,#3362ab);background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab);font-weight:600}
  .bx-szs{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
  .bx-sz{border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:6px;text-align:center}
  .bx-sz.has{border-color:var(--accent,#3362ab)}
  .bx-sz span{display:block;font-size:13px;font-weight:600;margin-bottom:4px}
  .bx-step{display:flex;align-items:center;gap:2px}
  .bx-step button{width:26px;height:30px;border:0;border-radius:7px;background:var(--bg,#f6f6f4);color:var(--ink,#18181b);font-size:16px;flex:none}
  .bx-step input{width:100%;min-width:0;height:30px;border:0;text-align:center;font:inherit;font-size:15px;background:transparent;color:var(--ink,#18181b);-moz-appearance:textfield}
  .bx-step input::-webkit-inner-spin-button{-webkit-appearance:none}
  .bx-add{display:flex;justify-content:flex-end;margin-top:12px}
  .bx-man{background:var(--surface,#fff);border:1px solid var(--line,#e7e7e3);border-radius:12px;padding:14px;display:grid;grid-template-columns:2fr 1fr 1fr 110px auto;gap:8px;align-items:end}
  .bx-man label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted,#8a8a93)}
  .bx-man input{height:38px;border:1px solid var(--line,#e7e7e3);border-radius:9px;padding:0 10px;font:inherit;font-size:15px;background:var(--surface,#fff);color:var(--ink,#18181b);min-width:0}
  .bx-note{color:var(--muted,#8a8a93);font-size:13px;margin:10px 2px}
  .bx-r{display:flex;flex-direction:column;min-height:0;background:var(--surface,#fff)}
  .bx-rh{padding:14px 16px;border-bottom:1px solid var(--line,#e7e7e3);display:flex;align-items:center;gap:10px}
  .bx-num{display:flex;align-items:center;gap:4px}
  .bx-num b{font-size:22px;font-weight:600;min-width:44px;text-align:center}
  .bx-num button{width:32px;height:32px;border:1px solid var(--line,#e7e7e3);border-radius:8px;background:var(--surface,#fff);color:var(--ink,#18181b);font-size:17px}
  .bx-rh .t{flex:1}
  .bx-rh .t small{display:block;color:var(--muted,#8a8a93);font-size:12px}
  .bx-rows{flex:1;overflow:auto;padding:8px 16px}
  .bx-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-row b{font-weight:600;font-size:14px;display:block;overflow:hidden;text-overflow:ellipsis}
  .bx-row small{color:var(--muted,#8a8a93);font-size:12.5px}
  .bx-row .bx-step{width:104px}
  .bx-x{width:30px;height:30px;border:0;background:none;color:var(--muted,#8a8a93);font-size:18px;border-radius:7px}
  .bx-empty{color:var(--muted,#8a8a93);font-size:14px;text-align:center;padding:40px 10px}
  .bx-rf{padding:12px 16px;padding-bottom:max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);display:flex;flex-wrap:wrap;gap:8px}
  .bx-rf .bx-btn.pri{flex:1;justify-content:center}
  .bx-hist{flex:1;overflow:auto;padding:8px 16px}
  .bx-hr{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-hr .t{flex:1}.bx-hr small{display:block;color:var(--muted,#8a8a93);font-size:12px}
  .bx-mbar{display:none}
  .bx-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink,#18181b);color:var(--surface,#fff);padding:10px 16px;border-radius:10px;font-size:14px;z-index:47}
  @media (max-width:820px){
    .bx-main{grid-template-columns:1fr}
    .bx-l{border-right:0}
    .bx-r{display:none;position:fixed;inset:0;z-index:47}
    .bx.cart .bx-r{display:flex}
    .bx-mbar{display:flex;align-items:center;gap:10px;padding:10px 16px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);background:var(--surface,#fff)}
    .bx-mbar .t{flex:1;font-size:14px}
    .bx-man{grid-template-columns:1fr 1fr}
    .bx-man label:first-child{grid-column:1/-1}
    .bx-top .hide-m{display:none}
  }
  #bx-print{display:none}
  @media print{
    @page{size:A4 portrait;margin:12mm}
    body>*:not(#bx-print){display:none!important}
    #bx-print{display:block!important;color:#000;font-family:Arial,Helvetica,sans-serif}
    .bxp-h{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:3px solid #000;padding-bottom:4mm;margin-bottom:5mm}
    .bxp-h .l{font-size:14pt;font-weight:700;letter-spacing:.5px}
    .bxp-h .l small{display:block;font-size:10pt;font-weight:400;margin-top:1mm}
    .bxp-n{text-align:right;line-height:1}
    .bxp-n small{display:block;font-size:12pt;font-weight:700;letter-spacing:1px}
    .bxp-n b{font-size:64pt;font-weight:800}
    .bxp-t{width:100%;border-collapse:collapse;font-size:14pt}
    .bxp-t th{text-align:left;font-size:9.5pt;text-transform:uppercase;letter-spacing:.5px;border-bottom:2px solid #000;padding:2mm}
    .bxp-t td{border-bottom:1px solid #999;padding:2.4mm 2mm;vertical-align:top}
    .bxp-t td.q,.bxp-t th.q{text-align:right;width:22mm;font-weight:700}
    .bxp-t td.q{font-size:18pt}
    .bxp-t td small{display:block;font-size:9pt;color:#444}
    .bxp-t tr{page-break-inside:avoid}
    .bxp-tot td{border-bottom:0;border-top:2px solid #000;font-weight:700}
    .bxp-f{margin-top:4mm;font-size:9pt;color:#444}
  }`;

  function render() {
    if (!root) return;
    const n = tot(S.items);
    root.className = 'bx' + (mobCart ? ' cart' : '');
    root.innerHTML = `
      <div class="bx-top">
        <button type="button" class="bx-btn" data-bx="close">‹ Preventivi</button>
        <h2>Scatole inventario</h2>
        <button type="button" class="bx-btn hide-m" data-bx="hist">Stampate${S.hist.length ? ` (${S.hist.length})` : ''}</button>
      </div>
      <div class="bx-main">
        <div class="bx-l">
          <div class="bx-tabs">${SUP.map(s => `<button type="button" class="bx-tab${s.k === sup ? ' on' : ''}" data-bxsup="${s.k}">${esc(s.n)}</button>`).join('')}</div>
          ${sup === 'accesso' ? manHtml() : `<div class="bx-q"><input id="bx-q" type="search" placeholder="Cerca ${esc(SUP.find(s => s.k === sup).n)}: nome, codice o colore" value="${esc(q)}" autocomplete="off"></div><div class="bx-list" id="bx-list"><div class="bx-empty">Carico il catalogo…</div></div>`}
        </div>
        <div class="bx-r">${showHist ? histHtml() : cartHtml()}</div>
      </div>
      <div class="bx-mbar"><span class="t"><b>Scatola ${S.n}</b> · ${n} pz</span><button type="button" class="bx-btn" data-bx="hist">Stampate</button><button type="button" class="bx-btn pri" data-bx="mcart">Vedi scatola</button></div>`;
    if (sup !== 'accesso') list();
  }

  function manHtml() {
    return `<div class="bx-list" style="padding-top:12px">
      <form class="bx-man" id="bx-man" autocomplete="off">
        <label>Nome prodotto<input name="n" list="bx-dl-n" required placeholder="es. Pantalone multitasche"></label>
        <label>Colore<input name="c" list="bx-dl-c" placeholder="es. Blu"></label>
        <label>Taglia<input name="s" placeholder="es. L"></label>
        <label>Quantità<input name="q" type="number" inputmode="numeric" min="1" step="1" value="1" required></label>
        <button type="submit" class="bx-btn pri">Aggiungi</button>
      </form>
      <datalist id="bx-dl-n">${S.names.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <datalist id="bx-dl-c">${S.cols.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <p class="bx-note">I prodotti Accesso si scrivono a mano: nomi e colori già usati vengono proposti mentre scrivi.</p>
    </div>`;
  }

  function cartHtml() {
    const rows = sorted(S.items), n = tot(rows);
    return `<div class="bx-rh">
        <div class="t"><b>Scatola</b><small>${rows.length} ${rows.length === 1 ? 'riga' : 'righe'} · ${n} pz</small></div>
        <div class="bx-num"><button type="button" data-bx="nm" aria-label="Numero precedente">−</button><b>${S.n}</b><button type="button" data-bx="np" aria-label="Numero successivo">+</button></div>
        <button type="button" class="bx-btn ghost" data-bx="mclose" style="display:${mobCart ? 'inline-flex' : 'none'}">Chiudi</button>
      </div>
      <div class="bx-rows">${rows.length ? rows.map(r => { const i = S.items.indexOf(r); return `<div class="bx-row">
          <div><b>${esc(r.n)}</b><small>${esc(r.c || '—')} · ${esc(r.s || '—')} · ${esc(SUP.find(s => s.k === r.f)?.n || '')}</small></div>
          <div class="bx-step"><button type="button" data-bxrq="${i}" data-d="-1">−</button><input type="number" inputmode="numeric" min="0" value="${r.q}" data-bxri="${i}" aria-label="Quantità"><button type="button" data-bxrq="${i}" data-d="1">+</button></div>
          <button type="button" class="bx-x" data-bxdel="${i}" aria-label="Togli">×</button></div>`; }).join('') : '<div class="bx-empty">La scatola è vuota.<br>Scegli i prodotti a sinistra.</div>'}</div>
      <div class="bx-rf">
        <button type="button" class="bx-btn dan" data-bx="clear"${rows.length ? '' : ' disabled'}>Svuota</button>
        <button type="button" class="bx-btn" data-bx="print"${rows.length ? '' : ' disabled'}>Stampa</button>
        <button type="button" class="bx-btn pri" data-bx="printnext"${rows.length ? '' : ' disabled'}>Stampa e passa alla ${S.n + 1}</button>
      </div>`;
  }

  function histHtml() {
    const H = S.hist.slice().sort((a, b) => b.n - a.n || b.t - a.t);
    return `<div class="bx-rh"><div class="t"><b>Scatole stampate</b><small>${H.length} su questo dispositivo</small></div><button type="button" class="bx-btn" data-bx="hist">Torna alla scatola</button></div>
      <div class="bx-hist">${H.length ? H.map(h => { const i = S.hist.indexOf(h); return `<div class="bx-hr"><div class="t"><b>Scatola ${h.n}</b><small>${new Date(h.t).toLocaleDateString('it-IT')} · ${h.items.length} righe · ${tot(h.items)} pz</small></div>
        <button type="button" class="bx-btn" data-bxhp="${i}">Ristampa</button><button type="button" class="bx-btn" data-bxho="${i}">Modifica</button></div>`; }).join('') : '<div class="bx-empty">Nessuna scatola stampata.</div>'}</div>`;
  }

  async function list() {
    const el = root.querySelector('#bx-list'); if (!el) return;
    const k = sup; let cat;
    try { cat = await loadCat(k); } catch (e) { el.innerHTML = '<div class="bx-empty">Catalogo non disponibile: controlla la connessione e riprova.</div>'; return; }
    if (k !== sup || !root.contains(el)) return;
    const words = norm(q).split(/\s+/).filter(Boolean);
    const res = words.length ? cat.items.filter(it => words.every(w => it._k.includes(w))) : cat.items;
    el.innerHTML = res.length ? res.slice(0, lim).map(it => itemHtml(cat, it)).join('') + (res.length > lim ? `<div style="text-align:center;padding:8px"><button type="button" class="bx-btn" data-bx="more">Mostra altri (${res.length - lim})</button></div>` : '') : '<div class="bx-empty">Nessun prodotto trovato.</div>';
  }

  function itemHtml(cat, it) {
    const on = open === it.id, c0 = (on && it.c.find(c => c[0] === col)) || it.c[0], im = imgOf(cat, c0);
    let body = '';
    if (on) {
      const c = it.c.find(x => x[0] === col) || it.c[0];
      const idx = (c[3] && c[3].length ? c[3] : it.sz.map((_, i) => i));
      body = `<div class="bx-ib">
        <div class="bx-lab">Colore</div>
        <div class="bx-cols">${it.c.map(x => `<button type="button" class="bx-col${x[0] === c[0] ? ' on' : ''}" data-bxcol="${esc(x[0])}">${esc(cap(x[1]))}</button>`).join('')}</div>
        <div class="bx-lab">Taglie e quantità</div>
        <div class="bx-szs">${(it.sz && it.sz.length ? idx.map(i => it.sz[i]).filter(Boolean) : ['TU']).map(s => { const v = qty[s] || 0; return `<div class="bx-sz${v ? ' has' : ''}"><span>${esc(s)}</span><div class="bx-step"><button type="button" data-bxsq="${esc(s)}" data-d="-1">−</button><input type="number" inputmode="numeric" min="0" value="${v || ''}" placeholder="0" data-bxsi="${esc(s)}"><button type="button" data-bxsq="${esc(s)}" data-d="1">+</button></div></div>`; }).join('')}</div>
        <div class="bx-add"><button type="button" class="bx-btn pri" data-bx="add">Aggiungi alla scatola ${S.n}</button></div>
      </div>`;
    }
    return `<div class="bx-it${on ? ' on' : ''}" data-bxit="${esc(it.id)}">
      <button type="button" class="bx-ih" data-bxopen="${esc(it.id)}">${im ? `<img src="${esc(im)}" alt="" loading="lazy" decoding="async" data-ph="${esc(String(it.n).charAt(0))}">` : `<span class="bx-ph">${esc(String(it.n).charAt(0))}</span>`}
        <span><b>${esc(it.n)}</b><small>${esc(it.id)} · ${esc(cap(it.cl))} · ${it.c.length} ${it.c.length === 1 ? 'colore' : 'colori'}</small></span></button>${body}</div>`;
  }

  function reItem() {
    const cat = cats[sup], el = root.querySelector('#bx-list'); if (!cat || !el) return;
    el.querySelectorAll('.bx-it').forEach(n => { const it = cat.items.find(x => x.id === n.dataset.bxit); if (it) n.outerHTML = itemHtml(cat, it); });
  }
  function reCart() { const r = root.querySelector('.bx-r'); if (r) r.innerHTML = showHist ? histHtml() : cartHtml(); const m = root.querySelector('.bx-mbar .t'); if (m) m.innerHTML = `<b>Scatola ${S.n}</b> · ${tot(S.items)} pz`; }

  /* ---------- stampa ---------- */
  function printBox(box) {
    const rows = sorted(box.items);
    let el = document.getElementById('bx-print'); if (!el) { el = document.createElement('div'); el.id = 'bx-print'; document.body.appendChild(el); }
    el.innerHTML = `<div class="bxp-h"><div class="l">INVENTARIO<small>${new Date(box.t || Date.now()).toLocaleDateString('it-IT')} · ${rows.length} ${rows.length === 1 ? 'riga' : 'righe'} · ${tot(rows)} pezzi</small></div><div class="bxp-n"><small>SCATOLA N.</small><b>${box.n}</b></div></div>
      <table class="bxp-t"><thead><tr><th>Prodotto</th><th>Colore</th><th>Taglia</th><th class="q">Quantità</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td>${esc(r.n)}<small>${esc([SUP.find(s => s.k === r.f)?.n, r.id].filter(Boolean).join(' · '))}</small></td><td>${esc(cap(r.c) || '—')}</td><td>${esc(r.s || '—')}</td><td class="q">${r.q}</td></tr>`).join('')}
      <tr class="bxp-tot"><td colspan="3">Totale pezzi</td><td class="q">${tot(rows)}</td></tr></tbody></table>`;
    window.print();
  }
  function remember(box) {
    S.hist = S.hist.filter(h => h.n !== box.n); S.hist.push(JSON.parse(JSON.stringify(box)));
    if (S.hist.length > 300) S.hist = S.hist.slice(-300);
  }

  /* ---------- eventi ---------- */
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.bxsup) { sup = d.bxsup; q = ''; lim = 40; open = ''; qty = {}; render(); return; }
    if (d.bxopen) { if (open === d.bxopen) { open = ''; } else { open = d.bxopen; const it = cats[sup]?.items.find(x => x.id === open); col = it ? it.c[0][0] : ''; } qty = {}; reItem(); return; }
    if (d.bxcol) { col = d.bxcol; qty = {}; reItem(); return; }
    if (d.bxsq) { const s = d.bxsq; qty[s] = Math.max(0, (qty[s] || 0) + (+d.d)); const box = b.closest('.bx-sz'); box.querySelector('input').value = qty[s] || ''; box.classList.toggle('has', !!qty[s]); return; }
    if (d.bxrq) { const r = S.items[+d.bxrq]; if (!r) return; r.q = Math.max(0, r.q + (+d.d)); if (!r.q) S.items.splice(+d.bxrq, 1); save(); reCart(); return; }
    if (d.bxdel) { S.items.splice(+d.bxdel, 1); save(); reCart(); return; }
    if (d.bxhp) { const h = S.hist[+d.bxhp]; if (h) printBox(h); return; }
    if (d.bxho) { const h = S.hist[+d.bxho]; if (!h) return; if (S.items.length && !confirm(`Nella scatola ${S.n} ci sono già dei prodotti: li sostituisco con quelli della scatola ${h.n}?`)) return; S.items = JSON.parse(JSON.stringify(h.items)); S.n = h.n; showHist = false; save(); reCart(); return; }
    switch (d.bx) {
      case 'close': close(); break;
      case 'more': lim += 40; list(); break;
      case 'hist': showHist = !showHist; if (window.matchMedia('(max-width:820px)').matches) mobCart = showHist; render(); break;
      case 'mcart': mobCart = true; showHist = false; render(); break;
      case 'mclose': mobCart = false; render(); break;
      case 'nm': S.n = Math.max(1, S.n - 1); save(); reCart(); reItem(); break;
      case 'np': S.n += 1; save(); reCart(); reItem(); break;
      case 'clear': if (confirm(`Svuoto la scatola ${S.n}?`)) { S.items = []; save(); reCart(); } break;
      case 'add': {
        const cat = cats[sup], it = cat && cat.items.find(x => x.id === open); if (!it) return;
        const c = it.c.find(x => x[0] === col) || it.c[0];
        const ents = Object.entries(qty).filter(([, v]) => v > 0); if (!ents.length) { toast('Scrivi la quantità di almeno una taglia'); return; }
        ents.forEach(([s, v]) => addRow({ f: sup, id: it.id, n: it.n, c: cap(c[1]), cc: c[0], s, si: (it.sz || []).indexOf(s), q: v }));
        qty = {}; save(); reItem(); reCart(); toast(`Aggiunti ${ents.reduce((a, [, v]) => a + v, 0)} pz alla scatola ${S.n}`); break;
      }
      case 'print': case 'printnext': {
        if (!S.items.length) return;
        const box = { n: S.n, t: Date.now(), items: S.items };
        remember(box); save();
        const next = d.bx === 'printnext';
        const done = () => { window.removeEventListener('afterprint', done); if (next && S.n === box.n) { S.items = []; S.n = box.n + 1; save(); reCart(); reItem(); toast(`Ora stai riempiendo la scatola ${S.n}`); } };
        if (next) window.addEventListener('afterprint', done);
        printBox(box);
        if (next) setTimeout(done, 1500);
        break;
      }
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'bx-q') { q = t.value; lim = 40; open = ''; qty = {}; list(); return; }
    if (t.dataset.bxsi != null) { const s = t.dataset.bxsi; qty[s] = Math.max(0, parseInt(t.value, 10) || 0); t.closest('.bx-sz').classList.toggle('has', !!qty[s]); return; }
  }
  function onChange(e) {
    const t = e.target;
    if (t.dataset.bxri != null) { const i = +t.dataset.bxri, r = S.items[i]; if (!r) return; r.q = Math.max(0, parseInt(t.value, 10) || 0); if (!r.q) S.items.splice(i, 1); save(); reCart(); }
  }
  function onSubmit(e) {
    if (e.target.id !== 'bx-man') return; e.preventDefault();
    const f = new FormData(e.target), n = String(f.get('n') || '').trim(), c = String(f.get('c') || '').trim(), s = String(f.get('s') || '').trim().toUpperCase(), qv = parseInt(f.get('q'), 10) || 0;
    if (!n || qv < 1) return;
    addRow({ f: 'accesso', id: '', n, c: cap(c), s, q: qv });
    if (!S.names.some(x => norm(x) === norm(n))) S.names.unshift(n); S.names = S.names.slice(0, 200);
    if (c && !S.cols.some(x => norm(x) === norm(c))) S.cols.unshift(cap(c)); S.cols = S.cols.slice(0, 100);
    save(); reCart(); toast(`Aggiunto alla scatola ${S.n}`);
    const fm = e.target; fm.elements.s.value = ''; fm.elements.q.value = '1'; fm.elements.s.focus();
    const dn = root.querySelector('#bx-dl-n'); if (dn) dn.innerHTML = S.names.map(x => `<option value="${esc(x)}">`).join('');
    const dc = root.querySelector('#bx-dl-c'); if (dc) dc.innerHTML = S.cols.map(x => `<option value="${esc(x)}">`).join('');
  }
  function onKey(e) { if (e.key === 'Escape' && root) { if (mobCart) { mobCart = false; render(); } else close(); } }

  function openBox() {
    if (root) return;
    if (!document.getElementById('bx-css')) { const st = document.createElement('style'); st.id = 'bx-css'; st.textContent = CSS; document.head.appendChild(st); }
    S = load(); showHist = false; mobCart = false; open = ''; qty = {};
    root = document.createElement('div'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Scatole inventario');
    document.body.appendChild(root);
    root.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.ph != null) { const s = document.createElement('span'); s.className = 'bx-ph'; s.textContent = t.dataset.ph; t.replaceWith(s); } }, true);
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    render();
  }
  function close() {
    if (!root) return;
    document.removeEventListener('keydown', onKey);
    root.remove(); root = null; document.documentElement.style.overflow = '';
  }
  window.CDC_BOX = { open: openBox, close };
})();
