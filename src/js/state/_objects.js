import { store, key, pushHistory, isVoidCell } from './_store.js';
import { OBJECT_TYPES } from '../defaults/index.js';

const WALKABLE_SET = {};
for (const o of OBJECT_TYPES) WALKABLE_SET[o.id] = o.walkable;

export function stampAnchorFor(type, r, c) {
  const o = OBJECT_TYPES.find((x) => x.id === type);
  const n = o && o.cells > 1 ? o.cells : 1;
  const rotatable = o && o.rotatable;
  const { rows, cols } = store.doc.grid;
  const vertical = rotatable && store.rotation % 2 === 0;
  if (vertical) {
    const r0 = (r + n <= rows) ? r : Math.max(0, rows - n);
    return { r0, c0: c, n, vertical };
  }
  const c0 = (c + n <= cols) ? c : Math.max(0, cols - n);
  return { r0: r, c0, n, vertical };
}

export function stampObject(type, r, c) {
  const doc = store.doc;
  const o = OBJECT_TYPES.find((x) => x.id === type);
  if (!o || !(o.cells > 1)) return false;
  const a = stampAnchorFor(type, r, c);
  const cells = [];
  for (let i = 0; i < a.n; i++) {
    if (a.vertical) cells.push([a.r0 + i, a.c0]);
    else cells.push([a.r0, a.c0 + i]);
  }
  const anchorKey = key(a.r0, a.c0);
  const variant = (o.variants && store.objectVariant) ? store.objectVariant : null;
  const mirrorVal = o.mirrorable ? (store.mirrored ? 1 : 0) : null;
  const changed = cells.some(([rr, cc]) =>
    rr >= 0 && cc >= 0 && rr < doc.grid.rows && cc < doc.grid.cols && !isVoidCell(doc, rr, cc) && (doc.objects[key(rr, cc)] || null) !== type
  ) || (o.rotatable && doc.objectRotation[anchorKey] !== store.rotation)
    || (o.mirrorable && doc.objectRotation[anchorKey] !== mirrorVal)
    || (variant && (doc.objectVariant[anchorKey] || null) !== variant);
  if (!changed) return false;
  pushHistory();
  for (const [rr, cc] of cells) {
    if (rr < 0 || cc < 0 || rr >= doc.grid.rows || cc >= doc.grid.cols) continue;
    if (isVoidCell(doc, rr, cc)) continue;
    doc.objects[key(rr, cc)] = type;
  }
  if (o.rotatable) doc.objectRotation[anchorKey] = store.rotation;
  else if (o.mirrorable) doc.objectRotation[anchorKey] = mirrorVal;
  else doc.objectRotation[anchorKey] = 0;
  if (variant) doc.objectVariant[anchorKey] = variant;
  else delete doc.objectVariant[anchorKey];
  return true;
}

export function paintObject(type, cells, commit = true) {
  const doc = store.doc;
  const o = OBJECT_TYPES.find((x) => x.id === type);
  const variant = (o && o.variants && store.objectVariant) ? store.objectVariant : null;
  const isRug = type === 'rug';
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    if (isVoidCell(doc, r, c)) return false;
    const k = key(r, c);
    if (type == null) return !!(doc.objects[k] || doc.rugs[k]);
    if (isRug) {
      if ((doc.rugs[k] || null) !== 'rug') return true;
      return variant ? (doc.rugVariant[k] || null) !== variant : !!doc.rugVariant[k];
    }
    if ((doc.objects[k] || null) !== type) return true;
    return variant ? (doc.objectVariant[k] || null) !== variant : !!doc.objectVariant[k];
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    const k = key(r, c);
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    if (isVoidCell(doc, r, c)) continue;
    if (type == null) {
      delete doc.objects[k]; delete doc.objectVariant[k];
      delete doc.rugs[k]; delete doc.rugVariant[k];
    } else if (isRug) {
      doc.rugs[k] = 'rug';
      if (variant) doc.rugVariant[k] = variant;
      else delete doc.rugVariant[k];
    } else {
      doc.objects[k] = type;
      if (variant) doc.objectVariant[k] = variant;
      else delete doc.objectVariant[k];
    }
  }
  return true;
}

export function isOccupiable(doc, r, c) {
  if (isVoidCell(doc, r, c)) return false;
  const f = doc.flooring[key(r, c)];
  if (f && f.type === 'water' && !f.walkable) return false;
  const type = doc.objects[key(r, c)];
  if (!type) return true;
  return !!WALKABLE_SET[type];
}
