import { store, uid, nextColor, characterById, pushHistory } from './_store.js';
import { CHARACTER_COLORS } from '../defaults/index.js';

function usedLetters(doc) { return new Set(doc.characters.map((c) => c.letter)); }

function assignLetter(doc, name) {
  const used = usedLetters(doc);
  const first = (name || '').trim().charAt(0).toUpperCase();
  if (/[A-Z]/.test(first) && !used.has(first)) return first;
  for (let i = 0; i < 26; i++) { const L = String.fromCharCode(65 + i); if (!used.has(L)) return L; }
  return '?';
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
