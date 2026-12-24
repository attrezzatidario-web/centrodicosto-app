# Centro di Costo — indice per Claude (leggere PRIMA di aprire file)

Regola d'oro: NON leggere app.js intero (11.500 righe). Usa `grep -n` sul nome qui sotto e leggi solo 40–80 righe attorno.

## File
| File | Cosa |
|---|---|
| app.js | tutto il gestionale (una IIFE). Sezioni sotto |
| dipendenti.js | sezione Dipendenti (caricata con loadLib) |
| cantieri.js, cantieri-cad.js | Preventivi lavori (loadLib da renderCn) e piantina 2D del sopralluogo (editor SVG a tutto schermo, dati in p.piante) |
| analisi.js | sezione Analisi |
| settori.js | settori di attività e moduli (MOD) |
| ore.js | calcolo delle ore, turni oltre la mezzanotte, festività, ferie residue: usato dal gestionale E da Presenze (`CDC_ORE`) |
| demo.js | dati della versione demo (addStaff ecc.) |
| tour.js | presentazione iniziale (LOGOS fornitori) |
| presenze/presenze.js | app timbrature dipendenti |
| console/console.js, console/mappa.js | console amministratore + mappa del gestionale |
| cat-*.json / cat-*-det.json | cataloghi fornitori (enormi: MAI leggerli, usare python per contarli) |
| sw.js | service worker (CACHE = versione). I file che servono all'avvio vanno anche in SHELL |
| Code.gs | NON è nel repo: è sul Google Apps Script di Dario. Copia nel progetto Claude (`claude/Code.gs`); la versione in uso è scritta in STATO-ATTUALE.md |

## Sezioni di app.js (cerca il titolo con grep)
Storage · Utils · Config · Sync (pull/applyOps) · settore e moduli · State · Router · HOME (renderHome) · MOVIMENTI (renderMov) · CENTRI/dashboard (renderDash) · ARTICOLI · IMPOSTAZIONI (renderSettings, PERM_SEC) · Sheet (openSheet) · GLS (renderGls) · GASOLIO (renderGas) · DASHBOARD GENERALE (renderOverview) · PIAZZALI (renderPz) · PREVENTIVI (PV_SUP, renderPv) · FATTURE FORNITORI (renderFat) · SEZIONI ELIMINATE (v346: Torental, Lyreco, Amazon, Fischer non esistono più; qui resta codice non richiamato da cancellare, TRANNE i centri di costo e la mappa condivisi: elenco nel commento in testa) · CLIENTI/MAGAZZINO/DDT (renderCli, renderMag, renderVen) · DOCUMENTI INTERNI (renderInt, xiForm, xiOpen, xiReceive, xiPdf: scarichi non fiscali e trasferimenti, salvati in Config «xi:<id>», movimenti MagMov con doc = id; modulo «interni» richiede «magazzino») · SERVIZI (renderSrvSet) · INCASSI (renderInc) · FORNITORI (renderForn) · Eventi · Splash

## Salvataggi e dati: regole da rispettare (v347–v351)
- **Scrivere sempre con `write()`**. Una cella del Foglio tiene 50.000 caratteri: i valori di Config lunghi vengono divisi da soli in pezzi `chiave~~1…` (partKey, cfgJoin, wire). La coda è in localStorage o IndexedDB; un'operazione che Google rifiuta viene scartata da sola e segnalata (`cdc_scarti`), senza bloccare le altre.
- **Due dispositivi insieme**: le modifiche si uniscono (merge3, rebase); i numeri doppi di DDT, fatture e preventivi si rinumerano (markNew, renum).
- **Chiave nuova in Config** = aggiungerla alle regole `cfgSec`/`cfgW` di app.js E di Code.gs (devono restare uguali), altrimenti il salvataggio di un dipendente viene rifiutato. Prima di salvare: `canCfg(chiave)`.
- **Movimenti creati da un documento** (DDT, fattura, documento interno) seguono anche il permesso del documento (`DOC_SEC`, `daDoc`): stessa regola in Code.gs (`permOps`).
- **Fatture fornitori**: stessa fattura = fornitore (`fornSame`) + numero + ANNO. Per eliminarla usare `faDelete` (toglie anche costi e carichi).
- **`srvV()`** = versione dello script Google in uso: le funzioni che richiedono uno script più nuovo la controllano (la 5.49 per turni di notte, timbrature arretrate, permessi completi).
- **Avvisi**: `toast()` per le conferme, `toastNo()` per gli errori.
- **Senza rete** (sw.js): copia esatta, poi lo stesso file senza `?v=`; la pagina di partenza solo per le pagine.
- **`seedMain()`** copia una volta nel Foglio principale i valori iniziali (centri, società, canoni, sedi). Dopo la copia vanno TOLTI dal codice pubblico: SOC, CENTRI_DEF, GAS_RENT_DEF, LY_CDC_DEF.

## Aggiungere un fornitore al catalogo Preventivi (checklist)
1. cat-X.json (+ cat-X-det.json) — formato come cat-lavor.json (tool:true, noList:true, imgPre, groups, items)
2. logo-X.svg
3. app.js: PV_SUP + placeholder ricerca (`cat.f === 'X'`)
4. index.html: bottone `data-pvsup="X"` + host foto in CSP (img-src e connect-src)
5. tour.js LOGOS · console/mappa.js gruppo 'for' (+ bump mappa.js?v)
6. Code.gs IMG_HOSTS (foto nei PDF) → lo modifica Dario
7. `python3 tools/build_idx.py`: rigenera la ricerca dell'Inventario (idx-cataloghi.json) e rende UNICI i numeri di articolo tra i cataloghi (se esistono già in un altro, aggiunge un punto: con numeri uguali i prezzi si mescolano). Poi alza `IDX_V` in scatole.js

## Rilascio (sempre)
- `git pull --rebase` prima (altre chat pubblicano)
- bump versione: `?v=N` in index.html, `centro-costo-vN` in sw.js (+ loadLib('…?v=N') se cambia quel file)
- test Playwright nella cartella di lavoro (gasmock), poi commit + `git push origin main`

## Regole di Dario
- Risposte in italiano, brevi; causa del problema prima della soluzione
- Mai password in chat; chiavi API solo nelle proprietà dello script
- Mai prezzi d'acquisto nel repo pubblico
- Non deve risultare da nessuna parte dove lavora (la parola "attrezzati" va bene)
- Code.gs: consegnarlo solo se cambia; Code.gs non deve contenere codice degli agenti

## Pubblicazione (GitHub Pages)
- NON togliere il file `.nojekyll`: senza, Jekyll elabora ~190 MB e la pubblicazione va in timeout (10/11/2026). Con `.nojekyll` impiega ~2 minuti.
- Se tornasse lenta: spostare cat-*, dw-/st-/us-*, img/ in un repo dati separato (repo vuoto già creato: attrezzatidario-web/centrodicosto-dati).
