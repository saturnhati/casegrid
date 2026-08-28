import { CHARACTER_COLORS, ROOM_COLORS, OBJECT_TYPES } from './defaults.js';

const WALKABLE_SET = {};
for (const o of OBJECT_TYPES) WALKABLE_SET[o.id] = o.walkable;

let uidCounter = 0;
export function uid(prefix = 'id') {
  uidCounter += 1;
  return `${prefix}-${uidCounter}-${Date.now().toString(36)}`;
}

export function createDocument(rows = 9, cols = 9, name = 'Untitled level') {
  return {
    version: 1,
    name,
    difficulty: 'easy',
    grid: { rows, cols },
    rooms: [],
    void: [],
    windows: [],
    doors: [],
    objects: {},
    objectRotation: {},
    objectVariant: {},
    flooring: {},
    characters: [],
    clues: '',
    notes: '',
    play: { pencils: {}, definitive: {}, marks: {} }
  };
}

export function key(r, c) { return `${r},${c}`; }
export function parseKey(k) { const i = k.indexOf(','); return [Number(k.slice(0, i)), Number(k.slice(i + 1))]; }

export function buildRoomIndex(doc) {
  const idx = {};
  for (const room of doc.rooms) for (const [r, c] of room.cells) idx[key(r, c)] = room.id;
  return idx;
}

export function roomById(doc, id) { return doc.rooms.find((r) => r.id === id); }
export function characterById(doc, id) { return doc.characters.find((c) => c.id === id); }

function snapshot(doc) { return JSON.parse(JSON.stringify(doc)); }

export const store = {
  doc: createDocument(),
  mode: 'edit',
  tool: { type: 'select', objectType: null },
  selectedRoomId: null,
  activeCharacterId: null,
  history: [],
  undoEnabled: false,
  dragging: false,
  dragStart: null,
  rotation: 0,
  preview: null,
  zoom: 1,
  sidebarTab: 'objects',
  floorType: 'planks',
  floorColor: '#cbb8a6',
  waterWalkable: false,
  objectVariant: null,
  popover: null
};

export function rotateCW() {
  store.rotation = store.rotation % 2 === 0 ? store.rotation + 1 : store.rotation - 1;
}

export function mirror() {
  store.rotation = (store.rotation + 2) % 4;
}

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
  const changed = cells.some(([rr, cc]) =>
    rr >= 0 && cc >= 0 && rr < doc.grid.rows && cc < doc.grid.cols && !isVoidCell(doc, rr, cc) && (doc.objects[key(rr, cc)] || null) !== type
  ) || (o.rotatable && doc.objectRotation[anchorKey] !== store.rotation);
  if (!changed) return false;
  pushHistory();
  for (const [rr, cc] of cells) {
    if (rr < 0 || cc < 0 || rr >= doc.grid.rows || cc >= doc.grid.cols) continue;
    if (isVoidCell(doc, rr, cc)) continue;
    doc.objects[key(rr, cc)] = type;
  }
  if (o.rotatable) doc.objectRotation[anchorKey] = store.rotation;
  return true;
}

export function pushHistory() {
  store.history.push(snapshot(store.doc));
  if (store.history.length > 300) store.history.shift();
  store.undoEnabled = true;
}

export function undo() {
  if (store.history.length === 0) return false;
  store.doc = store.history.pop();
  if (store.history.length === 0) store.undoEnabled = false;
  if (!store.doc.rooms.some((r) => r.id === store.selectedRoomId)) store.selectedRoomId = store.doc.rooms[0] ? store.doc.rooms[0].id : null;
  if (!store.doc.characters.some((c) => c.id === store.activeCharacterId)) store.activeCharacterId = null;
  return true;
}

function nextColor(list, i) { return list[i % list.length]; }

function usedLetters(doc) { return new Set(doc.characters.map((c) => c.letter)); }

function assignLetter(doc, name) {
  const used = usedLetters(doc);
  const first = (name || '').trim().charAt(0).toUpperCase();
  if (/[A-Z]/.test(first) && !used.has(first)) return first;
  for (let i = 0; i < 26; i++) { const L = String.fromCharCode(65 + i); if (!used.has(L)) return L; }
  return '?';
}

export function setMode(mode) { store.mode = mode; store.preview = null; }
export function setTool(tool) {
  store.tool = tool;
  if (!(tool.type === 'object' && tool.objectType === 'bed')) store.preview = null;
}

export function newLevel(rows, cols, name) {
  pushHistory();
  store.doc = createDocument(rows, cols, name);
  store.selectedRoomId = store.doc.rooms[0] ? store.doc.rooms[0].id : null;
  store.activeCharacterId = null;
}

export function renameLevel(name) { store.doc.name = name; }

export function addRoom(name) {
  pushHistory();
  const room = { id: uid('room'), name: name || `Room ${store.doc.rooms.length + 1}`, color: nextColor(ROOM_COLORS, store.doc.rooms.length), cells: [] };
  store.doc.rooms.push(room);
  store.selectedRoomId = room.id;
  return room.id;
}

export function ensureSelectedRoom() {
  const doc = store.doc;
  if (roomById(doc, store.selectedRoomId)) return store.selectedRoomId;
  const room = { id: uid('room'), name: `Room ${doc.rooms.length + 1}`, color: nextColor(ROOM_COLORS, doc.rooms.length), cells: [] };
  doc.rooms.push(room);
  store.selectedRoomId = room.id;
  return room.id;
}

export function renameRoom(id, name) {
  const room = roomById(store.doc, id);
  if (room) { pushHistory(); room.name = name; }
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

export function isVoidCell(doc, r, c) { return doc.void.some(([a, b]) => a === r && b === c); }

export function paintObject(type, cells, commit = true) {
  const doc = store.doc;
  const o = OBJECT_TYPES.find((x) => x.id === type);
  const variant = (o && o.variants && store.objectVariant) ? store.objectVariant : null;
  const changed = cells.some(([r, c]) => {
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) return false;
    if (isVoidCell(doc, r, c)) return false;
    const k = key(r, c);
    if ((doc.objects[k] || null) !== type) return true;
    return variant ? (doc.objectVariant[k] || null) !== variant : !!doc.objectVariant[k];
  });
  if (!changed) return false;
  if (commit) pushHistory();
  for (const [r, c] of cells) {
    const k = key(r, c);
    if (r < 0 || c < 0 || r >= doc.grid.rows || c >= doc.grid.cols) continue;
    if (isVoidCell(doc, r, c)) continue;
    if (type == null) { delete doc.objects[k]; delete doc.objectVariant[k]; }
    else {
      doc.objects[k] = type;
      if (variant) doc.objectVariant[k] = variant;
      else delete doc.objectVariant[k];
    }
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

export function addCharacter(name, gender, clue) {
  pushHistory();
  const letter = assignLetter(store.doc, name);
  const color = nextColor(CHARACTER_COLORS, store.doc.characters.length);
  const ch = { id: uid('char'), name: name.trim(), gender: gender || 'female', clue: clue || '', letter, color };
  store.doc.characters.push(ch);
  return ch.id;
}

export function updateCharacter(id, patch) {
  const ch = characterById(store.doc, id);
  if (!ch) return;
  pushHistory();
  Object.assign(ch, patch);
}

export function deleteCharacter(id) {
  const ch = characterById(store.doc, id);
  if (!ch) return;
  pushHistory();
  store.doc.characters = store.doc.characters.filter((c) => c.id !== id);
  const letter = ch.letter;
  for (const k of Object.keys(store.doc.play.definitive)) if (store.doc.play.definitive[k] === letter) delete store.doc.play.definitive[k];
  for (const k of Object.keys(store.doc.play.pencils)) {
    store.doc.play.pencils[k] = store.doc.play.pencils[k].filter((l) => l !== letter);
    if (store.doc.play.pencils[k].length === 0) delete store.doc.play.pencils[k];
  }
  if (store.activeCharacterId === id) store.activeCharacterId = null;
}

export function setClues(text) { store.doc.clues = text; }
export function setNotes(text) { store.doc.notes = text; }

export function selectCharacter(id) {
  store.activeCharacterId = id;
  store.tool = { type: 'character', objectType: null };
}

export function isOccupiable(doc, r, c) {
  if (isVoidCell(doc, r, c)) return false;
  const f = doc.flooring[key(r, c)];
  if (f && f.type === 'water' && !f.walkable) return false;
  const type = doc.objects[key(r, c)];
  if (!type) return true;
  return !!WALKABLE_SET[type];
}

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

export function togglePencil(r, c) {
  const doc = store.doc;
  const ch = characterById(doc, store.activeCharacterId);
  if (!ch) return;
  const k = key(r, c);
  if (!isOccupiable(doc, r, c)) return;
  if (doc.play.definitive[k]) return;
  pushHistory();
  const list = doc.play.pencils[k] || [];
  const i = list.indexOf(ch.letter);
  if (i >= 0) list.splice(i, 1);
  else list.push(ch.letter);
  if (list.length === 0) delete doc.play.pencils[k];
  else doc.play.pencils[k] = list;
}

export function placeDefinitive(r, c) {
  const doc = store.doc;
  const ch = characterById(doc, store.activeCharacterId);
  if (!ch) return;
  const k = key(r, c);
  if (!isOccupiable(doc, r, c)) return;
  pushHistory();
  doc.play.definitive[k] = ch.letter;
  delete doc.play.pencils[k];
  const { rows, cols } = doc.grid;
  for (let j = 0; j < cols; j++) markIfFree(r, j, k);
  for (let i = 0; i < rows; i++) markIfFree(i, c, k);
}

function markIfFree(r, c, skipKey) {
  const doc = store.doc;
  const k = key(r, c);
  if (k === skipKey) return;
  if (isVoidCell(doc, r, c)) return;
  if (doc.play.definitive[k]) return;
  doc.play.marks[k] = true;
  delete doc.play.pencils[k];
}

export function toggleMark(r, c) {
  const doc = store.doc;
  const k = key(r, c);
  if (isVoidCell(doc, r, c)) return;
  if (doc.play.definitive[k]) return;
  pushHistory();
  if (doc.play.marks[k]) { delete doc.play.marks[k]; delete doc.play.pencils[k]; }
  else doc.play.marks[k] = true;
}

export function eraseCell(r, c) {
  const doc = store.doc;
  const k = key(r, c);
  if (!doc.play.definitive[k] && !doc.play.marks[k] && !(doc.play.pencils[k] && doc.play.pencils[k].length)) return;
  pushHistory();
  delete doc.play.definitive[k];
  delete doc.play.marks[k];
  delete doc.play.pencils[k];
}

function keepWallFeatures(list, rows, cols) {
  return list.filter((w) => w.r >= 0 && w.c >= 0 && w.r < rows && w.c < cols);
}

export function resizeGrid(rows, cols) {
  const doc = store.doc;
  if (rows === doc.grid.rows && cols === doc.grid.cols) return;
  pushHistory();
  doc.grid.rows = rows;
  doc.grid.cols = cols;

  const keep = (arr) => arr.filter(([r, c]) => r < rows && c < cols);

  for (const room of doc.rooms) room.cells = keep(room.cells);
  doc.void = keep(doc.void);
  doc.windows = keepWallFeatures(doc.windows, rows, cols);
  doc.doors = keepWallFeatures(doc.doors, rows, cols);

  const newObjects = {};
  for (const [k, type] of Object.entries(doc.objects)) {
    const [r, c] = parseKey(k);
    if (r < rows && c < cols) newObjects[k] = type;
  }
  doc.objects = newObjects;

  const newRotation = {};
  for (const [k, rot] of Object.entries(doc.objectRotation || {})) {
    const [r, c] = parseKey(k);
    if (r < rows && c < cols) newRotation[k] = rot;
  }
  doc.objectRotation = newRotation;

  const newFlooring = {};
  for (const [k, f] of Object.entries(doc.flooring || {})) {
    const [r, c] = parseKey(k);
    if (r < rows && c < cols) newFlooring[k] = f;
  }
  doc.flooring = newFlooring;

  const newVariant = {};
  for (const [k, v] of Object.entries(doc.objectVariant || {})) {
    const [r, c] = parseKey(k);
    if (r < rows && c < cols) newVariant[k] = v;
  }
  doc.objectVariant = newVariant;

  const newPencils = {}; for (const [k, v] of Object.entries(doc.play.pencils)) { const [r, c] = parseKey(k); if (r < rows && c < cols) newPencils[k] = v; }
  const newDef = {}; for (const [k, v] of Object.entries(doc.play.definitive)) { const [r, c] = parseKey(k); if (r < rows && c < cols) newDef[k] = v; }
  const newMarks = {}; for (const [k, v] of Object.entries(doc.play.marks)) { const [r, c] = parseKey(k); if (r < rows && c < cols) newMarks[k] = v; }
  doc.play.pencils = newPencils;
  doc.play.definitive = newDef;
  doc.play.marks = newMarks;
}

export function verify() {
  const doc = store.doc;
  const def = doc.play.definitive;
  const conflicts = [];
  const { rows, cols } = doc.grid;

  const checkLine = (cells, label) => {
    const seen = {};
    for (const k of cells) {
      const letter = def[k];
      if (!letter) continue;
      if (seen[letter]) conflicts.push({ cells: [seen[letter], k], letter, label });
      else seen[letter] = k;
    }
  };

  for (let r = 0; r < rows; r++) { const cells = []; for (let c = 0; c < cols; c++) cells.push(key(r, c)); checkLine(cells, `Row ${r + 1}`); }
  for (let c = 0; c < cols; c++) { const cells = []; for (let r = 0; r < rows; r++) cells.push(key(r, c)); checkLine(cells, `Column ${c + 1}`); }

  return conflicts;
}
