import { store, key, parseKey, characterById, pushHistory, isVoidCell } from './_store.js';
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

  if (doc.setting === 'medieval') {
    const letterClass = {};
    for (const ch of doc.characters) letterClass[ch.letter] = ch.class || 'knight';
    for (const k of Object.keys(def)) {
      const letter = def[k];
      if (!letter) continue;
      const [r, c] = parseKey(k);
      const cls = letterClass[letter] || 'knight';
      const noble = isNobleCell(doc, r, c);
      if (cls === 'noble' && !noble) conflicts.push({ cells: [k], letter, label: 'Noble must stay in a noble area' });
      else if (cls === 'villager' && noble) conflicts.push({ cells: [k], letter, label: 'Villager cannot stay in a noble area' });
    }
  }

  return conflicts;
}
