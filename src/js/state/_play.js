import { store, key, characterById, pushHistory, isVoidCell } from './_store.js';
import { isOccupiable } from './_objects.js';
import { isNobleCell } from './_rooms.js';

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
  if (!classAllows(ch, doc, r, c)) return;
  pushHistory();
  doc.play.definitive[k] = ch.letter;
  delete doc.play.pencils[k];
  for (const pk of Object.keys(doc.play.pencils)) {
    const list = doc.play.pencils[pk].filter((l) => l !== ch.letter);
    if (list.length === 0) delete doc.play.pencils[pk];
    else doc.play.pencils[pk] = list;
  }
  const { rows, cols } = doc.grid;
  for (let j = 0; j < cols; j++) markIfFree(r, j, k);
  for (let i = 0; i < rows; i++) markIfFree(i, c, k);
}

function classAllows(ch, doc, r, c) {
  if (doc.setting !== 'medieval') return true;
  const noble = isNobleCell(doc, r, c);
  if (ch.class === 'noble') return noble;
  if (ch.class === 'villager') return !noble;
  return true;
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
