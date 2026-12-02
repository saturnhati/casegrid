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
    setting: 'classic',
    grid: { rows, cols },
    rooms: [],
    void: [],
    windows: [],
    doors: [],
    objects: {},
    objectRotation: {},
    objectVariant: {},
    rugs: {},
    rugVariant: {},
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

export function isVoidCell(doc, r, c) { return doc.void.some(([a, b]) => a === r && b === c); }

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
  mirrored: false,
  preview: null,
  zoom: 1,
  sidebarTab: 'level',
  hintDismissed: false,
  themeMode: 'system',
  paintMode: 'room',
  floorType: 'planks',
  floorColor: '#cbb8a6',
  waterWalkable: false,
  objectVariant: null,
  popover: null,
  hoverLetter: null
};

export function nextColor(list, i) { return list[i % list.length]; }

function snapshot(doc) { return JSON.parse(JSON.stringify(doc)); }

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

export function rotateCW() {
  store.rotation = store.rotation % 2 === 0 ? store.rotation + 1 : store.rotation - 1;
}

export function mirror() {
  store.rotation = (store.rotation + 2) % 4;
}

export function toggleMirrored() {
  store.mirrored = !store.mirrored;
}

export function setMode(mode) { store.mode = mode; store.preview = null; }
export function setTool(tool) {
  store.tool = tool;
  store.mirrored = false;
  if (!(tool.type === 'object' && tool.objectType === 'bed')) store.preview = null;
}

export function newLevel(rows, cols, name) {
  pushHistory();
  store.doc = createDocument(rows, cols, name);
  store.selectedRoomId = store.doc.rooms[0] ? store.doc.rooms[0].id : null;
  store.activeCharacterId = null;
  store.sidebarTab = 'level';
  store.hintDismissed = false;
  store.paintMode = 'room';
}

export function renameLevel(name) { store.doc.name = name; }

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
