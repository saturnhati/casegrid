# Casegrid — art direction brief

Basic pixel-art set, generated deterministically. The goal for now is
ownership and consistency, not detail: every shipped sprite is produced by
`scripts/generate-assets.mjs` under the MIT license.

## Technical frame

- 2D top/side hybrid, fixed camera, no animation.
- Cell size: 32×32 CSS px minimum (the app scales the grid up to 120 px).
- Native sprite sizes: 32×32 (single cell), 32×64 / 64×32 (2 cells),
  96×32 (3 cells), 32×48 (tall props), 32×56 (tree).
- Format: 8-bit RGBA PNG, hard alpha (no semi-transparent edges).
- Filtering: nearest neighbour (`image-rendering: pixelated`), no mipmaps.
- Palette: 24 fixed hues, dark plum outline `#2b2430`, pastel fills.

## Visual system

- Shape language: chunky readable silhouettes, 1 px dark outline, 2–3 value
  steps per material (base / shade / highlight).
- Light: top-left, one highlight band per object, one shadow band at the base.
- Detail density: 3–6 internal marks per 32×32 sprite; no textures smaller
  than 1 px.
- View: cross-section/flat for furniture, side view for vehicles and animals.
- Floor tiles: seamless on both axes, low contrast so letters and suspects
  remain readable above them.

## Colour roles

| Role | Examples |
|---|---|
| Outline | `#2b2430` |
| Wood | `#b5794a` `#8a5230` `#d9a06b` `#6b4026` |
| Metal | `#9aa1a8` `#6f7378` `#c9ced3` |
| Stone | `#a8adb5` `#7d838a` `#cdd2d6` |
| Foliage | `#6cbf6c` `#4a9a55` `#93d98a` |
| Water | `#6fb7de` `#4f97c4` `#a8d8ee` |
| Fabric variants | red/blue/green/grey/purple/turquoise/yellow/pink/brown |
| Rug base | `#b39ddb` (hue-rotated by the variant filter) |

## Tinted layers

Objects whose colour is chosen in the UI ship as **white** shapes so the
SVG `feColorMatrix` filter in `src/js/render/_tint.js` can tint them:
car body/detail, plant leaves/pot, tree canopy/trunk, shrub base/texture,
oil stains. Keep them desaturated: the tint multiplies the sprite colour.

## Regeneration and QA

```bash
node scripts/generate-assets.mjs          # rewrite assets/*.png + manifest
node scripts/generate-assets.mjs --sheet  # also build a preview contact sheet
```

Checks before shipping a batch:

1. Every file listed in `assets/asset-manifest.json` exists and has the
   declared size.
2. Alpha is real: transparent pixels (0) or opaque (255), no baked
   checkerboard.
3. Contact sheet reviewed at 1× and 3×.
4. `sw.js` precache contains every new file and `CACHE` is bumped.
5. No external/licensed art remains: only files produced by the generator.
