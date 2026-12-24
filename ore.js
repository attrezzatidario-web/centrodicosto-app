/* Centro di Costo — ore.js (v349): calcoli delle presenze, uguali per Dipendenti, app Presenze e Dashboard.
   window.CDC_ORE: giorni festivi e lavorativi, turni (anche oltre la mezzanotte), saldo di ferie e permessi. */
(() => {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addD = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
  const tmin = t => { const [h, m, s] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0) + (s || 0) / 60; };
  const gio = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / 864e5); };
  const ass = (data, ora) => gio(data) * 1440 + tmin(ora); // minuti assoluti: si possono sottrarre anche tra giorni diversi
  const MAX_T = 16 * 60; // un turno più lungo di 16 ore è un'uscita dimenticata
  const N = v => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; };

  /* ---------- giorni festivi ---------- */
  const FISSE = { '01-01': 'Capodanno', '01-06': 'Epifania', '04-25': 'Festa della Liberazione', '05-01': 'Festa del Lavoro', '06-02': 'Festa della Repubblica', '08-15': 'Ferragosto', '11-01': 'Ognissanti', '12-08': 'Immacolata', '12-25': 'Natale', '12-26': 'Santo Stefano' };
  const PQ = {};
  function pasquetta(y) { // lunedì dell'Angelo (calcolo gregoriano della Pasqua)
    if (PQ[y]) return PQ[y];
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), me = Math.floor((h + l - 7 * m + 114) / 31), gg = (h + l - 7 * m + 114) % 31 + 1;
    return (PQ[y] = ymd(new Date(y, me - 1, gg + 1)));
  }
  // nome della festa, oppure ''. set = Config «pzSet»: patrono «MM-GG», feste: false = nei festivi si lavora
  function festa(s, set) {
    s = String(s).slice(0, 10); const y = +s.slice(0, 4), md = s.slice(5);
    if (FISSE[md]) return FISSE[md];
    if (md === '10-04' && y >= 2026) return 'San Francesco'; // festa nazionale dal 2026 (legge 151/2025)
    if (s === pasquetta(y)) return 'Lunedì dell\'Angelo';
    return set && set.patrono && md === set.patrono ? 'Santo patrono' : '';
  }
  function lavorativo(s, set) { const g = parseD(s).getDay(), S = set || {}; return !(g === 0 || (g === 6 && !(S.giorni >= 6))) && (S.feste === false || !festa(s, S)); }
  function giorniLav(dal, al, set) { let n = 0; if (!dal || !al) return 0; for (let d = String(dal).slice(0, 10), i = 0; d <= al && i < 800; d = addD(d, 1), i++) if (lavorativo(d, set)) n++; return n; }

  /* ---------- turni ----------
     P = timbrature di un dipendente ({ data, ora, tipo: in | pausa | rientro | out }); ora0 = { oggi, min } adesso.
     Un turno comincia con l'entrata e finisce con l'uscita, anche il giorno dopo: le ore vanno nel giorno in cui comincia.
     Restituisce Map giorno → { min, pause, L, last, open, anom, first, end } */
  function turni(P, ora0) {
    const D = new Map(), adesso = ora0 ? gio(ora0.oggi) * 1440 + ora0.min : null; let cur = null;
    const g = day => { let w = D.get(day); if (!w) D.set(day, w = { min: 0, pause: 0, L: [], open: false, anom: false }); return w; };
    const L = P.map(p => ({ p, day: String(p.data).slice(0, 10), t: ass(p.data, p.ora) })).sort((a, b) => a.t - b.t);
    L.forEach(({ p, day, t }) => {
      // comincia un turno nuovo: con un'entrata, dopo troppe ore, oppure in un altro giorno se il turno di prima è già chiuso
      if (p.tipo === 'in' || !cur || t - cur.start > MAX_T || (cur.fine && day !== cur.ult)) cur = { day, start: t, st: null, pst: null };
      const w = g(cur.day); w.L.push(p); cur.ult = day; cur.fine = p.tipo === 'out';
      if (p.tipo === 'in' || p.tipo === 'rientro') { if (cur.pst != null) { w.pause += t - cur.pst; cur.pst = null; } cur.st = t; }
      else { if (cur.st != null) { w.min += t - cur.st; cur.st = null; } cur.pst = p.tipo === 'pausa' ? t : null; }
      w.cur = cur;
    });
    D.forEach(w => {
      const c = w.cur; w.last = w.L[w.L.length - 1].tipo; w.first = w.L.find(p => p.tipo === 'in'); w.end = [...w.L].reverse().find(p => p.tipo === 'out');
      const corso = c === cur && adesso != null && adesso >= c.start - 5 && adesso - c.start <= MAX_T; // turno ancora in corso
      if (c.st != null) { w.open = true; if (corso) w.min += Math.max(0, adesso - c.st); else w.anom = true; }
      else if (c.pst != null && corso) w.pause += Math.max(0, adesso - c.pst);
      w.corso = corso && !c.fine; delete w.cur;
    });
    return D;
  }
  // a mano: di un elenco di timbrature scritte per il giorno «day» dice quali sono del giorno dopo (quelle con un orario prima della prima entrata)
  function dateTurno(L, day) {
    const inn = L.filter(p => p.tipo === 'in' && p.ora).map(p => tmin(p.ora)); if (!inn.length) return L.map(() => day);
    const primo = Math.min(...inn), dopo = addD(day, 1); return L.map(p => p.tipo !== 'in' && p.ora && tmin(p.ora) < primo ? dopo : day);
  }
  // cosa si può timbrare adesso (stessa regola del server): dopo un'entrata di ieri ancora aperta si può uscire oppure cominciare un turno nuovo
  const NEXT = { '': ['in'], out: ['in'], in: ['pausa', 'out'], rientro: ['pausa', 'out'], pausa: ['rientro', 'out'] };
  function stato(P, ora0) {
    const T = turni(P, ora0), oggi = T.get(ora0.oggi); if (oggi) return { stato: oggi.last, next: NEXT[oggi.last] || ['in'], day: ora0.oggi, w: oggi };
    const ieri = T.get(addD(ora0.oggi, -1)); if (ieri && ieri.corso) return { stato: ieri.last, next: [...(NEXT[ieri.last] || []).slice().reverse(), 'in'], day: addD(ora0.oggi, -1), w: ieri, notte: true };
    return { stato: '', next: ['in'], day: ora0.oggi, w: null };
  }

  /* ---------- saldo di ferie e permessi di un anno ----------
     d = scheda del dipendente, A = sue assenze, res = residuo portato dall'anno prima { f: giorni, p: ore }.
     Un'assenza a cavallo di due anni conta in ognuno i suoi giorni. */
  function saldo(d, A, y, set, res) {
    y = String(y); const as = /^\d{4}-\d\d-\d\d/.test(String(d.assunzione || '')) && String(d.assunzione).slice(0, 4) === y ? parseD(d.assunzione) : null, k = as ? (12 - as.getMonth()) / 12 : 1, r1 = v => Math.round(v * 10) / 10;
    const pf = N(res && res.f), pp = N(res && res.p), fa0 = r1((N(d.ferie) || 26) * k), pa0 = r1((N(d.permessi) || 32) * k), i0 = y + '-01-01', i1 = y + '-12-31';
    const gg = a => { const da = String(a.dal).slice(0, 10), al = String(a.al || a.dal).slice(0, 10); return al < i0 || da > i1 ? 0 : giorniLav(da < i0 ? i0 : da, al > i1 ? i1 : al, set); };
    const sum = (f, v) => A.filter(f).reduce((s, a) => s + v(a), 0);
    const fg = sum(a => a.tipo === 'ferie' && a.stato === 'approvata', gg), fa = sum(a => a.tipo === 'ferie' && a.stato === 'attesa', gg), pg = sum(a => a.tipo === 'permesso' && a.stato === 'approvata' && String(a.dal).slice(0, 4) === y, a => N(a.ore)), mg = sum(a => a.tipo === 'malattia' && a.stato !== 'rifiutata', gg);
    return { fs: r1(fa0 + pf), fg, fa, fr: r1(fa0 + pf - fg), ps: r1(pa0 + pp), pg: r1(pg), pr: r1(pa0 + pp - pg), mg, pf, pp, anno: fa0, annoP: pa0 };
  }
  window.CDC_ORE = { festa, lavorativo, giorniLav, turni, dateTurno, stato, saldo, NEXT, tmin, ass, MAX_T };
})();
