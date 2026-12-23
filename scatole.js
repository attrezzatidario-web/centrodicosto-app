/* Inventario a carrelli (v344): prodotti JRC, Payper e Linea libera (a mano) → foglio A4 orizzontale da attaccare sulla scatola.
   Catalogo diviso per categorie come nei Preventivi. Stato salvato sul dispositivo (localStorage «cdc_box»).
   Apertura: window.CDC_BOX.open(ctx) dal pulsante in Preventivi; ctx (facoltativo) = { load(sup), hex(nome colore), groups(), groupOf(classe), cover(articolo) } da app.js,
   così il catalogo già caricato nei Preventivi non si scarica di nuovo. */
(function () {
  'use strict';
  // v320: tutti i fornitori dei Preventivi (ctx.sups da app.js). In barra: JRC, Payper, gli ultimi usati, Linea libera + «Tutti i fornitori»
  const SUP0 = [
    { k: 'jrc', n: 'JRC', file: 'cat-jrc.json', logo: 'logo-jrc.svg' },
    { k: 'payper', n: 'Payper', file: 'cat-payper.json', logo: 'logo-payper.svg' },
    { k: 'libera', n: 'Linea libera', file: null }
  ];
  let SUP = SUP0.slice();
  const supN = k => (SUP.find(s => s.k === k) || {}).n || '';
  /* v329: fornitori FISSATI nella barra (quanti se ne vuole, nell'ordine in cui si fissano). Si fissano/tolgono con la puntina
     nella barra o in «Tutti i fornitori». Salvati per profilo nel gestionale («box:p:<profilo>») e sul dispositivo. */
  const PIN0 = ['jrc', 'payper'], PIN_KEY = 'cdc_box_pins', RS_KEY = 'cdc_box_rs';
  const pKey = () => 'box:p:' + (C.uid || 'x');
  function pins() {
    let a = null; const v = cfgAll()[pKey()];
    if (v && Array.isArray(v.p)) a = v.p; else { try { a = JSON.parse(localStorage.getItem(PIN_KEY) || 'null'); } catch (e) { a = null; } }
    if (!Array.isArray(a)) a = PIN0;
    return a.filter((k, i) => a.indexOf(k) === i && SUP.some(s => s.k === k && s.file));
  }
  function setPins(a) { try { localStorage.setItem(PIN_KEY, JSON.stringify(a)); } catch (e) { /* niente */ } dbPut(pKey(), { p: a, t: Date.now() }); }
  function togglePin(k) { const p = pins(), i = p.indexOf(k); if (i >= 0) p.splice(i, 1); else p.push(k); setPins(p); return i < 0; }
  const recent = () => { try { const a = JSON.parse(localStorage.getItem(RS_KEY) || '[]'); return Array.isArray(a) ? a.filter(k => SUP.some(s => s.k === k && s.file)) : []; } catch (e) { return []; } };
  const useSup = k => { if (k === 'libera') return; try { localStorage.setItem(RS_KEY, JSON.stringify([k, ...recent().filter(x => x !== k)].slice(0, 6))); } catch (e) { /* niente */ } };
  const barSups = () => { const ks = pins(); if (sup && !ks.includes(sup) && sup !== 'libera') ks.push(sup); return [...ks.map(k => SUP.find(s => s.k === k)).filter(Boolean), SUP.find(s => s.k === 'libera')]; };
  const isTool = () => !!(cats[sup] && cats[sup].tool);
  // nome del «colore»: negli attrezzi (Fischer, Milwaukee…) è la versione del prodotto, scritta com'è
  const colNm = (cat, c) => (cat && cat.tool ? (String(c[1] || '').trim() || 'cod. ' + c[0]) : cap(c[1]));
  const szLab = s => (s === 'Pz' ? '—' : (s || 'TU'));
  const SZ_ORD = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', 'XXXL', '4XL', '5XL', '6XL', '7XL', '8XL', 'TU', 'UNICA'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const cap = s => { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ''; };
  const szRank = s => { const i = SZ_ORD.indexOf(String(s).toUpperCase()); if (i >= 0) return i; const n = parseFloat(s); return isNaN(n) ? 900 : 100 + n; };
  const tot = items => items.reduce((a, r) => a + (+r.q || 0), 0);
  const fmtD = t => new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const IC = {
    back: '<path d="M15 18l-6-6 6-6"/>', box: '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>', pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    bar: '<path d="M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12" stroke-width="1.6"/>', plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', chev: '<path d="M9 6l6 6-6 6"/>', grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    xls: '<path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="M9 12l5 5M14 12l-5 5"/>',
    cart: '<path d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
    pin: '<path d="M9 3.5h6l-1 6 3.2 3.5H6.8L10 9.5z"/><path d="M12 13v7.5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'
  };
  const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>', PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>', BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
  const ic = (k, c) => `<svg class="${c || 'bx-i'}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const KEY = 'cdc_box';
  /* v337: INVENTARIO A CARRELLI. Ogni dispositivo lavora sul SUO carrello (S) e scrive solo quello: niente scontri.
     Carrello aperto = Config «box:c:<id>» { id, n, nm, items, notes, dev, dn, by, at, t, ed }
       dev = dispositivo che lo tiene ('' = libero), dn = nome del dispositivo, at = ultima modifica, ed = numero del carrello chiuso che si sta modificando.
     Carrello chiuso = «box:<n>» { n, t, items, notes, nm, by, u } (le vecchie scatole «box:t…» con titolo restano leggibili).
     Il numero si sceglie alla creazione, dopo tutti i chiusi e gli aperti; se due dispositivi prendono lo stesso numero
     nello stesso momento, il carrello creato dopo cambia numero da solo (cartFix). */
  const cName = () => String(S.n);
  const alC = () => (S.cid ? `al carrello ${S.n}` : 'a un carrello nuovo');
  const nelC = () => (S.cid ? `nel carrello ${S.n}` : 'nel carrello');
  const bName = b => (b && b.ti ? `«${b.ti}»` : String(b && b.n));
  const bLabel = b => (b && b.ti ? b.ti : 'Carrello ' + (b && b.n) + (b && b.nm ? ' · ' + b.nm : ''));
  const isTid = n => /^t[0-9a-z]+$/.test(String(n || ''));
  const DEV = (() => { const mk = () => 'd' + Math.random().toString(36).slice(2, 10); try { let d = localStorage.getItem('cdc_box_dev'); if (!d) { d = mk(); localStorage.setItem('cdc_box_dev', d); } return d; } catch (e) { return mk(); } })();
  const devAuto = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Telefono Android' : 'Tablet Android') : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'PC Windows' : 'Computer'; };
  const devName = () => { try { return localStorage.getItem('cdc_box_devn') || devAuto(); } catch (e) { return devAuto(); } };
  const ago = t => { const s0 = Math.max(0, (Date.now() - (+t || 0)) / 1000); if (!t) return ''; if (s0 < 60) return 'adesso'; if (s0 < 3600) return `${Math.round(s0 / 60)} min fa`; if (s0 < 86400) return `${Math.round(s0 / 3600)} h fa`; return fmtD(t); };

  /* ---- categorie: le stesse dei Preventivi (da app.js); copia di riserva se la sezione è aperta da sola ---- */
  const GROUPS0 = [
    { k: 'tshirt', t: 'T-shirt', s: 'manica corta, lunga, canotte', re: /^T-SHIRT$|^CANOTTE/ },
    { k: 'polo', t: 'Polo', s: 'manica corta e lunga', re: /^POLO/ },
    { k: 'felpe', t: 'Felpe e pile', s: 'zip, cappuccio, girocollo, pile', re: /^FELPE|^PILE|^MAGLION|^MAGLIERIA/ },
    { k: 'camicie', t: 'Camicie', s: 'lavoro e ufficio', re: /^CAMICIE/ },
    { k: 'giacche', t: 'Giacche e giubbotti', s: 'soft-shell, imbottiti, antipioggia', re: /^GIUBBOTTI|^GIUBBINI|^SOFT[- ]SHELL|^4-SEASON|^SET ANTI PIOGGIA|^GIACCHE PROFESSIONALI/ },
    { k: 'gilet', t: 'Gilet', s: 'imbottiti e da lavoro', re: /^GILET/ },
    { k: 'pantaloni', t: 'Pantaloni e bermuda', s: 'lavoro, felpa, denim, tute', re: /^PANTALONI(?! TERMICI)|^BERMUDA|^DENIM|^TUTE/ },
    { k: 'prof', t: 'Abbigliamento professionale', s: 'camici, casacche, cucina', re: /^CAMICI|^CASACCHE|^GIACCHE DA CUOCO|^GREMBIULI|^T-SHIRT PROFESSIONALI/ },
    { k: 'scarpe', t: 'Scarpe di sicurezza', s: 'S1, S2, S3', re: /^SCARPE/ },
    { k: 'guanti', t: 'Guanti', s: 'antitaglio, spalmati, pelle', re: /^GUANTI/ },
    { k: 'dpi', t: 'DPI e protezione', s: 'saldatura, protezione, visiere', re: /^ACCESSORI (PROTEZIONE|DI PROTEZIONE|ANTITAGLIO|PER SALDATURE)|^VISIERA/ },
    { k: 'intimo', t: 'Intimo e termico', s: 'maglie termiche, calzini, boxer', re: /^INTIMO|^MAGLIE TERMICHE|^PANTALONI TERMICI|^BOXER|^SLIP|^COSTUMI|^CALZINI/ },
    { k: 'acc', t: 'Cappellini e accessori', s: 'cappellini, zaini, sacche', re: /^CAPPELLI|^COPRICAPO|^BERRETTI|^ZAINI|^SACCHE|^ACCESSORI$|^MERCHANDISING/ }
  ];
  let C = {};
  const groupsAll = () => (C.groups && C.groups()) || GROUPS0;
  const groupsFor = cat => (cat && cat.groups) || groupsAll();
  const groupOf = cl => { if (C.groupOf) return C.groupOf(cl); const o = ['prof', 'intimo', 'dpi'], L = [...GROUPS0.filter(x => o.includes(x.k)), ...GROUPS0.filter(x => !o.includes(x.k))], g = L.find(x => x.re.test(cl)); return g ? g.k : 'altro'; };
  const coverOf = it => (C.cover && C.cover(it)) || it.c.find(c => /^(BIANCO|WHITE)$/.test(c[1])) || it.c[0];
  const hexOf = n => { if (C.hex) { try { return C.hex(n); } catch (e) { /* tinta neutra */ } } return '#c9ccd1'; };

  let S = load(), cats = {}, loading = {}, root = null;
  let sup = 'jrc', grp = '', q = '', cl = '', lim = 30, det = null, dCol = '', qty = {}, view = 'box', ctab = 'open', mob = false, fr = [{ s: '', q: '' }], qT = 0;

  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    d = d && typeof d === 'object' ? d : {};
    const fix = a => (Array.isArray(a) ? a : []).map(r => (r.f === 'accesso' ? { ...r, f: 'libera' } : r));
    const ed0 = d.ed || (d.edit && d.edit.n) || 0;
    return { n: Math.max(1, parseInt(d.n, 10) || 1), nm: String(d.nm || (d.mode === 'tit' ? d.ti : '') || '').slice(0, 60), cid: String(d.cid || ''), ct: +d.ct || 0, cw: d.cw ? 1 : 0, at: +d.at || 0, take: +d.take || 0, ed: isTid(ed0) ? ed0 : (+ed0 || 0), items: fix(d.items), notes: Array.isArray(d.notes) ? d.notes : [], names: Array.isArray(d.names) ? d.names : [], cols: Array.isArray(d.cols) ? d.cols : [], hist: (Array.isArray(d.hist) ? d.hist : []).map(h => ({ ...h, items: fix(h.items) })) };
  }
  let saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
  // v330: con il database le scatole stampate stanno già nel gestionale: sul dispositivo non si riscrivono a ogni modifica (salvataggio più leggero)
  function saveLocal() { try { S.dbT = Date.now(); localStorage.setItem(KEY, JSON.stringify(DB() && canW() ? Object.assign({}, S, { hist: [] }) : S)); } catch (e) { /* spazio pieno o navigazione privata */ } }
  // v337: appena si mette qualcosa senza un carrello, il carrello nasce da solo
  function saveNow() { clearTimeout(saveT); if (!S.cid && (S.items.length || (S.notes || []).length)) { newCart(); if (root) { view = 'box'; setTimeout(() => { reSide(); toast(`Nuovo carrello ${S.n}`); }, 0); } } saveLocal(); draftDb(); }

  /* ---- database del gestionale (Config): le scatole si vedono da tutti i profili e dispositivi ----
     «box:<n>» = scatola stampata { n, t, items, by, u }; «box:w:<utente>» = scatola in preparazione di quel profilo;
     «box:s» = nomi e colori già usati nella Linea libera. Senza database (sezione aperta da sola) resta tutto sul dispositivo. */
  const DB = () => !!(C.cfg && C.write);
  const cfgAll = () => (C.cfg && C.cfg()) || {};
  const canW = () => DB() && (!C.canWrite || C.canWrite());
  const wKey = () => 'box:w:' + (C.uid || 'x');
  const slim = items => (items || []).map(r => { const o = { f: r.f, n: r.n, c: r.c || '', s: r.s || '', q: r.q }; if (r.id) o.id = r.id; if (r.cc) o.cc = r.cc; if (r.img) o.img = r.img; if (r.e) o.e = r.e; if (r.kf) o.kf = r.kf; if (r.np) { o.np = r.np; if (r.fn) o.fn = r.fn; if (r.cf) o.cf = r.cf; if (r.ci) o.ci = r.ci; } return o; });
  function dbBoxes() { const c = cfgAll(), L = []; Object.keys(c).forEach(k => { if (/^box:(\d+|t[0-9a-z]+)$/.test(k) && c[k] && Array.isArray(c[k].items)) L.push(c[k]); }); return L; }
  function dbPut(key, val) { if (!canW()) return false; try { C.write([{ action: 'upsert', sheet: 'Config', row: { chiave: key, valore: JSON.stringify(val) } }]); return true; } catch (e) { return false; } }
  function dbDel(keys) { if (!canW() || !keys.length) return false; try { C.write(keys.map(k => ({ action: 'delete', sheet: 'Config', id: k }))); return true; } catch (e) { return false; } }
  // con il permesso di scrivere: elenco = database; senza (es. dipendente): database + scatole rimaste solo su questo dispositivo
  function syncHist() { if (!DB()) return; const D = dbBoxes(); if (canW()) { S.hist = D; return; } const have = {}; D.forEach(b => { have[b.n] = 1; }); S.hist = D.concat((S.hist || []).filter(h => !have[h.n] && !h.u)); }

  /* ---------- v337: carrelli ---------- */
  const CL_KEY = 'cdc_box_carts';
  const useDb = () => DB() && canW();
  const locCarts = () => { try { const o = JSON.parse(localStorage.getItem(CL_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const locSet = o => { try { localStorage.setItem(CL_KEY, JSON.stringify(o)); } catch (e) { /* spazio pieno */ } };
  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const curVal = () => ({ id: S.cid, n: S.n, nm: S.nm || '', items: slim(S.items), notes: S.notes || [], dev: DEV, dn: devName(), by: C.who || '', at: S.at || Date.now(), t: S.ct || Date.now(), ed: S.ed || 0 });
  const curSig = v => JSON.stringify([v.n, v.nm || '', slim(v.items), v.notes || [], v.ed || 0, v.dn || '']);
  // carrelli aperti di tutti i dispositivi (quello di questo dispositivo sempre aggiornato)
  function cartsAll() {
    const M = {};
    if (DB()) { const c = cfgAll(); Object.keys(c).forEach(k => { const v = c[k]; if (k.indexOf('box:c:') === 0 && v && Array.isArray(v.items)) { const id = v.id || k.slice(6); M[id] = Object.assign({}, v, { id, _db: 1 }); } }); }
    if (!useDb()) { const L = locCarts(); Object.keys(L).forEach(id => { if (!M[id] && L[id]) M[id] = Object.assign({}, L[id], { id }); }); }
    if (S.cid) M[S.cid] = Object.assign({}, M[S.cid] || {}, curVal());
    return Object.values(M).sort((a, b) => (b.id === S.cid) - (a.id === S.cid) || (+a.n || 0) - (+b.n || 0));
  }
  function cartPut(v) { if (useDb()) return dbPut('box:c:' + v.id, v); if (DB() && !canW()) { /* senza permesso: resta sul dispositivo */ } const L = locCarts(); L[v.id] = v; locSet(L); return true; }
  function cartDel(id) { if (useDb()) dbDel(['box:c:' + id]); const L = locCarts(); if (L[id]) { delete L[id]; locSet(L); } }
  const closedNs = () => { syncHist(); return (S.hist || []).filter(h => !isTid(h.n)).map(h => +h.n || 0); };
  // numero libero: dopo tutti i carrelli chiusi e tutti quelli aperti (di tutti i dispositivi)
  function nextN(after) {
    let m = after || 0; closedNs().forEach(x => { m = Math.max(m, x); });
    cartsAll().forEach(c => { if (c.id !== S.cid) m = Math.max(m, +c.n || 0); });
    return m + 1;
  }
  // numero già usato da un altro carrello (aperto o chiuso)?
  const numUsed = n => (closedNs().includes(n) && String(S.ed) !== String(n)) || cartsAll().some(c => c.id !== S.cid && +c.n === n);
  function newCart() { S.cid = newId(); S.ct = Date.now(); S.ed = 0; S.cw = 0; S.take = Date.now(); S.at = 0; S.nm = ''; S.n = nextN(); draftLast = ''; }
  function resetCur() { clearTimeout(draftT); draftT = 0; S.cid = ''; S.items = []; S.notes = []; S.nm = ''; S.ed = 0; S.cw = 0; S.at = 0; draftLast = ''; noteEd = null; }
  let draftT = 0, draftLast = '', localT = 0;
  function draftDb() { if (!S.cid) return; localT = Date.now(); clearTimeout(draftT); draftT = setTimeout(() => cartWrite(), 1200); }
  function cartWrite(force) {
    clearTimeout(draftT); draftT = 0;
    if (!S.cid) return;
    const v0 = curVal(), js = curSig(v0); if (js === draftLast && !force) return;
    S.at = Date.now(); const v = curVal(); draftLast = js;
    if (cartPut(v)) { S.cw = 1; saveLocal(); }
  }
  function draftFlush() { if (draftT) cartWrite(); }
  // lascia il carrello di questo dispositivo: se è vuoto si elimina, altrimenti resta aperto e libero per gli altri
  function releaseCart() {
    if (!S.cid) return;
    if (!S.items.length && !(S.notes || []).length) { if (S.cw) cartDel(S.cid); }
    else { S.at = Date.now(); const v = curVal(); v.dev = ''; v.dn = ''; cartPut(v); }
    resetCur(); saveLocal();
  }
  function loseCart(msg) { resetCur(); saveLocal(); view = 'carts'; ctab = 'open'; if (root) { reSide(); refreshBadges(); toast(msg); } }
  // stesso numero preso nello stesso momento da due dispositivi: cambia quello creato dopo
  function cartFix() {
    if (!S.cid || S.ed) return;
    const n = +S.n, clash = closedNs().includes(n) || cartsAll().some(c => c.id !== S.cid && +c.n === n && ((+c.t || 0) < (S.ct || 0) || ((+c.t || 0) === (S.ct || 0) && c.id < S.cid)));
    if (!clash) return;
    S.n = nextN(); saveLocal(); cartWrite(true);
    if (root) { reSide(); toast(`Il numero ${n} l'ha preso un altro carrello: questo ora è il ${S.n}`); }
  }
  async function takeCart(id) {
    const c = cartsAll().find(x => x.id === id); if (!c) { toast('Carrello non trovato: forse è stato chiuso'); reSide(); return; }
    if (c.id === S.cid) { view = 'box'; reSide(); return; }
    if (c._db && !useDb()) { toast('Il tuo accesso non permette di lavorare sui carrelli del gestionale'); return; }
    const busy = c.dev && c.dev !== DEV && Date.now() - (+c.at || 0) < 15 * 60e3;
    if (busy && !(await ask(`Prendere il carrello ${c.n}?`, `È in uso su ${c.dn || 'un altro dispositivo'}${c.by ? ' (' + c.by + ')' : ''}, ultima modifica ${ago(c.at)}. Se lo prendi tu, su quel dispositivo si chiude.`, 'Prendilo'))) return;
    const prev = S.cid ? S.n : 0; releaseCart();
    S.cid = c.id; S.n = +c.n || nextN(); S.nm = c.nm || ''; S.items = JSON.parse(JSON.stringify(c.items || [])); S.notes = JSON.parse(JSON.stringify(c.notes || []));
    S.ed = c.ed || 0; S.ct = +c.t || Date.now(); S.cw = c._db || !DB() ? 1 : 0; S.take = Date.now(); draftLast = '';
    cartWrite(true); saveLocal(); view = 'box'; reSide(); refreshBadges();
    if (window.matchMedia('(max-width:760px)').matches) { mob = true; root.classList.add('mob'); }
    toast(prev ? `Ora lavori sul carrello ${S.n} · il ${prev} resta aperto` : `Ora lavori sul carrello ${S.n}`);
  }
  function newCartUi() {
    const prev = S.cid && (S.items.length || (S.notes || []).length) ? S.n : 0;
    releaseCart(); newCart(); cartWrite(true); saveLocal(); view = 'box'; reSide(); refreshBadges();
    toast(prev ? `Nuovo carrello ${S.n} · il ${prev} resta aperto` : `Nuovo carrello ${S.n}`);
  }
  async function delCart(id) {
    const c = cartsAll().find(x => x.id === id); if (!c) return;
    const k = tot(c.items || []), other = c.dev && c.dev !== DEV && Date.now() - (+c.at || 0) < 15 * 60e3;
    const ok = await ask(`Eliminare il carrello ${c.n}?`, `${k ? `${k} pezzi · ${groups(c.items).length} articoli. ` : ''}${other ? `È in uso su ${c.dn || 'un altro dispositivo'}. ` : ''}${c.ed ? 'Il carrello chiuso resta com\'era. ' : ''}Non si può annullare.`, 'Elimina', true);
    if (!ok) return;
    cartDel(id); if (id === S.cid) { resetCur(); saveLocal(); }
    reSide(); refreshBadges(); toast(`Carrello ${c.n} eliminato`);
  }
  /* il carrello di questo dispositivo è passato a un altro, o è stato chiuso/eliminato altrove */
  function cartCheck() {
    if (!S.cid || !useDb() || Date.now() - (S.take || 0) < 12000) return;
    const v = cfgAll()['box:c:' + S.cid];
    if (v && v.dev !== DEV && (+v.at || 0) > (S.take || 0)) { const n = S.n; loseCart(v.dev ? `Il carrello ${n} è passato su ${v.dn || 'un altro dispositivo'}` : `Il carrello ${n} è stato lasciato su un altro dispositivo`); return; }
    if (!v && S.cw && !draftT) { const n = S.n; loseCart(`Il carrello ${n} è stato chiuso o eliminato su un altro dispositivo`); }
  }
  let remoteMsgT = 0;
  function remoteSync() {
    if (!root || !DB()) return;
    cartCheck(); cartFix();
    // elenco dei carrelli e carrelli chiusi: si ridisegna solo se è cambiato qualcosa e solo se è in vista
    const cs = JSON.stringify(cartsAll().map(x => [x.id, x.at, x.dev, x.n, x.nm, tot(x.items || [])]));
    const sigH = () => JSON.stringify((S.hist || []).map(h => [h.n, h.u || h.t || 0]));
    const h0 = sigH(); syncHist();
    if ((cs !== remoteSync.cs || sigH() !== h0) && remoteSync.cs != null) { if (sideCarts() && !(root.querySelector('#bx-r') || document.body).contains(document.activeElement)) reSide(); reCartCount(); }
    remoteSync.cs = cs;
    const ps = JSON.stringify(pins()); if (ps !== remoteSync.ps) { if (remoteSync.ps != null) reBar(); remoteSync.ps = ps; }
    const xs = JSON.stringify(xAll().map(r => [r.key, r.e, r.kf])); if (xs !== remoteSync.xs) { if (remoteSync.xs != null && det) reBc(); remoteSync.xs = xs; }
    // v336: prodotti salvati cambiati da un altro dispositivo: si ridisegna l'elenco solo se non si sta scrivendo lì dentro
    const ns = JSON.stringify(npAll().map(p => [p.id, p.u || p.t || 0])); if (ns !== remoteSync.ns) { if (remoteSync.ns != null && sup === 'libera') { const n = root.querySelector('#bx-pnn'); if (n) n.textContent = npAll().length; const l = root.querySelector('#bx-pnl'); if (l && !l.contains(document.activeElement)) { if (pnOpen && !npGet(pnOpen)) pnOpen = ''; rePnList(); } } remoteSync.ns = ns; }
  }
  // all'apertura: carrello di questo dispositivo dal database, passaggio dalla vecchia «scatola in preparazione», carrelli rimasti solo qui
  let openMsg = '';
  function dbInit() {
    openMsg = '';
    if (DB()) {
      const c = cfgAll(), w = c[wKey()];
      if (c['box:s']) { (c['box:s'].names || []).forEach(x => { if (!S.names.includes(x)) S.names.push(x); }); (c['box:s'].cols || []).forEach(x => { if (!S.cols.includes(x)) S.cols.push(x); }); }
      if (canW()) {
        try { const L = npLoc(), ks = Object.keys(L).filter(id => L[id] && L[id].n); if (ks.length) { C.write(ks.map(id => ({ action: 'upsert', sheet: 'Config', row: { chiave: 'box:np:' + id, valore: JSON.stringify(Object.assign({}, L[id], { id })) } }))); npLocSet({}); } } catch (e) { /* riprova alla prossima apertura */ } // v336
        const have = {}; dbBoxes().forEach(b => { have[b.n] = 1; });
        const up = (S.hist || []).filter(h => h && Array.isArray(h.items) && !have[h.n] && !h.u); // solo quelle mai salvate nel database (le altre, se mancano, le ha eliminate qualcuno)
        if (up.length) { try { C.write(up.map(h => ({ action: 'upsert', sheet: 'Config', row: { chiave: 'box:' + h.n, valore: JSON.stringify(Object.assign({ n: h.n, t: h.t || Date.now(), items: slim(h.items), notes: h.notes || [], by: C.who || '', u: Date.now() }, h.ti ? { ti: h.ti } : {}, h.nm ? { nm: h.nm } : {})) } }))); } catch (e) { /* riprova alla prossima apertura */ } }
        // carrelli creati su questo dispositivo senza permesso o senza rete: ora nel gestionale
        const LC = locCarts(); Object.keys(LC).forEach(id => { if (!c['box:c:' + id] && LC[id] && (LC[id].items || []).length) dbPut('box:c:' + id, Object.assign({}, LC[id], { id })); }); locSet({});
        // v337: la vecchia «scatola in preparazione» del profilo diventa un carrello (una volta sola, su un dispositivo)
        if (w && Array.isArray(w.items)) {
          if ((w.items.length || (w.notes || []).length) && !S.cid) {
            S.items = w.items; S.notes = Array.isArray(w.notes) ? w.notes : []; S.nm = w.mode === 'tit' ? String(w.ti || '').slice(0, 60) : '';
            S.cid = newId(); S.ct = Date.now(); S.cw = 0; S.take = Date.now(); S.ed = w.edit && w.edit.n && !isTid(w.edit.n) ? +w.edit.n : 0; S.n = S.ed || Math.max(1, +w.n || 1);
          }
          dbDel([wKey()]);
        }
      }
      syncHist();
      if (S.cid && useDb()) {
        const v = c['box:c:' + S.cid];
        if (v && v.dev && v.dev !== DEV && (+v.at || 0) > (S.take || 0)) { openMsg = `Il carrello ${v.n} ora è su ${v.dn || 'un altro dispositivo'}`; resetCur(); }
        else if (v) { if ((+v.at || 0) > (S.at || 0)) { S.n = +v.n || S.n; S.nm = v.nm || ''; S.items = v.items || []; S.notes = v.notes || []; S.ed = v.ed || 0; S.ct = +v.t || S.ct; S.at = +v.at || 0; } S.cw = 1; }
        else if (S.cw) { openMsg = `Il carrello ${S.n} è stato chiuso o eliminato su un altro dispositivo`; resetCur(); }
      } else if (!S.cid && (S.items.length || (S.notes || []).length)) {
        // articoli rimasti sul dispositivo da una versione precedente: diventano un carrello (se non è già uguale a uno aperto)
        const sg = JSON.stringify(slim(S.items)); if (cartsAll().some(x => JSON.stringify(slim(x.items)) === sg)) { S.items = []; S.notes = []; } else { S.cid = newId(); S.ct = Date.now(); S.cw = 0; S.take = Date.now(); if (numUsed(+S.n)) S.n = nextN(); }
      }
    } else if (!S.cid && (S.items.length || (S.notes || []).length)) { S.cid = newId(); S.ct = Date.now(); S.take = Date.now(); }
    if (S.cid) { if (!S.ed && numUsed(+S.n)) S.n = nextN(); cartWrite(true); }
    saveLocal();
  }

  function prep(j) {
    if (j._bx) return j;
    j._bxi = j.items.filter(it => it && Array.isArray(it.c) && it.c.length && it.c[0]);
    j._bxi.forEach(it => { it._bk = norm(`${it.n} ${it.id} ${it.cl || ''} ${it.sc || ''} ${it.mod || ''} ${(it.c || []).map(c => c[0] + ' ' + c[1]).join(' ')}`); it._bg = j.groups ? (it.g || 'altro') : groupOf(String(it.cl || '')); });
    j._bx = true; return j;
  }
  function loadCat(k) {
    const s = SUP.find(x => x.k === k); if (!s || !s.file) return Promise.resolve(null);
    if (cats[k]) return Promise.resolve(cats[k]);
    if (!loading[k]) {
      const get = C.load ? Promise.resolve(C.load(k)).then(j => j || Promise.reject(new Error('catalogo'))) : fetch(s.file).then(r => { if (!r.ok) throw new Error('catalogo'); return r.json(); });
      loading[k] = get.then(j => { cats[k] = prep(j); return cats[k]; }).catch(e => { loading[k] = null; throw e; });
    }
    return loading[k];
  }
  // v325: foto come nei Preventivi (C.img = pvImg): anche quelle dentro i file del gestionale («cimg:», Stanley, DeWalt, USAG), caricate da app.js
  const imgOf = (cat, c) => C.img ? (C.img(cat, c) || '') : c && c[4] && !/^(cimg:|data:)/.test(c[4]) ? (/^https?:/.test(c[4]) ? c[4] : (cat.imgPre || '') + c[4] + (cat.imgSuf || '')) : '';
  // foto con riquadro «in caricamento» e dissolvenza; se manca, simbolo della scatola
  const PH = `<svg class="bx-phi" viewBox="0 0 24 24" aria-hidden="true">${IC.box}</svg>`;
  // v330: le foto già comparse una volta si mostrano subito (niente dissolvenza a ogni ridisegno della scatola o delle categorie)
  const SEEN = new Set();
  const pic = (src, cls, pri) => { const ck = src && /^cimg:/.test(src) ? `${src}:${cls === 'big' ? 'f' : 't'}` : src, ok = ck && SEEN.has(ck) ? ' class="ok"' : ''; return `<span class="bx-pic ${cls || ''}">${src && /^cimg:/.test(src) ? `<img data-csrc="${esc(ck)}"${ok} alt="">` : src ? `<img src="${esc(src)}"${ok} alt="" decoding="async" referrerpolicy="no-referrer"${pri ? ' fetchpriority="high"' : ' loading="lazy"'}>` : PH}</span>`; };

  const rowKey = r => [r.f, r.id || '', norm(r.n), norm(r.c), norm(r.s)].join('|') + (r.np ? '|' + r.np : '');
  function addRow(r) {
    r.q = Math.max(0, Math.round(+r.q || 0)); if (!r.q) return;
    const ex = S.items.find(x => rowKey(x) === rowKey(r));
    if (ex) ex.q += r.q; else S.items.push(r);
    curG = gKey(r);
  }
  /* v344: il prodotto su cui si sta lavorando (ultimo sparato/aggiunto, o quello aperto) è evidenziato nel carrello e portato in vista */
  let curG = '';
  function markCur(scroll) {
    if (!root) return;
    const box = root.querySelector('#bx-r .bx-rows'); if (!box) return;
    const pre = det ? `${sup}|${det.id}|` : '';
    let el = null; const L = [...box.querySelectorAll('.bx-g')], useDet = pre && L.some(g => (g.dataset.g || '').indexOf(pre) === 0);
    L.forEach(g => { const k = g.dataset.g || ''; const on = useDet ? k.indexOf(pre) === 0 : k === curG; g.classList.toggle('cur', on); if (on && !el) el = g; });
    if (el && scroll !== false) {
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (a.top < b.top + 8 || a.bottom > b.bottom - 8) box.scrollTo({ top: box.scrollTop + (a.top - b.top) - Math.max(8, (b.height - a.height) / 3), behavior: 'smooth' });
    }
  }
  const gKey = r => [r.f, r.id || '', norm(r.n), norm(r.c)].join('|') + (r.np ? '|' + r.np : '');
  function groups(items) {
    const G = new Map();
    items.forEach((r, i) => { const k = gKey(r); if (!G.has(k)) G.set(k, { k, f: r.f, id: r.id, n: r.n, c: r.c, img: r.img, np: r.np, fn: r.fn, cf: r.cf, ci: r.ci, rows: [] }); G.get(k).rows.push({ ...r, _i: i }); });
    const out = [...G.values()];
    out.forEach(g => g.rows.sort((a, b) => szRank(a.s) - szRank(b.s) || String(a.s).localeCompare(String(b.s), 'it')));
    return out; // v344: articoli nell'ordine in cui sono stati messi (sparati), non in ordine alfabetico
  }
  // v336: prodotti nuovi (Linea libera): fornitore scritto a mano e codici fornitore / interno
  const gSup = g => (g.np ? (g.fn || supN('libera')) : supN(g.f));
  const gSub = g => [gSup(g), g.np ? [g.cf && 'Cod. ' + g.cf, g.ci && 'Int. ' + g.ci].filter(Boolean).join(' · ') : g.id].filter(Boolean).join(' · ');
  const inBox = (id, k) => { k = k || sup; let n = 0; for (const r of S.items) if (r.id === id && r.f === k) n += r.q; return n; };

  // conferma dentro la sezione: confirm() del browser in alcune app/telefoni non compare e risponde «no» da solo
  function ask(title, text, ok, danger) {
    return new Promise(res => {
      if (!root) return res(false);
      const o = document.createElement('div'); o.className = 'bx-ask';
      o.innerHTML = `<div class="bx-askb" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ''}<div class="bx-aska"><button type="button" class="bx-b" data-a="0">Annulla</button><button type="button" class="bx-b pri${danger ? ' dan' : ''}" data-a="1">${esc(ok)}</button></div></div>`;
      const end = v => { o.remove(); document.removeEventListener('keydown', kk, true); res(v); };
      const kk = e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } else if (e.key === 'Enter') { e.preventDefault(); end(true); } };
      o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) end(b.dataset.a === '1'); else if (e.target === o) end(false); });
      document.addEventListener('keydown', kk, true);
      root.appendChild(o); const f = o.querySelector('[data-a="1"]'); if (f) f.focus();
    });
  }
  // v320: scelta fra tutti i fornitori (logo + nome, ricerca)
  function supPicker() {
    if (!root) return; root.querySelectorAll('.bx-pk').forEach(x => x.remove());
    const P = pins(), L = SUP.filter(s => s.file).slice().sort((a, b) => a.n.localeCompare(b.n, 'it')), rs = recent().filter(k => !P.includes(k)).slice(0, 4);
    const o = document.createElement('div'); o.className = 'bx-pk';
    const cell = s => `<div class="bx-pkw" data-n="${esc(norm(s.n))}"><button type="button" class="bx-pkc${s.k === sup ? ' on' : ''}" data-bxsup="${s.k}">${s.logo ? `<img src="${esc(s.logo)}" alt="" loading="lazy">` : ic('box')}<span>${esc(s.n)}</span>${BC_FILES[s.k] ? `<em title="Ha i codici a barre">${ic('bar')}</em>` : ''}</button><button type="button" class="bx-pkp${P.includes(s.k) ? ' on' : ''}" data-bxpin="${s.k}" title="${P.includes(s.k) ? 'Togli dalla barra' : 'Fissa nella barra'}" aria-label="${P.includes(s.k) ? 'Togli ' + esc(s.n) + ' dalla barra' : 'Fissa ' + esc(s.n) + ' nella barra'}" aria-pressed="${P.includes(s.k)}">${ic('pin')}</button></div>`;
    const grp = (t, ks) => ks.length ? `<div class="bx-pkt">${t}</div><div class="bx-pkg">${ks.map(k => SUP.find(s => s.k === k)).filter(Boolean).map(cell).join('')}</div>` : '';
    o.innerHTML = `<div class="bx-pkb" role="dialog" aria-modal="true" aria-label="Tutti i fornitori">
      <div class="bx-pkh"><b>Tutti i fornitori</b><span>${L.length} · tocca ${ic('pin')} per fissarli nella barra</span><button type="button" class="bx-b gh bx-ib" data-bx="pkclose" aria-label="Chiudi">${ic('x')}</button></div>
      <div class="bx-srch">${ic('search')}<input id="bx-pkq" type="search" placeholder="Cerca un fornitore" autocomplete="off"></div>
      <div class="bx-pkl">${grp('Fissati nella barra', P)}${grp('Usati di recente', rs)}<div class="bx-pkt">Tutti</div><div class="bx-pkg" id="bx-pkall">${L.map(cell).join('')}</div><div class="bx-empty" id="bx-pk0" hidden>Nessun fornitore con questo nome.</div></div>
    </div>`;
    o.addEventListener('click', e => { if (e.target === o) o.remove(); });
    const qi = o.querySelector('#bx-pkq');
    qi.addEventListener('input', e => { e.stopPropagation(); const w = norm(qi.value); let n = 0; o.querySelectorAll('.bx-pkw').forEach(b => { const ok = !w || b.dataset.n.includes(w); b.hidden = !ok; if (ok && b.closest('#bx-pkall')) n++; }); o.querySelectorAll('.bx-pkt').forEach(t => { t.hidden = !!w; }); if (w) o.querySelectorAll('.bx-pkg:not(#bx-pkall)').forEach(g => { g.hidden = true; }); else o.querySelectorAll('.bx-pkg').forEach(g => { g.hidden = false; }); o.querySelector('#bx-pk0').hidden = n > 0; });
    qi.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); o.remove(); } else if (e.key === 'Enter') { const f = o.querySelector('#bx-pkall .bx-pkw:not([hidden]) .bx-pkc'); if (f) { e.preventDefault(); f.click(); } } });
    root.appendChild(o); if (!window.matchMedia('(pointer:coarse)').matches) qi.focus();
  }
  function toast(m) { if (!root) return; root.querySelectorAll('.bx-toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'bx-toast'; t.textContent = m; root.appendChild(t); setTimeout(() => t.remove(), 2200); }

  /* ---------------- stile ---------------- */
  const BXCSS = `
  .bx{position:fixed;inset:0;z-index:46;background:var(--bg,#f6f6f4);color:var(--ink,#18181b);font-family:var(--font,system-ui);display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
  .bx *{box-sizing:border-box}
  .bx button{font:inherit;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}
  .bx button,.bx input{touch-action:manipulation}
  .bx-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .bx-b{height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:500;white-space:nowrap;transition:background .12s,border-color .12s,transform .08s}
  .bx-b:active{transform:scale(.98)}
  .bx-b.pri{background:var(--accent,#3362ab);border-color:var(--accent,#3362ab);color:#fff}
  .bx-b.gh{border-color:transparent;background:transparent}
  .bx-b:disabled{opacity:.4;cursor:default;transform:none}
  .bx-ib{width:38px;padding:0}
  @media (hover:hover){.bx-b:hover{border-color:#cfcfc9}.bx-b.pri:hover{filter:brightness(1.06)}.bx-b.gh:hover{background:rgba(0,0,0,.05)}}
  .bx-top{display:flex;align-items:center;gap:14px;padding:12px 20px;padding-top:max(12px,env(safe-area-inset-top));background:var(--surface,#fff);border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-tt{flex:1;min-width:0}
  .bx-tt small{display:block;font-size:12px;color:var(--muted,#8a8a93)}
  .bx-tt b{display:block;font-size:17px;font-weight:600;letter-spacing:-.2px}
  .bx-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 420px;min-height:0}
  .bx-l{display:flex;flex-direction:column;min-height:0;min-width:0}
  .bx-tools{padding:16px 20px 8px;display:flex;flex-direction:column;gap:12px;min-width:0}
  .bx-sups{display:flex;gap:8px}
  .bx-sup{height:48px;min-width:132px;padding:0 16px;border-radius:12px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;font-weight:600;color:var(--ink-2,#52525b);white-space:nowrap}
  .bx-sup img{height:26px;width:26px;object-fit:contain;border-radius:6px}
  .bx-sup.on{border-color:var(--ink,#18181b);box-shadow:inset 0 0 0 1px var(--ink,#18181b);color:var(--ink,#18181b)}
  .bx-sup .bx-i{width:20px;height:20px}
  .bx-srch{position:relative}
  .bx-srch .bx-i{position:absolute;left:12px;top:50%;margin-top:-9px;color:var(--muted,#8a8a93)}
  .bx-srch input{width:100%;height:44px;border:1px solid var(--line,#e7e7e3);border-radius:11px;padding:0 14px 0 40px;font:inherit;font-size:16px;background:var(--surface,#fff);color:var(--ink,#18181b);outline:none;-webkit-appearance:none}
  .bx-srch input:focus{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-crumb{display:flex;align-items:center;gap:8px;min-height:36px}
  .bx-crumb .bx-b{height:36px;padding:0 12px 0 8px}
  .bx-crumb b{font-size:17px;font-weight:600;letter-spacing:-.2px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-crumb small{font-size:13px;color:var(--muted,#8a8a93);white-space:nowrap}
  .bx-cls{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px;-webkit-overflow-scrolling:touch}
  .bx-cls::-webkit-scrollbar{display:none}
  .bx-cl{flex:none;height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);font-size:13.5px;color:var(--ink-2,#52525b)}
  .bx-cl.on{background:var(--ink,#18181b);border-color:var(--ink,#18181b);color:var(--surface,#fff)}
  .bx-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 20px 24px}
  .bx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px;grid-auto-rows:max-content}
  .bx-meta{font-size:12.5px;color:var(--muted,#8a8a93);margin:2px 0 10px}
  /* foto */
  .bx-pic{display:flex;align-items:center;justify-content:center;background:#fff;overflow:hidden;position:relative}
  .bx-pic img{width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .2s}
  .bx-pic img.ok{opacity:1}
  .bx-pic:has(img:not(.ok)){background:linear-gradient(100deg,#f3f3f1 30%,#fafaf9 50%,#f3f3f1 70%) 0 0/300% 100%;animation:bxsk 1.2s linear infinite}
  @keyframes bxsk{to{background-position:-150% 0}}
  .bx-phi{width:38%;height:38%;fill:none;stroke:#c4c4be;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
  /* categorie */
  .bx-gc{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);border-radius:14px;overflow:hidden;text-align:left;padding:0;display:flex;flex-direction:column;content-visibility:auto;contain-intrinsic-size:auto 250px}
  .bx-gc .bx-pic{width:100%;aspect-ratio:4/3;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-gc .bx-pic img{width:80%;height:86%}
  .bx-gc .tx{display:flex;align-items:center;gap:8px;width:100%;padding:12px 12px 13px}
  .bx-gc .tx span{flex:1;min-width:0}
  .bx-gc b{display:block;font-size:15px;font-weight:600;line-height:1.25}
  .bx-gc small{display:block;font-size:12.5px;color:var(--muted,#8a8a93);margin-top:3px}
  .bx-gc .bx-i{color:var(--muted,#8a8a93)}
  /* articoli */
  .bx-card{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);border-radius:14px;overflow:hidden;text-align:left;padding:0;display:flex;flex-direction:column;position:relative;content-visibility:auto;contain-intrinsic-size:auto 270px;transition:border-color .12s}
  .bx-card .bx-pic{width:100%;aspect-ratio:1/1;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-card .bx-pic img{width:86%;height:86%}
  .bx-card .tx{display:block;width:100%;padding:10px 12px 12px}
  .bx-card b{display:block;font-size:14px;font-weight:600;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-card small{display:block;font-size:12px;color:var(--muted,#8a8a93);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-swr{display:flex;align-items:center;gap:3px;margin-top:8px;height:12px;overflow:hidden}
  .bx-swr i{width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);flex:none}
  .bx-card .bx-cnt{display:block;margin-top:6px;font-size:11.5px;color:var(--muted,#8a8a93);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media (hover:hover){.bx-card:hover,.bx-gc:hover{border-color:#cfcfc9}}
  .bx-badge{position:absolute;top:8px;right:8px;z-index:1;background:var(--accent,#3362ab);color:#fff;font-size:11.5px;font-weight:600;border-radius:999px;padding:3px 8px}
  .bx-more{display:flex;justify-content:center;padding:14px 0 4px}
  .bx-empty{color:var(--muted,#8a8a93);font-size:14px;text-align:center;padding:48px 16px;line-height:1.5}
  /* linea libera */
  .bx-fc{background:var(--surface,#fff);border:1px solid var(--line,#e7e7e3);border-radius:14px;padding:20px;max-width:760px}
  .bx-fc h3{margin:0 0 4px;font-size:16px;font-weight:600}
  .bx-fc p{margin:0 0 16px;font-size:13px;color:var(--muted,#8a8a93)}
  .bx-fg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .bx-f{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:500;color:var(--ink-2,#52525b)}
  .bx-f.w{grid-column:1/-1}
  .bx-f input,.bx-sl-r input{height:44px;border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:0 12px;font:inherit;font-size:16px;background:var(--surface,#fff);color:var(--ink,#18181b);outline:none;min-width:0;width:100%;-webkit-appearance:none}
  .bx-f input:focus,.bx-sl-r input:focus{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-sl{margin-top:18px}
  .bx-sl-h,.bx-sl-r{display:grid;grid-template-columns:1fr 150px 40px;gap:10px}
  .bx-sl-h{font-size:12.5px;font-weight:500;color:var(--ink-2,#52525b);padding:0 2px 6px}
  .bx-sl-r{margin-bottom:8px;align-items:center}
  .bx-fa{display:flex;justify-content:space-between;gap:10px;margin-top:14px;flex-wrap:wrap}
  /* scatola */
  .bx-r{display:flex;flex-direction:column;min-height:0;background:var(--surface,#fff);border-left:1px solid var(--line,#e7e7e3)}
  .bx-rh{padding:18px 20px 16px;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-lab{font-size:11.5px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--muted,#8a8a93)}
  .bx-nr{display:flex;align-items:center;justify-content:space-between;margin-top:6px}
  .bx-nr .n{font-size:40px;font-weight:700;letter-spacing:-1px;line-height:1;font-variant-numeric:tabular-nums}
  .bx-kp{display:flex;gap:18px;margin-top:12px;font-size:13px;color:var(--ink-2,#52525b)}
  .bx-kp b{font-weight:600;color:var(--ink,#18181b);font-variant-numeric:tabular-nums}
  .bx-rows{flex:1;overflow:auto;padding:6px 20px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
  .bx-g{padding:14px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-gh{display:flex;gap:12px;align-items:center}
  .bx-gh .bx-pic{width:46px;height:46px;border-radius:10px;border:1px solid var(--line,#e7e7e3);flex:none}
  .bx-gh .bx-pic img{width:90%;height:90%}
  .bx-gh .t{flex:1;min-width:0}
  .bx-gh b{display:block;font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-gh small{font-size:12.5px;color:var(--muted,#8a8a93)}
  .bx-gh .q{font-size:14px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
  .bx-sz{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0 58px}
  .bx-szc{display:flex;align-items:center;gap:6px;border:1px solid var(--line,#e7e7e3);border-radius:9px;padding:3px 4px 3px 10px;font-size:13px}
  .bx-szc span{font-weight:600;min-width:20px}
  .bx-del{width:32px;height:32px;border:0;border-radius:8px;background:transparent;color:var(--muted,#8a8a93);display:flex;align-items:center;justify-content:center;flex:none}
  .bx-del:active{background:var(--danger-soft,#fde8e8);color:var(--danger,#e22726)}
  .bx-rempty{text-align:center;padding:56px 20px;color:var(--muted,#8a8a93);font-size:14px;line-height:1.55}
  .bx-rempty .bx-i{width:40px;height:40px;stroke-width:1.3;margin-bottom:10px;color:#c4c4be}
  .bx-rf{padding:14px 20px;padding-bottom:max(14px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);display:grid;grid-template-columns:auto 1fr;gap:8px}
  .bx-rf .pri{grid-column:1/-1;height:48px;font-size:15px}
  .bx-hr{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-hr .nb{width:46px;height:46px;border-radius:10px;background:var(--bg,#f6f6f4);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex:none}
  .bx-hr .t{flex:1;min-width:0}.bx-hr .t b{font-size:14px;font-weight:600}.bx-hr small{display:block;color:var(--muted,#8a8a93);font-size:12.5px}
  /* scheda articolo */
  .bx-ov{position:fixed;inset:0;z-index:48;background:rgba(15,15,20,.38);display:flex;justify-content:flex-end;animation:bxf .16s ease-out}
  .bx-dr{width:min(600px,100%);height:100%;background:var(--surface,#fff);display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,.12);animation:bxs .2s cubic-bezier(.2,.8,.2,1);will-change:transform}
  @keyframes bxf{from{opacity:0}}@keyframes bxs{from{transform:translate3d(32px,0,0)}}
  .bx-dh{display:flex;align-items:center;gap:10px;padding:12px 16px;padding-top:max(12px,env(safe-area-inset-top));border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-dh .t{flex:1;min-width:0}.bx-dh small{display:block;font-size:12px;color:var(--muted,#8a8a93)}.bx-dh b{font-size:16px;font-weight:600}
  .bx-db{flex:1;overflow:auto;padding:18px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
  .bx-hero{display:grid;grid-template-columns:190px 1fr;gap:18px;align-items:start}
  .bx-hero .bx-pic{aspect-ratio:1/1;border:1px solid var(--line,#e7e7e3);border-radius:14px}
  .bx-hero .bx-pic img{width:90%;height:90%}
  .bx-hero h3{margin:0;font-size:20px;font-weight:600;letter-spacing:-.3px}
  .bx-hero p{margin:6px 0 0;font-size:13px;color:var(--ink-2,#52525b);line-height:1.5}
  .bx-spec{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .bx-spec span{font-size:12px;background:var(--bg,#f6f6f4);border-radius:7px;padding:4px 8px;color:var(--ink-2,#52525b)}
  .bx-sec{margin-top:22px}
  .bx-sec h4{margin:0 0 10px;font-size:11.5px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--muted,#8a8a93);display:flex;justify-content:space-between}
  .bx-sec h4 em{font-style:normal;text-transform:none;letter-spacing:0;color:var(--ink,#18181b);font-weight:600}
  .bx-cols{display:flex;flex-wrap:wrap;gap:8px}
  .bx-col{display:flex;align-items:center;gap:8px;height:42px;padding:0 12px 0 8px;border:1px solid var(--line,#e7e7e3);border-radius:10px;background:var(--surface,#fff);font-size:13.5px;white-space:nowrap}
  .bx-col i{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);flex:none}
  .bx-col em{font-style:normal;font-size:11px;font-weight:600;background:var(--accent,#3362ab);color:#fff;border-radius:999px;padding:1px 6px}
  .bx-col.on{border-color:var(--accent,#3362ab);box-shadow:inset 0 0 0 1px var(--accent,#3362ab);font-weight:600}
  .bx-mx{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
  .bx-mc{border:1px solid var(--line,#e7e7e3);border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
  .bx-mc>span{font-size:15px;font-weight:600}
  .bx-mc.has{border-color:var(--accent,#3362ab);background:var(--accent-soft,#eaf0fa)}
  .bx-df{padding:12px 16px;padding-bottom:max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);display:flex;align-items:center;gap:10px}
  .bx-df .t{flex:1;font-size:13px;color:var(--ink-2,#52525b);min-width:84px}.bx-df .t b{font-size:16px;color:var(--ink,#18181b)}
  .bx-df .pri{height:46px;padding:0 20px}
  .bx-mbar{display:none}
  .bx-ask{position:fixed;inset:0;z-index:50;background:rgba(15,15,20,.42);display:flex;align-items:center;justify-content:center;padding:20px;animation:bxf .14s ease-out}
  .bx-askb{background:var(--surface,#fff);border-radius:16px;padding:20px;width:min(400px,100%);box-shadow:0 20px 50px rgba(0,0,0,.22)}
  .bx-askb b{display:block;font-size:17px;font-weight:600}
  .bx-askb p{margin:8px 0 0;font-size:14px;color:var(--ink-2,#52525b);line-height:1.45}
  .bx-aska{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
  .bx-b.pri.dan{background:var(--danger,#e22726);border-color:var(--danger,#e22726)}
  .bx-ed{margin-top:12px;background:var(--warn-soft,#fbf3dc);color:var(--warn,#a16207);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.4;display:flex;gap:10px;align-items:center}
  .bx-ed span{flex:1}
  .bx-ed .bx-b{height:34px;font-size:13px;background:transparent;border-color:currentColor;color:inherit}
  .bx-hr .bx-del{width:40px;height:40px}
  .bx-hx{padding:14px 0 6px;display:flex;justify-content:center}
  .bx-toast{position:fixed;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);background:var(--ink,#18181b);color:var(--surface,#fff);padding:11px 18px;border-radius:11px;font-size:14px;z-index:49;box-shadow:0 8px 24px rgba(0,0,0,.18);animation:bxf .15s;max-width:90vw;text-align:center;pointer-events:none}
  @media (min-width:761px) and (max-width:1180px){
    .bx-main{grid-template-columns:minmax(0,1fr) 372px}.bx-r .bx-szc{padding-left:10px}
    .bx-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
    .bx-sup{flex:1;min-width:0;padding:0 8px;gap:8px}
    .bx-rh{padding:14px 16px}.bx-rows{padding:4px 16px}.bx-rf{padding:12px 16px}
    .bx-nr .n{font-size:34px}.bx-sz{margin-left:0}
    .bx-dr{width:min(560px,100%)}
  }
  @media (pointer:coarse){
    .bx-b{height:44px}.bx-ib{width:44px}
    .bx-szc{padding:4px 4px 4px 12px}.bx-szc span{font-size:15px;min-width:26px}
    .bx-cl{height:38px}
    .bx-col{height:46px}
    .bx-del{width:42px;height:42px}
    .bx-srch input,.bx-f input,.bx-sl-r input{height:48px}
    .bx-mx{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
    .bx-mc>span{font-size:16px}
  }
  @media (max-width:760px){
    .bx-ask{align-items:flex-end;padding:0}.bx-askb{width:100%;border-radius:18px 18px 0 0;padding:20px 18px max(18px,env(safe-area-inset-bottom))}.bx-aska .bx-b{flex:1;height:48px}
    .bx-main{grid-template-columns:1fr}
    .bx-r{display:none;position:fixed;inset:0;z-index:47;border-left:0;padding-top:env(safe-area-inset-top)}
    .bx.mob .bx-r{display:flex}
    .bx-mbar{display:flex;align-items:center;gap:8px;padding:10px 14px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--line,#e7e7e3);background:var(--surface,#fff)}
    .bx-mbar .t{flex:1;font-size:13px;color:var(--ink-2,#52525b)}.bx-mbar .t b{display:block;font-size:15px;color:var(--ink,#18181b)}
    .bx-top{padding:10px 14px}.bx-top .hm{display:none}
    .bx-tools{padding:12px 14px 6px;gap:10px}.bx-scroll{padding:4px 14px 20px}
    .bx-sup{min-width:0;flex:1;height:44px;padding:0 8px;font-size:13.5px;gap:6px}.bx-sup img{width:22px;height:22px}.bx-sup .bx-i{width:17px;height:17px}
    .bx-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .bx-card .bx-pic{aspect-ratio:4/3}.bx-card .tx{padding:9px 10px 10px}
    .bx-gc .tx{padding:10px}.bx-gc b{font-size:14px}.bx-gc small{font-size:12px}.bx-gc .bx-i{display:none}
    .bx-dr{width:100%}.bx-db{padding:14px}
    .bx-hero{grid-template-columns:92px 1fr;gap:12px;align-items:center}.bx-hero h3{font-size:17px}
    .bx-hero p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px;margin-top:4px}
    .bx-spec{display:none}.bx-sec{margin-top:18px}
    .bx-cols{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px 2px}
    .bx-cols::-webkit-scrollbar{display:none}.bx-col{flex:none}
    .bx-mx{grid-template-columns:1fr;gap:8px}
    .bx-mc{flex-direction:row;justify-content:space-between;padding:6px 6px 6px 16px}
    .bx-mc>span{font-size:17px}
    .bx-df .bx-b:not(.pri){display:none}.bx-df .pri{flex:1;height:50px;font-size:16px}
    .bx-rh{padding:14px 16px}.bx-rows{padding:4px 16px}.bx-rf{padding:12px 16px;padding-bottom:max(12px,env(safe-area-inset-bottom))}.bx-rf .pri{height:50px}
    .bx-sz{margin-left:0}
    .bx-fg{grid-template-columns:1fr}
    .bx-sl-h,.bx-sl-r{grid-template-columns:1fr 100px 42px}
  }
  
  /* v312: codici a barre */
  .bx-srch input{padding-right:52px}
  .bx-scan{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:38px;height:34px;border:0;border-radius:9px;background:var(--bg,#f4f4f2);color:var(--ink,#18181b);display:flex;align-items:center;justify-content:center}
  .bx-scan .bx-i{position:static;margin:0;width:20px;height:20px;color:inherit}
  @media (hover:hover){.bx-scan:hover{background:#e9e9e6}}
  @media (pointer:coarse){.bx-scan{width:42px;height:40px}}
  @keyframes bxhit{0%{box-shadow:0 0 0 0 rgba(51,98,171,.55)}100%{box-shadow:0 0 0 12px rgba(51,98,171,0)}}
  .bx .bx-mc.hit,.bx .bx-szc.hit{animation:bxhit .7s ease-out 2}
  .bx-scanok{position:fixed;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);z-index:50;background:#16a34a;color:#fff;padding:11px 18px;border-radius:11px;font-size:14px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.18);animation:bxf .15s;pointer-events:none;max-width:92vw;text-align:center}
  .bx-scanok.no{background:var(--danger,#e22726)}
  /* v315: note della scatola */
  .bx-nts{display:flex;flex-direction:column;gap:8px;padding:12px 0 4px}
  .bx-note{display:flex;align-items:flex-start;gap:8px;padding:10px 6px 10px 12px;border-radius:10px;border-left:4px solid var(--nc);background:color-mix(in srgb,var(--nc) 12%,#fff)}
  .bx-note .tx{flex:1;min-width:0;font-size:14px;font-weight:500;line-height:1.4;white-space:pre-wrap;word-break:break-word;color:var(--ink,#18181b);padding-top:2px}
  .bx-note em{flex:none;color:var(--nc);display:flex;padding-top:3px}
  .bx-note em .bx-i{width:16px;height:16px}
  .bx-note .bx-del{width:32px;height:32px;margin-top:-4px}
  .bx-nadd{display:flex;align-items:center;justify-content:center;gap:6px;height:38px;border:1px dashed #cfcfc9;border-radius:10px;background:transparent;font-size:13.5px;font-weight:500;color:var(--ink-2,#52525b)}
  .bx-nadd .bx-i{width:16px;height:16px}
  @media (hover:hover){.bx-nadd:hover{border-color:var(--accent,#3362ab);color:var(--accent,#3362ab)}}
  .bx-nf{border:1px solid var(--nc);border-left-width:4px;border-radius:12px;padding:12px;background:color-mix(in srgb,var(--nc) 7%,#fff);display:flex;flex-direction:column;gap:10px}
  .bx-ncs{display:flex;gap:8px;flex-wrap:wrap}
  .bx-nc{width:28px;height:28px;border-radius:50%;border:0;background:var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.6);padding:0}
  .bx-nc.on{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--c)}
  .bx-nf textarea{width:100%;border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:10px 12px;font:inherit;font-size:16px;line-height:1.4;resize:vertical;min-height:64px;background:#fff;color:var(--ink,#18181b);outline:none}
  .bx-nf textarea:focus{border-color:var(--nc)}
  .bx-np{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--ink-2,#52525b)}
  .bx-np input{width:18px;height:18px;accent-color:var(--nc)}
  .bx-na{display:flex;align-items:center;gap:8px}
  .bx-hr{flex-wrap:wrap}
  .bx-hns{flex-basis:100%;padding-left:56px;margin-top:-2px}
  .bx-hn{display:block;margin-top:5px;padding:4px 8px;border-left:3px solid var(--nc);border-radius:6px;background:color-mix(in srgb,var(--nc) 12%,#fff);font-size:12.5px;color:var(--ink,#18181b);white-space:pre-wrap;word-break:break-word}
  @media (pointer:coarse){.bx-nc{width:34px;height:34px}.bx-nadd{height:44px}.bx-note .bx-del{width:40px;height:40px}}
  @media (prefers-reduced-motion:reduce){.bx *{animation:none!important;transition:none!important}}
  /* v310: pulsanti + / − uguali ovunque: icone disegnate, angoli arrotondati, risposta al tocco */
  .bx-step{display:inline-flex;align-items:center;gap:2px;padding:3px;border:1px solid var(--line,#e7e7e3);border-radius:12px;background:var(--surface,#fff);flex:none}
  .bx-step button{width:32px;height:32px;padding:0;border:0;border-radius:9px;background:var(--bg,#f4f4f2);color:var(--ink,#18181b);display:flex;align-items:center;justify-content:center;flex:none;transition:background .12s,color .12s,transform .08s}
  .bx-step button svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
  .bx-step button[data-d="1"],.bx-step button[data-bx="np"]{background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab)}
  .bx-step button.rm{color:var(--danger,#e22726);background:var(--danger-soft,#fde8e8)}
  .bx-step button:active{transform:scale(.9)}
  @media (hover:hover){.bx-step button:hover{background:#e9e9e6}.bx-step button[data-d="1"]:hover,.bx-step button[data-bx="np"]:hover{background:#dbe6f7}.bx-step button.rm:hover{background:#fbd5d5}}
  .bx-step input{width:46px;height:32px;padding:0;border:0;border-radius:0;background:transparent;color:var(--ink,#18181b);text-align:center;font:inherit;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;outline:none;-webkit-appearance:none;appearance:textfield;-moz-appearance:textfield;min-width:0}
  .bx-step input::-webkit-inner-spin-button,.bx-step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
  .bx-step input:focus{background:var(--accent-soft,#eaf0fa);border-radius:7px}
  .bx-step input::placeholder{color:#b8b8b2;font-weight:500}
  #bx-num{width:58px;font-size:17px}
  /* nella scatola: taglia + contatore compatti */
  .bx-szc .bx-step{border:0;padding:0;background:transparent;gap:3px}
  .bx-szc .bx-step button{width:28px;height:28px;border-radius:8px}
  .bx-szc .bx-step button svg{width:13px;height:13px}
  .bx-szc .bx-step input{width:44px;height:28px;font-size:15px}
  /* scheda articolo (v316): una casella per taglia, un solo riquadro, contatore a griglia fissa (non può uscire dai bordi) */
  .bx .bx-mx{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
  .bx .bx-mc{display:block;padding:12px 10px 10px;border:1px solid var(--line,#e7e7e3);border-radius:14px;background:var(--surface,#fff);transition:border-color .15s,background .15s,box-shadow .15s}
  .bx .bx-mc>span{display:block;text-align:center;font-size:13px;font-weight:700;letter-spacing:.4px;color:var(--ink-2,#52525b);margin:0 0 8px}
  .bx .bx-mc .bx-step{display:grid;grid-template-columns:34px minmax(0,1fr) 34px;align-items:center;width:100%;gap:4px;padding:0;border:0;border-radius:10px;background:var(--bg,#f4f4f2)}
  .bx .bx-mc .bx-step button{width:34px;height:38px;border-radius:10px;background:transparent;color:var(--ink-2,#52525b)}
  .bx .bx-mc .bx-step button[data-d="1"]{background:transparent;color:var(--accent,#3362ab)}
  .bx .bx-mc .bx-step input{width:100%;height:38px;font-size:19px;font-weight:600}
  .bx .bx-mc .bx-step input:focus{background:transparent;box-shadow:inset 0 -2px 0 var(--accent,#3362ab);border-radius:0}
  @media (hover:hover){.bx .bx-mc .bx-step button:hover{background:rgba(0,0,0,.06)}.bx .bx-mc .bx-step button[data-d="1"]:hover{background:var(--accent-soft,#eaf0fa)}}
  .bx .bx-mc.has{border-color:var(--accent,#3362ab);box-shadow:0 0 0 1px var(--accent,#3362ab) inset;background:var(--accent-soft,#eaf0fa)}
  .bx .bx-mc.has>span{color:var(--accent,#3362ab)}
  .bx .bx-mc.has .bx-step{background:var(--surface,#fff)}
  .bx .bx-mc.has .bx-step button[data-d="1"]{background:var(--accent,#3362ab);color:#fff}
  .bx .bx-mc.has .bx-step input{color:var(--accent,#3362ab)}
  @media (pointer:coarse){
    .bx-step{padding:3px;border-radius:13px}
    .bx-step button{width:40px;height:40px;border-radius:10px}
    .bx-step button svg{width:17px;height:17px}
    .bx-step input{width:52px;height:40px;font-size:17px}
    #bx-num{width:62px}
    .bx-szc .bx-step button{width:36px;height:36px}
    .bx-szc .bx-step button svg{width:15px;height:15px}
    .bx-szc .bx-step input{width:50px;height:36px;font-size:16px}
  }
  @media (pointer:coarse){
    .bx .bx-mc .bx-step{grid-template-columns:44px minmax(0,1fr) 44px}
    .bx .bx-mc .bx-step button{width:44px;height:46px}
    .bx .bx-mc .bx-step input{height:46px;font-size:20px}
  }
  @media (max-width:760px){
    .bx .bx-mx{grid-template-columns:1fr;gap:8px}
    .bx .bx-mc{display:grid;grid-template-columns:minmax(0,1fr) 168px;align-items:center;padding:8px 8px 8px 16px}
    .bx .bx-mc>span{text-align:left;font-size:17px;margin:0;color:var(--ink,#18181b)}
  }
  }
  /* v320: tutti i fornitori — barra scorrevole, «Tutti i fornitori», scelta con loghi, versioni degli attrezzi */
  .bx .bx-sups{overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:1px}
  .bx .bx-sups::-webkit-scrollbar{display:none}
  .bx .bx-sup{flex:none;min-width:118px}
  .bx .bx-supall{color:var(--accent,#3362ab);border-style:dashed}
  .bx .bx-supall em{font-style:normal;font-size:12px;font-weight:700;background:var(--accent-soft,#e8eef8);color:var(--accent,#3362ab);border-radius:20px;padding:2px 7px}
  .bx-pk{position:fixed;inset:0;z-index:48;background:rgba(15,15,20,.42);display:flex;align-items:center;justify-content:center;padding:24px;animation:bxf .15s}
  .bx-pkb{width:min(760px,100%);max-height:min(86vh,820px);background:var(--surface,#fff);border-radius:18px;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.25);overflow:hidden}
  .bx-pkh{display:flex;align-items:center;gap:10px;padding:16px 16px 6px 22px}.bx-pkh b{font-size:19px}.bx-pkh span{color:var(--muted,#8a8a93);font-size:14px;flex:1}
  .bx-pkb>.bx-srch{margin:8px 18px 10px}
  .bx-pkl{overflow:auto;padding:0 18px 20px}
  .bx-pkt{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#8a8a93);margin:12px 2px 8px}
  .bx-pkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
  .bx-pkc{position:relative;display:flex;align-items:center;gap:10px;height:56px;padding:0 12px;border:1px solid var(--line,#e7e7e3);border-radius:12px;background:var(--surface,#fff);font:inherit;font-size:14px;font-weight:600;color:var(--ink,#18181b);text-align:left;cursor:pointer}
  .bx-pkc:hover{border-color:var(--ink-3,#a1a1aa)}.bx-pkc.on{border-color:var(--ink,#18181b);box-shadow:inset 0 0 0 1px var(--ink,#18181b)}
  .bx-pkc[hidden],.bx-pkg[hidden],.bx-pkt[hidden]{display:none}
  .bx-pkc img,.bx-pkc>.bx-i{width:30px;height:30px;object-fit:contain;border-radius:6px;flex:none}
  .bx-pkc span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-pkc em{flex:none;color:var(--accent,#3362ab);display:grid}.bx-pkc em .bx-i{width:16px;height:16px}
  /* v330: impostazioni della pistola */
  .bx .bx-srow{display:flex;gap:8px;align-items:center}.bx .bx-srow>.bx-srch{flex:1;min-width:0}
  .bx .bx-gunb{flex:none;display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 14px;border:1px solid var(--line,#e7e7e3);border-radius:10px;background:var(--surface,#fff);font-size:13px;font-weight:600;color:var(--ink-2,#3f3f46);white-space:nowrap}
  .bx .bx-gunb .bx-i{width:16px;height:16px}
  .bx .bx-gunb.cart{background:var(--accent,#3362ab);border-color:var(--accent,#3362ab);color:#fff}
  .bx-gunp .bx-pkb{width:min(520px,100%)}
  .bx-gm{display:flex;flex-direction:column;gap:8px;margin-top:6px}
  .bx-gmo{display:flex;gap:12px;align-items:flex-start;width:100%;padding:14px;border:1.5px solid var(--line,#e7e7e3);border-radius:14px;background:var(--surface,#fff);text-align:left;font:inherit;cursor:pointer;color:var(--ink,#18181b)}
  .bx-gmo i{flex:none;width:20px;height:20px;margin-top:1px;border:2px solid var(--line-2,#c4c4c0);border-radius:50%;position:relative}
  .bx-gmo.on{border-color:var(--accent,#3362ab);background:var(--accent-soft,#eef3fb)}
  .bx-gmo.on i{border-color:var(--accent,#3362ab)}.bx-gmo.on i::after{content:'';position:absolute;inset:3px;border-radius:50%;background:var(--accent,#3362ab)}
  .bx-gmo span{display:flex;flex-direction:column;gap:3px}.bx-gmo b{font-size:15px}.bx-gmo small{font-size:13px;line-height:1.4;color:var(--muted,#71717a)}
  .bx-gq,.bx-gs{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:12px 14px;border:1px solid var(--line,#e7e7e3);border-radius:14px;background:var(--surface,#fff)}
  .bx-gq[hidden]{display:none}
  .bx-gq span,.bx-gs span{display:flex;flex-direction:column;gap:2px}.bx-gq b,.bx-gs b{font-size:14px}.bx-gq small,.bx-gs small{font-size:12.5px;color:var(--muted,#71717a)}
  .bx-gq .bx-step{display:grid;grid-template-columns:38px 56px 38px;align-items:center;height:40px;border:1px solid var(--line,#e7e7e3);border-radius:10px;overflow:hidden;background:var(--surface-2,#f4f4f2)}
  .bx-gq .bx-step button{height:100%;border:0;background:transparent;display:grid;place-items:center;color:var(--ink,#18181b);cursor:pointer}
  .bx-gq .bx-step svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
  .bx-gq .bx-step input{width:100%;height:100%;border:0;background:transparent;text-align:center;font:inherit;font-size:17px;font-weight:700;-moz-appearance:textfield;padding:0}
  .bx-gq .bx-step input::-webkit-inner-spin-button{-webkit-appearance:none}
  .bx-gs{cursor:pointer}.bx-gs input{position:absolute;opacity:0;pointer-events:none}
  .bx-gs i{flex:none;width:44px;height:26px;border-radius:13px;background:var(--line-2,#d4d4d0);position:relative;transition:background .15s}
  .bx-gs i::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s}
  .bx-gs input:checked+i{background:var(--accent,#3362ab)}.bx-gs input:checked+i::after{transform:translateX(18px)}
  .bx-gs input:focus-visible+i{outline:2px solid var(--accent,#3362ab);outline-offset:2px}
  /* v332: suono */
  .bx-snd{margin-top:12px;border:1px solid var(--line,#e7e7e3);border-radius:14px;background:var(--surface,#fff);overflow:hidden}
  .bx-snd .bx-gs{margin:0;border:0;border-radius:0}
  .bx-sndb{display:flex;flex-direction:column;gap:12px;padding:4px 14px 14px;border-top:1px solid var(--line,#efefec)}.bx-sndb[hidden]{display:none}
  .bx-sndb>small{font-size:12.5px;color:var(--muted,#71717a)}
  .bx-vol{display:flex;align-items:center;gap:12px;padding-top:10px;font-size:14px;font-weight:600}
  .bx-vol input{flex:1;accent-color:var(--accent,#3362ab);height:28px}
  .bx-vol b{min-width:22px;text-align:right;font-variant-numeric:tabular-nums}
  .bx-tst{display:flex;flex-wrap:wrap;gap:8px}
  .bx-tst .bx-b{flex:1 1 140px;height:42px;font-size:13.5px;justify-content:center}.bx-tst .bx-b .bx-i{width:16px;height:16px}
  .bx-tst .bx-b.ok{color:#15803d;border-color:#bbf7d0;background:#f0fdf4}
  .bx-tst .bx-b.ko{color:#b91c1c;border-color:#fecaca;background:#fef2f2}
  @media (pointer:coarse){.bx .bx-gunb{height:48px}}
  @media (max-width:760px){.bx .bx-gunb span{display:none}.bx .bx-gunb{width:48px;padding:0;justify-content:center}}
  /* v329: fornitori fissati nella barra + codici aggiunti a mano */
  .bx .bx-supbar{display:flex;gap:8px;align-items:center;min-width:0}
  .bx .bx-supbar>.bx-sups{flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scroll-padding:0 16px}
  .bx .bx-supbar>.bx-supall{flex:none}
  .bx .bx-sup.tmp{border-style:dashed}
  .bx .bx-pinb{flex:none;display:inline-flex;align-items:center;gap:6px;height:48px;padding:0 12px;margin-left:-4px;border:1px dashed var(--line,#e7e7e3);border-radius:12px;background:transparent;color:var(--accent,#3362ab);font-size:13px;font-weight:600}
  .bx .bx-pinb:hover{background:var(--accent-soft,#e8eef8)}.bx .bx-pinb .bx-i{width:16px;height:16px}
  .bx-pkh span .bx-i{width:14px;height:14px;vertical-align:-2px}
  .bx-pkw{position:relative;display:flex}.bx-pkw[hidden]{display:none}.bx-pkw .bx-pkc{flex:1;min-width:0;padding-right:46px}
  .bx-pkp{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:9px;background:transparent;color:var(--muted,#a1a1aa);cursor:pointer}
  .bx-pkp:hover{background:var(--surface-2,#f2f2ef);color:var(--ink,#18181b)}
  .bx-pkp.on{color:var(--accent,#3362ab);background:var(--accent-soft,#e8eef8)}.bx-pkp.on .bx-i{fill:currentColor}
  .bx .bx-bct{display:flex;align-items:center;gap:10px;width:100%;height:48px;padding:0 14px;border:1px solid var(--line,#e7e7e3);border-radius:12px;background:var(--surface,#fff);font-size:14px;font-weight:600;text-align:left}
  .bx .bx-bct span{flex:1}.bx .bx-bct em{font-style:normal;font-size:12px;font-weight:600;color:var(--muted,#8a8a93)}.bx .bx-bct em.mi{color:#b45309}
  .bx .bx-bct>.bx-i:last-child{transition:transform .15s;color:var(--muted,#8a8a93)}.bx .bx-bct.on>.bx-i:last-child{transform:rotate(90deg)}
  .bx .bx-bcl{margin-top:8px;display:flex;flex-direction:column;gap:6px}.bx .bx-bcl[hidden]{display:none}
  .bx .bx-bcr{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line,#e7e7e3);border-radius:12px;background:var(--surface,#fff)}
  .bx .bx-bcr .bsz{flex:none;min-width:38px;font-size:15px}
  .bx .bx-bcr .bcd{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-variant-numeric:tabular-nums;font-size:14px}
  .bx .bx-bcr .bcd .o{color:var(--ink-2,#3f3f46)}.bx .bx-bcr .bcd .m{font-weight:700;color:var(--accent,#3362ab)}.bx .bx-bcr .bcd .no{color:var(--muted,#a1a1aa)}
  .bx .bx-bcr .bcd small{flex-basis:100%;font-size:12.5px;color:var(--muted,#71717a)}.bx .bx-bcr .bcd small b{color:var(--ink,#18181b)}
  .bx .bx-bcr .bx-b{flex:none;height:36px;padding:0 12px;font-size:13px}.bx .bx-bcr .bx-b .bx-i{width:15px;height:15px}
  .bx .bx-bcu{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:13.5px;line-height:1.4}
  .bx .bx-bcw,.bx .bx-bcn{font-size:12.5px;color:var(--muted,#8a8a93);margin:2px 2px 0}
  .bx-bcf .bx-askb{width:min(460px,calc(100vw - 32px));text-align:left;display:flex;flex-direction:column;gap:12px}
  .bx-bcf .bx-askb>p{margin:-6px 0 0;color:var(--muted,#71717a);font-size:14px}
  .bx-bcf .bx-f{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:var(--ink-2,#3f3f46)}
  .bx-bcf input{width:100%;height:48px;padding:0 14px;border:1.5px solid var(--line,#e7e7e3);border-radius:12px;font:inherit;font-size:17px;font-weight:600;color:var(--ink,#18181b);background:var(--surface,#fff);outline:0;box-sizing:border-box}
  .bx-bcf input:focus{border-color:var(--accent,#3362ab)}.bx-bcf input::placeholder{font-size:14px;font-weight:500;color:var(--muted,#a1a1aa)}
  .bx-bcf #bx-bce{font-variant-numeric:tabular-nums;letter-spacing:.04em}
  .bx-bcf .bx-bcin{display:flex;gap:8px}.bx-bcf .bx-bcin .bx-b{flex:none;width:48px;height:48px;padding:0}
  .bx-bcf .bx-bco{font-size:13px;color:var(--ink-2,#3f3f46);background:var(--surface-2,#f4f4f2);border-radius:10px;padding:9px 12px;line-height:1.45}
  .bx-bcf .bx-bcerr{font-size:13.5px;font-weight:600;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:9px 12px}.bx-bcf .bx-bcerr[hidden]{display:none}
  .bx-bcf .bx-aska{display:flex;gap:8px;align-items:center}.bx-bcf .bx-aska .sp{flex:1}
  .bx-bcf .bx-b.dan{color:#b91c1c;border-color:#fecaca}
  @media (max-width:760px){.bx-bcf{align-items:flex-end}.bx-bcf .bx-askb{width:100%;border-radius:18px 18px 0 0;padding-bottom:calc(18px + env(safe-area-inset-bottom))}.bx .bx-pinb span{display:none}.bx .bx-pinb{padding:0 10px;height:44px}}
  /* v326: scatola con numero o con titolo */
  .bx .bx-md{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;margin-top:8px;border-radius:11px;background:var(--surface-2,#f2f2ef)}
  .bx .bx-md button{height:34px;border:0;border-radius:8px;background:transparent;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink-2,#52525b);cursor:pointer}
  .bx .bx-md button.on{background:var(--surface,#fff);color:var(--ink,#18181b);box-shadow:0 1px 3px rgba(0,0,0,.12)}
  .bx .bx-tin{margin-top:10px}
  .bx .bx-tin input{width:100%;height:48px;padding:0 14px;border:1.5px solid var(--line,#e7e7e3);border-radius:12px;background:var(--surface,#fff);font:inherit;font-size:18px;font-weight:700;color:var(--ink,#18181b);outline:0;box-sizing:border-box}
  .bx .bx-tin input:focus{border-color:var(--accent,#3362ab)}
  .bx .bx-tin input::placeholder{font-weight:500;font-size:15px;color:var(--muted,#8a8a93)}
  .bx .bx-tin input.bad{border-color:var(--danger,#e22726);animation:bxsh .3s}
  @keyframes bxsh{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
  .bx .bx-hr .nb.ti{display:grid;place-items:center;width:40px;height:40px;color:var(--muted,#8a8a93)}.bx .bx-hr .nb.ti .bx-i{width:19px;height:19px;stroke-width:1.6}
  @media (pointer:coarse){.bx .bx-md button{height:40px;font-size:14.5px}.bx .bx-tin input{height:52px}}
  .bx .bx-col.ver{height:auto;min-height:48px;padding:8px 12px;text-align:left}
  .bx .bx-col.ver .vt{display:flex;flex-direction:column;gap:2px;line-height:1.25}
  .bx .bx-col.ver small{font-size:11.5px;font-weight:500;color:var(--muted,#8a8a93)}
  @media (max-width:760px){
    .bx .bx-sup{flex:none;min-width:0;padding:0 12px}
    .bx .bx-supall{width:48px;min-width:48px;padding:0;gap:0;position:relative}.bx .bx-supall span{display:none}.bx .bx-supall em{position:absolute;top:-6px;right:-6px;font-size:10.5px;padding:1px 5px;background:var(--accent,#3362ab);color:#fff}
    .bx-pk{align-items:flex-end;padding:0}.bx-pkb{width:100%;max-height:88vh;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}
    .bx-pkg{grid-template-columns:repeat(2,minmax(0,1fr))}
  }
  /* v344: su computer e tablet la scheda del prodotto si apre accanto al carrello, che resta sempre visibile */
  @media (min-width:761px){.bx-ov{right:420px;border-right:1px solid var(--line,#e7e7e3)}}
  @media (min-width:761px) and (max-width:1180px){.bx-ov{right:372px}}
  /* v344: tablet — ricerca larga (pulsanti pistola e «Solo codici» solo icona), avvisi sopra il catalogo e non sul carrello */
  @media (min-width:761px){.bx-scanok,.bx-toast{left:calc((100% - 420px) / 2);max-width:calc(100% - 460px)}}
  @media (min-width:761px) and (max-width:1180px){
    .bx-scanok,.bx-toast{left:calc((100% - 372px) / 2);max-width:calc(100% - 400px)}
    .bx-bmb,.bx-gunb{width:48px;padding:0;justify-content:center}.bx-bmb span,.bx-gunb span{display:none}
    .bx-srow{gap:6px}
  }
  @media (min-width:761px) and (max-height:900px){
    .bx .bx-rh{padding-top:10px;padding-bottom:10px}.bx .bx-nr .n{font-size:28px}
    .bx .bx-tin input#bx-nmi{height:38px;font-size:14px}.bx .bx-kp{margin-top:8px}
  }
  /* v344: prodotto in lavorazione nel carrello */
  .bx-g{transition:background .25s,box-shadow .25s}
  .bx-g.cur{background:var(--accent-soft,#eaf0fa);box-shadow:inset 3px 0 0 var(--accent,#3362ab);border-radius:10px}
  .bx-g.cur .bx-gh b{color:var(--accent,#3362ab)}
  /* v340: modalità solo codici a barre */
  .bx-bmb{flex:none;display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 14px;border:1px solid var(--line,#e7e7e3);border-radius:10px;background:var(--surface,#fff);font:inherit;font-size:13px;font-weight:600;color:var(--ink-2,#3f3f46);white-space:nowrap;cursor:pointer}
  .bx-bmb.on{background:#111827;border-color:#111827;color:#fff}
  .bx-bmi{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 10px 10px 14px;border-radius:12px;background:#111827;color:#fff;font-size:13px;line-height:1.4}
  .bx-bmi>.bx-i{flex:none;width:20px;height:20px}
  .bx-bmi span{flex:1;min-width:0}.bx-bmi b{font-weight:600}
  .bx-bmi .bx-b{flex:none;height:34px;color:#fff;border-color:rgba(255,255,255,.3);background:transparent}
  .bx-bcgo{height:42px;font-size:14px}
  .bx-bcbt{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  .bx-inc{display:inline-flex;align-items:center;gap:5px;font-style:normal;font-size:13px;font-weight:600;color:#16a34a;padding:0 6px}.bx-inc .bx-i{width:16px;height:16px}
  .bx-szc.bc{gap:8px;padding:4px 4px 4px 10px;background:var(--bg,#f6f6f4)}
  .bx-szc.bc code{font:600 13px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.3px}
  .bx-szc.bc small{font-size:11.5px;color:var(--muted,#8a8a93)}
  .bx-szc.bc .bx-del{width:30px;height:30px}
  .bx-szc.he{box-shadow:inset 3px 0 0 #111827}
  .bx-gh .q.bc{color:var(--ink-2,#52525b);font-weight:600}
  @media (pointer:coarse){.bx-bmb{height:48px}}
  @media (max-width:760px){.bx-bmb{width:48px;padding:0;justify-content:center}.bx-bmb span{display:none}.bx-bmi{font-size:12.5px}}
  .bx .bx-rf{grid-template-columns:auto 1fr auto}
  /* v339: ricerca in tutti i fornitori */
  .bx-card .bx-sn{display:block;font-style:normal;font-size:11px;font-weight:600;letter-spacing:.3px;text-transform:uppercase;color:var(--accent,#3362ab);margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bx-ld{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.03),rgba(0,0,0,.07),rgba(0,0,0,.03));background-size:200% 100%;animation:bxsk 1.2s linear infinite}
  @keyframes bxsk{to{background-position:-200% 0}}
  .bx-gfs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.bx-gfs::-webkit-scrollbar{display:none}
  .bx-gfs .bx-cl{flex:none}.bx-gfs em{font-style:normal;font-size:11.5px;opacity:.7;margin-left:2px}
  /* v337: carrelli */
  .bx .bx-ch{display:flex;align-items:center;gap:8px;min-height:34px}
  .bx .bx-ch .bx-lab{flex:1;min-width:0;display:flex;align-items:center;gap:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bx .bx-cb{height:34px;padding:0 10px;gap:6px;font-size:13px}
  .bx .bx-cb em,.bx .bx-md em{font-style:normal;font-size:11.5px;font-weight:600;min-width:20px;padding:1px 6px;border-radius:999px;background:rgba(0,0,0,.06);color:var(--ink-2,#52525b);font-variant-numeric:tabular-nums}
  .bx .bx-md button.on em{background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab)}
  .bx .bx-md button{display:inline-flex;align-items:center;justify-content:center;gap:7px}
  .bx-dot{width:8px;height:8px;border-radius:50%;background:#c4c4be;flex:none;display:inline-block}
  .bx-dot.me{background:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.15)}
  .bx-dot.on{background:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.16)}
  .bx .bx-tin input#bx-nmi{height:42px;font-size:15px;font-weight:600}
  .bx .bx-nr .bx-step{flex:none}
  .bx-newc{width:100%;height:44px;margin-top:12px;justify-content:center}
  .bx-devn{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12.5px;color:var(--muted,#8a8a93)}
  .bx-devn .bx-i{width:14px;height:14px;flex:none}
  .bx-devn span{white-space:nowrap}
  .bx-devn input{flex:1;min-width:0;height:32px;border:1px solid transparent;border-radius:8px;padding:0 8px;background:transparent;font:inherit;font-size:13px;font-weight:600;color:var(--ink,#18181b);outline:0}
  .bx-devn input:hover{border-color:var(--line,#e7e7e3)}.bx-devn input:focus{border-color:var(--accent,#3362ab);background:var(--surface,#fff)}
  .bx-cr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:4px 8px;padding:10px 0;border-bottom:1px solid var(--line,#e7e7e3)}
  .bx-crh{display:flex;align-items:center;gap:12px;min-width:0;border:0;background:transparent;padding:4px 0;text-align:left;font:inherit;color:inherit;cursor:pointer}
  .bx-crh .nb{width:40px;height:40px;border-radius:10px;background:var(--bg,#f6f6f4);color:var(--muted,#8a8a93);display:flex;align-items:center;justify-content:center;flex:none}.bx-crh .nb .bx-i{width:19px;height:19px;stroke-width:1.6}
  .bx-cr.me .nb{background:var(--accent,#3362ab);color:#fff}
  .bx-crh .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
  .bx-crh b{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bx-crh small{font-size:12.5px;color:var(--muted,#8a8a93)}
  .bx-crh .st{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-2,#52525b);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bx-cra{display:flex;align-items:center;gap:4px}
  .bx-cra .bx-b{height:36px}
  .bx-crl{grid-column:1/-1;margin:2px 0 4px 52px;padding:8px 10px;border-radius:10px;background:var(--bg,#f6f6f4);font-size:12.5px;max-height:220px;overflow:auto}
  .bx-crl div{display:flex;justify-content:space-between;gap:10px;padding:3px 0}
  .bx-crl span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-2,#52525b)}
  .bx-crl b{font-variant-numeric:tabular-nums}
  .bx-hr .ro{color:var(--accent,#3362ab);font-weight:600}
  @media (pointer:coarse){.bx-cra .bx-b{height:42px}.bx-newc{height:50px}}
  /* v336: Linea libera con prodotti nuovi salvati */
  .bx-lv{display:flex;gap:4px;padding:4px;background:rgba(0,0,0,.045);border-radius:12px;margin:4px 0 16px;max-width:760px}
  .bx-lv button{flex:1;min-width:0;height:38px;border:0;border-radius:9px;background:transparent;font-size:13.5px;font-weight:500;color:var(--ink-2,#52525b);display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;transition:background .12s,color .12s}
  .bx-lv button.on{background:var(--surface,#fff);color:var(--ink,#18181b);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08),0 0 0 1px rgba(0,0,0,.04)}
  .bx-lv em{font-style:normal;font-size:11.5px;font-weight:600;color:var(--muted,#8a8a93);background:rgba(0,0,0,.06);border-radius:999px;padding:1px 7px;font-variant-numeric:tabular-nums}
  .bx-lv button.on em{background:var(--accent-soft,#eaf0fa);color:var(--accent,#3362ab)}
  .bx-lv .ls{display:none}
  .bx-pnt{display:flex;gap:10px;max-width:760px;margin-bottom:12px}
  .bx-pnt .bx-srch{flex:1;min-width:0}.bx-pnt .bx-srch input{padding-right:14px}
  .bx-pnt .bx-b{height:44px}
  .bx-pnl{max-width:760px;display:flex;flex-direction:column;gap:8px}
  .bx-pni{border:1px solid var(--line,#e7e7e3);background:var(--surface,#fff);border-radius:14px;overflow:hidden;transition:border-color .12s,box-shadow .12s}
  .bx-pni.on{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-pni.hit{animation:bxhit .7s ease-out 2}
  .bx-pnh{width:100%;display:flex;align-items:flex-start;gap:12px;padding:14px;border:0;background:transparent;text-align:left}
  .bx-pnh .ico{width:42px;height:42px;border-radius:11px;background:var(--bg,#f4f4f2);display:flex;align-items:center;justify-content:center;flex:none;color:var(--muted,#8a8a93)}
  .bx-pnh .ico .bx-i{width:20px;height:20px;stroke-width:1.5}
  .bx-pnh .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .bx-pnh b{font-size:14.5px;font-weight:600;line-height:1.3;word-break:break-word}
  .bx-pnh small{font-size:12.5px;color:var(--muted,#8a8a93)}
  .bx-cds{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
  .bx-cds i{font-style:normal;font-size:11.5px;font-variant-numeric:tabular-nums;background:var(--bg,#f4f4f2);color:var(--ink-2,#52525b);border-radius:6px;padding:3px 7px;display:inline-flex;align-items:center;gap:4px}
  .bx-cds i u{text-decoration:none;color:var(--muted,#8a8a93)}
  .bx-cds .bx-i{width:13px;height:13px}
  .bx-pnh .nt{font-size:12.5px;color:var(--ink-2,#52525b);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:4px;white-space:pre-line}
  .bx-pnb{font-style:normal;font-size:11.5px;font-weight:600;color:var(--accent,#3362ab);background:var(--accent-soft,#eaf0fa);border-radius:999px;padding:2px 9px;white-space:nowrap;align-self:flex-start;margin:2px 0 1px}
  .bx-pnb:empty{display:none}
  .bx-pnh .chv{align-self:center;color:var(--muted,#8a8a93);transition:transform .15s}
  .bx-pni.on .chv{transform:rotate(90deg)}
  @media (hover:hover){.bx-pni:not(.on):hover{border-color:#cfcfc9}}
  .bx-pna{padding:2px 14px 14px;border-top:1px solid var(--line,#e7e7e3)}
  .bx-pna .nt{margin:12px 0 0;font-size:13px;color:var(--ink-2,#52525b);line-height:1.45;white-space:pre-line}
  .bx-png{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;margin-top:12px}
  .bx-pnc{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--line,#e7e7e3);border-radius:11px;padding:5px 5px 5px 12px;transition:border-color .12s,background .12s}
  .bx-pnc>span{font-size:14px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bx-pnc.has{border-color:var(--accent,#3362ab);background:var(--accent-soft,#eaf0fa)}
  .bx-pnf{display:flex;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap}
  .bx-pnf .sp{flex:1}
  .bx-b.dan{color:var(--danger,#e22726)}
  .bx-f .o{color:var(--muted,#8a8a93);font-weight:400}
  .bx-f textarea{border:1px solid var(--line,#e7e7e3);border-radius:10px;padding:10px 12px;font:inherit;font-size:16px;line-height:1.45;min-height:76px;resize:vertical;background:var(--surface,#fff);color:var(--ink,#18181b);outline:none;width:100%}
  .bx-f textarea:focus{border-color:var(--accent,#3362ab);box-shadow:0 0 0 3px var(--accent-soft,#eaf0fa)}
  .bx-f input.bad{border-color:var(--danger,#e22726);box-shadow:0 0 0 3px var(--danger-soft,#fde8e8);animation:bxsh .3s}
  .bx-fin{position:relative}.bx-fin input{padding-right:52px;font-variant-numeric:tabular-nums}
  .bx-f small.h{font-size:12px;font-weight:400;color:var(--muted,#8a8a93)}
  .bx-unk{margin-top:12px;display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:6px 12px;border-radius:9px;border:1px dashed #cfcfc9;background:transparent;font-size:13px;color:var(--ink-2,#52525b);text-align:left}
  .bx-unk b{font-variant-numeric:tabular-nums;color:var(--ink,#18181b)}
  @media (hover:hover){.bx-unk:hover{border-color:var(--accent,#3362ab);color:var(--accent,#3362ab)}}
  .bx-fc .bx-sec{margin-top:20px}
  .bx-pne{text-align:center;padding:44px 20px;border:1px dashed #d6d6d0;border-radius:14px;max-width:760px;color:var(--muted,#8a8a93);font-size:14px;line-height:1.5}
  .bx-pne b{display:block;color:var(--ink,#18181b);font-size:15px;font-weight:600;margin-bottom:4px}
  .bx-pne .bx-b{margin-top:14px}
  .bx-pne>.bx-i{width:34px;height:34px;stroke-width:1.3;color:#c4c4be;margin-bottom:8px}
  @media (pointer:coarse){.bx-lv button{height:42px}.bx-pnt .bx-b{height:48px}}
  @media (max-width:760px){
    .bx-lv .lf{display:none}.bx-lv .ls{display:inline}.bx-lv{margin:2px 0 12px}
    .bx-pnt .lg{display:none}
    .bx-pnh{padding:12px}.bx-pna{padding:2px 12px 12px}
    .bx-png{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}
    .bx-pnf .pri{flex:1 1 100%;height:50px;font-size:15.5px;order:9}
    .bx-fc .bx-fa .pri{flex:1 1 100%;height:50px;order:9}
  }
`;

  /* foglio di stampa: documento a parte in un riquadro nascosto (il browser non deve impaginare tutto il gestionale) */
  const PCSS = `@page{size:A4 landscape;margin:0}
  td.e{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.92em;white-space:nowrap}td.e small{display:block;font-family:inherit}th.e{text-align:left}
  *{box-sizing:border-box}:host,html,body{display:block;margin:0;background:#fff;color:#000;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .h{display:grid;grid-template-columns:1fr auto;border:2.5pt solid #000;border-radius:3mm;overflow:hidden}
  .l{padding:5mm 6mm;display:flex;flex-direction:column;justify-content:space-between}
  .k{font-size:10pt;font-weight:700;letter-spacing:2pt;text-transform:uppercase}
  .sp{font-size:11pt;margin-top:2mm}
  .m{display:flex;gap:9mm;margin-top:5mm}
  .m div{font-size:8.5pt;text-transform:uppercase;letter-spacing:1pt;color:#333}
  .m b{display:block;font-size:17pt;letter-spacing:0;color:#000;text-transform:none;margin-top:1mm}
  .r{background:#000;color:#fff;min-width:62mm;padding:4mm 7mm;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .r small{font-size:10pt;font-weight:700;letter-spacing:2.5pt}
  .r b{font-size:84pt;font-weight:800;line-height:.95;letter-spacing:-2pt}
  .r.tt{width:108mm;max-width:108mm;min-width:0}.r.tt b{font-size:30pt;line-height:1.05;letter-spacing:-.5pt;text-align:center;overflow-wrap:anywhere;margin-top:1.5mm}.r.tt b.l2{font-size:24pt}.r.tt b.l3{font-size:17pt}
  .d2 .r.tt b{font-size:24pt}.d2 .r.tt b.l2{font-size:19pt}.d2 .r.tt b.l3{font-size:14pt}.d3 .r.tt{width:90mm}.d3 .r.tt b{font-size:19pt}.d3 .r.tt b.l2{font-size:15pt}.d3 .r.tt b.l3{font-size:12pt}
  table{width:100%;border-collapse:collapse;margin-top:7mm}
  th{font-size:8.5pt;font-weight:700;letter-spacing:1.2pt;text-transform:uppercase;text-align:left;padding:0 3mm 2.5mm;border-bottom:1.6pt solid #000}
  td{font-size:13pt;padding:2.6mm 3mm;border-bottom:.6pt solid #bbb;vertical-align:middle}
  tr.g td{border-top:1.2pt solid #000}
  tbody tr.g:first-child td{border-top:0}
  td.p{font-weight:700;width:46%}
  td.p small{display:block;font-size:8.5pt;font-weight:400;color:#444;margin-top:.6mm}
  td.c{width:24%}
  td.s,th.s{width:12%;text-align:center}td.s{font-weight:700}
  td.q,th.q{text-align:right;width:18%}td.q{font-size:17pt;font-weight:800}
  tr{page-break-inside:avoid}
  tfoot td{border-bottom:0;border-top:1.6pt solid #000;font-weight:800;font-size:13pt;padding-top:3mm}
  .f{margin-top:6mm;font-size:8.5pt;color:#555;display:flex;justify-content:space-between}
  .bd{width:297mm;padding:10mm 12mm}
  /* più righe → foglio più compatto, sempre su UNA pagina */
  .d1 td{font-size:11.5pt;padding:1.8mm 3mm}.d1 td.q{font-size:14pt}.d1 table{margin-top:5mm}
  .d2 td{font-size:10pt;padding:1.1mm 2.5mm}.d2 td.q{font-size:12pt}.d2 td.p small{display:inline;margin-left:2mm;font-size:7.5pt}.d2 table{margin-top:4mm}.d2 .r b{font-size:64pt}.d2 .l{padding:4mm 5mm}.d2 .m{margin-top:3mm}.d2 .m b{font-size:14pt}.d2 .f{margin-top:3mm}
  .d3 td{font-size:8.5pt;padding:.7mm 2mm;border-bottom-width:.4pt}.d3 td.q{font-size:10pt}.d3 td.p small{display:inline;margin-left:1.5mm;font-size:6.5pt}.d3 th{font-size:7pt;padding-bottom:1.5mm}.d3 table{margin-top:3mm}.d3 .r{min-width:48mm;padding:2mm 5mm}.d3 .r b{font-size:48pt}.d3 .l{padding:3mm 4mm}.d3 .m{margin-top:2mm}.d3 .m b{font-size:12pt}.d3 .f{margin-top:2mm;font-size:7pt}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:4mm;align-items:start}.two table{margin-top:3mm}
  .two td.p{width:44%}.two td.c{width:28%}.two td.s{width:12%}.two td.q{width:16%}
  .nt{margin-top:3mm;padding:2.2mm 4mm;border-left:2.2mm solid;border-radius:1.5mm;font-size:12pt;font-weight:700;white-space:pre-wrap;word-break:break-word}
  .d2 .nt,.d3 .nt{margin-top:2mm;padding:1.4mm 3mm;font-size:9.5pt}
  .two td{word-break:break-word}.two td.p small{display:none}
  table.cmp td.z{font-size:.92em}table.cmp td.z span{display:inline-block;white-space:nowrap;margin-right:2.2mm}table.cmp td.z b{font-weight:800}
  table.cmp td.p{width:38%}table.cmp td.c{width:18%}table.cmp td.q{width:12%}
  .two table.cmp td.p{width:36%}.two table.cmp td.c{width:20%}.two table.cmp td.q{width:12%}`;

  /* ---------------- disegno ---------------- */
  // barra dei fornitori: i fissati, quello aperto (con la puntina per fissarlo), Linea libera, «Tutti i fornitori»
  function barHtml() {
    const P = pins();
    return `<div class="bx-supbar"><div class="bx-sups" role="tablist">${barSups().map(s => `<button type="button" role="tab" aria-selected="${s.k === sup}" class="bx-sup${s.k === sup ? ' on' : ''}${s.file && !P.includes(s.k) ? ' tmp' : ''}" data-bxsup="${s.k}">${s.logo ? `<img src="${s.logo}" alt="">` : ic('pen')}${esc(s.n)}</button>${s.file && !P.includes(s.k) ? `<button type="button" class="bx-pinb" data-bxpin="${s.k}" title="Fissa ${esc(s.n)} nella barra" aria-label="Fissa ${esc(s.n)} nella barra">${ic('pin')}<span>Fissa</span></button>` : ''}`).join('')}</div>${SUP.length > 3 ? `<button type="button" class="bx-sup bx-supall" data-bx="sups" aria-label="Tutti i fornitori">${ic('grid')}<span>Tutti i fornitori</span><em>${SUP.filter(s => s.file).length}</em></button>` : ''}</div>`;
  }
  // ridisegna la barra senza perdere lo scorrimento; il fornitore aperto resta in vista
  function reBar() { const b = root && root.querySelector('.bx-supbar'); if (!b) return; const x = (b.querySelector('.bx-sups') || {}).scrollLeft || 0; b.outerHTML = barHtml(); const n = root.querySelector('.bx-sups'); if (n) n.scrollLeft = x; }
  function barToSel() { const n = root && root.querySelector('.bx-sups'), on = n && n.querySelector('.bx-sup.on'); if (on) { const l = on.offsetLeft - n.offsetLeft, r = l + on.offsetWidth; if (l < n.scrollLeft || r > n.scrollLeft + n.clientWidth) n.scrollLeft = Math.max(0, l - 16); } }
  function render() {
    if (!root) return;
    root.className = 'bx' + (mob ? ' mob' : '');
    root.innerHTML = `
      <header class="bx-top">
        <button type="button" class="bx-b" data-bx="close" aria-label="Torna ai Preventivi">${ic('back')}<span class="hm">Preventivi</span></button>
        <div class="bx-tt"><small>Preventivi</small><b>Inventario</b></div>
        <button type="button" class="bx-b gh hm" data-bx="carts">${ic('cart')}Carrelli<span id="bx-hn">${cartCountTxt()}</span></button>
      </header>
      <div class="bx-main">
        <section class="bx-l">
          <div class="bx-tools">
            ${barHtml()}
            ${sup === 'libera' ? '' : `<div class="bx-srow"><div class="bx-srch">${ic('search')}<input id="bx-q" type="search" enterkeyhint="search" placeholder="Cerca in tutti i fornitori o spara il codice" value="${esc(q)}" autocomplete="off"><button type="button" class="bx-scan" data-bx="scan" aria-label="Leggi il codice a barre con la fotocamera" title="Leggi il codice a barre">${ic('bar')}</button></div><button type="button" class="bx-bmb${bm() ? ' on' : ''}" data-bx="bm" aria-pressed="${bm()}" title="Modalità solo codici a barre: metti i codici ai prodotti che non li hanno">${ic('bar')}<span>Solo codici</span></button><button type="button" class="bx-gunb${gun().m === 'cart' ? ' cart' : ''}" data-bx="gun" title="Impostazioni della pistola" aria-label="Impostazioni della pistola">${ic('gear')}<span>${gunLab()}</span></button></div>${bm() ? `<div class="bx-bmi">${ic('bar')}<span><b>Modalità codici a barre</b> · cerca il prodotto (anche con il codice fornitore), aprilo e tocca «Codice a barre». Non si contano pezzi: i codici vanno nel gestionale e ${esc(nelC())}.</span><button type="button" class="bx-b gh" data-bx="bm">Esci</button></div>` : ''}<div id="bx-nav"></div>`}
          </div>
          <div class="bx-scroll" id="bx-scroll">${sup === 'libera' ? freeHtml() : '<div class="bx-empty">Carico il catalogo…</div>'}</div>
        </section>
        <aside class="bx-r" id="bx-r">${sideHtml()}</aside>
      </div>
      <div class="bx-mbar" id="bx-mbar">${mbarHtml()}</div>`;
    if (sup !== 'libera') list();
  }
  const mbarHtml = () => S.cid ? `<div class="t"><b>Carrello ${S.n}${S.nm ? ' · ' + esc(S.nm) : ''}</b><span id="bx-mbt">${(() => { const g = curG && groups(S.items).find(x => x.k === curG); return g ? `${tot(S.items)} pz · ultimo: ${esc(g.n)}` : `${tot(S.items)} pezzi · ${groups(S.items).length} articoli`; })()}</span></div><button type="button" class="bx-b gh bx-ib" data-bx="carts" aria-label="Carrelli">${ic('cart')}</button><button type="button" class="bx-b pri" data-bx="mob">${ic('box')}Apri carrello</button>`
    : `<div class="t"><b>Nessun carrello</b><span id="bx-mbt">${cartsAll().length ? `${cartsAll().length} aperti su altri dispositivi` : 'Si crea da solo al primo articolo'}</span></div><button type="button" class="bx-b pri" data-bx="carts">${ic('cart')}Carrelli</button>`;
  const cartCountTxt = () => { const k = cartsAll().length; return k ? ` · ${k} ${k === 1 ? 'aperto' : 'aperti'}` : ''; };
  const sideCarts = () => view === 'carts' || !S.cid;
  function reCartCount() { if (!root) return; const hn = root.querySelector('#bx-hn'); if (hn) hn.textContent = cartCountTxt(); const m = root.querySelector('#bx-mbar'); if (m) m.innerHTML = mbarHtml(); const ce = root.querySelector('#bx-cc'); if (ce) ce.textContent = cartsAll().length; }

  /* ---------- v315: note della scatola (testo libero colorato, di base NON stampato) ---------- */
  const NC = { giallo: '#eab308', arancione: '#f97316', rosso: '#e22726', verde: '#16a34a', blu: '#2563eb', viola: '#7c3aed', grigio: '#6b7280' };
  const ncHex = k => NC[k] || NC.giallo;
  const ncRgb = k => { const h = ncHex(k).slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const ncTint = (k, a) => { const c = ncRgb(k); return c.map(v => Math.round(255 - (255 - v) * a)); };
  const pNotes = box => (box.notes || []).filter(x => x && x.p && String(x.t || '').trim());
  let noteEd = null, noteDr = null; // noteEd: null | 'new' | indice; noteDr: { t, c, p }
  function notesHtml() {
    const L = S.notes || [];
    const rows = L.map((x, i) => noteEd === i ? noteForm() : `<div class="bx-note" style="--nc:${ncHex(x.c)}"><span class="tx">${esc(x.t)}</span>${x.p ? `<em title="Esce anche sul foglio stampato">${ic('print')}</em>` : ''}<button type="button" class="bx-del" data-bxne="${i}" aria-label="Modifica la nota" title="Modifica">${ic('pen')}</button></div>`).join('');
    return `<div class="bx-nts">${rows}${noteEd === 'new' ? noteForm() : (noteEd === null ? `<button type="button" class="bx-nadd" data-bx="noteadd">${ic('plus')}Aggiungi una nota</button>` : '')}</div>`;
  }
  function noteForm() {
    const d0 = noteDr || { t: '', c: 'giallo', p: false };
    return `<div class="bx-nf" style="--nc:${ncHex(d0.c)}">
      <div class="bx-ncs" role="radiogroup" aria-label="Colore della nota">${Object.keys(NC).map(k => `<button type="button" role="radio" aria-checked="${k === d0.c}" class="bx-nc${k === d0.c ? ' on' : ''}" data-bxnc="${k}" style="--c:${NC[k]}" aria-label="${k}" title="${cap(k)}"></button>`).join('')}</div>
      <textarea id="bx-nt" rows="2" maxlength="300" placeholder="Scrivi la nota (es. capi da controllare, manca una taglia…)">${esc(d0.t)}</textarea>
      <label class="bx-np"><input type="checkbox" id="bx-npc"${d0.p ? ' checked' : ''}> Anche sul foglio stampato</label>
      <div class="bx-na">${typeof noteEd === 'number' ? `<button type="button" class="bx-b gh" data-bx="notedel" style="color:var(--danger,#e22726)">${ic('trash')}Elimina</button>` : ''}<span style="flex:1"></span><button type="button" class="bx-b" data-bx="notecancel">Annulla</button><button type="button" class="bx-b pri" data-bx="notesave">Salva nota</button></div>
    </div>`;
  }
  function reNotes(focus) { const el = root && root.querySelector('#bx-notes'); if (!el) return; el.innerHTML = notesHtml(); if (focus) { const t = el.querySelector('#bx-nt'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } } }
  function noteRead() { const t = root.querySelector('#bx-nt'), p = root.querySelector('#bx-npc'); if (noteDr) { if (t) noteDr.t = t.value; if (p) noteDr.p = p.checked; } }
  const sideHtml = () => (sideCarts() ? cartsHtml() : boxHtml());
  function boxHtml() {
    const G = groups(S.items), n = tot(S.items), has = S.items.length || (S.notes || []).length;
    return `<div class="bx-rh">
        <div class="bx-ch"><span class="bx-lab"><i class="bx-dot me"></i>Carrello su ${esc(devName())}</span><button type="button" class="bx-b gh bx-cb" data-bx="carts">${ic('cart')}Carrelli<em id="bx-cc">${cartsAll().length}</em></button>${mob ? `<button type="button" class="bx-b gh bx-ib" data-bx="mob" aria-label="Chiudi">${ic('x')}</button>` : ''}</div>
        <div class="bx-nr"><span class="n">N. ${S.n}</span>
          ${S.ed ? '' : `<div class="bx-step" title="Numero del carrello"><button type="button" data-bx="nm" aria-label="Numero precedente">${MINUS}</button><input type="number" inputmode="numeric" min="1" value="${S.n}" id="bx-num" aria-label="Numero del carrello"><button type="button" data-bx="np" aria-label="Numero successivo">${PLUS}</button></div>`}</div>
        <div class="bx-tin"><input type="text" id="bx-nmi" maxlength="60" value="${esc(S.nm || '')}" placeholder="Nome del carrello (facoltativo), es. Scaffale A" aria-label="Nome del carrello" enterkeyhint="done" autocomplete="off"></div>
        <div class="bx-kp"><span><b id="bx-tp">${n}</b> pezzi</span><span><b>${G.length}</b> ${G.length === 1 ? 'articolo' : 'articoli'}</span><span><b>${S.items.length}</b> righe</span></div>
        ${S.ed ? `<div class="bx-ed"><span>Stai modificando il <b>carrello ${esc(isTid(S.ed) ? 'con titolo' : S.ed)}</b> già chiuso: «Stampa e chiudi» salva le modifiche.</span><button type="button" class="bx-b" data-bx="edcancel">Annulla</button></div>` : ''}
      </div>
      <div class="bx-rows"><div id="bx-notes">${notesHtml()}</div>${S.items.length ? G.map(g => `<div class="bx-g" data-g="${esc(g.k)}">
          <div class="bx-gh">${pic(g.img, '')}<div class="t"><b>${esc(g.n)}</b><small>${esc([g.c || (g.np ? '' : 'Senza colore'), gSub(g)].filter(Boolean).join(' · '))}</small></div>${tot(g.rows) || !g.rows.some(r => r.e) ? `<span class="q"><span data-gq>${tot(g.rows)}</span> pz</span>` : `<span class="q bc">${g.rows.filter(r => r.e).length} ${g.rows.filter(r => r.e).length === 1 ? 'codice' : 'codici'}</span>`}
            <button type="button" class="bx-del" data-bxgdel="${esc(g.k)}" aria-label="Togli l'articolo" title="Togli l'articolo">${ic('trash')}</button></div>
          <div class="bx-sz">${g.rows.map(r => !r.q ? `<div class="bx-szc bc"><span>${esc(szLab(r.s) === '—' ? 'Pz' : r.s || 'TU')}</span><code>${esc(r.e || '—')}</code>${r.kf ? `<small>${esc(r.kf)}</small>` : ''}<button type="button" class="bx-del" data-bxrdel="${esc(rowKey(r))}" aria-label="Togli la riga" title="Togli dal carrello">${ic('x')}</button></div>` : `<div class="bx-szc${r.e ? ' he' : ''}"${r.e ? ` title="Codice a barre ${esc(r.e)}"` : ''}><span>${esc(r.s || 'TU')}</span><div class="bx-step"><button type="button" data-bxrq="${esc(rowKey(r))}" data-d="-1"${r.q <= 1 ? ' class="rm" aria-label="Togli la taglia"' : ' aria-label="Meno"'}>${r.q <= 1 ? BIN : MINUS}</button><input type="number" inputmode="numeric" min="0" value="${r.q}" data-bxri="${esc(rowKey(r))}" aria-label="Pezzi taglia ${esc(r.s)}"><button type="button" data-bxrq="${esc(rowKey(r))}" data-d="1" aria-label="Più">${PLUS}</button></div></div>`).join('')}</div>
        </div>`).join('') : `<div class="bx-rempty">${ic('box')}<br>Il carrello ${esc(cName())} è vuoto.<br>Scegli un articolo o spara un codice a barre.</div>`}</div>
      <div class="bx-rf">
        <button type="button" class="bx-b" data-bx="clear"${has ? '' : ' disabled'}>${ic('trash')}Svuota</button>
        <button type="button" class="bx-b" data-bx="print"${S.items.length ? '' : ' disabled'}>${ic('print')}Stampa foglio</button>
        <button type="button" class="bx-b bx-ib" data-bx="xls"${S.items.length ? '' : ' disabled'} title="Scarica in Excel" aria-label="Scarica il carrello in Excel">${ic('xls')}</button>
        <button type="button" class="bx-b pri" data-bx="printclose"${S.items.length ? '' : ' disabled'}>${ic('print')}Stampa e chiudi il carrello ${S.n}</button>
      </div>`;
  }
  /* v337: elenco dei carrelli — Aperti (tutti i dispositivi, in tempo reale) e Chiusi (si riaprono per modificarli) */
  let cOpen = '';
  function cartsHtml() {
    syncHist();
    const L = cartsAll(), H = S.hist.map((h, i) => ({ ...h, _i: i })).sort((a, b) => (isTid(a.n) - isTid(b.n)) || (isTid(a.n) ? (b.t || 0) - (a.t || 0) : b.n - a.n));
    const tabs = `<div class="bx-md" role="tablist" aria-label="Carrelli"><button type="button" role="tab" aria-selected="${ctab === 'open'}" class="${ctab === 'open' ? 'on' : ''}" data-bxct="open">Aperti <em>${L.length}</em></button><button type="button" role="tab" aria-selected="${ctab === 'closed'}" class="${ctab === 'closed' ? 'on' : ''}" data-bxct="closed">Chiusi <em>${H.length}</em></button></div>`;
    const head = `<div class="bx-rh"><div class="bx-ch"><span class="bx-lab">Carrelli</span>${S.cid ? `<button type="button" class="bx-b gh" data-bx="cartback">${ic('back')}Carrello ${S.n}</button>` : ''}${mob ? `<button type="button" class="bx-b gh bx-ib" data-bx="mob" aria-label="Chiudi">${ic('x')}</button>` : ''}</div>${tabs}
      ${ctab === 'open' ? `<button type="button" class="bx-b pri bx-newc" data-bx="newcart">${ic('plus')}Nuovo carrello</button>
      <label class="bx-devn">${ic('pen')}<span>Questo dispositivo</span><input id="bx-devn" maxlength="30" value="${esc(devName())}" aria-label="Nome di questo dispositivo" enterkeyhint="done" autocomplete="off"></label>`
      : `<div class="bx-kp"><span><b>${H.length}</b> chiusi</span><span>${DB() ? 'nel gestionale' : 'su questo dispositivo'}</span><span><b>${H.reduce((a, h) => a + tot(h.items), 0)}</b> pezzi in tutto</span></div>`}</div>`;
    if (ctab === 'open') {
      return head + `<div class="bx-rows">${L.length ? L.map(c => {
        const me = c.id === S.cid, act = c.dev && !me && Date.now() - (+c.at || 0) < 15 * 60e3, k = tot(c.items || []), G = groups(c.items || []);
        const st = me ? 'Su questo dispositivo' : c.dev ? `${act ? 'In uso' : 'Lasciato'} su ${esc(c.dn || 'un altro dispositivo')}${c.by && c.by !== C.who ? ' · ' + esc(c.by) : ''} · ${ago(c.at)}` : `Libero · ${ago(c.at)}`;
        return `<div class="bx-cr${me ? ' me' : ''}${cOpen === c.id ? ' op' : ''}">
          <button type="button" class="bx-crh" data-bxcv="${esc(c.id)}" aria-expanded="${cOpen === c.id}"><span class="nb">${ic('cart')}</span><span class="t"><b>Carrello ${esc(c.n)}${c.nm ? ' · ' + esc(c.nm) : ''}</b><small>${k} ${k === 1 ? 'pezzo' : 'pezzi'} · ${G.length} ${G.length === 1 ? 'articolo' : 'articoli'}${c.ed ? ' · riaperto' : ''}</small><span class="st"><i class="bx-dot${me ? ' me' : act ? ' on' : ''}"></i>${st}</span></span></button>
          <div class="bx-cra">${me ? `<button type="button" class="bx-b" data-bx="cartback">Apri</button>` : `<button type="button" class="bx-b${act ? '' : ' pri'}" data-bxtake="${esc(c.id)}">Prendi</button>`}<button type="button" class="bx-del" data-bxcd="${esc(c.id)}" title="Elimina" aria-label="Elimina il carrello ${esc(c.n)}">${ic('trash')}</button></div>
          ${cOpen === c.id ? `<div class="bx-crl">${G.length ? G.slice(0, 40).map(g => `<div><span>${esc(g.n)}${g.c ? ' · ' + esc(g.c) : ''}</span><b>${tot(g.rows)}</b></div>`).join('') + (G.length > 40 ? `<div><span>… altri ${G.length - 40} articoli</span></div>` : '') : '<div><span>Vuoto</span></div>'}</div>` : ''}
        </div>`;
      }).join('') : `<div class="bx-rempty">${ic('cart')}<br>Nessun carrello aperto.<br>Creane uno o inizia a mettere articoli: si crea da solo.</div>`}</div>`;
    }
    return head + `<div class="bx-rows">${H.length ? H.map(h => `<div class="bx-hr"><span class="nb ti">${ic('box')}</span><div class="t"><b>${esc(bLabel(h))}</b><small>${fmtD(h.t)} · ${groups(h.items).length} articoli · ${tot(h.items)} pezzi${h.by ? ' · ' + esc(h.by) : ''}${cartsAll().some(c => String(c.ed) === String(h.n)) ? ' · <b class="ro">riaperto</b>' : ''}</small></div>
          <button type="button" class="bx-b bx-ib" data-bxhx="${h._i}" title="Scarica in Excel" aria-label="Scarica in Excel il carrello ${esc(bName(h))}">${ic('xls')}</button><button type="button" class="bx-b bx-ib" data-bxhp="${h._i}" title="Ristampa" aria-label="Ristampa il carrello ${esc(bName(h))}">${ic('print')}</button><button type="button" class="bx-b bx-ib" data-bxho="${h._i}" title="Riapri per modificare o aggiungere" aria-label="Riapri il carrello ${esc(bName(h))}">${ic('pen')}</button><button type="button" class="bx-del" data-bxhd="${h._i}" title="Elimina" aria-label="Elimina il carrello ${esc(bName(h))}">${ic('trash')}</button>${(h.notes || []).length ? `<div class="bx-hns">${h.notes.map(x => `<span class="bx-hn" style="--nc:${ncHex(x.c)}">${esc(x.t)}</span>`).join('')}</div>` : ''}</div>`).join('') + `<div class="bx-hx"><button type="button" class="bx-b gh" data-bx="hdelall" style="color:var(--danger,#e22726)">${ic('trash')}Elimina tutti i carrelli chiusi</button></div>` : `<div class="bx-rempty">${ic('hist')}<br>Nessun carrello chiuso.<br>«Stampa e chiudi» li salva qui.</div>`}</div>`;
  }

  /* ---- catalogo: categorie → articoli (come nei Preventivi) ---- */
  async function list(keepScroll) {
    const el = root && root.querySelector('#bx-scroll'); if (!el) return;
    if (!grp && norm(q).split(/\s+/).filter(Boolean).length) return globalList(keepScroll); // v339: la ricerca è sempre su tutti i fornitori
    const k = sup; let cat;
    if (!cats[k]) el.innerHTML = '<div class="bx-empty">Carico il catalogo…</div>';
    try { cat = await loadCat(k); } catch (e) { el.innerHTML = '<div class="bx-empty">Catalogo non disponibile: controlla la connessione e riprova.</div>'; return; }
    if (!root || k !== sup || !root.contains(el)) return;
    const nav = root.querySelector('#bx-nav'), words = norm(q).split(/\s+/).filter(Boolean);
    const top = keepScroll ? el.scrollTop : 0;
    if (!grp && !words.length) {
      // pagina delle categorie
      const G = groupsFor(cat).map(g =>({ ...g, items: cat._bxi.filter(it => it._bg === g.k) })).filter(g => g.items.length);
      const other = cat._bxi.filter(it => it._bg === 'altro'); if (other.length) G.push({ k: 'altro', t: 'Altro', s: 'altri articoli', items: other });
      if (nav) nav.innerHTML = '';
      el.innerHTML = `<div class="bx-meta">${cat._bxi.length} articoli ${esc(supN(k))} · ${G.length} categorie</div><div class="bx-grid">${G.map((g, i) => {
        const rep = g.items.slice().sort((a, b) => b.c.length - a.c.length)[0], n = g.items.reduce((a, it) => a + inBox(it.id), 0);
        return `<button type="button" class="bx-gc" data-bxgrp="${g.k}" style="position:relative">${n ? `<span class="bx-badge">${n} pz</span>` : ''}${pic(imgOf(cat, coverOf(rep)), '', i < 6)}<span class="tx"><span><b>${esc(g.t)}</b><small>${g.items.length} ${g.items.length === 1 ? 'articolo' : 'articoli'}</small></span>${ic('chev')}</span></button>`;
      }).join('')}</div>`;
      el.scrollTop = top; return;
    }
    // articoli di una categoria (o risultati della ricerca)
    const inG = grp ? cat._bxi.filter(it => it._bg === grp) : cat._bxi;
    const cls = grp ? [...new Set(inG.map(it => it.cl).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it')) : [];
    if (cl && !cls.includes(cl)) cl = '';
    const XS = {}; xAll().forEach(r => { if (r.k === sup) XS[r.id] = (XS[r.id] || '') + ' ' + norm(r.kf) + ' ' + r.e; }); // v329: anche i codici aggiunti a mano
    const res = inG.filter(it => (!cl || it.cl === cl) && words.every(w => it._bk.includes(w) || (XS[it.id] || '').includes(w)));
    const gt = grp ? ((groupsFor(cat).find(g => g.k === grp) || { t: 'Altro' }).t) : 'Risultati della ricerca';
    if (nav) nav.innerHTML = `<div class="bx-crumb"><button type="button" class="bx-b" data-bx="groups">${ic('back')}Categorie</button><b>${esc(gt)}</b><small>${res.length} ${res.length === 1 ? 'articolo' : 'articoli'}</small></div>${cls.length > 1 ? `<div class="bx-cls" style="margin-top:10px"><button type="button" class="bx-cl${cl ? '' : ' on'}" data-bxcl="">Tutti</button>${cls.map(c => `<button type="button" class="bx-cl${cl === c ? ' on' : ''}" data-bxcl="${esc(c)}">${esc(cap(c))}</button>`).join('')}</div>` : ''}`;
    el.innerHTML = res.length ? `<div class="bx-grid">${res.slice(0, lim).map((it, i) => cardHtml(cat, it, i < 6)).join('')}</div>${res.length > lim ? `<div class="bx-more"><button type="button" class="bx-b" data-bx="more">Mostra altri ${Math.min(30, res.length - lim)} (${res.length - lim} rimasti)</button></div>` : ''}` : '<div class="bx-empty">Nessun articolo trovato.<br>Prova con un altro nome o codice.</div>';
    el.scrollTop = top;
  }
  function cardHtml(cat, it, pri, k) {
    const n = inBox(it.id, k), ns = (it.sz || []).length || 1, cv = coverOf(it);
    return `<button type="button" class="bx-card" data-bxopen="${esc(it.id)}"${k ? ` data-bxk="${esc(k)}"` : ''}>${n ? `<span class="bx-badge">${n} pz</span>` : ''}
      ${pic(imgOf(cat, cv), '', pri)}
      <span class="tx">${k ? `<em class="bx-sn">${esc(supN(k))}</em>` : ''}<b>${esc(it.n)}</b><small>${esc(it.id)} · ${esc(cap(it.sc || it.cl))}</small>${cat.tool ? `<span class="bx-cnt">${it.c.length === 1 ? 'cod. ' + esc(it.c[0][0]) : it.c.length + ' versioni'}</span>` : `<span class="bx-swr">${it.c.slice(0, 10).map(c => `<i style="background:${hexOf(c[1])}"></i>`).join('')}</span><span class="bx-cnt">${it.c.length} ${it.c.length === 1 ? 'colore' : 'colori'} · ${ns} ${ns === 1 ? 'taglia' : 'taglie'}</span>`}</span></button>`;
  }
  /* ---------- v339: ricerca in TUTTI i fornitori ----------
     idx-cataloghi.json (tools/build_idx.py) = per ogni fornitore [id, nome, codici, classe], senza prezzi: si scarica alla prima
     ricerca. I risultati mostrano subito nome e fornitore; foto e schede arrivano caricando i cataloghi dei fornitori in vista. */
  let IDX = null, IDXP = null, gf = '', gT = 0;
  const IDXN = {}, GLOAD = {};
  function loadIdx() {
    if (IDX) return Promise.resolve(IDX);
    if (!IDXP) IDXP = fetch('idx-cataloghi.json?v=339').then(r => { if (!r.ok) throw new Error('indice'); return r.json(); }).then(j => { IDX = (j && j.s) || {}; return IDX; }).catch(e => { IDXP = null; throw e; });
    return IDXP;
  }
  const idxKeys = k => IDXN[k] || (IDXN[k] = (IDX[k] || []).map(r => norm(`${r[1]} ${r[0]} ${r[3]} ${r[2]}`)));
  // ordine: codice esatto, nome che inizia con la parola cercata, tutte le parole nel nome, il resto
  const gRank = (w, n, id, kk) => { const nn = norm(n).replace(/^[^a-z]+/, ''); return w.some(x => norm(id) === x || (' ' + kk + ' ').includes(' ' + x + ' ')) && /\d/.test(w.join('')) ? 0 : nn.startsWith(w[0]) ? 1 : w.every(x => nn.includes(x)) ? 2 : 3; };
  const gName = n => norm(n).replace(/^[^a-z]+/, '');
  async function globalList(keepScroll) {
    const el = root && root.querySelector('#bx-scroll'), nav = root && root.querySelector('#bx-nav'); if (!el) return;
    const myQ = q, words = norm(q).split(/\s+/).filter(Boolean), top = keepScroll ? el.scrollTop : 0;
    if (!IDX) { if (nav) nav.innerHTML = ''; el.innerHTML = '<div class="bx-empty">Cerco in tutti i fornitori…</div>'; try { await loadIdx(); } catch (e) { IDX = {}; } }
    if (!root || q !== myQ || grp) return;
    const XS = {}; xAll().forEach(r => { const kk = r.k + '|' + r.id; XS[kk] = (XS[kk] || '') + ' ' + norm(r.kf) + ' ' + r.e; });
    const all = [], cnt = {}, miss = [];
    SUP.filter(x => x.file).forEach(x => {
      const k = x.k, L = IDX[k], cat = cats[k];
      if (L && L.length) { const K = idxKeys(k); for (let i = 0; i < L.length; i++) { const kk = K[i]; if (words.every(w => kk.includes(w) || (XS[k + '|' + L[i][0]] || '').includes(w))) { all.push({ k, id: L[i][0], n: L[i][1], r: L[i], sc: gRank(words, L[i][1], L[i][0], kk) }); cnt[k] = (cnt[k] || 0) + 1; } } }
      else if (cat) { cat._bxi.forEach(it => { if (words.every(w => it._bk.includes(w) || (XS[k + '|' + it.id] || '').includes(w))) { all.push({ k, id: it.id, n: it.n, sc: gRank(words, it.n, it.id, it._bk) }); cnt[k] = (cnt[k] || 0) + 1; } }); }
      else miss.push(k);
    });
    // fornitori non ancora nell'indice (catalogo nuovo): si caricano e si rifà la ricerca
    miss.filter(k => !GLOAD[k]).slice(0, 4).forEach(k => { GLOAD[k] = 1; loadCat(k).then(() => { if (root && q === myQ) globalList(true); }).catch(() => {}); });
    all.sort((a, b) => a.sc - b.sc || (a.k !== sup) - (b.k !== sup) || gName(a.n).localeCompare(gName(b.n), 'it', { numeric: true }));
    if (gf && !cnt[gf]) gf = '';
    const res = gf ? all.filter(x => x.k === gf) : all, ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    if (nav) nav.innerHTML = `<div class="bx-crumb"><b>Tutti i fornitori</b><small>${all.length} ${all.length === 1 ? 'risultato' : 'risultati'}${ks.length > 1 ? ` in ${ks.length} fornitori` : ''}</small></div>${ks.length > 1 ? `<div class="bx-cls bx-gfs" style="margin-top:10px"><button type="button" class="bx-cl${gf ? '' : ' on'}" data-bxgf="">Tutti <em>${all.length}</em></button>${ks.map(k => `<button type="button" class="bx-cl${gf === k ? ' on' : ''}" data-bxgf="${esc(k)}">${esc(supN(k))} <em>${cnt[k]}</em></button>`).join('')}</div>` : ''}`;
    const shown = res.slice(0, lim);
    el.innerHTML = shown.length ? `<div class="bx-grid">${shown.map((x, i) => {
      const cat = cats[x.k], it = cat && cat._bxi.find(y => y.id === x.id);
      if (it) return cardHtml(cat, it, i < 6, x.k);
      const n = inBox(x.id, x.k), r = x.r || [x.id, x.n, '', ''];
      return `<button type="button" class="bx-card" data-bxopen="${esc(x.id)}" data-bxk="${esc(x.k)}">${n ? `<span class="bx-badge">${n} pz</span>` : ''}<span class="bx-pic"><span class="bx-ld"></span></span><span class="tx"><em class="bx-sn">${esc(supN(x.k))}</em><b>${esc(r[1])}</b><small>${esc(r[0])}${r[3] ? ' · ' + esc(cap(r[3])) : ''}</small></span></button>`;
    }).join('')}</div>${res.length > lim ? `<div class="bx-more"><button type="button" class="bx-b" data-bx="more">Mostra altri ${Math.min(30, res.length - lim)} (${res.length - lim} rimasti)</button></div>` : ''}`
      : `<div class="bx-empty">Nessun articolo trovato in nessun fornitore.<br>Prova con un altro nome o codice${sup !== 'libera' ? ', oppure crealo in Linea libera' : ''}.</div>`;
    el.scrollTop = top;
    // foto e schede: si caricano i cataloghi dei fornitori dei risultati in vista (al massimo 6 alla volta)
    const need = [...new Set(shown.map(x => x.k))].filter(k => !cats[k]).slice(0, 6);
    need.forEach(k => loadCat(k).then(() => { if (!root || q !== myQ) return; clearTimeout(gT); gT = setTimeout(() => { if (root && q === myQ && !grp) globalList(true); }, 200); }).catch(() => {}));
  }
  // apre un articolo trovato nella ricerca generale: passa al suo fornitore senza perdere la ricerca
  function openFrom(k, id) {
    if (k === sup) { openDet(id); return; }
    sup = k; useSup(k); reBar(); barToSel();
    if (cats[k]) { openDet(id); return; }
    toast(`Carico ${supN(k)}…`);
    loadCat(k).then(() => { if (root && sup === k) openDet(id); }).catch(() => toast(`Catalogo ${supN(k)} non disponibile: controlla la connessione`));
  }
  function refreshBadges() {
    if (!root) return;
    root.querySelectorAll('.bx-card[data-bxopen]').forEach(b => { const n = inBox(b.dataset.bxopen, b.dataset.bxk); let bd = b.querySelector('.bx-badge'); if (n) { if (!bd) { bd = document.createElement('span'); bd.className = 'bx-badge'; b.prepend(bd); } bd.textContent = n + ' pz'; } else if (bd) bd.remove(); });
  }

  // mette nella scatola i pezzi scritti nella scheda aperta; restituisce quanti
  function addPending(quiet) {
    const it = det; if (!it) return 0;
    const c = curCol(), cat = cats[sup];
    const ents = Object.entries(qty).filter(([, v]) => v > 0); if (!ents.length) return 0;
    ents.forEach(([s0, v]) => addRow({ f: sup, id: it.id, n: it.n, c: colNm(cat, c), cc: c[0], img: imgOf(cat, c), s: s0, q: v }));
    const n = ents.reduce((a, [, v]) => a + v, 0);
    try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* niente */ }
    saveNow(); qty = {};
    const mx = root.querySelector('#bx-mx'); if (mx) mx.innerHTML = sizesHtml();
    const cs = root.querySelector('#bx-cols'); if (cs) cs.innerHTML = colsHtml();
    updDetSum(); reSide();
    if (!quiet) toast(`${n} ${n === 1 ? 'pezzo aggiunto' : 'pezzi aggiunti'} ${alC()}`);
    return n;
  }
  /* ---------- v312: codici a barre (pistola USB/Bluetooth, fotocamera, o scritti nella ricerca) ----------
     bc-<fornitore>.json: { pre, d: { articolo: { colore: "TAGLIA:suffisso|…" } } } → codice = pre + suffisso. Niente prezzi. */
  const BC_FILES = { payper: 'bc-payper.json?v=314', jrc: 'bc-jrc.json?v=314', fischer: 'bc-fischer.json?v=319', milwaukee: 'bc-milwaukee.json?v=333', ffg: 'bc-ffg.json?v=322', benman: 'bc-benman.json?v=322', hugo: 'bc-hugo.json?v=322', bullvit: 'bc-bullvit.json?v=323', usag: 'bc-usag.json?v=324', dewalt: 'bc-dewalt.json?v=324', stanley: 'bc-stanley.json?v=324' };
  let BCM = null, bcLoading = null;
  function loadBc() {
    if (BCM) return Promise.resolve(BCM);
    // v330: dentro il gestionale si usa la stessa tabella dei codici di app.js (scaricata e letta una volta sola)
    if (!bcLoading && C.bcLoad) bcLoading = Promise.resolve().then(() => C.bcLoad()).then(m => { if (!m || !m.size) throw new Error('vuota'); BCM = m; REV = null; REVR = false; return m; }).catch(e => { bcLoading = null; throw e; });
    if (!bcLoading) bcLoading = Promise.all(Object.entries(BC_FILES).map(([k, f]) => fetch(f).then(r => r.ok ? r.json() : null).then(j => [k, j]).catch(() => [k, null]))).then(L => {
      const m = new Map();
      L.forEach(([k, j]) => { if (!j || !j.d) return; Object.entries(j.d).forEach(([id, cs]) => Object.entries(cs).forEach(([cc, str]) => String(str).split(String(str).indexOf('|') >= 0 ? '|' : ',').forEach(x => { const i = x.lastIndexOf(':'); if (i < 0) return; const sz = x.slice(0, i), c = x.slice(i + 1); m.set(c[0] === '=' ? c.slice(1) : (j.pre || '') + c, [k, id, cc, sz]); }))); });
      BCM = m; return m;
    }).catch(e => { bcLoading = null; throw e; });
    return bcLoading;
  }
  /* v329: codici aggiunti a mano a qualsiasi prodotto, anche dei fornitori senza listino dei codici.
     Config «bcx:<fornitore>|<articolo>|<colore o versione>|<taglia>» = { e: codice a barre, k: codice fornitore, by, t }.
     Valgono subito in tutto il gestionale (app.js supBcHit legge le stesse chiavi) e per tutti i profili. */
  const xKey = (k, id, cc, sz) => `bcx:${k}|${id}|${cc}|${sz}`;
  function xAll() {
    const c = cfgAll(), L = [];
    Object.keys(c).forEach(key => {
      if (key.indexOf('bcx:') !== 0) return; const v = c[key]; if (!v || typeof v !== 'object') return;
      const p = key.slice(4).split('|'); if (p.length < 4) return;
      const sz = p.pop(), cc = p.pop(), k = p.shift(); L.push({ key, k, id: p.join('|'), cc, sz, e: String(v.e || ''), kf: String(v.k || '') });
    });
    return L;
  }
  const xHit = code => { const x = xAll().find(r => r.e && (r.e === code || (code.length === 12 && r.e === '0' + code))); return x ? [x.k, x.id, x.cc, x.sz] : null; };
  const xOf = (k, id, cc, sz) => { const v = cfgAll()[xKey(k, id, cc, sz)]; return v && typeof v === 'object' ? v : null; };
  let REV = null; // codici dei listini per variante: «fornitore|articolo|colore|taglia» → [codici]
  // v331: l'elenco inverso si costruisce a pezzi nei momenti liberi (prima ~150 ms tutti insieme all'apertura di un prodotto)
  let REVP = null, REVR = false;
  function revBuild() {
    if (REVR || REVP || !BCM) return REVP;
    const R = new Map(), it = BCM.entries(), idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 16));
    REVP = new Promise(res => {
      const step = dl => { let n = 0; for (;;) { const x = it.next(); if (x.done) { REV = R; REVR = true; REVP = null; res(R); return; } const kk = x.value[1].join('|'), a = R.get(kk); if (a) a.push(x.value[0]); else R.set(kk, [x.value[0]]); if (++n % 500 === 0 && dl.timeRemaining() < 2) break; } idle(step); };
      idle(step);
    });
    return REVP;
  }
  function revOf(k, id, cc, sz) {
    if (!BCM) return [];
    if (!REVR) { const p = revBuild(); if (p && !revOf.w) { revOf.w = 1; p.then(() => { revOf.w = 0; reBc(); }); } return []; }
    return REV.get([k, id, cc, sz].join('|')) || [];
  }
  let lastUnk = null; // ultimo codice letto e non trovato: si propone quando si apre un prodotto
  const unkFresh = () => (lastUnk && Date.now() - lastUnk.t < 10 * 60e3 ? lastUnk.code : '');
  const ownerName = h => { const cat = cats[h[0]], it = cat && cat._bxi && cat._bxi.find(x => x.id === h[1]), c = it && it.c.find(x => x[0] === h[2]); return [supN(h[0]), it ? it.n : h[1], c ? colNm(cat, c) : '', h[3] && h[3] !== 'Pz' ? 'taglia ' + h[3] : ''].filter(Boolean).join(' · '); };
  // sezione «Codici a barre e codice fornitore» nella scheda del prodotto
  let bcOpen = false;
  const bcSecHtml = () => `<div class="bx-sec bx-bcs"><button type="button" class="bx-bct${bcOpen ? ' on' : ''}" data-bx="bctog" aria-expanded="${bcOpen}">${ic('bar')}<span>Codici a barre e codice fornitore</span><em id="bx-bcc"></em>${ic('chev')}</button><div class="bx-bcl" id="bx-bcl"${bcOpen ? '' : ' hidden'}></div></div>`;
  function bcRows() {
    if (!det) return '';
    const c = curCol(), szs = sizesOf(det, c), u = unkFresh(), one = szs.length === 1;
    const rows = szs.map(s => {
      const off = revOf(sup, det.id, c[0], s), x = xOf(sup, det.id, c[0], s);
      const codes = [...off.map(e => `<span class="o" title="Dal listino del fornitore">${esc(e)}</span>`), x && x.e && !off.includes(x.e) ? `<span class="m" title="Aggiunto a mano">${esc(x.e)}</span>` : ''].filter(Boolean).join('');
      return `<div class="bx-bcr">${one ? '' : `<b class="bsz">${esc(s)}</b>`}<div class="bcd">${codes || '<span class="no">Nessun codice a barre</span>'}${x && x.k ? `<small>Cod. fornitore <b>${esc(x.k)}</b></small>` : ''}</div>${bm() ? (() => { const has = off.length || (x && x.e), inC = S.items.some(r => r.f === sup && r.id === det.id && r.cc === c[0] && r.s === s && (r.e || r.kf)); return `<div class="bx-bcbt">${inC ? `<em class="bx-inc">${ic('check')}Nel carrello</em>` : has ? `<button type="button" class="bx-b pri bx-bcgo" data-bxbcin="${esc(s)}">${ic('cart')}Metti nel carrello</button>` : ''}<button type="button" class="bx-b${has ? '' : ' pri'} bx-bcgo" data-bxbc="${esc(s)}">${ic('bar')}${x && x.e ? 'Cambia codice' : has ? 'Altro codice' : 'Codice a barre'}</button></div>`; })() : `<button type="button" class="bx-b" data-bxbc="${esc(s)}">${x ? ic('pen') + 'Modifica' : ic('plus') + 'Aggiungi'}</button>`}</div>`;
    }).join('');
    return `${u ? `<div class="bx-bcu">${ic('bar')}<span>Codice letto e non trovato: <b>${esc(u)}</b><br>Tocca «${bm() ? 'Codice a barre' : 'Aggiungi'}»${one ? '' : ' sulla taglia giusta'} per associarlo a questo prodotto.</span></div>` : ''}${BCM && REVR ? '' : '<div class="bx-bcw">Carico i codici dei listini…</div>'}${rows}<p class="bx-bcn">I codici aggiunti valgono per tutti i profili e in tutto il gestionale: Preventivi, Magazzino, DDT e Scatole.</p>`;
  }
  function reBc() {
    if (!det || !root) return;
    const c = curCol(), szs = sizesOf(det, c), n = szs.filter(s => revOf(sup, det.id, c[0], s).length || (xOf(sup, det.id, c[0], s) || {}).e).length;
    const em = root.querySelector('#bx-bcc'); if (em) { em.textContent = BCM && REVR ? (szs.length === 1 ? (n ? 'presente' : 'manca') : `${n} su ${szs.length}`) : ''; em.className = BCM && REVR && n < szs.length ? 'mi' : ''; }
    const l = root.querySelector('#bx-bcl'); if (l) { l.hidden = !bcOpen; l.innerHTML = bcOpen ? bcRows() : ''; }
    const t = root.querySelector('.bx-bct'); if (t) { t.classList.toggle('on', bcOpen); t.setAttribute('aria-expanded', bcOpen); }
  }
  // finestra per aggiungere o cambiare i codici di una variante (taglia del colore aperto)
  function bcForm(sz) {
    if (!det || !root) return;
    if (!canW() && !bm()) { toast(DB() ? 'Per salvare i codici serve il permesso Preventivi «Modifica»' : 'Qui i codici non si possono salvare'); return; }
    const it = det, c = curCol(), cat = cats[sup], k0 = sup, me = [k0, it.id, c[0], sz].join('|'), key = xKey(k0, it.id, c[0], sz), x = xOf(k0, it.id, c[0], sz) || {}, off = revOf(k0, it.id, c[0], sz);
    const o = document.createElement('div'); o.className = 'bx-ask bx-bcf';
    o.innerHTML = `<form class="bx-askb" role="dialog" aria-modal="true" aria-label="Codici del prodotto" autocomplete="off">
      <b>Codici del prodotto</b><p>${esc(it.n)} · ${esc(colNm(cat, c))}${sz && sz !== 'Pz' && sz !== 'TU' ? ' · taglia ' + esc(sz) : ''}</p>
      ${off.length ? `<div class="bx-bco">Dal listino del fornitore: <b>${off.map(esc).join(', ')}</b><br>Puoi aggiungerne un altro (per esempio una confezione diversa).</div>` : ''}
      <label class="bx-f">Codice a barre<span class="bx-bcin"><input id="bx-bce" inputmode="numeric" maxlength="14" value="${esc(x.e || unkFresh())}" placeholder="Spara con la pistola o scrivi il numero" enterkeyhint="next"><button type="button" class="bx-b bx-ib" id="bx-bccam" aria-label="Leggi con la fotocamera" title="Leggi con la fotocamera">${ic('cam')}</button></span></label>
      <label class="bx-f">Codice fornitore<input id="bx-bck" maxlength="40" value="${esc(x.k || '')}" placeholder="Codice articolo del fornitore" enterkeyhint="done" autocapitalize="characters"></label>
      <div class="bx-bcerr" id="bx-bcerr" hidden></div>
      <div class="bx-aska">${x.e || x.k ? `<button type="button" class="bx-b dan" data-a="del">${ic('trash')}Elimina</button>` : ''}<span class="sp"></span><button type="button" class="bx-b" data-a="0">Annulla</button><button type="submit" class="bx-b pri">${ic('check')}Salva</button></div>
    </form>`;
    const f = o.querySelector('form'), ie = o.querySelector('#bx-bce'), ik = o.querySelector('#bx-bck'), er = o.querySelector('#bx-bcerr');
    const end = () => { o.remove(); document.removeEventListener('keydown', kk, true); };
    const kk = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } };
    const bad = m => { er.textContent = m; er.hidden = false; };
    ie.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ik.focus(); ik.select(); } });
    ie.addEventListener('input', () => { er.hidden = true; });
    o.addEventListener('click', e => {
      if (e.target === o) return end();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === '0') end();
      else if (b.dataset.a === 'del') { dbDel([key]); end(); if (bm()) bmCart(it, c, sz, '', ''); reBc(); toast('Codici tolti da questo prodotto'); }
      else if (b.id === 'bx-bccam') {
        const go = () => window.CDC_SCAN.open({ title: 'Leggi il codice a barre', hint: 'Inquadra il codice del prodotto', multi: false, onCode: v => { ie.value = String(v).replace(/\D/g, ''); er.hidden = true; return { ok: true, msg: ie.value }; } });
        if (window.CDC_SCAN) go(); else { const sc = document.createElement('script'); sc.src = 'scan.js?v=1'; sc.dataset.lib = 'scan.js?v=1'; sc.onload = () => { if (window.CDC_SCAN) go(); }; sc.onerror = () => toast('Fotocamera non disponibile: controlla la connessione'); document.head.appendChild(sc); }
      }
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ev = ie.value.replace(/\D/g, ''), kv = ik.value.trim().replace(/\s+/g, ' ').slice(0, 40);
      if (ev && (ev.length < 8 || ev.length > 14)) return bad('Il codice a barre deve avere da 8 a 14 cifre.');
      if (!ev && !kv) { if (x.e || x.k) { dbDel([key]); end(); if (bm()) bmCart(it, c, sz, '', ''); reBc(); toast('Codici tolti da questo prodotto'); return; } return bad('Scrivi il codice a barre o il codice fornitore.'); }
      if (ev) { const ow = xHit(ev) || (BCM && (BCM.get(ev) || (ev.length === 12 ? BCM.get('0' + ev) : null))); if (ow && ow.join('|') !== me) return bad(`Questo codice è già di un altro prodotto: ${ownerName(ow)}.`); }
      const only = bm() && !canW(); // senza permesso: il codice resta solo nel carrello
      if (!only && !dbPut(key, { e: ev, k: kv, by: C.who || '', t: Date.now() })) return bad('Non riesco a salvare: controlla la connessione.');
      if (ev && ev === unkFresh()) lastUnk = null;
      end();
      if (bm()) { bmCart(it, c, sz, ev, kv); try { navigator.vibrate && navigator.vibrate(15); } catch (x2) { /* niente */ } beep(true); toast(only ? `Codice messo ${nelC()} (il tuo accesso non lo salva nel gestionale)` : ev ? `Codice salvato nel gestionale e ${nelC()}` : `Codice fornitore salvato e ${nelC()}`); if (sizesOf(it, c).length === 1) { bmDone(); return; } reBc(); return; }
      reBc(); toast(ev ? 'Codice salvato: la pistola ora apre questo prodotto' : 'Codice fornitore salvato');
    });
    document.addEventListener('keydown', kk, true);
    root.appendChild(o); setTimeout(() => { (ie.value ? ik : ie).focus(); }, 30);
  }
  /* v330: impostazioni della pistola (per dispositivo, localStorage «cdc_box_gun»)
     m: 'cart' = Carrello (ogni lettura mette subito i pezzi nella scatola, senza toccare nulla)
        'conta' = Apri e conta (apre il prodotto e ogni lettura fa +1 sulla taglia; finora era l'unico modo)
        'vista' = Solo vista (apre il prodotto sul colore e sulla taglia giusti: la quantità la scrivi tu)
     q: pezzi per ogni lettura in modalità Carrello · snd: suono a ogni lettura */
  const GUN_KEY = 'cdc_box_gun';
  /* v340: MODALITÀ SOLO CODICI A BARRE (per dispositivo, localStorage «cdc_box_bm»): non si contano pezzi; si cerca il prodotto,
     si apre e si mette il codice a barre per taglia. Il codice va nel gestionale (bcx:, come sempre) E nel carrello come riga
     con il codice (q = 0), così il foglio stampato e il file Excel hanno l'elenco dei codici messi. */
  const BM_KEY = 'cdc_box_bm';
  const bm = () => { try { return localStorage.getItem(BM_KEY) === '1'; } catch (e) { return false; } };
  function setBm(on) { try { if (on) localStorage.setItem(BM_KEY, '1'); else localStorage.removeItem(BM_KEY); } catch (e) { /* niente */ } }
  function bmCart(it, c, sz, ev, kv) {
    const cat = cats[sup], row = { f: sup, id: it.id, n: it.n, c: colNm(cat, c), cc: c[0], img: imgOf(cat, c), s: sz, q: 0 };
    const key = rowKey(row), ex = S.items.find(x => rowKey(x) === key);
    curG = gKey(row);
    if (!ev && !kv) { if (ex) { delete ex.e; delete ex.kf; if (!ex.q) S.items.splice(S.items.indexOf(ex), 1); } }
    else if (ex) { if (ev) ex.e = ev; else delete ex.e; if (kv) ex.kf = kv; else delete ex.kf; }
    else { if (ev) row.e = ev; if (kv) row.kf = kv; S.items.push(row); }
    saveNow(); reSide(); if (det) reBc();
  }
  const bmDone = () => { closeDet(true); const qi = root && root.querySelector('#bx-q'); if (qi) setTimeout(() => { try { qi.focus({ preventScroll: true }); qi.select(); } catch (e) { /* niente */ } }, 40); };
  const GUN_M = [
    { k: 'cart', t: 'Carrello', d: 'Spari e il prodotto va subito nel carrello, senza toccare nulla. Ogni lettura aggiunge i pezzi scelti qui sotto.' },
    { k: 'conta', t: 'Apri e conta', d: 'Si apre il prodotto e ogni lettura fa +1 sulla taglia. Quando spari un altro prodotto, i pezzi vanno nel carrello da soli.' },
    { k: 'vista', t: 'Solo vista', d: 'Si apre il prodotto sul colore e sulla taglia giusti. Scrivi tu la quantità e premi Aggiungi (o Invio).' }
  ];
  function gun() { let g = {}; try { g = JSON.parse(localStorage.getItem(GUN_KEY) || '{}') || {}; } catch (e) { g = {}; } return { m: GUN_M.some(x => x.k === g.m) ? g.m : 'conta', q: Math.min(999, Math.max(1, Math.round(+g.q || 1))), snd: g.snd !== false, vol: Math.min(10, Math.max(1, Math.round(+g.vol || 10))) }; }
  function setGun(p) { const g = Object.assign(gun(), p); try { localStorage.setItem(GUN_KEY, JSON.stringify(g)); } catch (e) { /* niente */ } return g; }
  const gunLab = () => (GUN_M.find(x => x.k === gun().m) || GUN_M[1]).t;
  /* v332: suoni più forti e ben diversi tra loro (volume 1–10 nelle impostazioni, di base al massimo)
     ok  = due toni acuti che salgono (come una cassa)  ·  errore = tre colpi bassi e ruvidi  ·  comando = due toni che scendono */
  let AC = null;
  function tone(t0, f, dur, type, peak, f2) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.linearRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006); g.gain.setValueAtTime(peak, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function beep(kind, force) {
    const G = gun(); if (!G.snd && !force) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime + 0.01, v = G.vol / 10;
      if (kind === 'cmd') { tone(t, 1568, 0.09, 'square', 0.5 * v); tone(t + 0.1, 1047, 0.13, 'square', 0.5 * v); }
      else if (kind === true || kind === 'ok') { tone(t, 1760, 0.075, 'square', 0.55 * v); tone(t + 0.085, 2637, 0.12, 'square', 0.55 * v); }
      else { for (let i = 0; i < 3; i++) { tone(t + i * 0.17, 140, 0.12, 'sawtooth', 0.85 * v); tone(t + i * 0.17, 147, 0.12, 'square', 0.35 * v); } }
    } catch (e) { /* niente */ }
  }
  function gunPanel() {
    if (!root) return; root.querySelectorAll('.bx-pk').forEach(x => x.remove());
    const g = gun(), o = document.createElement('div'); o.className = 'bx-pk bx-gunp';
    o.innerHTML = `<div class="bx-pkb" role="dialog" aria-modal="true" aria-label="Impostazioni della pistola">
      <div class="bx-pkh"><b>Pistola laser</b><span>cosa succede quando spari un codice</span><button type="button" class="bx-b gh bx-ib" data-bx="pkclose" aria-label="Chiudi">${ic('x')}</button></div>
      <div class="bx-pkl">
        <div class="bx-gm" role="radiogroup" aria-label="Modalità">${GUN_M.map(x => `<button type="button" role="radio" aria-checked="${g.m === x.k}" class="bx-gmo${g.m === x.k ? ' on' : ''}" data-gm="${x.k}"><i></i><span><b>${x.t}</b><small>${x.d}</small></span></button>`).join('')}</div>
        <div class="bx-gq"${g.m === 'cart' ? '' : ' hidden'}><span><b>Pezzi per ogni lettura</b><small>Modalità Carrello</small></span><div class="bx-step"><button type="button" data-gq="-1" aria-label="Meno">${MINUS}</button><input type="number" inputmode="numeric" min="1" max="999" value="${g.q}" id="bx-gqi" aria-label="Pezzi per ogni lettura"><button type="button" data-gq="1" aria-label="Più">${PLUS}</button></div></div>
        <div class="bx-snd">
          <label class="bx-gs"><span><b>Suono a ogni lettura</b><small>Suoni diversi se il codice è giusto o se non lo trova</small></span><input type="checkbox" id="bx-gsnd"${g.snd ? ' checked' : ''}><i></i></label>
          <div class="bx-sndb"${g.snd ? '' : ' hidden'}>
            <label class="bx-vol"><span>Volume</span><input type="range" id="bx-gvol" min="1" max="10" step="1" value="${g.vol}" aria-label="Volume dei suoni"><b id="bx-gvolv">${g.vol}</b></label>
            <div class="bx-tst"><button type="button" class="bx-b ok" data-gt="ok">${ic('check')}Prova: trovato</button><button type="button" class="bx-b ko" data-gt="ko">${ic('x')}Prova: non trovato</button><button type="button" class="bx-b" data-gt="cmd">${ic('box')}Prova: salva</button></div>
            <small>Il volume dipende anche da quello del telefono o del computer: tienilo alto.</small>
          </div>
        </div>
        <p class="bx-bcn">Le impostazioni valgono su questo dispositivo. Il codice comando «Salva nel carrello» funziona in tutte le modalità.</p>
      </div></div>`;
    const qi = o.querySelector('#bx-gqi'), gq = o.querySelector('.bx-gq');
    const upd = () => { const v = setGun({ q: qi.value }); qi.value = v.q; reGunBtn(); };
    o.addEventListener('click', e => {
      if (e.target === o) { o.remove(); return; }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.gm) { setGun({ m: b.dataset.gm }); o.querySelectorAll('.bx-gmo').forEach(x => { const on = x.dataset.gm === b.dataset.gm; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); gq.hidden = b.dataset.gm !== 'cart'; reGunBtn(); e.stopPropagation(); }
      else if (b.dataset.gq) { qi.value = Math.max(1, Math.min(999, (+qi.value || 1) + +b.dataset.gq)); upd(); e.stopPropagation(); }
      else if (b.dataset.gt) { beep(b.dataset.gt === 'ko' ? false : b.dataset.gt, true); e.stopPropagation(); }
    });
    qi.addEventListener('input', e => { e.stopPropagation(); }); qi.addEventListener('change', upd);
    o.querySelector('#bx-gsnd').addEventListener('change', e => { setGun({ snd: e.target.checked }); o.querySelector('.bx-sndb').hidden = !e.target.checked; if (e.target.checked) beep(true); });
    const vi = o.querySelector('#bx-gvol'), vv = o.querySelector('#bx-gvolv');
    vi.addEventListener('input', e => { e.stopPropagation(); vv.textContent = vi.value; });
    vi.addEventListener('change', () => { setGun({ vol: vi.value }); beep(true); });
    root.appendChild(o);
  }
  function reGunBtn() { const b = root && root.querySelector('.bx-gunb'); if (b) { b.classList.toggle('cart', gun().m === 'cart'); const s = b.querySelector('span'); if (s) s.textContent = gunLab(); } }
  // modalità Carrello: i pezzi vanno subito nella scatola (niente scheda)
  function cartAdd(cat, it, col, sz) {
    if (det && Object.values(qty).some(v => v > 0)) addPending(true);
    const g = gun(), cc = col[0], row = { f: sup, id: it.id, n: it.n, c: colNm(cat, col), cc, img: imgOf(cat, col), s: sz, q: g.q }, key = rowKey(row);
    const ex = S.items.find(x => rowKey(x) === key), inp = ex && root.querySelector(`[data-bxri="${CSS.escape(key)}"]`);
    curG = gKey(row);
    // v331: riga già nella scatola → cambiano solo i numeri (niente ridisegno dell'elenco), e la riga si illumina
    if (ex && inp) { setRowQ(key, ex.q + g.q); const rr = inp.closest('.bx-szc') || inp; rr.classList.remove('hit'); void rr.offsetWidth; rr.classList.add('hit'); try { rr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* niente */ } }
    else { addRow(row); save(); reSide(); }
    if (det && det.id === it.id) { const cs = root.querySelector('#bx-cols'); if (cs) cs.innerHTML = colsHtml(); }
    markCur();
    const inB = S.items.reduce((a, r) => a + (r.f === sup && r.id === it.id && r.cc === cc && r.s === sz ? r.q : 0), 0);
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* niente */ }
    const msg = `+${g.q} · ${it.n} · ${colNm(cat, col)}${sz === 'Pz' ? '' : ' · ' + sz} — nel carrello: ${inB}`;
    flashMsg(msg, false); beep(true);
    return { ok: true, msg };
  }
  function flashMsg(t, bad) { if (!root) return; root.querySelectorAll('.bx-scanok').forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'bx-scanok' + (bad ? ' no' : ''); el.textContent = t; root.appendChild(el); setTimeout(() => el.remove(), 1800); }
  // apre il prodotto del codice: colore e taglia giusti, e la taglia sale di 1 a ogni lettura
  // v330: le letture vanno in fila: anche sparando molto in fretta nessuna si perde e l'ordine resta quello
  let scanQ = Promise.resolve();
  function goCode(raw) { const p = scanQ.then(() => goCode1(raw)); scanQ = p.catch(() => {}); return p; }
  async function goCode1(raw) {
    const code = String(raw || '').replace(/\D/g, '');
    if (code.length < 8) return { ok: false, msg: 'Codice non valido' };
    if (code === CMD_SAVE) return cmdSave();
    const pn = npByCode(code); if (pn) return pnScan(pn); // v336: prodotti salvati nella Linea libera
    let hit = xHit(code); // v329: prima i codici aggiunti a mano
    if (!hit) { let m; try { m = await loadBc(); } catch (e) { flashMsg('Codici a barre non disponibili: controlla la connessione', true); return { ok: false, msg: 'Codici non disponibili' }; } hit = m.get(code) || (code.length === 12 ? m.get('0' + code) : null); }
    if (!hit && bm()) { lastUnk = { code, t: Date.now() }; beep('cmd'); if (det) { bcOpen = true; reBc(); flashMsg(`Codice ${code} nuovo · tocca «Codice a barre» sulla taglia giusta`, false); } else { flashMsg(`Codice ${code} nuovo · cerca il prodotto e aprilo: il codice è già pronto`, false); const qi = root.querySelector('#bx-q'); if (qi) setTimeout(() => { try { qi.focus({ preventScroll: true }); qi.select(); } catch (e) { /* niente */ } }, 30); } return { ok: true, msg: 'Codice nuovo' }; }
    if (!hit) { lastUnk = { code, t: Date.now() }; if (det) { bcOpen = true; reBc(); } beep(false); if (sup === 'libera' && lv === 'new') { const u = root.querySelector('#bx-pnu'), i = root.querySelector('#bx-pnf [name="e"]'); if (u && i && !i.value) u.innerHTML = `<button type="button" class="bx-unk" data-bx="pnunk">${ic('bar')}<span>Usa l'ultimo codice letto e non trovato: <b>${esc(code)}</b></span></button>`; } flashMsg(`Codice ${code} non trovato · aggiungilo a un prodotto («Codici a barre») o crealo in Linea libera`, true); try { navigator.vibrate && navigator.vibrate([40, 60, 40]); } catch (e) { /* niente */ } return { ok: false, msg: 'Codice non trovato nei cataloghi' }; }
    const [k, id, cc, sz] = hit;
    if (sup !== k) { det = null; qty = {}; sup = k; useSup(k); grp = ''; q = ''; cl = ''; lim = 30; render(); barToSel(); }
    if (det && !root.querySelector('#bx-ov')) det = null;
    let cat; try { cat = await loadCat(k); } catch (e) { beep(false); flashMsg('Catalogo non disponibile', true); return { ok: false, msg: 'Catalogo non disponibile' }; }
    const it = cat._bxi.find(x => x.id === id);
    if (!it) { beep(false); flashMsg(`Codice ${code}: articolo non presente nel catalogo`, true); return { ok: false, msg: 'Articolo non nel catalogo' }; }
    const col = it.c.find(x => x[0] === cc);
    if (bm()) {
      // v340: codici a barre: il codice è già di un prodotto → si apre lì (niente pezzi)
      if (!det || det.id !== id) { closeDet(true); openDet(id); }
      if (col && dCol !== cc) setCol(cc);
      const okSz = col && sizesOf(it, col).includes(sz);
      if (okSz) bmCart(it, col, sz, code, (xOf(k, id, cc, sz) || {}).k || '');
      bcOpen = true; reBc(); beep(true);
      const msg = `${it.n}${col ? ' · ' + colNm(cat, col) : ''}${sz && sz !== 'Pz' ? ' · ' + sz : ''} · ${okSz ? 'ha già il codice: messo ' + nelC() : 'ha già questo codice'}`; flashMsg(msg, false); return { ok: true, msg };
    }
    const GM = gun().m; // v330: modalità della pistola
    if (GM === 'cart' && col && sizesOf(it, col).includes(sz)) return cartAdd(cat, it, col, sz);
    let moved = 0;
    if (det && (det.id !== id || (col && dCol !== cc))) moved = addPending(true);
    if (!det || det.id !== id) { closeDet(true); openDet(id); }
    if (col && dCol !== cc) setCol(cc);
    const sizes = sizesOf(it, curCol()), szOk = col && sizes.includes(sz);
    if (szOk) {
      const cell = [...root.querySelectorAll('#bx-mx .bx-mc')].find(c => c.querySelector('[data-bxsi]') && c.querySelector('[data-bxsi]').dataset.bxsi === sz);
      if (GM === 'vista') {
        // solo vista: la casella giusta si illumina e il cursore è già lì per scrivere la quantità
        if (cell) { const inp = cell.querySelector('input'); cell.classList.remove('hit'); void cell.offsetWidth; cell.classList.add('hit'); try { cell.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* niente */ } setTimeout(() => { try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { /* niente */ } }, 60); }
      } else {
        qty[sz] = (qty[sz] || 0) + 1;
        if (cell) { cell.querySelector('input').value = qty[sz]; cell.classList.add('has'); cell.classList.remove('hit'); void cell.offsetWidth; cell.classList.add('hit'); try { cell.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* niente */ } }
      }
      updDetSum();
    }
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* niente */ }
    const msg = `${it.n} · ${col ? colNm(cat, col) : 'colore non nel catalogo'}${szOk ? (sz === 'Pz' ? '' : ' · ' + sz) + (GM === 'vista' ? ' · scrivi la quantità' : ' (' + qty[sz] + (sz === 'Pz' ? ' pz' : '') + ')') : sz ? ' · taglia ' + sz + ' non nel catalogo' : ''}`;
    flashMsg(moved ? `${moved} ${moved === 1 ? 'pezzo messo' : 'pezzi messi'} nel carrello · ${msg}` : msg, !szOk && GM === 'cart'); beep(!(!szOk && GM === 'cart'));
    return { ok: true, msg };
  }
  // v313: codice comando «Salva nella scatola e cerca il prossimo» (EAN-13 riservato, nessun prodotto lo usa)
  const CMD_SAVE = '9999000000015';
  function cmdSave() {
    let n = 0;
    if (det) { n = addPending(true); closeDet(true); }
    if (sup === 'libera') { if (pnOpen && pnTot()) { n += pnTot(); pnAdd(pnOpen); } if (lv === 'np') { pnQ = ''; const pq = root.querySelector('#bx-pnq'); if (pq) { pq.value = ''; rePnList(); setTimeout(() => { try { pq.focus({ preventScroll: true }); } catch (e) { /* niente */ } }, 30); } } else { sup = 'payper'; grp = ''; cl = ''; render(); } } // v336
    q = ''; const qi = root.querySelector('#bx-q');
    if (qi) { qi.value = ''; if (grp || cl) { grp = ''; cl = ''; list(); } setTimeout(() => { try { qi.focus({ preventScroll: true }); } catch (e) { qi.focus(); } }, 30); }
    try { navigator.vibrate && navigator.vibrate([15, 40, 15]); } catch (e) { /* niente */ }
    const msg = n ? `${n} ${n === 1 ? 'pezzo salvato' : 'pezzi salvati'} ${nelC()} · spara il prossimo` : 'Pronto: spara il prossimo articolo';
    flashMsg(msg, false); beep('cmd');
    return { ok: true, msg };
  }
  // pistola lettore: scrive le cifre molto in fretta e poi Invio. Si riconosce dal ritmo e non finisce nei campi.
  const kb = { s: '', t0: 0, last: 0, el: null, val: null };
  function onScanKey(e) {
    if (!root || root.querySelector('.bx-ask') || e.ctrlKey || e.metaKey || e.altKey) return;
    const now = e.timeStamp || performance.now(); // v330: ora del tasto, non di quando lo elaboriamo (a computer occupato le letture non si perdono)
    if (e.key && e.key.length === 1 && e.key >= '0' && e.key <= '9') {
      if (now - kb.last > (document.activeElement && root.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) ? 80 : 400)) { kb.s = ''; kb.t0 = now; kb.el = document.activeElement; kb.val = kb.el && 'value' in kb.el ? kb.el.value : null; }
      kb.s += e.key; kb.last = now; return;
    }
    // fuori dai campi della sezione (nessun campo attivo) cifre + Invio sono sempre un codice, anche se arrivano meno in fretta
    const free = !kb.el || !root.contains(kb.el) || !(kb.el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(kb.el.tagName));
    if (e.key === 'Enter' && kb.s.length >= 8 && kb.s.length <= 14 && now - kb.last < (free ? 600 : 120) && (free || (kb.last - kb.t0) / Math.max(1, kb.s.length - 1) < 45)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const code = kb.s; kb.s = '';
      const el = kb.el;
      // v336: nel campo «Codice a barre» del prodotto nuovo la lettura va nel campo (non apre prodotti)
      if (el && root.contains(el) && el.hasAttribute && el.hasAttribute('data-bxcode')) { el.value = code; el.dispatchEvent(new Event('input', { bubbles: true })); const u = root.querySelector('#bx-pnu'); if (u) u.innerHTML = ''; beep(true); return; } if (el && kb.val != null && el.value !== kb.val && root.contains(el)) { el.value = kb.val; if (el.id !== 'bx-q') el.dispatchEvent(new Event('input', { bubbles: true })); }
      goCode(code);
      return;
    }
    if (e.key !== 'Shift') kb.s = '';
  }
  function scanCamera(o) {
    const go = () => window.CDC_SCAN.open(o || { title: 'Leggi il codice a barre', hint: 'Inquadra il codice sull\'etichetta del capo', multi: true, onCode: c => goCode(c) });
    if (window.CDC_SCAN) return go();
    const sc = document.createElement('script'); sc.src = 'scan.js?v=1'; sc.dataset.lib = 'scan.js?v=1'; sc.onload = () => { if (window.CDC_SCAN) go(); else toast('Lettore non disponibile'); }; sc.onerror = () => toast('Lettore non disponibile: controlla la connessione'); document.head.appendChild(sc);
  }

  /* ---------- scheda articolo (pannello laterale) ---------- */
  function openDet(id) {
    const cat = cats[sup], it = cat && cat._bxi.find(x => x.id === id); if (!it) return;
    det = it; dCol = coverOf(it)[0]; qty = {};
    if (unkFresh() || bm()) bcOpen = true;
    if (!BCM) loadBc().then(() => { if (det === it) reBc(); }).catch(() => {});
    const ov = document.createElement('div'); ov.className = 'bx-ov'; ov.id = 'bx-ov'; root.appendChild(ov);
    drawDet(); markCur();
  }
  function closeDet(force) {
    const n = det ? Object.values(qty).reduce((a, v) => a + (v || 0), 0) : 0;
    if (!force && n > 0 && root) {
      ask(`Aggiungere ${n} ${n === 1 ? 'pezzo' : 'pezzi'} ${alC()}?`, 'Li hai scritti ma non li hai ancora aggiunti.', 'Aggiungi').then(ok => { if (ok) addPending(); closeDet(true); });
      return;
    }
    det = null; qty = {}; const o = root && root.querySelector('#bx-ov'); if (o) o.remove();
    markCur(false);
  }
  function sizesOf(it, c) { const sz = it.sz && it.sz.length ? it.sz : ['TU']; const idx = c[3] && c[3].length ? c[3] : sz.map((_, i) => i); return idx.map(i => sz[i]).filter(Boolean); }
  const selN = () => Object.values(qty).reduce((a, v) => a + v, 0);
  const curCol = () => det && (det.c.find(x => x[0] === dCol) || det.c[0]);
  const inCol = cc => S.items.reduce((a, r) => a + (r.f === sup && r.id === det.id && r.cc === cc ? r.q : 0), 0);
  const colsHtml = () => det.c.map(x => { const n = inCol(x[0]); return `<button type="button" class="bx-col${x[0] === dCol ? ' on' : ''}${isTool() ? ' ver' : ''}" data-bxcol="${esc(x[0])}">${isTool() ? `<span class="vt">${esc(colNm(cats[sup], x))}<small>cod. ${esc(x[0])}</small></span>` : `<i style="background:${hexOf(x[1])}"></i>${esc(cap(x[1]))}`}${n ? `<em>${n}</em>` : ''}</button>`; }).join('');
  const sizesHtml = () => sizesOf(det, curCol()).map(s => { const v = qty[s] || 0; return `<div class="bx-mc${v ? ' has' : ''}"><span>${esc(s)}</span><div class="bx-step"><button type="button" data-bxsq="${esc(s)}" data-d="-1" aria-label="Meno">${MINUS}</button><input type="number" inputmode="numeric" min="0" value="${v || ''}" placeholder="0" data-bxsi="${esc(s)}" aria-label="Pezzi taglia ${esc(s)}"><button type="button" data-bxsq="${esc(s)}" data-d="1" aria-label="Più">${PLUS}</button></div></div>`; }).join('');
  function drawDet() {
    const ov = root.querySelector('#bx-ov'), it = det, cat = cats[sup]; if (!ov || !it) return;
    const c = curCol(), spec = [it.comp, it.gsm, it.cl && cap(it.cl)].filter(Boolean);
    ov.innerHTML = `<div class="bx-dr" role="dialog" aria-label="${esc(it.n)}">
      <div class="bx-dh"><div class="t"><small>${esc(supN(sup))} · ${esc(it.id)}</small><b>${esc(it.n)}</b></div><button type="button" class="bx-b gh bx-ib" data-bx="dclose" aria-label="Chiudi">${ic('x')}</button></div>
      <div class="bx-db">
        <div class="bx-hero">${pic(imgOf(cat, c), 'big', true)}
          <div><h3>${esc(it.n)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}${spec.length ? `<div class="bx-spec">${spec.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div></div>
        <div class="bx-sec"><h4>${cat.tool ? 'Versione' : 'Colore'} <em id="bx-cn">${esc(colNm(cat, c))}</em></h4><div class="bx-cols" id="bx-cols">${colsHtml()}</div></div>
        ${bm() ? '' : `<div class="bx-sec"><h4>${cat.tool ? 'Pezzi' : 'Pezzi per taglia'} <em id="bx-sn"></em></h4><div class="bx-mx" id="bx-mx">${sizesHtml()}</div></div>`}
        ${bcSecHtml()}
      </div>
      ${bm() ? `<div class="bx-df"><div class="t"><b>Modalità codici a barre</b><br>Il codice va nel gestionale e ${esc(nelC())}</div><button type="button" class="bx-b pri" data-bx="bmdone">${ic('check')}Fatto · prossimo prodotto</button></div>` : `<div class="bx-df"><div class="t" id="bx-dsum"></div>
        <button type="button" class="bx-b" data-bx="dclose">Chiudi</button>
        <button type="button" class="bx-b pri" data-bx="add">${ic('plus')}Aggiungi ${alC()}</button></div>`}
    </div>`;
    updDetSum(); reBc();
  }
  // cambio colore: si aggiornano solo foto, nome, pulsanti e taglie (niente ridisegno del pannello)
  function setCol(cc) {
    if (!det || cc === dCol) return;
    dCol = cc; qty = {};
    const c = curCol(), cat = cats[sup], hero = root.querySelector('.bx-hero .bx-pic'), u = imgOf(cat, c);
    if (hero) hero.outerHTML = pic(u, 'big', true);
    root.querySelectorAll('#bx-cols .bx-col').forEach(b => b.classList.toggle('on', b.dataset.bxcol === cc));
    const cn = root.querySelector('#bx-cn'); if (cn) cn.textContent = colNm(cat, c);
    const mx = root.querySelector('#bx-mx'); if (mx) mx.innerHTML = sizesHtml();
    updDetSum(); reBc();
  }
  function updDetSum() {
    if (!det || !root) return;
    const c = curCol(), sel = selN();
    const s = root.querySelector('#bx-dsum'); if (s) s.innerHTML = sel ? `<b>${sel} ${sel === 1 ? 'pezzo' : 'pezzi'}</b><br>${esc(colNm(cats[sup], c))}` : 'Scrivi i pezzi';
    const b = root.querySelector('[data-bx="add"]'); if (b) b.disabled = !sel;
    const h = root.querySelector('#bx-sn'); if (h) h.textContent = sel ? sel + ' da aggiungere' : '';
  }

  /* ---------- linea libera ---------- */
  /* v336: tre schede. «Prodotti salvati» (creati qui, riusabili in ogni scatola), «Nuovo prodotto» (nome, fornitore,
     codice fornitore, codice interno, codice a barre, colore, taglie, note) e «Riga veloce» (la vecchia linea libera, non salvata).
     Prodotti nel gestionale in Config «box:np:<id>» (permesso Preventivi, come le scatole); senza permesso restano sul dispositivo. */
  const NP_KEY = 'cdc_box_np', LV_KEY = 'cdc_box_lv';
  let lv = (() => { try { const v = localStorage.getItem(LV_KEY); return v === 'new' || v === 'row' ? v : 'np'; } catch (e) { return 'np'; } })();
  let pnEd = null, pnOpen = '', pnQ = '', pnQty = {}, pnDr = null, pnHit = '';
  const PN0 = () => ({ n: '', f: '', cf: '', ci: '', e: '', c: '', tg: '', nt: '' });
  const npLoc = () => { try { const o = JSON.parse(localStorage.getItem(NP_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const npLocSet = o => { try { localStorage.setItem(NP_KEY, JSON.stringify(o)); } catch (e) { /* spazio pieno */ } };
  function npAll() {
    const M = {}, c = cfgAll();
    Object.keys(c).forEach(k => { const v = c[k]; if (k.indexOf('box:np:') === 0 && v && v.n) { const id = v.id || k.slice(7); M[id] = Object.assign({}, v, { id, _db: 1 }); } });
    const L = npLoc(); Object.keys(L).forEach(id => { if (!M[id] && L[id] && L[id].n) M[id] = Object.assign({}, L[id], { id }); });
    return Object.values(M).sort((a, b) => String(a.n).localeCompare(String(b.n), 'it', { numeric: true, sensitivity: 'base' }));
  }
  const npGet = id => npAll().find(p => p.id === id) || null;
  const npCanEd = p => !p || !p._db || canW();
  function npPut(p) {
    const v = Object.assign({}, p); delete v._db; v.u = Date.now();
    const L = npLoc();
    if (canW() && dbPut('box:np:' + v.id, v)) { if (L[v.id]) { delete L[v.id]; npLocSet(L); } } else { L[v.id] = v; npLocSet(L); }
  }
  function npDel(id) { if (canW()) dbDel(['box:np:' + id]); const L = npLoc(); if (L[id]) { delete L[id]; npLocSet(L); } }
  const tgList = s => [...new Set(String(s || '').split(/[,;/\s]+/).map(x => x.trim().toUpperCase()).filter(Boolean))].slice(0, 40);
  const npByCode = code => { const c = String(code || ''); if (!c) return null; return npAll().find(p => p.e && (p.e === c || (c.length === 12 && p.e === '0' + c) || (p.e.length === 12 && c === '0' + p.e))) || null; };
  const npRow = (p, s, q) => ({ f: 'libera', np: p.id, id: p.cf || p.ci || '', n: p.n, c: p.c || '', s, q, fn: p.f || '', cf: p.cf || '', ci: p.ci || '' });
  const npIn = id => S.items.reduce((a, r) => a + (r.np === id ? r.q : 0), 0);
  const npSizes = p => (p && Array.isArray(p.tg) && p.tg.length ? p.tg : ['Pz']);
  const pnTot = () => Object.values(pnQty).reduce((a, v) => a + (+v || 0), 0);
  const pnKey = p => norm(`${p.n} ${p.f || ''} ${p.cf || ''} ${p.ci || ''} ${p.e || ''} ${p.c || ''} ${p.nt || ''} ${(p.tg || []).join(' ')}`);

  function freeHtml() {
    const L = npAll(), T = [['np', 'Prodotti salvati', 'Salvati', L.length], ['new', pnEd ? 'Modifica prodotto' : 'Nuovo prodotto', pnEd ? 'Modifica' : 'Nuovo'], ['row', 'Riga veloce', 'Riga veloce']];
    return `<div class="bx-lv" role="tablist" aria-label="Linea libera">${T.map(([k, a, b, n]) => `<button type="button" role="tab" aria-selected="${lv === k}" class="${lv === k ? 'on' : ''}" data-bxlv="${k}"><span class="lf">${a}</span><span class="ls">${b}</span>${n != null ? `<em id="bx-pnn">${n}</em>` : ''}</button>`).join('')}</div>${lv === 'row' ? rowFormHtml() : lv === 'new' ? pnFormHtml() : pnListHtml(L)}`;
  }
  // elenco dei prodotti salvati
  function pnListHtml(L) {
    return `<div class="bx-pnt"><div class="bx-srch">${ic('search')}<input id="bx-pnq" type="search" enterkeyhint="search" placeholder="Cerca per nome, fornitore, codice o codice a barre" value="${esc(pnQ)}" autocomplete="off" aria-label="Cerca nei prodotti salvati"></div><button type="button" class="bx-b pri" data-bx="pnnew">${ic('plus')}Nuovo<span class="lg"> prodotto</span></button></div>
      <div class="bx-pnl" id="bx-pnl">${pnItemsHtml(L)}</div>`;
  }
  function pnItemsHtml(L) {
    L = L || npAll();
    if (!L.length) return `<div class="bx-pne">${ic('box')}<b>Nessun prodotto salvato</b>Crea qui i prodotti che non sono in nessun catalogo né nel tuo inventario:<br>restano salvati e li ritrovi in ogni carrello.<br><button type="button" class="bx-b pri" data-bx="pnnew">${ic('plus')}Crea il primo prodotto</button></div>`;
    const w = norm(pnQ).split(/\s+/).filter(Boolean), R = w.length ? L.filter(p => { const k = pnKey(p); return w.every(x => k.includes(x)); }) : L;
    if (!R.length) return `<div class="bx-pne"><b>Nessun prodotto trovato</b>Nessun prodotto salvato corrisponde a «${esc(pnQ)}».<br><button type="button" class="bx-b pri" data-bx="pnnewq">${ic('plus')}Crea «${esc(pnQ.trim().slice(0, 40))}»</button></div>`;
    return R.map(pnItemHtml).join('');
  }
  function pnItemHtml(p) {
    const on = pnOpen === p.id, k = npIn(p.id);
    const cds = [p.cf ? `<i><u>Cod.</u> ${esc(p.cf)}</i>` : '', p.ci ? `<i><u>Int.</u> ${esc(p.ci)}</i>` : '', p.e ? `<i>${ic('bar')}${esc(p.e)}</i>` : '', p.tg && p.tg.length ? `<i><u>Taglie</u> ${esc(p.tg.join(' · '))}</i>` : ''].join('');
    return `<div class="bx-pni${on ? ' on' : ''}${pnHit === p.id ? ' hit' : ''}" data-pn="${esc(p.id)}">
      <button type="button" class="bx-pnh" data-bxpn="${esc(p.id)}" aria-expanded="${on}"><span class="ico">${ic('box')}</span>
        <span class="t"><b>${esc(p.n)}</b><em class="bx-pnb" data-pnk="${esc(p.id)}">${k ? `${k} nel carrello` : ''}</em>${p.f || p.c ? `<small>${esc([p.f, p.c].filter(Boolean).join(' · '))}</small>` : ''}${cds ? `<span class="bx-cds">${cds}</span>` : ''}${p.nt && !on ? `<span class="nt">${esc(p.nt)}</span>` : ''}</span>
        ${ic('chev', 'bx-i chv')}</button>
      ${on ? pnAddHtml(p) : ''}</div>`;
  }
  const pnCell = (s, lab) => `<div class="bx-pnc${pnQty[s] ? ' has' : ''}"><span>${esc(lab || s)}</span><div class="bx-step"><button type="button" data-bxpnq="${esc(s)}" data-d="-1" aria-label="Meno">${MINUS}</button><input type="number" inputmode="numeric" min="0" data-bxpnqi="${esc(s)}" value="${pnQty[s] || ''}" placeholder="0" aria-label="Pezzi ${esc(lab || s)}" enterkeyhint="done"><button type="button" data-bxpnq="${esc(s)}" data-d="1" aria-label="Più">${PLUS}</button></div></div>`;
  const pnGrid = sz => `<div class="bx-png">${sz.map(s => pnCell(s, s === 'Pz' ? 'Pezzi' : s)).join('')}</div>`;
  const pnAddLab = () => { const n = pnTot(); return n ? `Aggiungi ${n} ${n === 1 ? 'pezzo' : 'pezzi'} ${alC()}` : `Aggiungi ${alC()}`; };
  function pnAddHtml(p) {
    return `<div class="bx-pna">${p.nt ? `<p class="nt">${esc(p.nt)}</p>` : ''}${pnGrid(npSizes(p))}
      <div class="bx-pnf">${npCanEd(p) ? `<button type="button" class="bx-b gh" data-bxpne="${esc(p.id)}">${ic('pen')}Modifica</button>` : ''}<span class="sp"></span><button type="button" class="bx-b pri" data-bxpnadd="${esc(p.id)}"${pnTot() ? '' : ' disabled'}>${ic('plus')}<span>${pnAddLab()}</span></button></div></div>`;
  }
  // modulo nuovo prodotto / modifica
  function pnFormHtml() {
    const d = pnDr || (pnDr = PN0()), ed = !!pnEd, unk = unkFresh(), fs = [...new Set([...SUP.filter(s => s.file).map(s => s.n), ...npAll().map(p => p.f).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'it'));
    const o = '<span class="o"> · facoltativo</span>';
    return `<form class="bx-fc" id="bx-pnf" autocomplete="off" novalidate>
      <h3>${ed ? 'Modifica prodotto' : 'Nuovo prodotto'}</h3><p>${ed ? 'Le modifiche valgono anche per le righe del carrello in uso; i carrelli già chiusi restano come sono.' : 'Per i prodotti che non sono in nessun catalogo né nel tuo inventario. Resta salvato in «Prodotti salvati» e lo riusi in ogni scatola.'}</p>
      <div class="bx-fg">
        <label class="bx-f w">Nome prodotto<input name="n" maxlength="120" value="${esc(d.n)}" placeholder="es. Cassetta portautensili 22 pollici" enterkeyhint="next" required></label>
        <label class="bx-f">Fornitore<input name="f" list="bx-dl-f" maxlength="60" value="${esc(d.f)}" placeholder="es. Würth" enterkeyhint="next"></label>
        <label class="bx-f"><span>Colore o variante${o}</span><input name="c" list="bx-dl-c" maxlength="60" value="${esc(d.c)}" placeholder="es. Rosso" enterkeyhint="next"></label>
        <label class="bx-f">Codice fornitore<input name="cf" maxlength="40" value="${esc(d.cf)}" placeholder="es. 0714 50 12" enterkeyhint="next" autocapitalize="characters" spellcheck="false"></label>
        <label class="bx-f">Codice interno<input name="ci" maxlength="40" value="${esc(d.ci)}" placeholder="es. MAG-0231" enterkeyhint="next" autocapitalize="characters" spellcheck="false"></label>
        <div class="bx-f"><span>Codice a barre${o}</span><div class="bx-fin bx-srch"><input name="e" data-bxcode inputmode="numeric" maxlength="14" value="${esc(d.e)}" placeholder="Spara o scrivi il codice" enterkeyhint="next" aria-label="Codice a barre" spellcheck="false"><button type="button" class="bx-scan" data-bx="pnscan" aria-label="Leggi il codice con la fotocamera" title="Leggi con la fotocamera">${ic('bar')}</button></div></div>
        <label class="bx-f"><span>Taglie${o}</span><input name="tg" maxlength="160" value="${esc(d.tg)}" placeholder="es. S, M, L, XL — vuoto se va a pezzi" enterkeyhint="next" autocapitalize="characters"></label>
        <label class="bx-f w"><span>Note del prodotto${o}</span><textarea name="nt" rows="2" maxlength="500" placeholder="Dettagli utili: misure, materiale, dove si trova, a cosa serve…">${esc(d.nt)}</textarea></label>
      </div>
      <div id="bx-pnu">${unk && !d.e ? `<button type="button" class="bx-unk" data-bx="pnunk">${ic('bar')}<span>Usa l'ultimo codice letto e non trovato: <b>${esc(unk)}</b></span></button>` : ''}</div>
      ${ed ? '' : `<div class="bx-sec"><h4>Pezzi da mettere ${esc(nelC())}<em>facoltativo</em></h4><div id="bx-pnqf">${pnGrid(tgList(d.tg).length ? tgList(d.tg) : ['Pz'])}</div></div>`}
      <div class="bx-fa">${ed && npCanEd(npGet(pnEd)) ? `<button type="button" class="bx-b gh dan" data-bx="pndel">${ic('trash')}Elimina</button>` : ''}<span class="sp" style="flex:1"></span><button type="button" class="bx-b" data-bx="pncancel">Annulla</button><button type="submit" class="bx-b pri" id="bx-pnsub">${pnSubLab()}</button></div>
      <datalist id="bx-dl-f">${fs.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <datalist id="bx-dl-c">${S.cols.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    </form>`;
  }
  const pnSubLab = () => { if (pnEd) return 'Salva le modifiche'; const n = pnTot(); return n ? `Salva e aggiungi ${n} ${n === 1 ? 'pezzo' : 'pezzi'} ${alC()}` : 'Salva il prodotto'; };
  function pnLabels() {
    if (!root) return;
    const s = root.querySelector('#bx-pnsub'); if (s) s.textContent = pnSubLab();
    root.querySelectorAll('[data-bxpnadd]').forEach(b => { b.disabled = !pnTot(); const sp = b.querySelector('span'); if (sp) sp.textContent = pnAddLab(); });
  }
  function pnBadges() { if (!root) return; root.querySelectorAll('[data-pnk]').forEach(e => { const k = npIn(e.dataset.pnk); e.textContent = k ? `${k} nel carrello` : ''; }); }
  // ridisegno della sola Linea libera (top = torna in cima; sel = campo da attivare)
  function reFree(top, sel) {
    if (!root || sup !== 'libera') return; const sc = root.querySelector('#bx-scroll'); if (!sc) return;
    const y = sc.scrollTop; sc.innerHTML = freeHtml(); sc.scrollTop = top ? 0 : y;
    if (sel) { const f = sc.querySelector(sel); if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }, 30); }
  }
  function rePnList() { const l = root && root.querySelector('#bx-pnl'); if (l) l.innerHTML = pnItemsHtml(); const n = root && root.querySelector('#bx-pnn'); if (n) n.textContent = npAll().length; }
  const fine = () => !window.matchMedia('(pointer:coarse)').matches;
  function pnToggle(id) {
    pnOpen = pnOpen === id ? '' : id; pnQty = {}; pnHit = ''; rePnList();
    if (!pnOpen) return;
    const it = root.querySelector(`.bx-pni[data-pn="${CSS.escape(id)}"]`); if (!it) return;
    try { it.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* niente */ }
    if (fine()) { const i = it.querySelector('[data-bxpnqi]'); if (i) setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) { /* niente */ } }, 40); }
  }
  function pnSetQ(s, v, inp) {
    v = Math.max(0, Math.min(99999, Math.round(+v || 0))); if (v) pnQty[s] = v; else delete pnQty[s];
    root.querySelectorAll(`[data-bxpnqi="${CSS.escape(s)}"]`).forEach(i => { if (i !== inp) i.value = v || ''; const c = i.closest('.bx-pnc'); if (c) c.classList.toggle('has', !!v); });
    pnLabels();
  }
  // mette nella scatola le quantità scritte per il prodotto salvato
  function pnAdd(id) {
    const p = npGet(id); if (!p) { toast('Prodotto non trovato: forse è stato eliminato'); rePnList(); return; }
    const sz = npSizes(p), rows = sz.map(s => [s, pnQty[s] || 0]).filter(r => r[1] > 0);
    if (!rows.length) { toast('Scrivi quanti pezzi mettere nel carrello'); const i = root.querySelector(`.bx-pni[data-pn="${CSS.escape(id)}"] [data-bxpnqi]`); if (i) i.focus(); return; }
    rows.forEach(([s, q2]) => addRow(npRow(p, s, q2))); save(); reSide();
    const k = rows.reduce((a, r) => a + r[1], 0);
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* niente */ }
    toast(`${k} ${k === 1 ? 'pezzo' : 'pezzi'} di «${p.n}» ${nelC()}`);
    pnQty = {}; pnOpen = ''; pnHit = id; rePnList(); pnHit = '';
  }
  // legge il modulo e salva il prodotto (e le quantità nella scatola, se scritte)
  async function pnSave(form) {
    const f = form.elements, v = k => String(f[k].value || '').replace(/\s+/g, ' ').trim();
    const d = { n: v('n'), f: v('f'), c: /[A-Z].*[a-z]|[a-z].*[A-Z]/.test(v('c')) ? v('c') : cap(v('c')), cf: v('cf'), ci: v('ci'), e: v('e').replace(/\s/g, ''), tg: tgList(f.tg.value), nt: String(f.nt.value || '').trim().slice(0, 500) };
    if (!d.n) { f.n.classList.add('bad'); f.n.focus(); toast('Scrivi il nome del prodotto'); return; }
    if (d.e && !/^\d{8,14}$/.test(d.e)) { f.e.classList.add('bad'); f.e.focus(); toast('Il codice a barre deve avere da 8 a 14 cifre'); return; }
    const L = npAll().filter(p => p.id !== pnEd);
    if (d.e) {
      const o = L.find(p => p.e && (p.e === d.e || (d.e.length === 12 && p.e === '0' + d.e) || (p.e.length === 12 && d.e === '0' + p.e)));
      if (o) { f.e.classList.add('bad'); f.e.focus(); toast(`Codice a barre già usato da «${o.n}»`); return; }
      let cat = xHit(d.e); if (!cat) { try { const m = await loadBc(); cat = m.get(d.e) || (d.e.length === 12 ? m.get('0' + d.e) : null); } catch (e) { cat = null; } }
      if (cat && !(await ask('Codice a barre già in un catalogo', `Il codice ${d.e} è di: ${ownerName(cat)}. Se lo salvi qui, sparandolo si aprirà questo prodotto.`, 'Usalo per questo prodotto'))) { f.e.focus(); return; }
    }
    const same = L.find(p => norm(p.n) === norm(d.n) && norm(p.f) === norm(d.f) && norm(p.cf) === norm(d.cf) && norm(p.c) === norm(d.c));
    if (same && !(await ask('Prodotto già salvato', `C'è già «${same.n}»${same.f ? ' di ' + same.f : ''} con gli stessi dati. Salvarne un altro uguale?`, 'Salva lo stesso'))) return;
    if (!root) return;
    const old = pnEd ? npGet(pnEd) : null, id = old ? old.id : 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const p = Object.assign({}, old || {}, d, { id, by: (old && old.by) || C.who || '', t: (old && old.t) || Date.now() });
    if (!p.e) delete p.e; ['f', 'c', 'cf', 'ci', 'nt'].forEach(k => { if (!p[k]) delete p[k]; }); if (!p.tg.length) delete p.tg;
    npPut(p);
    if (d.c && !S.cols.some(x => norm(x) === norm(d.c))) { S.cols.unshift(d.c); S.cols = S.cols.slice(0, 150); if (canW()) dbPut('box:s', { names: S.names.slice(0, 300), cols: S.cols }); }
    let k = 0;
    if (old) {
      // le righe della scatola in preparazione prendono i dati nuovi (le taglie tolte restano com'erano)
      S.items.forEach(r => { if (r.np === id) { const nr = npRow(p, r.s, r.q); Object.assign(r, nr); } });
      const M = new Map(); S.items = S.items.filter(r => { const kk = rowKey(r); if (M.has(kk)) { M.get(kk).q += r.q; return false; } M.set(kk, r); return true; });
    } else {
      npSizes(p).forEach(s => { const q2 = pnQty[s] || 0; if (q2 > 0) { addRow(npRow(p, s, q2)); k += q2; } });
    }
    if (old || k) { save(); reSide(); }
    if (lastUnk && p.e && lastUnk.code === p.e) lastUnk = null;
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* niente */ }
    toast(old ? `«${p.n}» aggiornato` : k ? `«${p.n}» salvato · ${k} ${k === 1 ? 'pezzo' : 'pezzi'} ${nelC()}` : `«${p.n}» salvato nei prodotti`);
    pnEd = null; pnDr = null; pnQty = {}; pnOpen = ''; pnQ = ''; lv = 'np'; try { localStorage.setItem(LV_KEY, lv); } catch (e) { /* niente */ }
    pnHit = id; reFree(true); pnHit = '';
    const it = root.querySelector(`.bx-pni[data-pn="${CSS.escape(id)}"]`); if (it) try { it.scrollIntoView({ block: 'nearest' }); } catch (e) { /* niente */ }
  }
  // v336: il codice sparato è di un prodotto salvato
  function pnScan(p) {
    const g = gun(), sz = npSizes(p);
    if (g.m === 'cart' && sz.length === 1) {
      addRow(npRow(p, sz[0], g.q)); save(); reSide();
      const msg = `+${g.q} · ${p.n}${sz[0] === 'Pz' ? '' : ' · ' + sz[0]} — nel carrello: ${npIn(p.id)}`;
      try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* niente */ }
      flashMsg(msg, false); beep(true); return { ok: true, msg };
    }
    let moved = 0; if (det) { moved = addPending(true); closeDet(true); }
    const same = sup === 'libera' && lv === 'np' && pnOpen === p.id;
    if (sup !== 'libera') { sup = 'libera'; grp = ''; q = ''; cl = ''; }
    if (!same) { lv = 'np'; pnQ = ''; pnOpen = p.id; pnQty = {}; }
    if (g.m !== 'vista' && sz.length === 1) pnQty[sz[0]] = (pnQty[sz[0]] || 0) + 1;
    if (!root.querySelector('#bx-pnl') || !same) { if (root.querySelector('.bx-lv')) reFree(); else { render(); barToSel(); } }
    else { pnSetQ(sz[0], pnQty[sz[0]] || 0); }
    const it = root.querySelector(`.bx-pni[data-pn="${CSS.escape(p.id)}"]`);
    if (it) { try { it.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* niente */ } const i = it.querySelector('[data-bxpnqi]'); if (i) setTimeout(() => { try { i.focus({ preventScroll: true }); i.select(); } catch (e) { /* niente */ } }, 60); }
    const msg = `${p.n}${sz.length > 1 ? ' · scegli la taglia e scrivi i pezzi' : g.m === 'vista' ? ' · scrivi la quantità' : ' (' + (pnQty[sz[0]] || 0) + ' pz)'}`;
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* niente */ }
    flashMsg(moved ? `${moved} ${moved === 1 ? 'pezzo messo' : 'pezzi messi'} nel carrello · ${msg}` : msg, false); beep(true);
    return { ok: true, msg };
  }

  function rowFormHtml() {
    return `<form class="bx-fc" id="bx-free" autocomplete="off">
      <h3>Riga veloce</h3><p>Una riga scritta al volo, solo per questo carrello (non resta nei prodotti salvati): scrivi prodotto e colore, poi una riga per ogni taglia.</p>
      <div class="bx-fg">
        <label class="bx-f w">Prodotto<input name="n" list="bx-dl-n" required placeholder="es. Pantalone multitasche" enterkeyhint="next"></label>
        <label class="bx-f">Colore<input name="c" list="bx-dl-c" placeholder="es. Blu navy" enterkeyhint="next"></label>
        <label class="bx-f"><span>Codice <span style="color:var(--muted,#8a8a93);font-weight:400">(facoltativo)</span></span><input name="cod" placeholder="es. PT-204" enterkeyhint="next"></label>
      </div>
      <div class="bx-sl"><div class="bx-sl-h"><span>Taglia</span><span>Pezzi</span><span></span></div><div id="bx-sl">${slHtml()}</div></div>
      <div class="bx-fa"><button type="button" class="bx-b" data-bx="slAdd">${ic('plus')}Aggiungi taglia</button><button type="submit" class="bx-b pri" id="bx-fsub">Aggiungi ${alC()}</button></div>
      <datalist id="bx-dl-n">${S.names.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <datalist id="bx-dl-c">${S.cols.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    </form>`;
  }
  const slHtml = () => fr.map((r, i) => `<div class="bx-sl-r"><input data-fs="${i}" value="${esc(r.s)}" placeholder="es. L oppure 44" aria-label="Taglia" autocapitalize="characters" enterkeyhint="next"><input data-fq="${i}" type="number" inputmode="numeric" min="1" value="${esc(r.q)}" placeholder="0" aria-label="Pezzi" enterkeyhint="next"><button type="button" class="bx-del" data-fdel="${i}" aria-label="Togli la riga"${fr.length < 2 ? ' disabled style="opacity:.3"' : ''}>${ic('x')}</button></div>`).join('');
  function redrawSl(focusLast) { const el = root.querySelector('#bx-sl'); if (!el) return; el.innerHTML = slHtml(); if (focusLast) { const ins = el.querySelectorAll('[data-fs]'); ins[ins.length - 1].focus(); } }

  /* ---------- stampa (riquadro nascosto con il solo foglio: si apre subito) ---------- */
  // nome del file quando si salva il foglio (richiesta di Dario): «Centro di Costo» + numero, senza spazio
  const fileName = b => (b && b.ti ? `Centro di Costo ${String(b.ti).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}` : `Centro di Costo${b && b.n}`); // v326: con titolo «Centro di Costo Titolo»
  function sheetHtml(box) {
    HB = (box.items || []).some(r => r.e);
    const G = groups(box.items), n = tot(box.items), sups = [...new Set(G.map(gSup))].join(' · ');
    return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${fileName(box)}</title><style>${PCSS}</style></head><body><div class="bd" id="bd"><div id="pg">
      <div class="h"><div class="l"><div><div class="k">Inventario · contenuto carrello</div><div class="sp">${box.nm ? `<b>${esc(box.nm)}</b> · ` : ''}${esc(sups)}</div></div>
        <div class="m"><div>Pezzi<b>${n}</b></div><div>Articoli<b>${G.length}</b></div><div>Data<b>${fmtD(box.t || Date.now())}</b></div></div></div>
        ${box.ti ? `<div class="r tt"><small>SCATOLA</small><b class="${box.ti.length > 34 ? 'l3' : box.ti.length > 18 ? 'l2' : ''}">${esc(box.ti)}</b></div>` : `<div class="r"><small>CARRELLO N.</small><b>${box.n}</b></div>`}</div>
      ${pNotes(box).map(x => `<div class="nt" style="border-color:${ncHex(x.c)};background:rgb(${ncTint(x.c, 0.14).join(',')})">${esc(x.t)}</div>`).join('')}
      <div id="tb">${tablesHtml(G, n, bName(box), 1)}</div>
      <div class="f"><span>${esc(bLabel(box))} · ${G.length} articoli · ${n} pezzi</span><span>Stampato il ${new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</span></div></div></div></body></html>`;
  }
  let HB = false; // v340: il foglio ha la colonna «Codice a barre» (carrello con codici messi)
  function rowsHtml(G) { return G.map(g => g.rows.map((r, i) => `<tr class="${i ? '' : 'g'}">${i ? '<td class="p"></td><td class="c"></td>' : `<td class="p">${esc(g.n)}<small>${esc(gSub(g))}</small></td><td class="c">${esc(g.c || '—')}</td>`}<td class="s">${esc(szLab(r.s))}</td>${HB ? `<td class="e">${esc(r.e || '')}${r.kf ? `<small>${esc(r.kf)}</small>` : ''}</td>` : ''}<td class="q">${r.q || '—'}</td></tr>`).join('')).join(''); }
  // formato compatto: una riga per articolo + colore, taglie affiancate
  function rowsC(G) { return G.map(g => `<tr class="g"><td class="p">${esc(g.n)}<small>${esc(gSub(g))}</small></td><td class="c">${esc(g.c || '—')}</td><td class="z">${g.rows.map(r => `<span>${esc(szLab(r.s))}&nbsp;<b>${r.q}</b></span>`).join(' ')}</td><td class="q">${tot(g.rows)}</td></tr>`).join(''); }
  const TH0 = '<thead><tr><th>Nome prodotto</th><th>Colore</th><th class="s">Taglia</th><th class="q">Quantità</th></tr></thead>';
  const THB = '<thead><tr><th>Nome prodotto</th><th>Colore</th><th class="s">Taglia</th><th class="e">Codice a barre</th><th class="q">Quantità</th></tr></thead>';
  const THC = '<thead><tr><th>Nome prodotto</th><th>Colore</th><th>Taglia e quantità</th><th class="q">Totale</th></tr></thead>';
  function tablesHtml(G, n, bn, cols, cmp) {
    if (HB) cmp = 0;
    const foot = `<tfoot><tr><td colspan="${HB ? 4 : 3}">Totale pezzi · carrello ${bn}</td><td class="q">${n}</td></tr></tfoot>`, th = cmp ? THC : HB ? THB : TH0, rows = cmp ? rowsC : rowsHtml;
    if (cols < 2) return `<table${cmp ? ' class="cmp"' : ''}>${th}<tbody>${rows(G)}</tbody>${foot}</table>`;
    const w = g => (cmp ? 1 + Math.floor(g.rows.length / 6) : g.rows.length), tr = G.reduce((a, g) => a + w(g), 0), parts = []; let cur = [], acc = 0;
    G.forEach(g => { cur.push(g); acc += w(g); if (acc >= tr * (parts.length + 1) / cols && parts.length < cols - 1) { parts.push(cur); cur = []; } });
    parts.push(cur);
    return `<div class="two" style="grid-template-columns:repeat(${parts.length},1fr)">${parts.map((P, i) => `<table class="${cmp ? 'cmp' : ''}">${th}<tbody>${rows(P)}</tbody>${i === parts.length - 1 ? foot : ''}</table>`).join('')}</div>`;
  }
  // il foglio deve stare SEMPRE in una pagina A4: dal più grande al più compatto, poi due colonne, poi in scala
  function fitOne(d, box) {
    HB = (box.items || []).some(r => r.e);
    const body = d.getElementById('bd'), H = 190 * 96 / 25.4 - 6; // altezza utile di A4 orizzontale con i margini, in px
    const G = groups(box.items), n = tot(box.items), tb = d.getElementById('tb');
    const pgEl = d.getElementById('pg'), hOf = () => pgEl.getBoundingClientRect().height;
    const tries = [['', 1, 0], ['d1', 1, 0], ['d2', 1, 0], ['d1', 1, 1], ['d2', 1, 1], ['d1', 2, 1], ['d2', 2, 1], ['d3', 2, 1], ['d3', 3, 1]];
    for (const [cls, cols, cmp] of tries) {
      body.className = ('bd ' + cls).trim(); tb.innerHTML = tablesHtml(G, n, bName(box), cols, cmp);
      if (hOf() <= H) return;
    }
    // ancora troppo lungo: tutto il foglio rimpicciolito in scala dentro UNA pagina
    // il foglio si allarga di 1/k e si rimpicciolisce di k: si ripete perché allargando le righe vanno meno a capo
    let k = H / hOf();
    for (let i = 0; i < 4; i++) { pgEl.style.width = (273 / k) + 'mm'; const k2 = H / hOf(); if (Math.abs(k2 - k) < 0.005) { k = k2; break; } k = k2; }
    pgEl.style.width = (273 / k) + 'mm'; k = Math.min(k, H / hOf()); k = Math.floor(k * 1000) / 1000;
    pgEl.style.transformOrigin = '0 0'; pgEl.style.transform = `scale(${k})`;
    const lock = `height:${Math.floor(209 * 96 / 25.4)}px;overflow:hidden`;
    d.documentElement.style.cssText = lock; d.body.style.cssText = lock; body.style.cssText = lock + ';width:297mm;padding:10mm 12mm';
  }
  // Safari (Mac, iPhone, iPad e tutti i browser su iPhone/iPad) non rispetta il formato della pagina (@page):
  // lì il foglio diventa un PDF A4 orizzontale già impaginato. Chrome, Edge, Firefox e Android stampano la pagina (più rapido).
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const WEBKIT = IOS || (/Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(navigator.userAgent));
  const PDFLIB = 'lib-jspdf.min.js';
  function loadPdf() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
    return new Promise((res, rej) => {
      let sc = document.querySelector(`script[data-lib="${PDFLIB}"]`);
      if (sc && window.jspdf) return res();
      if (!sc) { sc = document.createElement('script'); sc.src = PDFLIB; sc.dataset.lib = PDFLIB; document.head.appendChild(sc); }
      sc.addEventListener('load', () => res()); sc.addEventListener('error', () => rej(new Error('pdf')));
      const t = setInterval(() => { if (window.jspdf && window.jspdf.jsPDF) { clearInterval(t); res(); } }, 50); setTimeout(() => clearInterval(t), 15000);
    });
  }
  // testo «sicuro» per i caratteri standard del PDF
  const pt = s0 => String(s0 ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D«»]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '');
  /* impaginazione del foglio in PDF: misura (dry) e disegno con le stesse regole, così il risultato è esatto */
  function pdfSheet(box) {
    const { jsPDF } = window.jspdf;
    const G = groups(box.items), n = tot(box.items), sups = [...new Set(G.map(gSup))].join(' · '), HBP = (box.items || []).some(r => r.e);
    const M = 12, W = 273, TOP = 10, BOT = 210 - 11, PTMM = 0.3528;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    doc.setProperties({ title: fileName(box) });
    const font = (st, fs) => { doc.setFont('helvetica', st); doc.setFontSize(fs); };
    const tw = (t, st, fs) => { font(st, fs); return doc.getTextWidth(pt(t)); };
    function header(y, H, dry) {
      const BW = box.ti ? (H >= 30 ? 118 : H >= 24 ? 100 : 88) : H >= 30 ? 74 : H >= 24 ? 60 : 50;
      if (dry) return H;
      doc.setDrawColor(0); doc.setLineWidth(0.8); doc.roundedRect(M, y, W, H, 2.5, 2.5, 'S');
      doc.setFillColor(0); doc.roundedRect(M + W - BW, y, BW, H, 2.5, 2.5, 'F'); doc.rect(M + W - BW, y, 4, H, 'F');
      doc.setTextColor(255); font('bold', H >= 30 ? 9 : 7.5);
      doc.text(box.ti ? 'SCATOLA' : 'CARRELLO N.', M + W - BW / 2, y + (H >= 30 ? 7.5 : 6), { align: 'center', charSpace: 0.9 });
      if (box.ti) {
        // titolo: il carattere più grande che sta nel riquadro, al massimo 3 righe
        const top = y + (H >= 30 ? 10 : 8), avail = H - (top - y) - 2.5; let tf = H >= 30 ? 32 : H >= 24 ? 26 : 20, lines;
        for (;;) { font('bold', tf); lines = doc.splitTextToSize(pt(box.ti), BW - 9); if ((lines.length <= 3 && lines.length * tf * PTMM * 1.1 <= avail) || tf <= 8) break; tf -= 1; }
        const lh = tf * PTMM * 1.1, y0 = top + (avail - lines.length * lh) / 2 + tf * PTMM * 0.85;
        lines.slice(0, 3).forEach((l, i) => doc.text(l, M + W - BW / 2, y0 + i * lh, { align: 'center' }));
      } else {
        let nf = H >= 30 ? 78 : H >= 24 ? 58 : 40; const nt = String(box.n);
        while (nf > 14 && tw(nt, 'bold', nf) > BW - 8) nf -= 2;
        font('bold', nf); doc.text(nt, M + W - BW / 2, y + H - (H >= 30 ? 4.5 : 3), { align: 'center' });
      }
      doc.setTextColor(0); const L = M + 5, sc = H >= 30 ? 1 : H >= 24 ? 0.85 : 0.72;
      font('bold', 8.5 * sc); doc.text('INVENTARIO · CONTENUTO CARRELLO', L, y + 7 * sc + 0.5, { charSpace: 0.7 * sc });
      font('normal', 10 * sc); doc.text(pt((box.nm ? box.nm + ' - ' : '') + sups), L, y + 12.5 * sc + 0.5);
      const mx = [['PEZZI', String(n)], ['ARTICOLI', String(G.length)], ['DATA', fmtD(box.t || Date.now())]]; let x = L;
      mx.forEach(([k, v]) => { font('normal', 6.5 * sc); doc.setTextColor(70); doc.text(k, x, y + H - 10 * sc, { charSpace: 0.5 * sc }); doc.setTextColor(0); font('bold', 15 * sc); doc.text(v, x, y + H - 4 * sc); x += Math.max(tw(v, 'bold', 15 * sc), tw(k, 'normal', 6.5 * sc)) + 9 * sc; });
      return H;
    }
    // una colonna di tabella: f = 'rows' (una riga per taglia) o 'cmp' (una riga per articolo e colore)
    function table(P, x, y, w, o, last, dry) {
      const fs = o.fs, lh = fs * PTMM * 1.18, pad = o.pad, small = Math.max(4.5, fs * 0.62), slh = small * PTMM * 1.2;
      const cw = o.f === 'rows' ? (HBP ? [0.38, 0.18, 0.1, 0.22, 0.12] : [0.46, 0.24, 0.12, 0.18]) : [0.38, 0.18, 0.32, 0.12], XQ = cw.length;
      const X = [x]; cw.forEach((c, i) => X.push(X[i] + c * w));
      const cx = i => X[i] + 1.2, cwid = i => cw[i] * w - 2.4;
      const hfs = Math.max(5, Math.min(8, fs * 0.62)); let yy = y;
      if (!dry) {
        font('bold', hfs); doc.setTextColor(0);
        const H0 = o.f === 'rows' ? (HBP ? ['NOME PRODOTTO', 'COLORE', 'TAGLIA', 'CODICE A BARRE', 'QUANTITÀ'] : ['NOME PRODOTTO', 'COLORE', 'TAGLIA', 'QUANTITÀ']) : ['NOME PRODOTTO', 'COLORE', 'TAGLIA E QUANTITÀ', 'TOTALE'];
        H0.forEach((t, i) => { const al = i === XQ - 1 ? 'right' : (o.f === 'rows' && i === 2 ? 'center' : 'left'); const tx = al === 'right' ? X[i + 1] - 1.2 : al === 'center' ? (X[i] + X[i + 1]) / 2 : cx(i); doc.text(pt(t), tx, yy + hfs * PTMM, { align: al, charSpace: 0.3 }); });
      }
      yy += hfs * PTMM + 1.8;
      if (!dry) { doc.setLineWidth(0.45); doc.setDrawColor(0); doc.line(x, yy, x + w, yy); }
      const codeOf = g => pt(gSub(g));
      P.forEach(g => {
        font('bold', fs); const nl = doc.splitTextToSize(pt(g.n), cwid(0)); font('normal', fs); const cl0 = doc.splitTextToSize(pt(g.c || '-'), cwid(1));
        const cd = o.code ? codeOf(g) : '';
        const nameH = nl.length * lh + (cd ? slh : 0), colH = cl0.length * lh;
        if (o.f === 'rows') {
          g.rows.forEach((r, i) => {
            const h = (i ? lh : Math.max(nameH, colH, lh)) + pad * 2;
            if (!dry) {
              doc.setDrawColor(i ? 185 : 0); doc.setLineWidth(i ? 0.15 : 0.35); doc.line(x, yy, x + w, yy);
              const ty = yy + pad + fs * PTMM * 0.82;
              if (!i) { font('bold', fs); doc.text(nl, cx(0), ty, { lineHeightFactor: 1.18 }); if (cd) { font('normal', small); doc.setTextColor(80); doc.text(cd, cx(0), ty + nl.length * lh - lh + slh + 0.2); doc.setTextColor(0); } font('normal', fs); doc.text(cl0, cx(1), ty, { lineHeightFactor: 1.18 }); }
              font('bold', fs); doc.text(pt(szLab(r.s)), (X[2] + X[3]) / 2, ty, { align: 'center' });
              if (HBP) { font('normal', fs * 0.95); doc.text(pt(r.e || ''), cx(3), ty); if (r.kf) { font('normal', small); doc.setTextColor(80); doc.text(pt(r.kf), cx(3), ty + slh); doc.setTextColor(0); } }
              font('bold', fs * 1.25); doc.text(r.q ? String(r.q) : '-', X[XQ] - 1.2, ty + fs * 0.05, { align: 'right' });
            }
            yy += h;
          });
        } else {
          // taglie affiancate «S 3  M 4», a capo se non ci stanno
          const zl = []; let line = [], lw = 0; const gap = fs * PTMM * 0.9;
          g.rows.forEach(r => { const a = pt(szLab(r.s)) + ' ', b = String(r.q), ww = tw(a, 'normal', fs) + tw(b, 'bold', fs); if (line.length && lw + ww > cwid(2)) { zl.push(line); line = []; lw = 0; } line.push([a, b, lw]); lw += ww + gap; });
          if (line.length) zl.push(line);
          const h = Math.max(nameH, colH, zl.length * lh, lh) + pad * 2;
          if (!dry) {
            doc.setDrawColor(150); doc.setLineWidth(0.2); doc.line(x, yy, x + w, yy);
            const ty = yy + pad + fs * PTMM * 0.82;
            font('bold', fs); doc.text(nl, cx(0), ty, { lineHeightFactor: 1.18 }); if (cd) { font('normal', small); doc.setTextColor(80); doc.text(cd, cx(0), ty + nl.length * lh - lh + slh + 0.2); doc.setTextColor(0); }
            font('normal', fs); doc.text(cl0, cx(1), ty, { lineHeightFactor: 1.18 });
            zl.forEach((ln, li) => ln.forEach(([a, b, off]) => { font('normal', fs); doc.text(a, cx(2) + off, ty + li * lh); font('bold', fs); doc.text(b, cx(2) + off + tw(a, 'normal', fs), ty + li * lh); }));
            font('bold', fs * 1.1); doc.text(String(tot(g.rows)), X[4] - 1.2, ty, { align: 'right' });
          }
          yy += h;
        }
      });
      if (last) {
        const tfs = Math.max(5, fs * 0.95), h = tfs * PTMM + pad * 2 + 1;
        if (!dry) { doc.setDrawColor(0); doc.setLineWidth(0.45); doc.line(x, yy, x + w, yy); font('bold', tfs); doc.text(pt(`Totale pezzi - carrello ${bName(box)}`), cx(0), yy + pad + 1 + tfs * PTMM * 0.82); font('bold', tfs * 1.15); doc.text(String(n), X[XQ] - 1.2, yy + pad + 1 + tfs * PTMM * 0.82, { align: 'right' }); }
        yy += h;
      } else if (!dry) { doc.setDrawColor(0); doc.setLineWidth(0.3); doc.line(x, yy, x + w, yy); }
      return yy - y;
    }
    function split(cols, f) {
      if (cols < 2) return [G];
      const wt = g => (f === 'cmp' ? 1 + Math.floor(g.rows.length / 5) : g.rows.length), tr = G.reduce((a, g) => a + wt(g), 0), parts = []; let cur = [], acc = 0;
      G.forEach(g => { cur.push(g); acc += wt(g); if (acc >= tr * (parts.length + 1) / cols && parts.length < cols - 1) { parts.push(cur); cur = []; } });
      parts.push(cur); return parts.filter(x => x.length);
    }
    function layout(o, dry) {
      let y = TOP; y += header(y, o.h, dry) + (o.h >= 30 ? 7 : 4);
      pNotes(box).forEach(x => {
        const nfs = o.h >= 30 ? 11 : o.h >= 24 ? 9.5 : 8.5, lh = nfs * PTMM * 1.25, pad = o.h >= 30 ? 2.4 : 1.6;
        font('bold', nfs); const L = doc.splitTextToSize(pt(x.t), W - 12);
        const h = L.length * lh + pad * 2;
        if (!dry) {
          const t = ncTint(x.c, 0.14), c = ncRgb(x.c);
          doc.setFillColor(t[0], t[1], t[2]); doc.roundedRect(M, y, W, h, 1.5, 1.5, 'F');
          doc.setFillColor(c[0], c[1], c[2]); doc.rect(M, y, 2.2, h, 'F');
          doc.setTextColor(0); font('bold', nfs); doc.text(L, M + 6, y + pad + nfs * PTMM * 0.85, { lineHeightFactor: 1.25 });
        }
        y += h + 2.5;
      });
      if (pNotes(box).length) y += 1.5;
      const parts = split(o.cols, o.f), gap = 5, cw = (W - gap * (parts.length - 1)) / parts.length;
      let hmax = 0; parts.forEach((P, i) => { hmax = Math.max(hmax, table(P, M + i * (cw + gap), y, cw, o, i === parts.length - 1, dry)); });
      return y + hmax;
    }
    const tries = [
      { f: 'rows', fs: 13, pad: 2.6, h: 34, cols: 1, code: 1 }, { f: 'rows', fs: 11.5, pad: 1.8, h: 34, cols: 1, code: 1 }, { f: 'rows', fs: 10, pad: 1.2, h: 27, cols: 1, code: 1 },
      { f: 'cmp', fs: 11, pad: 1.8, h: 27, cols: 1, code: 1 }, { f: 'cmp', fs: 9.5, pad: 1.2, h: 27, cols: 1, code: 1 }, { f: 'cmp', fs: 8.5, pad: 0.9, h: 20, cols: 1, code: 1 },
      { f: 'cmp', fs: 10, pad: 1.4, h: 24, cols: 2, code: 1 }, { f: 'cmp', fs: 9, pad: 1.1, h: 20, cols: 2, code: 1 }, { f: 'cmp', fs: 8.5, pad: 0.9, h: 20, cols: 2, code: 0 }, { f: 'cmp', fs: 8, pad: 0.8, h: 20, cols: 3, code: 0 }, { f: 'cmp', fs: 7.5, pad: 0.7, h: 20, cols: 3, code: 0 }
    ];
    for (let c = 3; c <= 4; c++) for (let fs = 7; fs >= 2.5; fs -= 0.5) tries.push({ f: 'cmp', fs, pad: Math.max(0.25, fs * 0.08), h: 20, cols: c, code: 0 });
    if (HBP) tries.forEach(t => { t.f = 'rows'; });
    const FOOT = 5;
    let pick = tries[tries.length - 1];
    for (const o of tries) { if (layout(o, true) <= BOT - FOOT) { pick = o; break; } }
    layout(pick, false);
    font('normal', 7); doc.setTextColor(90);
    doc.text(pt(`${bLabel(box)} · ${G.length} articoli · ${n} pezzi`), M, 210 - 6);
    doc.text(pt(`Stampato il ${new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`), M + W, 210 - 6, { align: 'right' });
    return doc;
  }
  function pdfOut(box, after, win) {
    const doc = pdfSheet(box), name = `${fileName(box)}.pdf`, blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
    const openTab = () => {
      if (win) { try { win.location.href = url; } catch (e) { win.close(); dl(); } return; }
      const w = window.open(url, '_blank'); if (!w) dl();
    };
    const dl = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    if (IOS) {
      let file = null; try { file = new File([blob], name, { type: 'application/pdf' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        if (win) win.close();
        navigator.share({ files: [file], title: fileName(box) }).catch(err => { if (!err || err.name !== 'AbortError') openTab(); });
        toast('Tocca «Stampa» nel menu che si apre');
        if (after) after(); return;
      }
    }
    openTab();
    toast(`Foglio del carrello ${bName(box)} aperto: stampalo da lì`);
    if (after) after();
  }
  /* v343: sul foglio (e nel PDF) ogni riga ha il suo codice a barre: messo a mano, del listino del fornitore o del prodotto salvato */
  function withCodes(box) {
    const items = (box.items || []).map(r => {
      if (r.e) return r;
      let e = '';
      if (r.np) { const p = npGet(r.np); e = (p && p.e) || ''; }
      else { const x = xOf(r.f, r.id, r.cc, r.s); e = (x && x.e) || (r.cc ? revOf(r.f, r.id, r.cc, r.s)[0] || '' : ''); }
      return e ? Object.assign({}, r, { e }) : r;
    });
    return Object.assign({}, box, { items });
  }
  function printBox(box, after) {
    // codici dei listini non ancora pronti (primi secondi dopo l'apertura): su computer si aspettano, poi si stampa
    if (!WEBKIT && BCM && !REVR && !printBox.w) { const p = revBuild(); if (p) { printBox.w = 1; p.then(() => { printBox.w = 0; printBox(box, after); }, () => { printBox.w = 0; printHtml(withCodes(box), after); }); return; } }
    box = withCodes(box);
    if (WEBKIT) {
      if (window.jspdf && window.jspdf.jsPDF) { try { pdfOut(box, after); } catch (e) { printHtml(box, after); } return; }
      // libreria non ancora pronta: la finestra si apre subito (dal tocco), il PDF arriva appena pronto
      const win = IOS ? null : window.open('', '_blank');
      loadPdf().then(() => pdfOut(box, after, win)).catch(() => { if (win) win.close(); printHtml(box, after); });
      return;
    }
    printHtml(box, after);
  }
  function printHtml(box, after) {
    let fr0 = document.getElementById('bx-pf');
    if (fr0) fr0.remove();
    fr0 = document.createElement('iframe'); fr0.id = 'bx-pf'; fr0.setAttribute('aria-hidden', 'true'); fr0.tabIndex = -1;
    fr0.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:1200px;border:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(fr0);
    const w = fr0.contentWindow, d = w.document;
    d.open(); d.write(sheetHtml(box)); d.close();
    try { fitOne(d, box); } catch (e) { /* foglio normale */ }
    let done = false;
    const t0 = document.title; document.title = fileName(box);
    const fin = () => { if (done) return; done = true; document.title = t0; if (after) after(); };
    try { w.addEventListener('afterprint', fin); } catch (e) { /* niente */ }
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* stampa non disponibile */ } setTimeout(fin, 800); }, 30);
  }
  // v340: il carrello in Excel (CSV con ; per Excel italiano): fornitore, codici, prodotto, colore, taglia, codice a barre, pezzi
  async function cartXls(h) {
    const box = h || { n: S.n, nm: S.nm, items: S.items }; if (!box.items || !box.items.length) return;
    try { await loadBc(); await revBuild(); } catch (e) { /* senza i codici dei listini */ }
    const cell = v => { const t = String(v ?? ''); return /[;"\n\r]/.test(t) || /^\d{8,}$/.test(t) ? `"${/^\d{8,}$/.test(t) ? '=""' + t + '""' : t.replace(/"/g, '""')}"` : t; };
    const rows = [['Carrello', 'Nome carrello', 'Fornitore', 'Codice articolo', 'Prodotto', 'Colore / versione', 'Codice colore', 'Taglia', 'Codice a barre', 'Codice fornitore', 'Pezzi']];
    groups(box.items).forEach(g => g.rows.forEach(r => {
      const x = r.np ? null : xOf(r.f, r.id, r.cc, r.s), e = r.e || (x && x.e) || (r.np ? '' : (revOf(r.f, r.id, r.cc, r.s)[0] || ''));
      rows.push([box.ti || box.n, box.nm || '', gSup(g), r.np ? (r.ci || r.cf || '') : (r.id || ''), r.n, r.c || '', r.cc || '', r.s === 'Pz' ? '' : (r.s || ''), e, r.kf || (x && x.k) || r.cf || '', r.q || '']);
    }));
    const csv = '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `${fileName(box)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(`File Excel del carrello ${bName(box)} scaricato`);
  }
  function remember(box) {
    const v = { n: box.n, t: box.t || Date.now(), items: slim(box.items), notes: box.notes || [], by: C.who || '', u: Date.now() }; if (box.ti) v.ti = box.ti; if (box.nm) v.nm = box.nm;
    if (DB()) { if (!dbPut('box:' + box.n, v)) toast('Il tuo accesso non permette di salvare i carrelli nel gestionale: restano su questo dispositivo'); }
    S.hist = S.hist.filter(h => h.n !== box.n); S.hist.push(canW() ? v : Object.assign({}, v, { u: 0 }));
    if (S.hist.length > 400) S.hist = S.hist.slice(-400);
    if (DB() && canW()) syncHist();
  }

  /* ---------- v337: chiudere (stampa), riaprire un carrello chiuso, eliminare ---------- */
  function closeCart(print) {
    if (!S.cid || !S.items.length) return;
    const old = S.ed ? S.hist.find(h => String(h.n) === String(S.ed)) : null;
    const box = { n: S.n, t: S.ed ? ((old && old.t) || S.ct || Date.now()) : Date.now(), items: JSON.parse(JSON.stringify(S.items)), notes: JSON.parse(JSON.stringify(S.notes || [])) };
    if (String(S.nm || '').trim()) box.nm = S.nm.trim();
    // una vecchia scatola con titolo riaperta diventa un carrello numerato: la versione con titolo si toglie
    if (isTid(S.ed)) { if (DB()) dbDel(['box:' + S.ed]); S.hist = S.hist.filter(h => h.n !== S.ed); }
    remember(box);
    const wasEd = !!S.ed; cartDel(S.cid); resetCur(); saveLocal();
    view = 'carts'; ctab = 'open'; reSide(); refreshBadges();
    const msg = `Carrello ${box.n} ${wasEd ? 'aggiornato' : 'chiuso'} · lo trovi in «Chiusi»`;
    if (print) printBox(box, () => toast(msg)); else toast(msg);
  }
  async function editBox(i) {
    const h = S.hist[i]; if (!h) return;
    const ex = cartsAll().find(c => String(c.ed) === String(h.n));
    if (ex) { if (ex.id === S.cid) { view = 'box'; reSide(); return; } takeCart(ex.id); return; }
    const prev = S.cid && (S.items.length || (S.notes || []).length) ? S.n : 0;
    releaseCart();
    S.cid = newId(); S.ct = h.t || Date.now(); S.ed = h.n; S.n = isTid(h.n) ? nextN() : +h.n; S.nm = h.nm || h.ti || '';
    S.items = JSON.parse(JSON.stringify(h.items)); S.notes = JSON.parse(JSON.stringify(h.notes || [])); S.cw = 0; S.take = Date.now(); S.at = 0; draftLast = ''; noteEd = null;
    cartWrite(true); saveLocal(); view = 'box'; reSide(); refreshBadges();
    if (window.matchMedia('(max-width:760px)').matches) { mob = true; root.classList.add('mob'); }
    toast(`Carrello ${S.n} riaperto: modifica o aggiungi, poi «Stampa e chiudi»${prev ? ` · il ${prev} resta aperto` : ''}`);
  }
  async function delBox(i) {
    const h = S.hist[i]; if (!h) return;
    const ok = await ask(`Eliminare il carrello ${bName(h)}?`, `${tot(h.items)} pezzi · ${groups(h.items).length} articoli. Non si può annullare.`, 'Elimina', true);
    if (!ok) return;
    if (DB()) dbDel(['box:' + h.n]);
    const k = S.hist.indexOf(h); if (k >= 0) S.hist.splice(k, 1);
    if (String(S.ed) === String(h.n)) { S.ed = 0; saveNow(); }
    saveLocal(); reSide(); toast(`Carrello ${bName(h)} eliminato`);
  }
  // nomi nei pulsanti «Aggiungi alla scatola …» mentre si scrive il titolo (senza ridisegnare il pannello)
  function reNames() {
    if (!root) return;
    const a = root.querySelector('[data-bx="add"]'); if (a) a.lastChild.textContent = `Aggiungi ${alC()}`;
    const fb = root.querySelector('#bx-fsub'); if (fb) fb.textContent = `Aggiungi ${alC()}`;
    pnLabels(); pnBadges();
    const m = root.querySelector('#bx-mbar'); if (m) m.innerHTML = mbarHtml();
  }

  /* ---------- aggiornamenti mirati della scatola ---------- */
  function reSide() {
    if (!root) return;
    const r = root.querySelector('#bx-r'); if (r) { const sc = r.querySelector('.bx-rows'), top = sc ? sc.scrollTop : 0; r.innerHTML = sideHtml(); const s2 = r.querySelector('.bx-rows'); if (s2) s2.scrollTop = top; }
    const m = root.querySelector('#bx-mbar'); if (m) m.innerHTML = mbarHtml();
    markCur();
    const fb = root.querySelector('#bx-fsub'); if (fb) fb.textContent = `Aggiungi ${alC()}`;
    const a = root.querySelector('[data-bx="add"]'); if (a) a.lastChild.textContent = `Aggiungi ${alC()}`;
    pnLabels(); pnBadges();
    const hn = root.querySelector('#bx-hn'); if (hn) hn.textContent = cartCountTxt();
    refreshBadges();
  }
  // + / − su una riga: cambia solo i numeri, la lista non si ridisegna (foto ferme)
  function setRowQ(key, q2) {
    const r = S.items.find(x => rowKey(x) === key); if (!r) return;
    q2 = Math.max(0, Math.round(q2 || 0));
    if (!q2) { S.items.splice(S.items.indexOf(r), 1); save(); reSide(); return; }
    r.q = q2; save();
    if (!root) return;
    const inp = root.querySelector(`[data-bxri="${CSS.escape(key)}"]`); if (inp && document.activeElement !== inp) inp.value = q2;
    const mb = root.querySelector(`[data-bxrq="${CSS.escape(key)}"][data-d="-1"]`); if (mb) { const one = q2 <= 1; mb.classList.toggle('rm', one); mb.setAttribute('aria-label', one ? 'Togli la taglia' : 'Meno'); mb.innerHTML = one ? BIN : MINUS; }
    const g = root.querySelector(`.bx-g[data-g="${CSS.escape(gKey(r))}"] [data-gq]`); if (g) g.textContent = S.items.reduce((a, x) => a + (gKey(x) === gKey(r) ? x.q : 0), 0);
    const tp = root.querySelector('#bx-tp'); if (tp) tp.textContent = tot(S.items);
    const mt = root.querySelector('#bx-mbt'); if (mt) mt.textContent = `${tot(S.items)} pezzi · ${groups(S.items).length} articoli`;
    refreshBadges();
  }
  function setNum(v, dir) {
    if (S.ed) { reSide(); return; }
    let n = Math.max(1, parseInt(v, 10) || 1);
    if (dir) { let g = 0; while (numUsed(n) && n > 0 && g++ < 999) n += dir; if (n < 1) { reSide(); return; } }
    if (numUsed(n)) { toast(`Il numero ${n} è già di un altro carrello`); reSide(); return; }
    S.n = n; save(); reSide();
  }

  /* ---------- eventi ---------- */
  function onClick(e) {
    if (e.target.id === 'bx-ov') { closeDet(); return; }
    const b = e.target.closest('button'); if (!b || !root.contains(b) || b.disabled) return;
    const d = b.dataset;
    if (d.bxpin) {
      const on = togglePin(d.bxpin), nm = supN(d.bxpin); reBar();
      root.querySelectorAll(`.bx-pkp[data-bxpin="${d.bxpin}"]`).forEach(p => { p.classList.toggle('on', on); p.setAttribute('aria-pressed', on); p.title = on ? 'Togli dalla barra' : 'Fissa nella barra'; });
      toast(on ? `${nm} fissato nella barra` : `${nm} tolto dalla barra`); return;
    }
    if (d.bxbc != null) { bcForm(d.bxbc); return; }
    if (d.bxbcin != null && det) { const c0 = curCol(), sz = d.bxbcin, x = xOf(sup, det.id, c0[0], sz) || {}, e = x.e || revOf(sup, det.id, c0[0], sz)[0] || ''; bmCart(det, c0, sz, e, x.k || ''); reBc(); beep(true); toast(`${det.n}${sz !== 'Pz' && sz !== 'TU' ? ' · ' + sz : ''} messo ${nelC()}`); return; }
    if (d.bxsup) { root.querySelectorAll('.bx-pk').forEach(x => x.remove()); useSup(d.bxsup); if (d.bxsup === sup) { if (grp || q) { grp = ''; q = ''; cl = ''; render(); } return; } sup = d.bxsup; grp = ''; q = ''; cl = ''; lim = 30; render(); barToSel(); return; }
    if (d.bxgrp) { grp = d.bxgrp; cl = ''; lim = 30; list(); return; }
    if (d.bxcl != null) { cl = d.bxcl; lim = 30; list(); return; }
    if (d.bxopen) { if (d.bxk) openFrom(d.bxk, d.bxopen); else openDet(d.bxopen); return; }
    if (d.bxgf != null) { gf = d.bxgf; lim = 30; globalList(); return; }
    if (d.bxcol) { setCol(d.bxcol); return; }
    if (d.bxsq) { const s = d.bxsq; qty[s] = Math.max(0, (qty[s] || 0) + (+d.d)); const c = b.closest('.bx-mc'); c.querySelector('input').value = qty[s] || ''; c.classList.toggle('has', !!qty[s]); updDetSum(); return; }
    if (d.bxrq) { const r = S.items.find(x => rowKey(x) === d.bxrq); if (r) setRowQ(d.bxrq, r.q + (+d.d)); return; }
    if (d.bxrdel) { S.items = S.items.filter(x => rowKey(x) !== d.bxrdel); save(); reSide(); return; }
    if (d.bxhx) { const h = S.hist[+d.bxhx]; if (h) cartXls(h); return; }
    if (d.bxgdel) { S.items = S.items.filter(x => gKey(x) !== d.bxgdel); save(); reSide(); return; }
    if (d.bxhp) { const h = S.hist[+d.bxhp]; if (h) printBox(h); return; }
    if (d.bxho) { editBox(+d.bxho); return; }
    if (d.bxtake) { takeCart(d.bxtake); return; }
    if (d.bxcd) { delCart(d.bxcd); return; }
    if (d.bxcv) { cOpen = cOpen === d.bxcv ? '' : d.bxcv; reSide(); return; }
    if (d.bxct) { ctab = d.bxct; cOpen = ''; reSide(); return; }
    if (d.bxhd) { delBox(+d.bxhd); return; }
    if (d.bxne != null) { const i = +d.bxne, x = (S.notes || [])[i]; if (!x) return; noteEd = i; noteDr = { t: x.t, c: x.c, p: !!x.p }; reNotes(true); return; }
    if (d.bxnc) { noteRead(); if (noteDr) noteDr.c = d.bxnc; reNotes(true); return; }
    if (d.fdel) { fr.splice(+d.fdel, 1); if (!fr.length) fr = [{ s: '', q: '' }]; redrawSl(); return; }
    // v336: Linea libera · prodotti salvati
    if (d.bxlv) { if (d.bxlv === lv) return; lv = d.bxlv; try { localStorage.setItem(LV_KEY, lv); } catch (x) { /* niente */ } if (lv === 'np') pnOpen = ''; pnQty = {}; reFree(true, fine() && lv !== 'np' ? '[name="n"]' : ''); return; }
    if (d.bxpn) { pnToggle(d.bxpn); return; }
    if (d.bxpnq) { const cur = pnQty[d.bxpnq] || 0; pnSetQ(d.bxpnq, cur + (+d.d)); return; }
    if (d.bxpnadd) { pnAdd(d.bxpnadd); return; }
    if (d.bxpne) { const p = npGet(d.bxpne); if (!p) return; pnEd = p.id; pnDr = { n: p.n || '', f: p.f || '', cf: p.cf || '', ci: p.ci || '', e: p.e || '', c: p.c || '', tg: (p.tg || []).join(', '), nt: p.nt || '' }; pnQty = {}; lv = 'new'; reFree(true, fine() ? '[name="n"]' : ''); return; }
    switch (d.bx) {
      case 'pnnew': case 'pnnewq': pnEd = null; pnDr = PN0(); if (d.bx === 'pnnewq') pnDr.n = pnQ.trim().slice(0, 120); pnQty = {}; lv = 'new'; try { localStorage.setItem(LV_KEY, lv); } catch (x) { /* niente */ } reFree(true, '[name="n"]'); break;
      case 'pncancel': pnEd = null; pnDr = null; pnQty = {}; lv = 'np'; try { localStorage.setItem(LV_KEY, lv); } catch (x) { /* niente */ } reFree(true); break;
      case 'pndel': { const p = npGet(pnEd); if (!p) return; const k = npIn(p.id); ask(`Eliminare «${p.n}»?`, `Lo tolgo dai prodotti salvati.${k ? ` I ${k} pezzi già nel carrello restano.` : ''} I carrelli chiusi non cambiano.`, 'Elimina', true).then(ok => { if (!ok) return; npDel(p.id); pnEd = null; pnDr = null; pnQty = {}; lv = 'np'; reFree(true); toast(`«${p.n}» eliminato dai prodotti`); }); break; }
      case 'pnunk': { const e0 = unkFresh(), i = root.querySelector('#bx-pnf [name="e"]'); if (e0 && i) { i.value = e0; i.classList.remove('bad'); if (pnDr) pnDr.e = e0; } const u = root.querySelector('#bx-pnu'); if (u) u.innerHTML = ''; break; }
      case 'pnscan': scanCamera({ title: 'Codice a barre del prodotto', hint: 'Inquadra il codice a barre del prodotto', multi: false, onCode: c => { const i = root && root.querySelector('#bx-pnf [name="e"]'); if (!i) return { ok: false, msg: 'Modulo chiuso' }; i.value = String(c).replace(/\D/g, ''); i.classList.remove('bad'); if (pnDr) pnDr.e = i.value; const u = root.querySelector('#bx-pnu'); if (u) u.innerHTML = ''; return { ok: true, msg: 'Codice inserito' }; } }); break;
      case 'close': close(); break;
      case 'noteadd': noteEd = 'new'; noteDr = { t: '', c: 'giallo', p: false }; reNotes(true); break;
      case 'notecancel': noteEd = null; noteDr = null; reNotes(); break;
      case 'notesave': { noteRead(); const t0 = (noteDr && noteDr.t || '').trim(); if (!t0) { toast('Scrivi il testo della nota'); return; } S.notes = S.notes || []; const v = { t: t0.slice(0, 300), c: noteDr.c, p: !!noteDr.p }; if (noteEd === 'new') S.notes.push(v); else S.notes[noteEd] = v; noteEd = null; noteDr = null; saveNow(); reNotes(); reSide(); break; }
      case 'notedel': ask('Eliminare la nota?', '', 'Elimina', true).then(ok => { if (!ok) return; S.notes.splice(noteEd, 1); noteEd = null; noteDr = null; saveNow(); reSide(); }); break;
      case 'scan': scanCamera(); break;
      case 'sups': supPicker(); break;
      case 'gun': gunPanel(); break;
      case 'bm': { const on = !bm(); if (det) closeDet(); if (root.querySelector('#bx-ov')) return; setBm(on); render(); barToSel(); toast(on ? 'Modalità codici a barre: cerca il prodotto e mettigli il codice' : 'Modalità codici a barre chiusa'); if (on) setTimeout(() => { const qi = root && root.querySelector('#bx-q'); if (qi) try { qi.focus(); } catch (x) { /* niente */ } }, 50); break; }
      case 'bmdone': bmDone(); break;
      case 'xls': cartXls(); break;
      case 'bctog': bcOpen = !bcOpen; reBc(); break;
      case 'pkclose': root.querySelectorAll('.bx-pk').forEach(x => x.remove()); break;
      case 'groups': grp = ''; q = ''; cl = ''; { const qi = root.querySelector('#bx-q'); if (qi) qi.value = ''; } list(); break;
      case 'more': lim += 30; list(true); break;
      case 'carts': view = view === 'carts' && S.cid ? 'box' : 'carts'; if (view === 'carts') { ctab = 'open'; cOpen = ''; } if (window.matchMedia('(max-width:760px)').matches) { mob = true; root.classList.add('mob'); } reSide(); break;
      case 'cartback': view = 'box'; reSide(); break;
      case 'newcart': newCartUi(); break;
      case 'mob': mob = !mob; view = 'box'; root.classList.toggle('mob', mob); reSide(); break;
      case 'nm': setNum(S.n - 1, -1); break;
      case 'np': setNum(S.n + 1, 1); break;
      case 'dclose': closeDet(); break;
      case 'slAdd': fr.push({ s: '', q: '' }); redrawSl(true); break;
      case 'clear': ask(`Svuotare il carrello ${cName()}?`, `Tolgo tutti gli articoli (${tot(S.items)} pezzi)${(S.notes || []).length ? ' e le note' : ''}. I carrelli chiusi restano.`, 'Svuota', true).then(ok => { if (!ok) return; S.items = []; S.notes = []; noteEd = null; saveNow(); reSide(); toast(`Carrello ${cName()} svuotato`); }); break;
      case 'hdelall': ask('Eliminare tutti i carrelli chiusi?', `Elimino ${S.hist.length} carrelli dall'elenco. Non si può annullare.`, 'Elimina tutti', true).then(ok => { if (!ok) return; if (DB()) dbDel(S.hist.map(h => 'box:' + h.n)); S.hist = []; if (S.ed) S.ed = 0; saveNow(); reSide(); toast('Carrelli chiusi eliminati'); }); break;
      case 'edcancel': { const n0 = S.n; ask(`Annullare le modifiche al carrello ${n0}?`, 'Il carrello chiuso resta com\'era.', 'Annulla modifiche', true).then(ok => { if (!ok) return; if (S.cw) cartDel(S.cid); resetCur(); saveLocal(); view = 'carts'; ctab = 'closed'; reSide(); refreshBadges(); toast('Modifiche annullate'); }); break; }
      case 'add': addPending(); break;
      case 'print': { if (!S.items.length) return; const box = { n: S.n, t: Date.now(), items: JSON.parse(JSON.stringify(S.items)), notes: JSON.parse(JSON.stringify(S.notes || [])) }; if (String(S.nm || '').trim()) box.nm = S.nm.trim(); printBox(box); break; }
      case 'printclose': closeCart(true); break;
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'bx-q') { clearTimeout(qT); qT = setTimeout(() => { q = t.value; lim = 30; cl = ''; gf = ''; list(); }, 160); return; }
    if (t.id === 'bx-nmi') { S.nm = t.value.replace(/\s+/g, ' ').slice(0, 60); save(); const m = root.querySelector('#bx-mbar'); if (m) m.innerHTML = mbarHtml(); return; }
    if (t.id === 'bx-devn') { const v = t.value.replace(/\s+/g, ' ').trim().slice(0, 30); try { if (v && v !== devAuto()) localStorage.setItem('cdc_box_devn', v); else localStorage.removeItem('cdc_box_devn'); } catch (x) { /* niente */ } if (S.cid) draftDb(); return; }
    if (t.dataset.bxsi != null) { const s = t.dataset.bxsi; qty[s] = Math.max(0, parseInt(t.value, 10) || 0); t.closest('.bx-mc').classList.toggle('has', !!qty[s]); updDetSum(); return; }
    if (t.dataset.bxri != null) { const v = parseInt(t.value, 10); if (v > 0) setRowQ(t.dataset.bxri, v); return; }
    if (t.id === 'bx-pnq') { clearTimeout(qT); qT = setTimeout(() => { pnQ = t.value; pnOpen = ''; pnQty = {}; rePnList(); }, 120); return; }
    if (t.dataset.bxpnqi != null) { pnSetQ(t.dataset.bxpnqi, t.value, t); return; }
    if (t.form && t.form.id === 'bx-pnf' && t.name) {
      t.classList.remove('bad');
      if (pnDr) pnDr[t.name] = t.value;
      if (t.name === 'tg') { const el = root.querySelector('#bx-pnqf'); if (el) { const sz = tgList(t.value), L = sz.length ? sz : ['Pz']; Object.keys(pnQty).forEach(k => { if (!L.includes(k)) delete pnQty[k]; }); el.innerHTML = pnGrid(L); pnLabels(); } }
      return;
    }
    if (t.dataset.fs != null) { fr[+t.dataset.fs].s = t.value; return; }
    if (t.dataset.fq != null) { fr[+t.dataset.fq].q = t.value; }
  }
  function onChange(e) {
    const t = e.target;
    if (t.id === 'bx-num') { setNum(t.value); return; }
    if (t.dataset.bxri != null) setRowQ(t.dataset.bxri, parseInt(t.value, 10) || 0);
  }
  function onSubmit(e) {
    if (e.target.id === 'bx-pnf') { e.preventDefault(); const sb = root.querySelector('#bx-pnsub'); if (sb && sb.disabled) return; if (sb) sb.disabled = true; pnSave(e.target).catch(() => toast('Non sono riuscito a salvare il prodotto: riprova')).finally(() => { const b2 = root && root.querySelector('#bx-pnsub'); if (b2) b2.disabled = false; }); return; }
    if (e.target.id !== 'bx-free') return; e.preventDefault();
    const f = e.target.elements, n = f.n.value.trim(), c = cap(f.c.value), id = f.cod.value.trim();
    const rows = fr.map(r => ({ s: String(r.s || '').trim().toUpperCase(), q: parseInt(r.q, 10) || 0 })).filter(r => r.q > 0);
    if (!n) { f.n.focus(); return; }
    if (!rows.length) { toast('Scrivi i pezzi di almeno una taglia'); const x = root.querySelector('[data-fq]'); if (x) x.focus(); return; }
    rows.forEach(r => addRow({ f: 'libera', id, n, c, s: r.s, q: r.q }));
    if (!S.names.some(x => norm(x) === norm(n))) S.names.unshift(n); S.names = S.names.slice(0, 300);
    if (c && !S.cols.some(x => norm(x) === norm(c))) S.cols.unshift(c); S.cols = S.cols.slice(0, 150);
    if (canW()) dbPut('box:s', { names: S.names.slice(0, 300), cols: S.cols.slice(0, 150) });
    saveNow(); reSide();
    const k = rows.reduce((a, r) => a + r.q, 0);
    try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* niente */ }
    toast(`${k} ${k === 1 ? 'pezzo' : 'pezzi'} di «${n}» aggiunti ${alC()}`);
    fr = [{ s: '', q: '' }]; f.n.value = ''; f.c.value = ''; f.cod.value = ''; redrawSl();
    const dn = root.querySelector('#bx-dl-n'); if (dn) dn.innerHTML = S.names.map(x => `<option value="${esc(x)}">`).join('');
    const dc = root.querySelector('#bx-dl-c'); if (dc) dc.innerHTML = S.cols.map(x => `<option value="${esc(x)}">`).join('');
    f.n.focus();
  }
  function onKey(e) {
    if (!root) return;
    if (root.querySelector('.bx-ask')) return;
    if (e.key === 'Escape' && root.querySelector('.bx-pk')) { root.querySelectorAll('.bx-pk').forEach(x => x.remove()); return; }
    // v330: Invio sulla quantità di una taglia = aggiungi alla scatola (comodo in «Solo vista»)
    if (e.key === 'Enter' && det && e.target.dataset && e.target.dataset.bxsi != null) { e.preventDefault(); const s = e.target.dataset.bxsi, v = Math.max(0, Math.round(+e.target.value || 0)); if (v) qty[s] = v; if (selN() > 0) { addPending(); const qi = root.querySelector('#bx-q'); if (qi && gun().m === 'vista') setTimeout(() => { try { qi.focus({ preventScroll: true }); } catch (x) { /* niente */ } }, 30); } return; }
    if (e.key === 'Escape') { if (det) closeDet(); else if (mob) { mob = false; root.classList.remove('mob'); } else close(); return; }
    const t = e.target;
    // v336: Invio nel modulo del prodotto = campo successivo (non salva per sbaglio); sui pezzi = salva. Nell'elenco: Invio sui pezzi = aggiungi
    if (e.key === 'Enter' && t.dataset && t.dataset.bxpnqi != null) { e.preventDefault(); const it = t.closest('.bx-pni'); if (it) { pnSetQ(t.dataset.bxpnqi, t.value, t); pnAdd(it.dataset.pn); } else if (t.form) { if (t.form.requestSubmit) t.form.requestSubmit(); else onSubmit({ target: t.form, preventDefault() {} }); } return; }
    if (e.key === 'Enter' && t.id === 'bx-pnq') { e.preventDefault(); const L = root.querySelectorAll('.bx-pni'); if (L.length === 1) pnToggle(L[0].dataset.pn); else t.blur(); return; }
    if (e.key === 'Enter' && t.form && t.form.id === 'bx-pnf' && t.tagName === 'INPUT') { e.preventDefault(); const F = [...t.form.querySelectorAll('input,textarea')].filter(x => !x.disabled && x.offsetParent), i = F.indexOf(t); if (i >= 0 && F[i + 1]) F[i + 1].focus(); else t.blur(); return; }
    if (e.key === 'Enter' && t.id === 'bx-q') { const v = t.value.trim(); if (/^\d{8,14}$/.test(v)) { e.preventDefault(); t.value = ''; q = ''; goCode(v); return; } t.blur(); return; }
    // Invio sui pezzi dell'ultima taglia della linea libera = nuova riga taglia
    if (e.key === 'Enter' && t.dataset && t.dataset.fq != null && +t.dataset.fq === fr.length - 1 && fr[fr.length - 1].q) { e.preventDefault(); fr.push({ s: '', q: '' }); redrawSl(true); }
  }
  // collegamenti anticipati ai siti delle foto (la prima foto arriva prima)
  function preconnect() {
    ['https://www.jamesross.it', 'https://www.payperwear.com'].forEach(h => { if (document.querySelector(`link[data-bxpc="${h}"]`)) return; const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = ''; l.dataset.bxpc = h; document.head.appendChild(l); });
  }

  function openBox(ctx) {
    if (root) return;
    C = ctx && typeof ctx === 'object' ? ctx : {};
    try { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); } catch (e) { /* niente */ } // v330: la pistola non scrive nei campi del gestionale sotto
    try { const L = C.sups ? C.sups() : null; if (Array.isArray(L) && L.length) SUP = [...L.filter(s => s && s.k && s.file && s.k !== 'libera'), SUP0[2]]; else SUP = SUP0.slice(); } catch (e) { SUP = SUP0.slice(); }
    if (!SUP.some(s => s.k === sup)) sup = 'jrc';
    if (!document.getElementById('bx-css')) { const st = document.createElement('style'); st.id = 'bx-css'; st.textContent = BXCSS; document.head.appendChild(st); }
    preconnect();
    if (WEBKIT) setTimeout(() => loadPdf().catch(() => {}), 300);
    S = load(); view = 'box'; mob = false; det = null; qty = {}; fr = [{ s: '', q: '' }];
    try { dbInit(); } catch (e) { /* resta l'archivio del dispositivo */ }
    root = document.createElement('div'); root.setAttribute('aria-label', 'Inventario');
    document.body.appendChild(root);
    // foto: dissolvenza quando arriva, simbolo se non si carica
    root.addEventListener('load', e => { const t = e.target; if (t.tagName === 'IMG') { t.classList.add('ok'); SEEN.add(t.dataset.csrc || t.getAttribute('src')); } }, true);
    root.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.parentNode) { t.parentNode.innerHTML = PH; } }, true);
    root.addEventListener('focusin', e => { const t = e.target; if (t.tagName === 'INPUT' && t.type === 'number') setTimeout(() => { try { t.select(); } catch (x) { /* niente */ } }, 0); });
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onScanKey, true);
    document.addEventListener('focusin', onFocusOut, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('pagehide', () => { saveNow(); draftFlush(); }); document.addEventListener('visibilitychange', () => { saveNow(); if (document.hidden) draftFlush(); });
    document.documentElement.style.overflow = 'hidden';
    view = S.cid ? 'box' : 'carts'; ctab = 'open'; cOpen = '';
    render();
    if (openMsg) setTimeout(() => toast(openMsg), 300);
    // catalogo dell'altro fornitore in sottofondo: cambiando fornitore è già pronto
    setTimeout(() => pins().slice(0, 4).forEach(k => loadCat(k).catch(() => {})), 600);
    setTimeout(() => loadBc().then(() => revBuild()).catch(() => {}), 900); // v331: codici pronti e elenco inverso preparato nei momenti liberi
  }
  // v330: i campi del gestionale sotto la sezione non prendono il cursore (la pistola scriverebbe lì)
  function onFocusOut(e) { if (root && e.target && e.target !== document.body && !root.contains(e.target) && !e.target.closest('.scan, #scan, [class*="scan"]')) { try { e.target.blur(); } catch (x) { /* niente */ } } }
  function close() {
    if (!root) return;
    saveNow(); draftFlush();
    document.removeEventListener('keydown', onScanKey, true);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('focusin', onFocusOut, true);
    root.remove(); root = null; det = null; document.documentElement.style.overflow = '';
    try { C.onClose && C.onClose(); } catch (e) { /* niente */ }
  }
  window.CDC_BOX = { open: openBox, close, sync: () => { try { remoteSync(); } catch (e) { /* niente */ } }, isOpen: () => !!root, pdf: box => loadPdf().then(() => pdfSheet(box)), bc: () => loadBc().then(m => [...m.entries()]) };
})();
