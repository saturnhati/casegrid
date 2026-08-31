import { store, paintRoom, paintGrid, paintVoid, paintObject, paintFloor, toggleWindow, toggleDoor, wandAssign, ensureSelectedRoom, stampObject } from '../state/index.js';
import { objectById } from '../defaults/index.js';

export function cellFromPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  const cell = el && el.closest ? el.closest('.cell') : null;
  if (!cell) return null;
  const r = Number(cell.dataset.r);
  const c = Number(cell.dataset.c);
  return { r, c };
}

export function rectCells(a, b) {
  const cells = [];
  const r0 = Math.min(a.r, b.r), r1 = Math.max(a.r, b.r);
  const c0 = Math.min(a.c, b.c), c1 = Math.max(a.c, b.c);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells.push([r, c]);
  return cells;
}

function edgeFromPoint(cell, x, y, el) {
  const rect = el.getBoundingClientRect();
  const px = x - rect.left;
  const py = y - rect.top;
  const w = rect.width;
  const h = rect.height;
  const dist = {
    top: py,
    bottom: h - py,
    left: px,
    right: w - px
  };
  let best = 'top';
  let bestD = Infinity;
  for (const [side, d] of Object.entries(dist)) if (d < bestD) { bestD = d; best = side; }
  if (bestD > Math.min(w, h) * 0.4) return null;
  return best;
}

let gestureCommitted = false;

export function handlePointerDown(e) {
  const cell = cellFromPoint(e.clientX, e.clientY);
  if (!cell) return;
  const el = document.elementFromPoint(e.clientX, e.clientY).closest('.cell');
  gestureCommitted = false;

  if (store.tool.type === 'window') {
    const side = edgeFromPoint(cell, e.clientX, e.clientY, el);
    if (side) toggleWindow(cell.r, cell.c, side);
    return;
  }

  if (store.tool.type === 'door') {
    const side = edgeFromPoint(cell, e.clientX, e.clientY, el);
    if (side) toggleDoor(cell.r, cell.c, side);
    return;
  }

  if (store.tool.type === 'wand') {
    ensureSelectedRoom();
    wandAssign(cell.r, cell.c);
    return;
  }

  if (store.tool.type === 'object') {
    const o = objectById(store.tool.objectType);
    if (o && o.cells > 1) {
      stampObject(o.id, cell.r, cell.c);
      return;
    }
  }

  if (store.tool.type === 'room' || store.tool.type === 'grid' || store.tool.type === 'void' || store.tool.type === 'object' || store.tool.type === 'floor') {
    applyPaint([[cell.r, cell.c]]);
  }
}

function applyPaint(cells) {
  const t = store.tool;
  const commit = !gestureCommitted;
  let changed = false;
  if (t.type === 'room') {
    ensureSelectedRoom();
    changed = paintRoom(cells, store.selectedRoomId, commit);
  } else if (t.type === 'grid') {
    changed = paintGrid(cells, commit);
  } else if (t.type === 'void') {
    changed = paintVoid(cells, commit);
  } else if (t.type === 'object') {
    changed = paintObject(t.objectType, cells, commit);
  } else if (t.type === 'floor') {
    changed = paintFloor(store.floorType, store.floorColor, store.waterWalkable, cells, commit);
  }
  if (changed) gestureCommitted = true;
}

export function handlePointerMove(e) {
  if (!store.dragging) return;
  const cell = cellFromPoint(e.clientX, e.clientY);
  if (!cell || !store.dragStart) return;
  const cells = rectCells(store.dragStart, cell);
  const isStamp = store.tool.type === 'object' && objectById(store.tool.objectType) && objectById(store.tool.objectType).cells > 1;
  if (store.tool.type === 'room' || store.tool.type === 'grid' || store.tool.type === 'void' || store.tool.type === 'floor' || (store.tool.type === 'object' && !isStamp)) {
    applyPaint(cells);
  }
}

export function handlePointerUp() {
  store.dragging = false;
  store.dragStart = null;
  gestureCommitted = false;
}
