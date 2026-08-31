# Handoff — Murdoku Editor

Data: 28 ago 2026 — punto di ripartenza per la prossima sessione.

## Come avviare

```bash
cd "/Users/satu/Desktop/Coding Projects/murdoku"
pnpm dev               # server statico zero-dip (scripts/serve.mjs, porta 8000)
```

Non aprire `index.html` direttamente (servono HTTP per i moduli ES e il service worker).
Dopo ogni modifica a JS/CSS/asset, **bumpare `CACHE` in `sw.js`** (ora è `murdoku-v17`) e fare **Cmd+Shift+R** per forzare l'aggiornamento.

## Stato attuale (funzionante)

- PWA vanilla JS, nessun backend/DB, export/import JSON (nome file = nome livello).
- Griglia custom + bordi irregolari (void), stanze separate dalla griglia, tool Room/Wand (flood-fill), finestre e porte sui muri.
- **37 oggetti** (lista in `src/js/defaults/_defaults.js`): calpestabili/non, multi-cella.
- Personaggi (nome/sesso/indizio/colore/lettera automatica), indizi generali (edit) e note (play).
- Play mode: tap = lettera piccola, long-press = definitiva + X su riga/colonna, tool X, erase, undo, verify.
- Livello: nome + difficoltà (very easy…expert).
- Sidebar **4 tab**: Level · Characters · Rooms · Objects.
- **Flooring**: 6 pattern geometrici + 4 texture naturali (grass/asphalt/stone/sand) + acqua (flag calpestabile); color picker + palette.
- Tema scuro (solo UI; la griglia resta identica). Zoom in edit mode. Stile pixel art (Press Start 2P / VT323).
- Oggetti multi-cella a footprint fisso: letto (2, R+M), telo (2, R+M), auto (2, fisso), bus (3, fisso) — con piazzamento "stamp" e anteprima fantasma.
- **Varianti colore** (popover) attive: sedia con 4 colori (Brown/Grey/Purple/Turquoise).
- **Opacità oggetti calpestabili RIMOSSA** (messa a 1 in `src/css/_objects.css`, vedi `.obj-dim` e `.bed img`).

## Da riprendere domani (in ordine)

1. **Autotile rug/table** — convenzione già definita (13 tile 32×32 per oggetto: `_fill`, lati `_n/_s/_e/_w`, angoli esterni `_ne/_nw/_se/_sw`, angoli interni `_in_ne/...`). Manca solo il rendering: calcolare la bitmask dai vicini e scegliere il tile giusto (fallback all'attuale shape/colore finché i PNG non ci sono).
2. **Varianti colore** per altri oggetti (meccanismo già pronto: campo `variants` in `defaults.js` + popover). Aggiungere `variants` man mano che arrivano i PNG.
3. **Decisione in sospeso**: rinominare "Chair" → "Armchair"? (l'utente ha disegnato una poltrona; la UI oggi dice "Chair").
4. **Opacità calpestabili**: se il problema torna, proporre un valore intermedio (es. 0.8) invece di 0.55/1.
5. **Asset mancanti** (ancora emoji): horse, box, lion + tutti i nuovi oggetti (car/bus/tarp ecc.) + tile autotile (rug/table) + flooring PNG (opzionali, oggi via CSS).
6. **Script sync asset** (facoltativo): `sync-assets.sh` che copia da `~/Desktop/Murdoku tileset` a `assets/`.

## Dove cercare

- `src/js/defaults/_defaults.js` — oggetti, pattern flooring, palette, difficoltà.
- `src/js/state/` — modello dati, undo, azioni (paint/stamp/flooring/verify), diviso per dominio.
- `src/js/render/` — griglia, sidebar, tab, popover, ghost, autotile-shape, flooring CSS.
- `src/js/edit/` / `src/js/play/` — interazioni pointer.
- `src/js/io/` — export/import JSON (normalizzazione campi).
- `src/js/app/` — eventi, tema, zoom, popover, tasti R/M.
- `README.md` — documentazione completa + "Manifesto asset da disegnare" (dimensioni PNG e convenzioni nomi).

## Modello dati (campi chiave)

```json
{ "version": 1, "name": "", "difficulty": "easy",
  "grid": {"rows":9,"cols":9}, "rooms": [], "void": [],
  "windows": [], "doors": [],
  "flooring": {"0,0": {"type":"planks","color":"#cbb8a6"} | {"type":"water","walkable":true}},
  "objects": {"1,1":"chair"}, "objectRotation": {"2,2": 0-3}, "objectVariant": {"1,1":"purple"},
  "characters": [], "clues": "", "notes": "",
  "play": {"pencils": {}, "definitive": {}, "marks": {}} }
```

## Note tecniche / insidie

- `store.rotation` è 0–3 (angolo = rotation×90). R = `rotateCW()` (toggle orientamento), M = `mirror()` (toggle specchio).
- Le classi `.floor-*` devono stare DOPO `.cell` nel CSS (specificità) o il pavimento non si vede.
- Il popover varianti è un elemento `#popover` appeso a `body`; si chiude su click fuori (listener `pointerdown` in `app.js`).
- Verifica: bundle di controllo con `npx --yes esbuild src/js/index.js --bundle --outfile=/tmp/x.js` (solo per validare la sintassi, non serve in produzione).
