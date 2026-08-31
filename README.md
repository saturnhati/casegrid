# Murdoku Editor

Editor + risolutore per Murdoku (Sudoku + murder mystery). Web app PWA, nessun backend, dati solo locali via export/import JSON.

## Avvio

```bash
cd "Coding Projects/murdoku"
pnpm dev              # server statico zero-dip (scripts/serve.mjs, porta 8000)
```

È una PWA: si può installare su iPad/iPhone ("Aggiungi a schermata Home"). Non aprire `index.html` direttamente (serve un server HTTP per i moduli ES e il service worker). Niente `pnpm install` necessario: non ci sono dipendenze.

## Architettura

- **Vanilla JS + ES modules**, nessuna dipendenza, nessun build step.
- Tutto il codice vive in `src/`, separato in `src/css` e `src/js`.
- Ogni modulo è una cartella con un `index.js` che ri-esporta gli altri file, nominati con `_` davanti (così `index` resta sempre l'ultimo file, visibile in fondo alla tree view).
- Struttura:
  - `src/js/index.js` — entry point (avvia `app`).
  - `src/js/app/` — bootstrap, eventi DOM, tema, zoom, popover, modal.
  - `src/js/state/` — modello dati + undo, diviso per dominio (`_store`, `_rooms`, `_objects`, `_flooring`, `_characters`, `_play`).
  - `src/js/render/` — rendering (`_grid`, `_toolbar`, `_sidebar`, `_topbar`, `_all`, `_util`).
  - `src/js/edit/`, `src/js/play/`, `src/js/io/`, `src/js/defaults/`.
- **Undo** a snapshot (stack di copie del documento).
- **Tema** chiaro/scuro (toggle in alto, salvato in `localStorage`).

## Modalità

- **Edit** — costruzione: griglia, stanze, muri/finestre/porte, oggetti, personaggi, indizi, flooring.
- **Play** — gioco: posizionamento personaggi (lettera piccola / definitiva), X, note, verifica.

### Play mode (regole)
- Seleziona un personaggio → **tap** = lettera piccola (candidato).
- **Long-press** (500 ms) = lettera grande cerchiata (definitivo) + X automatiche su riga e colonna.
- Tool **X** = marca liberamente le celle; tool **Erase** = rimuove i segni.
- **Verify** = controlla duplicati di personaggi su righe/colonne.

## Sidebar (edit mode) — 4 tab

1. **Level** — nome, difficoltà, griglia (righe×colonne).
2. **Characters** — personaggi (nome, sesso, indizio, colore, lettera automatica) + indizi generali.
3. **Rooms & Flooring** — stanze (nome, colore) e pavimenti/acqua.
4. **Objects** — palette oggetti (con varianti colore e rotazione).

## Modello dati (JSON)

```json
{
  "version": 1,
  "name": "Nome livello",
  "difficulty": "easy",
  "grid": { "rows": 9, "cols": 9 },
  "rooms": [ { "id": "r1", "name": "Cucina", "color": "#fdecea", "cells": [[0,0]] } ],
  "void": [[4,4]],
  "windows": [{ "r": 0, "c": 0, "side": "top" }],
  "doors": [{ "r": 0, "c": 1, "side": "top" }],
  "flooring": { "0,0": { "type": "planks", "color": "#cbb8a6" }, "3,3": { "type": "water", "walkable": true } },
  "objects": { "1,1": "chair", "2,2": "bed" },
  "objectRotation": { "2,2": 0 },
  "objectColor": { "1,1": "red" },
  "characters": [ { "id": "c1", "name": "Alice", "gender": "female", "clue": "...", "letter": "A", "color": "#e74c3c" } ],
  "clues": "...",
  "notes": "...",
  "play": { "pencils": {}, "definitive": {}, "marks": {} }
}
```

Campi **in arrivo**: `objectColor`.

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

Convenzioni PNG: sfondo trasparente, oggetto centrato con ~10% di margine, pixel art pulita (`image-rendering: pixelated`).

### Calpestabili (walkable — lettere visibili sopra, opacità ~55%)

| Oggetto | Celle | PNG | Note |
|---|---|---|---|
| Rug (tappeto) | 1+ (componibile) | 13 tile 32×32 | autotile |
| Chair (sedia) | 1 | 32×32 | varianti colore |
| Bed (letto) | 2 | 32×64 (verticale, cuscino in alto) | R+M |
| Horse (cavallo) | 1 | 32×32 | *(manca)* |
| Oil stain (chiazza d'olio) | 1 | 32×32 | nuovo |
| Tarp (telo) | 2 | 64×32 | rotabile (speculare) |
| Mud (fango) | 1 | 32×32 | nuovo |
| Automobile (auto) | 2 | 64×32 | fisso orizzontale |
| Autobus (bus) | 3 | 96×32 | fisso orizzontale |

### Non calpestabili (blocking)

| Oggetto | Celle | PNG |
|---|---|---|
| Table (tavolo) | 1+ (componibile) | 13 tile 32×32 (autotile) |
| Plant (piantina) | 1 | 32×48 |
| TV | 1 | 32×32 |
| Shelf (scaffale) | 1 | 32×48 |
| Crate (cassa) | 1 | 32×32 |
| Box (scatolone) | 1 | 32×32 *(manca)* |
| Boulder (masso) | 1 | 32×32 |
| Barrel (barile) | 1 | 32×32 |
| Lion (leone) | 1 | 32×32 *(manca)* |
| Bush (cespuglio) | 1 | 32×32 |
| Flowers (fiori) | 1 | 32×32 |
| Tree (albero) | 1 | 32×48 |
| Cactus | 1 | 32×48 |
| Statue (statua) | 1 | 32×48 |
| Weapon rack (porta armi) | 1 | 32×48 |
| Cash register (registratore di cassa) | 1 | 32×32 |
| Trash can (cestino) | 1 | 32×48 |
| Debris (detriti) | 1 | 32×32 |
| Gift box (pacco regalo) | 1 | 32×32 |
| Metal locker (armadietto metallico) | 1 | 32×48 |
| Punching bag (sacco da boxe) | 1 | 32×48 |
| Gas pump (distributore di benzina) | 1 | 32×48 |
| Catapult (catapulta) | 1 | 32×48 |
| Vase (vaso) | 1 | 32×48 |
| Pumpkin (zucca) | 1 | 32×32 |
| Cow (mucca) | 1 | 32×32 |
| Bear (orso) | 1 | 32×32 |
| Pig (maiale) | 1 | 32×32 |

## Autotile (tappeto e tavolo)

Editor **automatico**: disegni la forma e l'editor sceglie bordo/angolo/interno in base ai vicini.

Convenzione nomi (13 tile per oggetto), es. per la rug in `assets/`:

```
rug_fill.png        # interno pieno
rug_n.png rug_s.png rug_e.png rug_w.png         # lati
rug_ne.png rug_nw.png rug_se.png rug_sw.png     # angoli esterni
rug_in_ne.png rug_in_nw.png rug_in_se.png rug_in_sw.png   # angoli interni
```

Stessa cosa per `table_*`.

## Flooring (non oggetti, non bloccano l'aggiunta di oggetti sopra)

- **Pavimenti**: si importa solo il PNG con i **contorni** e si cambia il colore nell'editor con un **color picker**.
- **Acqua**: una sola tile; l'utente decide per ogni area se è **calpestabile o no** (es. piscina = sì, stagno = no).

## Varianti colore

Alcuni oggetti possono avere più colori (es. la **sedia** con Brown/Grey/Purple/Turquoise). Nella palette, selezionandoli, si apre un **popover** con le varianti; la variante scelta si salva per ogni cella (campo `objectVariant`). Convenzione nomi: `oggetto_colore.png` (es. `chair_brown.png`, `chair_purple.png`).

## Rotazione / Mirror (letto e telo)

- **R** = ruota di 90° (verticale ↔ orizzontale).
- **M** = mirror (specchia l'immagine) → copre il lato del cuscino senza texture extra.

Car e bus sono fissi orizzontali (no rotazione).

## Manifesto asset da disegnare

Convenzioni PNG: **sfondo trasparente**, oggetto centrato con ~10% margine, pixel art pulita (`image-rendering: pixelated`). Salva in `assets/` con i nomi esatti.

### Oggetti a 1 cella (32×32)

| File | Oggetto |
|---|---|
| `chair.png` | sedia *(con varianti colore: `chair_<colore>.png`)* |
| `horse.png` | cavallo |
| `plant.png` | piantina |
| `tv.png` | TV |
| `shelf.png` | scaffale |
| `crate.png` | cassa |
| `box.png` | scatolone |
| `boulder.png` | masso |
| `barrel.png` | barile |
| `lion.png` | leone |
| `bush.png` | cespuglio |
| `flowers.png` | fiori |
| `tree.png` | albero |
| `cactus.png` | cactus |
| `statue.png` | statua |
| `weapon_rack.png` | porta armi |
| `cash_register.png` | registratore di cassa |
| `trash_can.png` | cestino |
| `debris.png` | detriti |
| `gift_box.png` | pacco regalo |
| `locker.png` | armadietto metallico |
| `punching_bag.png` | sacco da boxe |
| `gas_pump.png` | distributore benzina |
| `catapult.png` | catapulta |
| `vase.png` | vaso |
| `pumpkin.png` | zucca |
| `cow.png` | mucca |
| `bear.png` | orso |
| `pig.png` | maiale |
| `oil_stain.png` | chiazza d'olio |
| `mud.png` | fango |

Gli oggetti **alti** (piantina, scaffale, albero, cactus, statua, porta armi, cestino, armadietto, sacco da boxe, distributore, catapulta, vaso) si possono disegnare **32×48** per più dettaglio.

### Oggetti multi-cella a footprint fisso

| File | Oggetto | Celle | PNG |
|---|---|---|---|
| `bed.png` | letto | 2 | **32×64** (1:2, verticale, cuscino in alto) |
| `tarp.png` | telo | 2 | 64×32 (2:1, orizzontale) |
| `car.png` | automobile | 2 | 64×32 (2:1, orizzontale) |
| `bus.png` | autobus | 3 | 96×32 (3:1, orizzontale) |

### Autotile — tappeto e tavolo (13 tile 32×32 ciascuno)

Per `rug` e `table`, stessa convenzione (`_fill`, lati `_n/_s/_e/_w`, angoli esterni `_ne/_nw/_se/_sw`, angoli interni `_in_ne/_in_nw/_in_se/_in_sw`).

### Flooring (tile 32×32, seamless)

- **Pattern colorabili** (contorno in scala di grigi, tinta applicata dall'editor): `floor_planks.png`, `floor_tiles.png`, `floor_checker.png`, `floor_dots.png`, `floor_stripes.png`.
- **Texture naturali a colori**: `floor_grass.png`, `floor_asphalt.png`, `floor_stone.png`, `floor_sand.png`.
- **Acqua**: `floor_water.png` (blu, con flag calpestabile).

> Nota: flooring attualmente è generato via CSS (nessun PNG richiesto). I PNG sopra sono per una resa pixel art migliore; quando li fornisci li attivo.

## Decisioni (log)

- PWA, niente DB; JSON export/import (nome file = nome livello).
- Griglia e stanze separate; nessuna stanza di default.
- Lettera personaggio = iniziale automatica (dedup).
- Personaggi su celle vuote + calpestabili; X sulle non occupabili.
- Difficoltà: very easy / easy / medium / hard / expert.
- Oggetti multi-cella: tappeto e tavolo = autotile; letto/telo = rotabili (R+M); auto/bus = fissi orizzontali.
- Acqua = tile unica con flag calpestabile/sì-no.
- Sidebar edit: 4 tab (Level · Characters · Rooms+Flooring · Objects).

## Roadmap implementazione

1. ~~Sidebar a 4 tab + campo difficoltà~~ ✅
2. ~~Aggiunta nuovi oggetti a `defaults.js` (placeholder emoji)~~ ✅
3. ~~Flooring layer (pavimenti con picker colore + acqua con flag)~~ ✅
4. Autotile per rug/table (rendering quando arrivano i PNG; convenzioni già definite).
5. ~~Varianti colore (popover)~~ ✅ (sedia con 4 colori come esempio)
6. ~~Rotazione R+M per letto/telo (e refactor da 4 angoli a rotate+mirror)~~ ✅
