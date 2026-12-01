import { store, buildRoomIndex, isVoidCell, key, parseKey, isWallEdge, stampAnchorFor } from '../state/index.js';
import { objectById, FLOOR_PATTERNS } from '../defaults/index.js';
import { shade } from './_util.js';
import { tintFilter, DROP_SHADOW } from './_tint.js';

let conflictKeys = new Set();

export function setConflicts(keys) {
  conflictKeys = keys ? new Set(keys) : new Set();
}

function letterColorMap(doc) {
  const m = {};
  for (const ch of doc.characters) m[ch.letter] = ch.color;
  return m;
}

function collect(doc) {
  const idx = buildRoomIndex(doc);
  const voidSet = new Set(doc.void.map(([r, c]) => key(r, c)));
  const roomMap = {};
  for (const room of doc.rooms) roomMap[room.id] = room;
  return {
    idx,
    voidSet,
    roomMap,
    objects: doc.objects,
    objectVariant: doc.objectVariant || {},
    rugs: doc.rugs || {},
    rugVariant: doc.rugVariant || {},
    flooring: doc.flooring || {},
    pencils: doc.play.pencils,
    definitive: doc.play.definitive,
    marks: doc.play.marks,
    letterColor: letterColorMap(doc),
    rows: doc.grid.rows,
    cols: doc.grid.cols
  };
}

function borders(s, r, c) {
  const roomId = s.idx[key(r, c)];
  const room = s.roomMap[roomId];
  const noble = !!(room && room.noble);
  const kind = (rr, cc) => {
    if (rr < 0 || cc < 0 || rr >= s.rows || cc >= s.cols) return 'outside';
    const k = key(rr, cc);
    if (s.voidSet.has(k)) return 'void';
    return s.idx[k];
  };
  const neighborNoble = (rr, cc) => {
    if (rr < 0 || cc < 0 || rr >= s.rows || cc >= s.cols) return false;
    const nRoomId = s.idx[key(rr, cc)];
    if (!nRoomId || nRoomId === roomId) return false;
    return !!(s.roomMap[nRoomId] && s.roomMap[nRoomId].noble);
  };
  const wall = '3px solid var(--wall-color)';
  const nobleWall = '3px solid var(--noble-color)';
  const thin = '1px solid var(--gridline)';
  const none = '0 solid transparent';

  const topKind = kind(r - 1, c);
  const leftKind = kind(r, c - 1);
  const rightKind = kind(r, c + 1);
  const bottomKind = kind(r + 1, c);

  const top = (topKind === 'outside' || topKind === 'void' || topKind !== roomId) ? (noble || neighborNoble(r - 1, c) ? nobleWall : wall) : thin;
  const left = (leftKind === 'outside' || leftKind === 'void' || leftKind !== roomId) ? (noble || neighborNoble(r, c - 1) ? nobleWall : wall) : thin;
  let right, bottom;
  if (rightKind === 'outside' || rightKind === 'void') right = noble ? nobleWall : wall;
  else if (rightKind === roomId) right = thin;
  else right = none;
  if (bottomKind === 'outside' || bottomKind === 'void') bottom = noble ? nobleWall : wall;
  else if (bottomKind === roomId) bottom = thin;
  else bottom = none;

  // Adjacent rug cells share one continuous surface: drop the thin grid line
  // (room walls are kept, they are not "thin").
  const rugAt = (rr, cc) => rr >= 0 && cc >= 0 && rr < s.rows && cc < s.cols && s.rugs[key(rr, cc)] === 'rug';
  const result = { top, left, right, bottom };
  if (rugAt(r, c)) {
    if (result.top === thin && rugAt(r - 1, c)) result.top = none;
    if (result.left === thin && rugAt(r, c - 1)) result.left = none;
    if (result.right === thin && rugAt(r, c + 1)) result.right = none;
    if (result.bottom === thin && rugAt(r + 1, c)) result.bottom = none;
  }

  return result;
}

function cellHTML(r, c, s) {
  const k = key(r, c);
  if (s.voidSet.has(k)) {
    return `<div class="cell void" data-r="${r}" data-c="${c}"></div>`;
  }
  const roomId = s.idx[k];
  const room = s.roomMap[roomId];
  const b = borders(s, r, c);
  const conflict = conflictKeys.has(k) ? ' conflict' : '';
  const floor = s.flooring[k];
  let bgStyle = '';
  let floorCls = '';
  let floorLayer = '';
  if (floor) {
    if (floor.type === 'water') {
      floorLayer = `<div class="floor-img" style="background-image:url(assets/floor_water.png)"></div>`;
    } else {
      const fp = FLOOR_PATTERNS.find((x) => x.id === floor.type);
      if (fp && fp.tiles && fp.tiles.length) {
        floorLayer = tileFloorHTML(r, c, fp);
      } else {
        floorCls = ` floor-${floor.type}`;
        bgStyle = `--floor-color:${floor.color};--floor-color2:${shade(floor.color, -18)};`;
      }
    }
  } else {
    bgStyle = `background:${room ? room.color : 'var(--cell-bg)'};`;
  }
  let content = '';
  let rugLayer = '';
  let rugFilter = '';
  const kRug = s.rugs[k];
  if (kRug === 'rug') {
    const rugObj = objectById('rug');
    const rv = variantOf(rugObj, s.rugVariant[k]);
    rugFilter = (rv && rv.filter) || '';
    rugLayer = rugTileHTML(r, c, s, rugObj, '');
  }
  const objType = s.objects[k];
  if (objType) {
    const o = objectById(objType);
    if (o && !isStampObject(o)) {
      const dim = o.walkable ? ' obj-dim' : '';
      const layers = objectLayers(o, s.objectVariant[k]);
      if (layers) {
        content += objectLayersHTML(o, s.objectVariant[k], dim);
      } else if (o.variants) {
        const v = variantOf(o, s.objectVariant[k]);
        if (v.img) content += `<img class="obj-img${dim}" src="${v.img}" alt="${o.label}" draggable="false" style="filter:${DROP_SHADOW}">`;
        else content += shapeHTML(r, c, s, objType, dim, v.color || o.color);
      } else if (o.img) {
        content += `<img class="obj-img${dim}" src="${o.img}" alt="${o.label}" draggable="false" style="filter:${DROP_SHADOW}">`;
      } else if (o.color) {
        content += shapeHTML(r, c, s, objType, dim, o.color);
      } else {
        content += `<div class="obj-icon${dim}">${o.icon}</div>`;
      }
    }
  }
  const def = s.definitive[k];
  if (def) {
    const color = s.letterColor[def] || '#111';
    content += `<div class="def-letter" style="color:${color};border-color:${color}">${def}</div>`;
  } else if (s.marks[k]) {
    content += `<div class="xmark">✕</div>`;
  } else {
    const pencils = s.pencils[k] || [];
    if (pencils.length) {
      content += `<div class="pencils">${pencils.map((l) => `<span data-letter="${l}" class="${l === store.hoverLetter ? 'hl' : ''}" style="color:${s.letterColor[l] || '#111'}">${l}</span>`).join('')}</div>`;
    }
  }
  const dim = store.mode === 'play' ? '<div class="bg-dim"></div>' : '';
  return `<div class="cell${floorCls}${conflict}" data-r="${r}" data-c="${c}" style="${bgStyle}border-top:${b.top};border-left:${b.left};border-right:${b.right};border-bottom:${b.bottom};--rug-filter:${rugFilter}">${floorLayer}${rugLayer}${content}${dim}</div>`;
}

function variantOf(o, id) {
  if (!o.variants || !o.variants.length) return null;
  return o.variants.find((x) => x.id === id) || o.variants[0];
}

export function objectLayers(o, variantId) {
  const v = variantOf(o, variantId);
  if (v && v.layers) return v.layers;
  return o.layers || null;
}

function objectLayersHTML(o, variantId, dim) {
  const layers = objectLayers(o, variantId);
  let html = '';
  layers.forEach((layer, i) => {
    const filter = [tintFilter(layer.color), i === 0 ? DROP_SHADOW : ''].filter(Boolean).join(' ');
    html += `<img class="obj-img${dim}" src="${layer.img}" alt="${o.label}" draggable="false"${filter ? ` style="filter:${filter}"` : ''}>`;
  });
  return html;
}

function isStampObject(o) {
  return !!(o && o.cells > 1 && (o.img || o.layers || (o.variants && o.variants.length)));
}

function cellHash(r, c) {
  let h = (r * 374761393 + c * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  h = (h ^ (h >> 16)) | 0;
  return h >>> 0;
}

function tileFloorHTML(r, c, p) {
  const n = p.tiles.length;
  const total = p.mirror ? n * 2 : n;
  const v = cellHash(r, c) % total;
  const idx = v % n;
  const mirrored = v >= n;
  return `<div class="floor-img${mirrored ? ' mirrored' : ''}" style="background-image:url(${p.tiles[idx]})"></div>`;
}

function shapeHTML(r, c, s, type, dim = '', color) {
  const same = (rr, cc) => rr >= 0 && cc >= 0 && rr < s.rows && cc < s.cols && s.objects[key(rr, cc)] === type;
  const hasTop = same(r - 1, c);
  const hasBottom = same(r + 1, c);
  const hasLeft = same(r, c - 1);
  const hasRight = same(r, c + 1);

  const inset = 'calc(var(--cell) * 0.06)';
  const rad = 'calc(var(--cell) * 0.14)';
  const mt = hasTop ? '0' : inset;
  const mb = hasBottom ? '0' : inset;
  const ml = hasLeft ? '0' : inset;
  const mr = hasRight ? '0' : inset;
  const rtl = (!hasTop && !hasLeft) ? rad : '0';
  const rtr = (!hasTop && !hasRight) ? rad : '0';
  const rbr = (!hasBottom && !hasRight) ? rad : '0';
  const rbl = (!hasBottom && !hasLeft) ? rad : '0';

  const bw = 'calc(var(--cell) * 0.08)';
  const bc = shade(color, -48);
  const bt = hasTop ? '0' : `${bw} solid ${bc}`;
  const bb = hasBottom ? '0' : `${bw} solid ${bc}`;
  const bl = hasLeft ? '0' : `${bw} solid ${bc}`;
  const br = hasRight ? '0' : `${bw} solid ${bc}`;

  return `<div class="shape${dim}" style="background:${color};margin:${mt} ${mr} ${mb} ${ml};border-radius:${rtl} ${rtr} ${rbr} ${rbl};border-top:${bt};border-bottom:${bb};border-left:${bl};border-right:${br};"></div>`;
}

function rugTileHTML(r, c, s, o, dim) {
  const same = (rr, cc) => rr >= 0 && cc >= 0 && rr < s.rows && cc < s.cols && s.rugs[key(rr, cc)] === 'rug';
  const N = same(r - 1, c), E = same(r, c + 1), S = same(r + 1, c), W = same(r, c - 1);
  const NE = same(r - 1, c + 1), SE = same(r + 1, c + 1), SW = same(r + 1, c - 1), NW = same(r - 1, c - 1);
  const count = (N ? 1 : 0) + (E ? 1 : 0) + (S ? 1 : 0) + (W ? 1 : 0);

  if (count === 4) {
    const d = (NE ? 1 : 0) + (SE ? 1 : 0) + (SW ? 1 : 0) + (NW ? 1 : 0);
    if (d === 4) return rugFill(o, dim);
    if (d === 3) {
      let rot;
      if (!NE) rot = 0;
      else if (!SE) rot = 90;
      else if (!SW) rot = 180;
      else rot = 270;
      return rugImg(o.tiles.inner, rot, o, dim);
    }
    if (d === 2) {
      if (!NW && !SW) return rugImg(o.tiles.thinInner, 0, o, dim);
      if (!NE && !NW) return rugImg(o.tiles.thinInner, 90, o, dim);
      if (!NE && !SE) return rugImg(o.tiles.thinInner, 180, o, dim);
      if (!SE && !SW) return rugImg(o.tiles.thinInner, 270, o, dim);
      return rugFill(o, dim);
    }
    if (d === 0) return rugImg(o.tiles.fourInner, 0, o, dim);
    return rugFill(o, dim);
  }

  if (count === 3) {
    let rot, mirror = false, type = 'side';
    if (!N) {
      rot = 0;
      if (SE && SW) type = 'side';
      else if (SE && !SW) type = 'sideInner';
      else if (!SE && SW) { type = 'sideInner'; mirror = true; }
      else type = 'sideInner2';
    } else if (!E) {
      rot = 90;
      if (NW && SW) type = 'side';
      else if (SW && !NW) type = 'sideInner';
      else if (!SW && NW) { type = 'sideInner'; mirror = true; }
      else type = 'sideInner2';
    } else if (!S) {
      rot = 180;
      if (NE && NW) type = 'side';
      else if (NW && !NE) type = 'sideInner';
      else if (!NW && NE) { type = 'sideInner'; mirror = true; }
      else type = 'sideInner2';
    } else {
      rot = 270;
      if (NE && SE) type = 'side';
      else if (NE && !SE) type = 'sideInner';
      else if (!NE && SE) { type = 'sideInner'; mirror = true; }
      else type = 'sideInner2';
    }

    if (type === 'sideInner2') rot = (rot + 270) % 360;

    const src = type === 'side' ? o.tiles.side : (type === 'sideInner' ? o.tiles.sideInner : o.tiles.sideInner2);
    return rugImg(src, rot, o, dim, mirror);
  }

  if (count === 2 && ((N && S) || (E && W))) {
    return rugImg(o.tiles.thin, (N && S) ? 90 : 0, o, dim);
  }

  if (count === 2) {
    let rot, thick;
    if (N && E) { rot = 180; thick = NE; }
    else if (E && S) { rot = 270; thick = SE; }
    else if (S && W) { rot = 0; thick = SW; }
    else { rot = 90; thick = NW; }
    return rugImg(thick ? o.tiles.corner : o.tiles.thinCorner, rot, o, dim);
  }

  if (count === 1) {
    let rot;
    if (W) rot = 0;
    else if (N) rot = 90;
    else if (E) rot = 180;
    else rot = 270;
    return rugImg(o.tiles.thinEnd, rot, o, dim);
  }

  return rugImg(o.tiles.single, 0, o, dim);
}

function rugFill(o, dim) {
  return `<div class="rug-fill${dim}" style="background:${o.color}"></div>`;
}

function rugImg(src, rot, o, dim, mirror) {
  const t = mirror ? `rotate(${rot}deg) scaleX(-1)` : `rotate(${rot}deg)`;
  return `<img class="rug-tile${dim}" src="${src}" alt="${o.label}" draggable="false" style="transform:${t}">`;
}

export function renderGrid() {
  const grid = document.getElementById('grid');
  const doc = store.doc;
  const { rows, cols } = doc.grid;

  const drawing = store.mode === 'play' || (store.tool.type !== 'select');
  grid.classList.toggle('drawing', drawing);

  const wrap = document.getElementById('canvas-wrap');
  const scrollEl = grid.closest('.grid-scroll');
  const availW = Math.max(0, wrap.clientWidth - 24);
  const availH = Math.max(0, scrollEl ? scrollEl.clientHeight - 32 : 0);

  let cell;
  if (store.mode === 'play') {
    cell = Math.floor(Math.min(availW / cols, availH / rows));
    cell = Math.max(22, Math.min(120, cell));
  } else {
    const base = Math.max(22, Math.min(60, Math.floor(availW / cols)));
    cell = Math.max(14, Math.min(200, Math.round(base * (store.zoom || 1))));
  }

  grid.style.setProperty('--cell', `${cell}px`);
  grid.style.gridTemplateColumns = `repeat(${cols}, ${cell}px)`;

  const s = collect(doc);
  let html = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) html += cellHTML(r, c, s);
  grid.innerHTML = html;

  renderWindows(grid, doc, cell);
  renderDoors(grid, doc, cell);
  renderRoomNames(grid, doc, s, cell);
  renderStamps(grid, doc, s, cell);
  renderGhostStamp(grid, cell);
}

function bedVariant(o, variantId) {
  if (o.variants && o.variants.length) {
    return o.variants.find((x) => x.id === variantId) || o.variants[0];
  }
  return null;
}

function bedHolderHTML(w, h, rot, cell, ghost, o, variantId, label = 'Object') {
  const inset = Math.max(1, Math.round(cell * 0.05));
  const holderW = w * cell - inset * 2;
  const holderH = h * cell - inset * 2;
  const long = Math.max(w, h) * cell - inset * 2;
  const short = Math.min(w, h) * cell - inset * 2;
  const v = bedVariant(o, variantId);
  const split = !!(v && v.imgH);

  let placement;
  if (split) {
    const isV = (rot % 2 === 0);
    placement = isV
      ? { w: short, h: long, extra: rot === 2 ? ' scale(-1,-1)' : '' }
      : { w: long, h: short, extra: rot === 3 ? ' scaleX(-1)' : '' };
  } else if (!o.rotatable) {
    placement = { w: long, h: short, extra: rot === 1 ? ' scaleX(-1)' : '' };
  } else {
    placement = { w: short, h: long, extra: ` rotate(${rot * 90}deg)` };
  }

  const layers = [];
  const objLayers = objectLayers(o, variantId);
  if (objLayers) {
    for (const layer of objLayers) layers.push({ src: layer.img, rgb: layer.color });
  } else if (split) {
    const src = (rot % 2 === 0) ? v.img : v.imgH;
    layers.push({ src, rgb: v.color });
  } else {
    layers.push({ src: v ? v.img : o.img, rgb: v ? v.color : o.color });
  }

  const cls = ghost ? 'bed ghost' : 'bed';
  const imgs = layers.map(({ src, rgb }, i) => {
    const filter = [tintFilter(rgb), i === 0 ? DROP_SHADOW : ''].filter(Boolean).join(' ');
    const style = `width:${placement.w}px;height:${placement.h}px;transform:translate(-50%,-50%)${placement.extra};${filter ? `filter:${filter};` : ''}`;
    return `<img src="${src}" alt="${label}" draggable="false" style="${style}">`;
  }).join('');

  return `<div class="${cls}" style="left:${inset}px;top:${inset}px;width:${holderW}px;height:${holderH}px;">${imgs}</div>`;
}

function renderGhostStamp(grid, cell) {
  if (store.tool.type !== 'object') return;
  const o = objectById(store.tool.objectType);
  if (!o || !(o.cells > 1)) return;
  if (!store.preview) return;
  const a = stampAnchorFor(o.id, store.preview.r, store.preview.c);
  const anchor = grid.querySelector(`.cell[data-r="${a.r0}"][data-c="${a.c0}"]`);
  if (!anchor) return;
  if (isStampObject(o)) {
    const horizontal = !o.rotatable;
    const w = horizontal ? a.n : (a.vertical ? 1 : a.n);
    const h = horizontal ? 1 : (a.vertical ? a.n : 1);
    const rot = horizontal ? (store.mirrored ? 1 : 0) : store.rotation;
    anchor.insertAdjacentHTML('beforeend', bedHolderHTML(w, h, rot, cell, true, o, store.objectVariant, o.label));
  } else {
    const holderW = (a.vertical ? 1 : a.n) * cell - 4;
    const holderH = (a.vertical ? a.n : 1) * cell - 4;
    anchor.insertAdjacentHTML('beforeend', `<div class="stamp-ghost" style="left:2px;top:2px;width:${holderW}px;height:${holderH}px;"></div>`);
  }
}

function renderStamps(grid, doc, s, cell) {
  const rotation = doc.objectRotation || {};
  for (const anchorKey of Object.keys(rotation)) {
    const o = objectById(s.objects[anchorKey]);
    if (!isStampObject(o)) continue;
    const [r, c] = parseKey(anchorKey);
    const rot = rotation[anchorKey];
    const n = o.cells || 2;
    const horizontal = !o.rotatable;
    const vertical = (rot % 2 === 0);
    const w = horizontal ? n : (vertical ? 1 : n);
    const h = horizontal ? 1 : (vertical ? n : 1);
    const anchor = grid.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (!anchor) continue;
    anchor.insertAdjacentHTML('beforeend', bedHolderHTML(w, h, rot, cell, false, o, s.objectVariant[anchorKey], o.label));
  }
}

function renderWindows(grid, doc, cell) {
  for (const w of doc.windows) {
    if (!isWallEdge(doc, w.r, w.c, w.side)) continue;
    const cellEl = grid.querySelector(`.cell[data-r="${w.r}"][data-c="${w.c}"]`);
    if (!cellEl) continue;
    const mark = document.createElement('div');
    mark.className = `window w-${w.side}`;
    cellEl.appendChild(mark);
  }
}

function renderDoors(grid, doc, cell) {
  for (const d of doc.doors) {
    if (!isWallEdge(doc, d.r, d.c, d.side)) continue;
    const cellEl = grid.querySelector(`.cell[data-r="${d.r}"][data-c="${d.c}"]`);
    if (!cellEl) continue;
    const mark = document.createElement('div');
    mark.className = `door w-${d.side}`;
    cellEl.appendChild(mark);
  }
}

function renderRoomNames(grid, doc, s, cell) {
  const seen = new Set();
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const k = key(r, c);
    const roomId = s.idx[k];
    if (!roomId || seen.has(roomId)) continue;
    const room = s.roomMap[roomId];
    if (!room || !room.name) continue;
    seen.add(roomId);
    const cellEl = grid.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) continue;
    const label = document.createElement('div');
    label.className = 'room-name';
    if (room.noble) {
      label.classList.add('noble');
      const crown = document.createElement('span');
      crown.className = 'crown';
      crown.textContent = '♛';
      label.appendChild(crown);
      label.appendChild(document.createTextNode(room.name));
    } else {
      label.textContent = room.name;
    }
    cellEl.appendChild(label);
  }
}
