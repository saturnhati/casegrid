import { store, key, pushHistory, isVoidCell } from './_store.js';

export function paintFloor(type, color, walkable, cells, commit = true) {
  const doc = store.doc;
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    if (isVoidCell(doc, r, c)) return false;
    const cur = doc.flooring[key(r, c)];
    if (type == null) return !!cur;
    if (type === 'water') return !(cur && cur.type === 'water' && cur.walkable === walkable);
    return !(cur && cur.type === type && cur.color === color);
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    const k = key(r, c);
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    if (isVoidCell(doc, r, c)) continue;
    if (type == null) delete doc.flooring[k];
    else if (type === 'water') doc.flooring[k] = { type: 'water', walkable };
    else doc.flooring[k] = { type, color };
  }
  return true;
}
