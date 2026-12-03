# Handoff — Casegrid

Data: **3 dic 2026** — punto di ripartenza per la prossima sessione.

## Come avviare

```bash
cd "/Users/satu/Desktop/Coding Projects/casegrid"
pnpm dev               # server statico zero-dip (scripts/serve.mjs, porta 8000)
```

Non aprire `index.html` direttamente (servono HTTP per i moduli ES e il service worker).
Dopo ogni modifica a JS/CSS/asset, **bumpare `CACHE` in `sw.js`** (ora è `casegrid-v75`) e fare **Cmd+Shift+R** per forzare l'aggiornamento.

## Stato attuale (funzionante)

- PWA vanilla JS, nessun backend/DB, export/import JSON (nome file = nome livello).
- Griglia custom + bordi irregolari (void), stanze separate dalla griglia, Paint (stanza/pavimento) + Wand (flood-fill), finestre e porte sui muri.
- **38 oggetti** (lista in `src/js/defaults/_defaults.js`): calpestabili/non, multi-cella; **tutti e 38 con asset PNG generato**; nessuna emoji.
- **Setting** classic / **medieval**: stanze nobili (flag per stanza), classi personaggio Noble/Villager/Knight con vincoli applicati in Play.
- Personaggi (nome/sesso/classe/indizio/colore/lettera automatica), indizi generali (edit) e note (play).
- Play mode: tap = lettera piccola, long-press = definitiva + X su riga/colonna (e rimozione della lettera dai candidati), tool X, erase, undo.
- Livello: nome + setting + difficoltà (very easy…expert).
- Sidebar **4 tab**: Level · Rooms · Objects · Characters. Hover su un personaggio evidenzia la sua lettera nella griglia.
- **Flusso di creazione guidato** (2 dic): la sidebar parte su **Level**; sopra la griglia compare una barra a 4 step (disegna stanza → aggiungi oggetti → personaggi → indizi), con pulsanti che aprono il tab giusto. Si può chiudere con ✕, torna con New.
- **Tool**: Pan (trascina per spostare la griglia quando è zoomata), Paint (dipinge la stanza o il pavimento scelto nella sidebar), Wand, Grid, Void, Window, Door. Room e Floor non sono più due pulsanti separati.
- **Leggibilità griglia**: nomi stanza come tag in alto a sinistra (VT323 bold, bordo, max larghezza della stanza); X dei candidati nere e spesse (6% della cella).
- **Mobile (2 dic)**: niente hamburger; i 4 tab sono in una **barra in basso**, il pannello si apre sopra a altezza fissa (`clamp(220px, 42dvh, 380px)`) e scrolla da solo, senza overlay: la griglia resta visibile e cliccabile. In Play la barra mostra solo Characters.
- **Livello di esempio** (2 dic): "Load example" nel primo step o nel tab Level carica *The Manor Case*, un 6×6 giocabile con 2 stanze, sospetti A–E + vittima V, due lettere già piazzate e indizi; il caso è completo quando ogni riga/colonna ha un personaggio. Undo riporta al livello precedente.
- **Flooring**: 6 pattern geometrici + 4 texture naturali (grass/asphalt/stone/sand) + acqua (flag calpestabile); color picker + palette.
- Tema chiaro/scuro (solo UI; la griglia resta identica). Default: **segue il sistema** (`prefers-color-scheme`), con override Light/Dark dal toggle o dal tab Level. Zoom in edit mode. Stile pixel art (Press Start 2P solo brand / VT323 **self-hosted**, OFL).
- Oggetti multi-cella a footprint fisso: letto (2, R+M), telo (2, R+M), auto (2, fisso), bus (3, fisso) — con piazzamento "stamp" e anteprima fantasma.
- **Varianti colore** (popover) attive: poltrona 4 colori, letto 6 colori, tarp 7 colori, auto/piantina/cespuglio/albero/chiazza d'olio a layer bianchi tinti con `tintFilter()`.
- **Opacità oggetti calpestabili RIMOSSA** (messa a 1 in `src/css/_objects.css`, vedi `.obj-dim` e `.bed img`).
- Service worker con precache di tutti gli asset (incluso `_tint.js` e i font); `scripts/serve.mjs` con path check corretto (`root + sep`).
- **Asset**: 82 PNG procedurali da `scripts/generate-assets.mjs`, brief in `assets/ART-DIRECTION.md`, manifest in `assets/asset-manifest.json`. Nessun asset di terzi.
- **Tappeto**: layer separato `rugs`/`rugVariant`, sotto gli oggetti; migrazione automatica dei livelli vecchi.
- **Nome pubblico**: Casegrid; "Murdoku" solo come riferimento descrittivo con disclaimer (`NOTICE`).

## Da riprendere (in ordine)

1. ~~**Deploy statico**~~ ✅ live su **https://casegrid.saturnhati.com** (Caddy/VPS, `/var/www/casegrid`); repo `saturnhati/casegrid`.
2. ~~**Media portfolio**~~ ✅ rigenerati il 2 dic dall'esempio in **dark mode**, con **cursore sintetico** nel video (scelta oggetto + piazzamento sulla griglia); cover + 3 shot + video ottimizzati in `myprojects/assets/casegrid/`.
3. **Rifiniture UI rimandate** — font, contrasto, toolbar, restyle, tema
   automatico e layout mobile (bottom bar + pannello non overlay) fatti il 2 dic;
   resta la prova su iPhone/iPad reali.
4. ~~**README inglese**~~ ✅ `README.md` EN + `README.it.md` IT, con link incrociati; descrizione repo aggiornata.
5. **Autotile table** — **congelato**: la rug è completa (7 tile), il tavolo usa un PNG singolo.
6. **Asset**: tutti i 38 oggetti hanno un PNG (`assets/asset-manifest.json`); nessuna emoji.
7. **Opacità calpestabili**: se il problema torna, proporre un valore intermedio (es. 0.8) invece di 0.55/1.

## Dove cercare

- `src/js/defaults/_defaults.js` — oggetti, pattern flooring, palette, difficoltà.
- `src/js/state/` — modello dati, undo, azioni (paint/stamp/flooring/play), diviso per dominio.
- `src/js/render/` — griglia, sidebar, tab, popover, ghost, autotile-shape, flooring CSS.
- `src/js/render/_hint.js` — barra guidata dei 4 step di creazione.
- `src/js/defaults/_example.js` — livello demo "The Manor Case".
- `scripts/generate-assets.mjs` — generatore PNG procedurale (zero dipendenze).
- `src/js/edit/` / `src/js/play/` — interazioni pointer.
- `src/js/io/` — export/import JSON (normalizzazione campi).
- `src/js/app/` — eventi, tema, zoom, popover, tasti R/M.
- `README.md` — documentazione completa + "Manifesto asset da disegnare" (dimensioni PNG e convenzioni nomi).

## Modello dati (campi chiave)

```json
{ "version": 1, "name": "", "setting": "classic", "difficulty": "easy",
  "grid": {"rows":9,"cols":9}, "rooms": [], "void": [],
  "windows": [], "doors": [],
  "flooring": {"0,0": {"type":"planks","color":"#cbb8a6"} | {"type":"water","walkable":true}},
  "objects": {"1,1":"chair"}, "objectRotation": {"2,2": 0-3}, "objectVariant": {"1,1":"purple"},
  "characters": [], "clues": "", "notes": "",
  "play": {"pencils": {}, "definitive": {}, "marks": {}} }
```

`rooms[].noble` (bool) e `characters[].class` (`noble|villager|knight`) sono normalizzati in import (`src/js/io/_io.js`).

## Note tecniche / insidie

- `store.rotation` è 0–3 (angolo = rotation×90). R = `rotateCW()` (toggle orientamento), M = `mirror()` (toggle specchio).
- Le varianti a layer usano `<img style="filter:url(#tint-r-g-b)">`; il filtro SVG viene creato una volta da `src/js/render/_tint.js` ed è **obbligatorio nel precache**.
- `objectById` risolve id, alias e label (case-insensitive): "Chair" e "Armchair" puntano entrambi a `chair`.
- Le classi `.floor-*` devono stare DOPO `.cell` nel CSS (specificità) o il pavimento non si vede.
- Il popover varianti è un elemento `#popover` appeso a `body`; si chiude su click fuori (listener `pointerdown` in `app.js`).
- Verifica: bundle di controllo con `npx --yes esbuild src/js/index.js --bundle --outfile=/tmp/x.js` (solo per validare la sintassi, non serve in produzione).


## Desktop-only gate (2 dic 2026)

- Commit `44b1db6`, cache **`casegrid-v74`** all'epoca; ora **`casegrid-v75`**, deployato.
- L'editor è nascosto su `max-width: 900px`, `max-height: 600px` o
  `(hover: none) and (pointer: coarse)`; al suo posto compare un avviso IT/EN
  che rimanda al desktop.
- Il gate è CSS-only (nessun cambio alla logica JS); il layout mobile storico
  resta nel codice ma non è raggiungibile.
- Verificato a 390×844, 844×390, 768×1024, 900×800, 901×800, 1280×900 e
  1280×600, con reload offline.

## Privacy e cache (3 dic 2026)

- Aggiunta `privacy.html`: livelli e impostazioni restano sul dispositivo, nessun cookie,
  nessun analytics e nessuna richiesta a terze parti.
- Link `Privacy` nella topbar e nella gate mobile; pagina inclusa nel precache.
- Cache portata a **`casegrid-v75`**; deploy allineato.
