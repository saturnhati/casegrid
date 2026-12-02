# Casegrid

[English](README.md) · **Italiano**

Editor + risolutore per puzzle logici investigativi (Sudoku + murder mystery), nello stile di [Murdoku](https://murdoku.com/). Web app PWA, nessun backend, dati solo locali via export/import JSON.

Progetto **indipendente, gratuito e open source**: non affiliato a Manuel Garand / Studios Digivoid Inc. "Murdoku" è un marchio registrato dei rispettivi titolari; qui è usato solo come riferimento descrittivo al genere e al gioco ufficiale. Nessun asset o testo ufficiale è incluso.

## Avvio

```bash
cd "Coding Projects/casegrid"
pnpm dev              # server statico zero-dip (scripts/serve.mjs, porta 8000)
```

È una PWA: si può installare su iPad/iPhone ("Aggiungi a schermata Home"). Non aprire `index.html` direttamente (serve un server HTTP per i moduli ES e il service worker). Niente `pnpm install` necessario: non ci sono dipendenze.

## Flusso di creazione

All'avvio la sidebar mostra **Level** e sopra la griglia compare una guida in 4 step:

1. **Draw your first room** — premi Start drawing (o usa Paint con una stanza selezionata) e trascina sulla griglia.
2. **Add some furniture** — apre il tab Objects.
3. **Add the suspects** — apre il tab Characters.
4. **Write the case** — porta agli indizi generali.

La guida si chiude con ✕ e torna quando crei un nuovo livello. Il pulsante **Load example** (nel primo step o nel tab Level) carica *The Manor Case*: un 6×6 giocabile, due stanze, cinque sospetti più la vittima **V**, due personaggi già piazzati e gli indizi. Piazza tutti seguendo gli indizi; il caso è completo quando ogni riga e ogni colonna ha un personaggio. Undo riporta al livello precedente.

## Offline e font

- `sw.js` fa **cache-first** e precarica tutti gli asset elencati in `ASSETS` (incluso `src/js/render/_tint.js` e i font).
- Dopo ogni modifica a JS/CSS/asset **bumpare `CACHE`** (oggi `casegrid-v73`) e ricaricare con Cmd+Shift+R.
- I font *Press Start 2P* e *VT323* sono **self-hosted** in `assets/fonts/` (subset latin, woff2, licenza OFL in `assets/fonts/OFL-*.txt`): nessuna richiesta a Google Fonts, l'app è identica offline.

## Architettura

- **Vanilla JS + ES modules**, nessuna dipendenza, nessun build step.
- Tutto il codice vive in `src/`, separato in `src/css` e `src/js`.
- Ogni modulo è una cartella con un `index.js` che ri-esporta gli altri file, nominati con `_` davanti (così `index` resta sempre l'ultimo file, visibile in fondo alla tree view).
- Struttura:
  - `src/js/index.js` — entry point (avvia `app`).
  - `src/js/app/` — bootstrap, eventi DOM, tema, zoom, popover, modal.
  - `src/js/state/` — modello dati + undo, diviso per dominio (`_store`, `_rooms`, `_objects`, `_flooring`, `_characters`, `_play`).
  - `src/js/render/` — rendering (`_grid`, `_toolbar`, `_sidebar`, `_hint`, `_topbar`, `_all`, `_util`).
  - `src/js/edit/`, `src/js/play/`, `src/js/io/`, `src/js/defaults/` (con `_example.js` per il livello demo).
- **Undo** a snapshot (stack di copie del documento).
- **Tema**: segue il sistema operativo di default (`prefers-color-scheme`), con override manuale Light/Dark dal toggle in alto o dal tab Level; la scelta è salvata in `localStorage`.

## Modalità

- **Edit** — costruzione: griglia, stanze, muri/finestre/porte, oggetti, personaggi, indizi, flooring.
- **Play** — gioco: posizionamento personaggi (lettera piccola / definitiva), X, note.

### Setting (Level)
- **Classic** — regole base.
- **Medieval** — stanze **nobili** (badge 👑 in tab Rooms) e classi personaggio: **Noble** (👑, solo celle nobili), **Villager** (🧑‍🌾, solo celle non nobili), **Knight** (🛡️, nessun vincolo). I vincoli sono applicati nel piazzamento in Play.

### Play mode (regole)
- Seleziona un personaggio → **tap** = lettera piccola (candidato).
- **Long-press** (500 ms) = lettera grande cerchiata (definitivo) + X automatiche su riga e colonna.
- Tool **X** = marca liberamente le celle; tool **Erase** = rimuove i segni.

## Toolbar (modalità edit)

Ogni pulsante ha un tooltip; i gruppi sono tool di pittura, marker dei muri e zoom.

| Tool | Cosa fa |
|---|---|
| Pan | Trascina per spostare la griglia quando è zoomata; ferma anche la pittura. |
| Grid | Riporta le celle a griglia normale, togliendo stanza e void. |
| Void | Scava un buco; rimuove stanza, oggetti, pavimenti e segni. |
| Paint | Dipinge la stanza o il pavimento selezionato nella sidebar; l'etichetta mostra il target attivo. |
| Wand | Riempie un'area contigua nella stanza selezionata. |
| Window | Clicca sul bordo di una cella per aggiungere o togliere una finestra. |
| Door | Clicca sul bordo di una cella per aggiungere o togliere una porta. |
| Rotate / Mirror | Compare per gli oggetti rotabili o specchiabili (tasti R / M). |
| − / % / + / 1:1 | Zoom out, zoom attuale, zoom in, reset. |

Azioni nell'header: **Edit/Play**, **New**, **Load**, **Save**, **Undo**.
In Play la toolbar diventa **Character**, **Mark**, **Erase**.

## Sidebar (edit mode) — 4 tab

Su telefono la sidebar diventa un pannello in basso: i quattro tab stanno in una barra in fondo allo schermo, il pannello si apre sopra con altezza fissa e scrolla da solo, così la griglia resta visibile e utilizzabile.

1. **Level** — nome, setting (classic/medieval), difficoltà, griglia (righe×colonne), Load example.
2. **Rooms** — stanze (nome, colore, flag nobile in medieval), pavimenti e acqua.
3. **Objects** — palette oggetti (con varianti colore e rotazione).
4. **Characters** — personaggi (nome, sesso, classe in medieval, indizio, colore, lettera automatica) + indizi generali.

## Modello dati (JSON)

```json
{
  "version": 1,
  "name": "Nome livello",
  "setting": "classic",
  "difficulty": "easy",
  "grid": { "rows": 9, "cols": 9 },
  "rooms": [ { "id": "r1", "name": "Cucina", "color": "#fdecea", "noble": false, "cells": [[0,0]] } ],
  "void": [[4,4]],
  "windows": [{ "r": 0, "c": 0, "side": "top" }],
  "doors": [{ "r": 0, "c": 1, "side": "top" }],
  "flooring": { "0,0": { "type": "planks", "color": "#cbb8a6" }, "3,3": { "type": "water", "walkable": true } },
  "objects": { "1,1": "chair", "2,2": "bed" },
  "objectRotation": { "2,2": 0 },
  "objectVariant": { "1,1": "purple" },
  "rugs": { "3,3": "rug" }, "rugVariant": { "3,3": "blue" },
  "characters": [ { "id": "c1", "name": "Alice", "gender": "female", "class": "knight", "clue": "...", "letter": "A", "color": "#e74c3c" } ],
  "clues": "...",
  "notes": "...",
  "play": { "pencils": {}, "definitive": {}, "marks": {} }
}
```

L'import normalizza i campi mancanti: `setting` → `classic`, `room.noble` → `false`, `character.class` → `knight`, `objectVariant` → `{}`.

## Flooring

- **Pavimenti** (layer sotto gli oggetti, non blocca niente): pattern generati via CSS — `plain`, `checker`, `planks`, `tiles`, `dots`, `stripes` (geometrici, colore libero) + `grass`, `asphalt`, `stone`, `sand` (texture naturali con colore di default, comunque modificabile) — con colore scelto via palette (8 colori tenui) o color picker custom. Il pattern usa il colore base + una tonalità più scura generata automaticamente.
- **Acqua**: tile blu unica, con flag **calpestabile sì/no** (es. piscina = sì, stagno = no). L'acqua non calpestabile blocca i personaggi (come un oggetto non calpestabile).
- Si dipinge con il tool **Floor** nella toolbar.

## Difficoltà

Valori: `very easy`, `easy`, `medium`, `hard`, `expert`.

## Griglia / Stanze / Muri

- La **griglia** è indipendente dalle stanze: celle "normali", `void` (buchi), o assegnate a una stanza.
- I **muri spessi** compaiono automaticamente tra celle di stanze diverse e sul bordo esterno; tra celle della stessa stanza c'è solo la griglia sottile.
- **Finestre** e **porte** sono marcatori sui muri (tool dedicati). Finestre più grandi (9px) e azzurre, porte color legno.

## Oggetti

Convenzioni asset: sfondo trasparente, oggetto centrato con ~10% di margine, pixel art pulita (`image-rendering: pixelated`). Tutti gli asset sono PNG generati da `scripts/generate-assets.mjs` (vedi `assets/ART-DIRECTION.md`).

### Calpestabili (walkable — lettere visibili sopra)

| Oggetto | Celle | Asset | Note |
|---|---|---|---|
| Rug (tappeto) | 1+ (componibile) | 7 tile 32×32 | autotile attivo, **layer sotto gli oggetti** |
| Armchair (poltrona) | 1 | `chair_<colore>.png` (4) | alias legacy "Chair" |
| Bed (letto) | 2 | `bed_<colore>.png` + `_h` (12) | R+M |
| Horse (cavallo) | 1 | `horse.png` | |
| Oil stain (chiazza d'olio) | 1 | 2 layer PNG | tinta a runtime |
| Tarp (telo) | 2 | `tarp_<colore>.png` (7) | rotabile (speculare) |
| Mud (fango) | 1 | riusa i layer oil stain | tinta a runtime |
| Automobile (auto) | 2 | 3 layer PNG (body/outline ruote) | fisso orizzontale, tinta a runtime |
| Autobus (bus) | 3 | `bus.png` (96×32) | fisso orizzontale |

### Non calpestabili (blocking)

| Oggetto | Celle | Asset |
|---|---|---|
| Table (tavolo) | 1 | `table.png` 32×32 (autotile non implementato) |
| Plant (piantina) | 1 | 2 layer PNG 32×48 |
| TV | 1 | `tv.png` 32×32 |
| Shelf (scaffale) | 1 | `shelf.png` 32×32 |
| Crate (cassa) | 1 | `crate.png` 32×32 |
| Box (scatolone) | 1 | `box.png` 32×32 (cartone, distinto dalla cassa) |
| Boulder (masso) | 1 | `boulder.png` 32×32 |
| Barrel (barile) | 1 | `barrel.png` 32×32 |
| Lion (leone) | 1 | `lion.png` 32×32 |
| Bush (cespuglio) | 1 | 2 layer PNG 32×32 |
| Flowers (fiori) | 1 | `flowers_<colore>.png` (5) |
| Tree (albero) | 1 | 2 layer PNG 32×56 |
| Cactus | 1 | `cactus.png` 32×32 |
| Statue (statua) | 1 | `statue.png` 32×48 |
| Weapon rack (porta armi) | 1 | `weapon_rack.png` |
| Cash register (registratore di cassa) | 1 | `cash_register.png` |
| Trash can (cestino) | 1 | `trash_can.png` |
| Debris (detriti) | 1 | `debris.png` |
| Gift box (pacco regalo) | 1 | `gift_box.png` |
| Metal locker (armadietto metallico) | 1 | `locker.png` |
| Punching bag (sacco da boxe) | 1 | `punching_bag.png` |
| Gas pump (distributore di benzina) | 1 | `gas_pump.png` |
| Catapult (catapulta) | 1 | `catapult.png` |
| Vase (vaso) | 1 | `vase.png` |
| Pumpkin (zucca) | 1 | `pumpkin.png` |
| Cow (mucca) | 1 | `cow.png` |
| Bear (orso) | 1 | `bear.png` |
| Pig (maiale) | 1 | `pig.png` |

## Autotile (tappeto e tavolo)

**Rug**: autotile attivo (7 tile, bitmask dai vicini). **Table**: singolo PNG, autotile non implementato — **congelato**.

Convenzione nomi (13 tile per oggetto), es. per la rug in `assets/`:

```
rug_fill.png        # interno pieno
rug_n.png rug_s.png rug_e.png rug_w.png         # lati
rug_ne.png rug_nw.png rug_se.png rug_sw.png     # angoli esterni
rug_in_ne.png rug_in_nw.png rug_in_se.png rug_in_sw.png   # angoli interni
```

Stessa cosa per `table_*`.

## Varianti colore

Alcuni oggetti hanno più colori o più layer. Nella palette, selezionandoli, si apre un **popover** con le varianti; la scelta si salva per ogni cella nel campo `objectVariant` (id variante).

Due meccanismi, definiti in `src/js/defaults/_defaults.js`:

- **`variants` con `img`** — file separati per colore (`chair_brown.svg`, `bed_blue.svg` / `bed_blue_h.svg` per l'orientamento orizzontale).
- **`layers` + tinta** — uno o più PNG monocromatici (bianchi) tinti a runtime con `tintFilter()` (`src/js/render/_tint.js`, `feColorMatrix` SVG). Usato da auto, piantina, cespuglio, albero, chiazza d'olio: un solo asset per forma, colore libero e nessun file duplicato.

Il fallback emoji resta per gli oggetti senza asset.

## Rotazione / Mirror (letto e telo)

- **R** = ruota di 90° (verticale ↔ orizzontale).
- **M** = mirror (specchia l'immagine) → copre il lato del cuscino senza texture extra.

Car e bus sono fissi orizzontali (no rotazione).

## Asset e generazione

Tutti gli asset sono **PNG procedurali** prodotti da `scripts/generate-assets.mjs` (nessuna dipendenza). Il brief, la palette e le regole di QA sono in `assets/ART-DIRECTION.md`; l'elenco file/dimensioni/licenza è in `assets/asset-manifest.json`.

```bash
node scripts/generate-assets.mjs          # riscrive assets/*.png + manifest
node scripts/generate-assets.mjs --sheet  # aggiunge un contact sheet di anteprima
```

- Dimensioni: 32×32 (1 cella), 32×64 / 64×32 (2 celle), 96×32 (3 celle), 32×48 (prop alti), 32×56 (albero).
- Filtro nearest (`image-rendering: pixelated`), alpha netto, palette fissa, contorno `#2b2430`.
- Gli oggetti a colore variabile usano layer **bianchi** tinti a runtime; tappeto e bed/chair/tarp usano file per colore.
- **38 oggetti: tutti con asset PNG generato** (nessuna emoji). Il tappeto è un layer separato: può stare sotto qualsiasi oggetto. Per modificare uno sprite basta estendere lo script.
- Flooring: i pattern geometrici sono CSS; `floor_grass*` e `floor_water` sono tile PNG seamless generati.
- Rug: 7 tile (`fill`, `side`, `corner`, `thin`, `thinCorner`, `thinEnd`, `single`), ruotati via CSS. I buchi diagonali non hanno tile interno: il bordo lo disegnano le celle ortogonali e l'angolo concavo riceve un piccolo blocco 3px arrotondato. Le linee della griglia restano visibili anche sopra il tappeto. Salvato in `rugs`/`rugVariant`, renderizzato sotto gli oggetti; i livelli vecchi con il rug in `objects` vengono migrati all'import.

## Decisioni (log)

- PWA, niente DB; JSON export/import (nome file = nome livello).
- Griglia e stanze separate; nessuna stanza di default.
- Lettera personaggio = iniziale automatica (dedup).
- Personaggi su celle vuote + calpestabili; X sulle non occupabili.
- Difficoltà: very easy / easy / medium / hard / expert.
- Oggetti multi-cella: tappeto e tavolo = autotile; letto/telo = rotabili (R+M); auto/bus = fissi orizzontali.
- Acqua = tile unica con flag calpestabile/sì-no.
- Sidebar edit: 4 tab (Level · Rooms · Objects · Characters); si apre su Level.
- Toolbar: Pan (sposta senza modificare) e Paint (stanza o pavimento selezionato) più Grid, Void, Wand, Window e Door.
- Flusso di creazione guidato a 4 step + livello demo *The Manor Case*.
- "Chair" → **"Armchair"** (label UI); l'id resta `chair` e `objectById` accetta alias legacy `chair`/`Chair`.
- Setting **classic / medieval** con stanze nobili e classi personaggio (noble/villager/knight).
- Varianti colore: layer bianchi tinti a runtime (`layers` + `tintFilter`) invece di un file per colore; tappeto/bed/chair/tarp usano file per colore.
- Font self-hosted (OFL) nel precache; `LICENSE` MIT.
- UI coerente (2 dic): **VT323** per tutta l'interfaccia, **Press Start 2P** solo per
  il brand; bottoni pixel quadrati con bordo 2px e ombra dura; accent **viola**
  (`#7c3aed` chiaro, `#a78bfa` scuro) con `--on-accent` per il contrasto.
- Il tema segue il sistema operativo di default; il toggle in alto e il tab Level
  possono forzare Light o Dark, e la scelta viene salvata. I tool della toolbar
  hanno tooltip descrittivi.
- Autotile rug: attivo; table: congelato.
- Nome pubblico: **Casegrid** (repo/app/PWA), con riferimento descrittivo a Murdoku e disclaimer di non affiliazione.
- Asset: PNG procedurali generati da `scripts/generate-assets.mjs`, provenienza in `assets/asset-manifest.json`.

## Roadmap implementazione

1. ~~Sidebar a 4 tab + campo difficoltà~~ ✅
2. ~~Aggiunta nuovi oggetti a `defaults.js` (placeholder emoji)~~ ✅
3. ~~Flooring layer (pavimenti con picker colore + acqua con flag)~~ ✅
4. ~~Autotile rug~~ ✅ (7 tile); autotile `table` congelato.
5. ~~Varianti colore (popover)~~ ✅ (poltrona, letto, auto, piante/alberi/cespugli, chiazza d'olio)
6. ~~Rotazione R+M per letto/telo (e refactor da 4 angoli a rotate+mirror)~~ ✅
7. ~~Setting medieval: stanze nobili + classi personaggio con vincoli in play~~ ✅
8. ~~Asset: set completo PNG procedurale (oggetti, varianti, tile, flooring)~~ ✅
9. ~~Rinomina pubblica in Casegrid + disclaimer marchio~~ ✅
10. ~~Deploy statico~~ ✅ su [casegrid.saturnhati.com](https://casegrid.saturnhati.com).
11. ~~Flusso di creazione guidato + livello demo~~ ✅
12. Prossimo: rifiniture UI (font, palette, toolbar mobile).

## Licenza e marchi

- **Codice e asset**: MIT (vedi `LICENSE`). Gli asset sono generati proceduralmente da `scripts/generate-assets.mjs` e non derivano da pacchetti di terzi.
- **Font**: *Press Start 2P* e *VT323*, SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`).
- **Indipendenza**: Casegrid è un progetto gratuito e open source, **non affiliato** a Manuel Garand o Studios Digivoid Inc.
- **Marchio**: "Murdoku" è un marchio registrato di Studios Digivoid Inc. (EU 019308162, UK UK00004336152, Canada TMA1459099). In questo progetto compare solo come riferimento descrittivo al genere e al [gioco ufficiale](https://murdoku.com/); non è usato come nome del prodotto, dominio o icona. Nessun artwork, testo o libro ufficiale è incluso.
- Dettagli in `NOTICE`. Questo avviso è informativo e non costituisce consulenza legale.
