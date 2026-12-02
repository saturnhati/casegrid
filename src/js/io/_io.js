import { store, createDocument, buildRoomIndex, pushHistory } from '../state/index.js';
import { createExampleLevel } from '../defaults/index.js';

function sanitizeFilename(name) {
  return (name || 'casegrid-level').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'casegrid-level';
}

export function saveToFile() {
  const data = JSON.stringify(store.doc, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(store.doc.name)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalize(doc) {
  const base = createDocument(9, 9);
  const d = Object.assign(base, doc);
  if (!d.grid || !d.grid.rows || !d.grid.cols) d.grid = base.grid;
  if (!d.name) d.name = base.name;
  if (!d.difficulty) d.difficulty = base.difficulty;
  if (!d.setting) d.setting = base.setting;
  d.rooms = Array.isArray(d.rooms) ? d.rooms : [];
  d.void = Array.isArray(d.void) ? d.void : [];
  d.windows = Array.isArray(d.windows) ? d.windows : [];
  d.doors = Array.isArray(d.doors) ? d.doors : [];
  d.objects = d.objects && typeof d.objects === 'object' ? d.objects : {};
  d.objectRotation = d.objectRotation && typeof d.objectRotation === 'object' ? d.objectRotation : {};
  d.objectVariant = d.objectVariant && typeof d.objectVariant === 'object' ? d.objectVariant : {};
  d.rugs = d.rugs && typeof d.rugs === 'object' ? d.rugs : {};
  d.rugVariant = d.rugVariant && typeof d.rugVariant === 'object' ? d.rugVariant : {};
  // migrate legacy levels that stored the rug as a normal object
  for (const k of Object.keys(d.objects)) {
    if (d.objects[k] !== 'rug') continue;
    d.rugs[k] = 'rug';
    if (d.objectVariant[k]) d.rugVariant[k] = d.objectVariant[k];
    delete d.objects[k];
    delete d.objectVariant[k];
  }
  d.flooring = d.flooring && typeof d.flooring === 'object' ? d.flooring : {};
  d.characters = Array.isArray(d.characters) ? d.characters : [];
  for (const room of d.rooms) room.noble = !!room.noble;
  for (const ch of d.characters) ch.class = ch.class || 'knight';
  d.play = d.play && typeof d.play === 'object' ? d.play : {};
  d.play.pencils = d.play.pencils || {};
  d.play.definitive = d.play.definitive || {};
  d.play.marks = d.play.marks || {};
  return d;
}

export function loadFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const doc = normalize(JSON.parse(reader.result));
        store.doc = doc;
        store.history = [];
        store.undoEnabled = false;
        store.selectedRoomId = doc.rooms[0] ? doc.rooms[0].id : null;
        store.activeCharacterId = null;
        store.tool = { type: 'select', objectType: null };
        store.sidebarTab = 'level';
        store.hintDismissed = false;
        resolve();
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function buildRoomIndexFromDoc(doc) { return buildRoomIndex(doc); }

/**
 * Replaces the current document with the built-in example, keeping undo history.
 * @returns {void}
 */
export function loadExampleDoc() {
  pushHistory();
  store.doc = normalize(createExampleLevel());
  store.selectedRoomId = store.doc.rooms[0] ? store.doc.rooms[0].id : null;
  store.activeCharacterId = null;
  store.tool = { type: 'select', objectType: null };
  store.sidebarTab = 'level';
  store.hintDismissed = false;
  store.paintMode = 'room';
}
