# Casegrid

**English** · [Italiano](README.it.md)

Editor and solver for murder-mystery logic puzzles (Sudoku + whodunit) in the style of [Murdoku](https://murdoku.com/). A PWA with no backend: your data stays on your device and moves through JSON export/import.

**Independent, free and open source**: not affiliated with Manuel Garand / Studios Digivoid Inc. "Murdoku" is a registered trademark of its owners; it appears here only as a descriptive reference to the genre and to the official game. No official assets or text are included.

## Run it

```bash
cd "Coding Projects/casegrid"
pnpm dev              # zero-dependency static server (scripts/serve.mjs, port 8000)
```

It is a PWA: you can install it on iPad/iPhone ("Add to Home Screen"). Do not open `index.html` directly (ES modules and the service worker need an HTTP server). No `pnpm install` needed: there are no dependencies.

## Creation flow

On first load the sidebar opens on **Level** and a four-step guide appears above the grid:

1. **Draw your first room** — press Start drawing (or use Paint with a room selected) and drag on the grid.
2. **Add some furniture** — opens the Objects tab.
3. **Add the suspects** — opens the Characters tab.
4. **Write the case** — takes you to the general clues.

The guide can be dismissed with ✕ and comes back when you create a new level. **Load example** (in the first step or in the Level tab) loads *The Manor Case*: a playable 6×6, two rooms, five suspects plus the victim **V**, two starting placements and clues. Place everyone using the clues; the case is complete when each row and column has one character. Undo takes you back to the previous level.

## Offline and fonts

- `sw.js` is **cache-first** and precaches every asset listed in `ASSETS` (including `src/js/render/_tint.js` and the fonts).
- After any JS/CSS/asset change, **bump `CACHE`** (currently `casegrid-v73`) and reload with Cmd+Shift+R.
- *Press Start 2P* and *VT323* are **self-hosted** in `assets/fonts/` (Latin subset, woff2, OFL license in `assets/fonts/OFL-*.txt`): no Google Fonts request, the app looks the same offline.

## Architecture

- **Vanilla JS + ES modules**, no dependencies, no build step.
- All code lives in `src/`, split into `src/css` and `src/js`.
- Each module is a folder with an `index.js` that re-exports the other files, named with a leading `_` (so `index` stays last in the tree view).
- Layout:
  - `src/js/index.js` — entry point (starts `app`).
  - `src/js/app/` — bootstrap, DOM events, theme, zoom, popover, modal.
  - `src/js/state/` — data model + undo, split by domain (`_store`, `_rooms`, `_objects`, `_flooring`, `_characters`, `_play`).
  - `src/js/render/` — rendering (`_grid`, `_toolbar`, `_sidebar`, `_hint`, `_topbar`, `_all`, `_util`).
  - `src/js/edit/`, `src/js/play/`, `src/js/io/`, `src/js/defaults/` (with `_example.js` for the demo level).
- **Undo** uses snapshots (a stack of document copies).
- **Theme**: follows the operating system by default (`prefers-color-scheme`), with a manual Light/Dark override from the header toggle or the Level tab; the choice is saved in `localStorage`.

## Modes

- **Edit** — build the level: grid, rooms, walls/windows/doors, objects, characters, clues, flooring.
- **Play** — solve it: place characters (small letter / definitive), X marks, notes.

### Setting (Level)
- **Classic** — base rules.
- **Medieval** — **noble** rooms (👑 badge in the Rooms tab) and character classes: **Noble** (👑, noble cells only), **Villager** (🧑‍🌾, non-noble cells only), **Knight** (🛡️, no restriction). Constraints apply while placing in Play.

### Play mode (rules)
- Select a character → **tap** places a small letter (candidate).
- **Long-press** (500 ms) places a circled capital letter (definitive) and adds X marks to its row and column.
- **X** tool marks cells freely; **Erase** removes marks.

## Toolbar (edit mode)

Every button has a tooltip; the groups are paint tools, wall markers and zoom.

| Tool | What it does |
|---|---|
| Pan | Drag to move the grid when it is zoomed in; it also stops painting. |
| Grid | Restores plain cells, clearing room and void. |
| Void | Carves a hole; removes room, objects, floors and marks. |
| Paint | Paints the selected room or floor, depending on what you picked in the sidebar. The label shows the current target. |
| Wand | Fills a connected area into the selected room. |
| Window | Click a cell edge to add or remove a window. |
| Door | Click a cell edge to add or remove a door. |
| Rotate / Mirror | Appears for rotatable or mirrorable objects (R / M keys). |
| − / % / + / 1:1 | Zoom out, current zoom, zoom in, reset. |

Header actions: **Edit/Play**, **New**, **Load**, **Save**, **Undo**.
In Play mode the toolbar becomes **Character**, **Mark** and **Erase**.

## Sidebar (edit mode) — 4 tabs

On phones the sidebar becomes a bottom panel: the four tabs sit in a bar at the bottom of the screen, the panel opens above it at a fixed height and scrolls on its own, so the grid stays visible and usable.

1. **Level** — name, setting (classic/medieval), difficulty, grid (rows×columns), Load example.
2. **Rooms** — rooms (name, color, noble flag in medieval), flooring and water.
3. **Objects** — object palette (color variants and rotation).
4. **Characters** — characters (name, gender, class in medieval, clue, color, automatic letter) plus general clues.

## Data model (JSON)

```json
{
  "version": 1,
  "name": "Level name",
  "setting": "classic",
  "difficulty": "easy",
  "grid": { "rows": 9, "cols": 9 },
  "rooms": [ { "id": "r1", "name": "Kitchen", "color": "#fdecea", "noble": false, "cells": [[0,0]] } ],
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

Import normalizes missing fields: `setting` → `classic`, `room.noble` → `false`, `character.class` → `knight`, `objectVariant` → `{}`.

## Flooring

- **Floors** (a layer below objects, never blocking): CSS-generated patterns — `plain`, `checker`, `planks`, `tiles`, `dots`, `stripes` (geometric, any color) plus `grass`, `asphalt`, `stone`, `sand` (natural textures with a default color that you can still change). Pick a color from the palette (8 muted tones) or with the custom color picker. The pattern uses the base color plus an automatically generated darker shade.
- **Water**: a single blue tile with a **walkable yes/no** flag (e.g. pool = yes, pond = no). Non-walkable water blocks characters like a blocking object.
- Paint it with the **Floor** tool in the toolbar.

## Difficulty

Values: `very easy`, `easy`, `medium`, `hard`, `expert`.

## Grid / Rooms / Walls

- The **grid** is independent from rooms: cells can be normal, `void` (holes), or assigned to a room.
- **Thick walls** appear automatically between cells of different rooms and on the outer edge; cells in the same room only show the thin grid line.
- **Windows** and **doors** are wall markers (dedicated tools). Windows are larger (9px) and light blue; doors are wood-colored.

## Objects

Asset conventions: transparent background, centered object with ~10% margin, clean pixel art (`image-rendering: pixelated`). All assets are PNGs generated by `scripts/generate-assets.mjs` (see `assets/ART-DIRECTION.md`).

### Walkable (letters render above)

| Object | Cells | Asset | Notes |
|---|---|---|---|
| Rug | 1+ (composable) | 7 tiles, 32×32 | autotile, **layer below objects** |
| Armchair | 1 | `chair_<color>.png` (4) | legacy alias "Chair" |
| Bed | 2 | `bed_<color>.png` + `_h` (12) | R+M |
| Horse | 1 | `horse.png` | |
| Oil stain | 1 | 2 PNG layers | tinted at runtime |
| Tarp | 2 | `tarp_<color>.png` (7) | rotatable (mirrored) |
| Mud | 1 | reuses oil stain layers | tinted at runtime |
| Car | 2 | 3 PNG layers (body/wheel outline) | fixed horizontal, tinted at runtime |
| Bus | 3 | `bus.png` (96×32) | fixed horizontal |

### Blocking

| Object | Cells | Asset |
|---|---|---|
| Table | 1 | `table.png` 32×32 (no autotile) |
| Plant | 1 | 2 PNG layers, 32×48 |
| TV | 1 | `tv.png` 32×32 |
| Shelf | 1 | `shelf.png` 32×32 |
| Crate | 1 | `crate.png` 32×32 |
| Box | 1 | `box.png` 32×32 (cardboard, distinct from the crate) |
| Boulder | 1 | `boulder.png` 32×32 |
| Barrel | 1 | `barrel.png` 32×32 |
| Lion | 1 | `lion.png` 32×32 |
| Bush | 1 | 2 PNG layers, 32×32 |
| Flowers | 1 | `flowers_<color>.png` (5) |
| Tree | 1 | 2 PNG layers, 32×56 |
| Cactus | 1 | `cactus.png` 32×32 |
| Statue | 1 | `statue.png` 32×48 |
| Weapon rack | 1 | `weapon_rack.png` |
| Cash register | 1 | `cash_register.png` |
| Trash can | 1 | `trash_can.png` |
| Debris | 1 | `debris.png` |
| Gift box | 1 | `gift_box.png` |
| Metal locker | 1 | `locker.png` |
| Punching bag | 1 | `punching_bag.png` |
| Gas pump | 1 | `gas_pump.png` |
| Catapult | 1 | `catapult.png` |
| Vase | 1 | `vase.png` |
| Pumpkin | 1 | `pumpkin.png` |
| Cow | 1 | `cow.png` |
| Bear | 1 | `bear.png` |
| Pig | 1 | `pig.png` |

## Autotile (rug and table)

**Rug**: autotile enabled (7 tiles, neighbour bitmask). **Table**: single PNG, autotile not implemented — **frozen**.

Naming convention (13 tiles per object), e.g. the rug in `assets/`:

```
rug_fill.png        # solid interior
rug_n.png rug_s.png rug_e.png rug_w.png         # sides
rug_ne.png rug_nw.png rug_se.png rug_sw.png     # outer corners
rug_in_ne.png rug_in_nw.png rug_in_se.png rug_in_sw.png   # inner corners
```

Same for `table_*`.

## Color variants

Some objects have multiple colors or layers. Selecting them in the palette opens a **popover** with the variants; the choice is stored per cell in `objectVariant` (variant id).

Two mechanisms, defined in `src/js/defaults/_defaults.js`:

- **`variants` with `img`** — separate files per color (`chair_brown.svg`, `bed_blue.svg` / `bed_blue_h.svg` for the horizontal orientation).
- **`layers` + tint** — one or more monochrome (white) PNGs tinted at runtime with `tintFilter()` (`src/js/render/_tint.js`, SVG `feColorMatrix`). Used by car, plant, bush, tree and oil stain: one asset per shape, any color, no duplicate files.

The emoji fallback remains for objects without assets.

## Rotation / Mirror (bed and tarp)

- **R** = rotate 90° (vertical ↔ horizontal).
- **M** = mirror the image, which covers the pillow side without extra textures.

Car and bus are fixed horizontal (no rotation).

## Assets and generation

All assets are **procedural PNGs** produced by `scripts/generate-assets.mjs` (no dependencies). The brief, palette and QA rules live in `assets/ART-DIRECTION.md`; the file/size/license list is in `assets/asset-manifest.json`.

```bash
node scripts/generate-assets.mjs          # rewrite assets/*.png + manifest
node scripts/generate-assets.mjs --sheet  # add a preview contact sheet
```

- Sizes: 32×32 (1 cell), 32×64 / 64×32 (2 cells), 96×32 (3 cells), 32×48 (tall props), 32×56 (tree).
- Nearest-neighbour filtering (`image-rendering: pixelated`), hard alpha, fixed palette, `#2b2430` outline.
- Color-variable objects use **white** layers tinted at runtime; rug and bed/chair/tarp use one file per color.
- **38 objects: all with a generated PNG asset** (no emoji). The rug is a separate layer and can sit below any object. To change a sprite, extend the script.
- Flooring: geometric patterns are CSS; `floor_grass*` and `floor_water` are generated seamless PNG tiles.
- Rug: 7 tiles (`fill`, `side`, `corner`, `thin`, `thinCorner`, `thinEnd`, `single`), rotated with CSS. Diagonal holes have no inner tile: the orthogonal cells draw the border and the concave corner gets a small rounded 3px block. Grid lines stay visible above the rug. Stored in `rugs`/`rugVariant`, rendered below objects; older levels with the rug in `objects` are migrated on import.

## Decisions (log)

- PWA, no DB; JSON export/import (file name = level name).
- Grid and rooms are separate; no default room.
- Character letter = automatic initial (deduplicated).
- Characters go on empty or walkable cells; X marks unusable cells.
- Difficulty: very easy / easy / medium / hard / expert.
- Multi-cell objects: rug and table = autotile; bed/tarp = rotatable (R+M); car/bus = fixed horizontal.
- Water = single tile with a walkable yes/no flag.
- Edit sidebar: 4 tabs (Level · Rooms · Objects · Characters); it opens on Level.
- Toolbar: Pan (move without editing) and Paint (the selected room or floor) plus Grid, Void, Wand, Window and Door.
- Guided four-step creation flow + *The Manor Case* demo level.
- "Chair" → **"Armchair"** (UI label); the id stays `chair` and `objectById` accepts the legacy `chair`/`Chair` aliases.
- **Classic / medieval** setting with noble rooms and character classes (noble/villager/knight).
- Color variants: white layers tinted at runtime (`layers` + `tintFilter`) instead of one file per color; rug/bed/chair/tarp use one file per color.
- Self-hosted fonts (OFL) in the precache; MIT `LICENSE`.
- Coherent UI (2 Dec): **VT323** for the whole interface, **Press Start 2P** only
  for the brand; square pixel buttons with a 2px border and hard shadow; **violet**
  accent (`#7c3aed` light, `#a78bfa` dark) with `--on-accent` for contrast.
- Theme follows the operating system by default; the header toggle and the Level
  tab can override it with Light or Dark, and the choice is saved. Toolbar tools
  have descriptive tooltips.
- Rug autotile: enabled; table: frozen.
- Public name: **Casegrid** (repo/app/PWA), with a descriptive reference to Murdoku and a non-affiliation disclaimer.
- Assets: procedural PNGs generated by `scripts/generate-assets.mjs`, provenance in `assets/asset-manifest.json`.

## Roadmap

1. ~~Four-tab sidebar + difficulty field~~ ✅
2. ~~New objects in `defaults.js` (emoji placeholders)~~ ✅
3. ~~Flooring layer (color-picker floors + water flag)~~ ✅
4. ~~Rug autotile~~ ✅ (7 tiles); `table` autotile frozen.
5. ~~Color variants (popover)~~ ✅ (armchair, bed, car, plants/trees/bushes, oil stain)
6. ~~R+M rotation for bed/tarp (and refactor from 4 corners to rotate+mirror)~~ ✅
7. ~~Medieval setting: noble rooms + character classes with play constraints~~ ✅
8. ~~Assets: full procedural PNG set (objects, variants, tiles, flooring)~~ ✅
9. ~~Public rename to Casegrid + trademark disclaimer~~ ✅
10. ~~Static deploy~~ ✅ at [casegrid.saturnhati.com](https://casegrid.saturnhati.com).
11. ~~Guided creation flow + demo level~~ ✅
12. Next: UI polish (fonts, palette, mobile toolbar).

## License and trademarks

- **Code and assets**: MIT (see `LICENSE`). Assets are generated procedurally by `scripts/generate-assets.mjs` and do not derive from third-party packs.
- **Fonts**: *Press Start 2P* and *VT323*, SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`).
- **Independence**: Casegrid is a free, open-source project and is **not affiliated** with Manuel Garand or Studios Digivoid Inc.
- **Trademark**: "Murdoku" is a registered trademark of Studios Digivoid Inc. (EU 019308162, UK UK00004336152, Canada TMA1459099). It appears here only as a descriptive reference to the genre and the [official game](https://murdoku.com/); it is not used as the product name, domain or icon. No official artwork, text or book is included.
- Details in `NOTICE`. This notice is informational and is not legal advice.
