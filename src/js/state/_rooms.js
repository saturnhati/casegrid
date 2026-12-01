import { store, uid, nextColor, buildRoomIndex, key, roomById, isVoidCell, pushHistory } from './_store.js';
import { ROOM_COLORS } from '../defaults/index.js';

export function addRoom(name) {
  pushHistory();
  const room = { id: uid('room'), name: name || `Room ${store.doc.rooms.length + 1}`, color: nextColor(ROOM_COLORS, store.doc.rooms.length), cells: [], noble: false };
  store.doc.rooms.push(room);
  store.selectedRoomId = room.id;
  return room.id;
}

export function ensureSelectedRoom() {
  const doc = store.doc;
  if (roomById(doc, store.selectedRoomId)) return store.selectedRoomId;
  const room = { id: uid('room'), name: `Room ${doc.rooms.length + 1}`, color: nextColor(ROOM_COLORS, doc.rooms.length), cells: [], noble: false };
  doc.rooms.push(room);
  store.selectedRoomId = room.id;
  return room.id;
}

export function renameRoom(id, name) {
  const room = roomById(store.doc, id);
  if (room) { pushHistory(); room.name = name; }
}

export function toggleRoomNoble(id) {
  const room = roomById(store.doc, id);
  if (!room) return;
  pushHistory();
  room.noble = !room.noble;
}

export function isNobleCell(doc, r, c) {
  const idx = buildRoomIndex(doc);
  const roomId = idx[key(r, c)];
  if (!roomId) return false;
  const room = roomById(doc, roomId);
  return !!(room && room.noble);
}

export function deleteRoom(id) {
  const doc = store.doc;
  if (!roomById(doc, id)) return;
  pushHistory();
  doc.rooms = doc.rooms.filter((r) => r.id !== id);
  if (store.selectedRoomId === id) store.selectedRoomId = doc.rooms[0] ? doc.rooms[0].id : null;
}

export function paintRoom(cells, roomId, commit = true) {
  const doc = store.doc;
  const room = roomById(doc, roomId);
  if (!room) return false;
  const idx = buildRoomIndex(doc);
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    return idx[key(r, c)] !== roomId;
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    doc.void = doc.void.filter(([a, b]) => !(a === r && b === c));
    for (const rr of doc.rooms) rr.cells = rr.cells.filter(([a, b]) => !(a === r && b === c));
    room.cells.push([r, c]);
  }
  return true;
}

function membershipAt(idx, doc, rr, cc) {
  if (isVoidCell(doc, rr, cc)) return 'void';
  return idx[key(rr, cc)] || null;
}

export function wandAssign(r, c) {
  const doc = store.doc;
  if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
  const room = roomById(doc, store.selectedRoomId);
  if (!room) return false;
  const idx = buildRoomIndex(doc);
  const target = membershipAt(idx, doc, r, c);
  if (target === 'void') return false;

  const cells = [];
  const visited = new Set();
  const queue = [[r, c]];
  while (queue.length) {
    const [cr, cc] = queue.shift();
    const k = key(cr, cc);
    if (visited.has(k)) continue;
    visited.add(k);
    if (membershipAt(idx, doc, cr, cc) !== target) continue;
    cells.push([cr, cc]);
    for (const [nr, nc] of [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]]) {
      if (nr < 0 || nc < 0 || nr >= doc.grid.rows || nc >= doc.grid.cols) continue;
      if (visited.has(key(nr, nc))) continue;
      if (membershipAt(idx, doc, nr, nc) === target) queue.push([nr, nc]);
    }
  }
  return paintRoom(cells, room.id, true);
}

export function paintGrid(cells, commit = true) {
  const doc = store.doc;
  const idx = buildRoomIndex(doc);
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    return isVoidCell(doc, r, c) || idx[key(r, c)] !== undefined;
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    doc.void = doc.void.filter(([a, b]) => !(a === r && b === c));
    for (const rr of doc.rooms) rr.cells = rr.cells.filter(([a, b]) => !(a === r && b === c));
  }
  return true;
}

export function paintVoid(cells, commit = true) {
  const doc = store.doc;
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    return !isVoidCell(doc, r, c);
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    const k = key(r, c);
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    if (isVoidCell(doc, r, c)) continue;
    doc.void.push([r, c]);
    for (const rr of doc.rooms) rr.cells = rr.cells.filter(([a, b]) => !(a === r && b === c));
    delete doc.objects[k];
    delete doc.objectVariant[k];
    delete doc.play.pencils[k];
    delete doc.play.definitive[k];
    delete doc.play.marks[k];
    removeWallFeaturesAt(doc, r, c);
  }
  return true;
}

function removeWallFeaturesAt(doc, r, c) {
  for (const listName of ['windows', 'doors']) {
    doc[listName] = doc[listName].filter((w) => !(w.r === r && w.c === c));
    doc[listName] = doc[listName].filter((w) => {
      const [wr, wc] = windowOwnerCell(w);
      return !(wr === r && wc === c);
    });
  }
}

export function windowKey(w) { return `${w.r},${w.c}:${w.side}`; }

export function toggleWindow(r, c, side) { return toggleWallFeature('windows', r, c, side); }
export function toggleDoor(r, c, side) { return toggleWallFeature('doors', r, c, side); }

function toggleWallFeature(listName, r, c, side) {
  const doc = store.doc;
  const owner = windowOwner(r, c, side);
  if (!owner) return false;
  const list = doc[listName];
  const existing = list.findIndex((w) => w.r === owner.r && w.c === owner.c && w.side === owner.side);
  pushHistory();
  if (existing >= 0) list.splice(existing, 1);
  else list.push({ r: owner.r, c: owner.c, side: owner.side });
  return true;
}

function windowOwnerCell(w) {
  if (w.side === 'top' || w.side === 'left') return [w.r, w.c];
  if (w.side === 'right') return [w.r, w.c + 1];
  return [w.r + 1, w.c];
}

export function windowOwner(r, c, side) {
  const doc = store.doc;
  const { rows, cols } = doc.grid;
  const idx = buildRoomIndex(doc);
  const room = idx[key(r, c)];
  if (isVoidCell(doc, r, c)) return null;
  const kind = (rr, cc) => {
    if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) return 'outside';
    if (isVoidCell(doc, rr, cc)) return 'void';
    return idx[key(rr, cc)];
  };
  if (side === 'top') return kind(r - 1, c) !== room ? { r, c, side: 'top' } : null;
  if (side === 'left') return kind(r, c - 1) !== room ? { r, c, side: 'left' } : null;
  if (side === 'right') {
    const n = kind(r, c + 1);
    if (n === 'void' || n === 'outside') return { r, c, side: 'right' };
    if (n !== room) return { r, c: c + 1, side: 'left' };
    return null;
  }
  if (side === 'bottom') {
    const n = kind(r + 1, c);
    if (n === 'void' || n === 'outside') return { r, c, side: 'bottom' };
    if (n !== room) return { r: r + 1, c, side: 'top' };
    return null;
  }
  return null;
}

export function isWallEdge(doc, r, c, side) {
  const idx = buildRoomIndex(doc);
  const room = idx[key(r, c)];
  if (isVoidCell(doc, r, c)) return false;
  const { rows, cols } = doc.grid;
  const neighbor = (rr, cc) => {
    if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) return 'outside';
    if (isVoidCell(doc, rr, cc)) return 'void';
    return idx[key(rr, cc)];
  };
  if (side === 'top') { const n = neighbor(r - 1, c); return n === 'outside' || n === 'void' || n !== room; }
  if (side === 'left') { const n = neighbor(r, c - 1); return n === 'outside' || n === 'void' || n !== room; }
  if (side === 'right') { const n = neighbor(r, c + 1); return n === 'outside' || n === 'void'; }
  if (side === 'bottom') { const n = neighbor(r + 1, c); return n === 'outside' || n === 'void'; }
  return false;
}
