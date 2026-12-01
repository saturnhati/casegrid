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

function reassignLetter(doc, ch, name) {
  const used = new Set(doc.characters.filter((c) => c.id !== ch.id).map((c) => c.letter));
  const first = (name || '').trim().charAt(0).toUpperCase();
  if (/[A-Z]/.test(first) && !used.has(first)) return first;
  for (let i = 0; i < 26; i++) { const L = String.fromCharCode(65 + i); if (!used.has(L)) return L; }
  return '?';
}

function remapPlay(doc, from, to) {
  for (const k of Object.keys(doc.play.definitive)) if (doc.play.definitive[k] === from) doc.play.definitive[k] = to;
  for (const k of Object.keys(doc.play.pencils)) {
    doc.play.pencils[k] = doc.play.pencils[k].map((l) => (l === from ? to : l));
  }
}

export function addCharacter(name, gender, clue, cls) {
  pushHistory();
  const letter = assignLetter(store.doc, name);
  const color = nextColor(CHARACTER_COLORS, store.doc.characters.length);
  const ch = { id: uid('char'), name: name.trim(), gender: gender || 'female', clue: clue || '', letter, color, class: cls || 'knight' };
  store.doc.characters.push(ch);
  return ch.id;
}

export function updateCharacter(id, patch) {
  const ch = characterById(store.doc, id);
  if (!ch) return;
  pushHistory();
  const oldLetter = ch.letter;
  Object.assign(ch, patch);
  if (typeof patch.name === 'string') {
    const newLetter = reassignLetter(store.doc, ch, patch.name);
    if (newLetter !== oldLetter) {
      ch.letter = newLetter;
      remapPlay(store.doc, oldLetter, newLetter);
    }
  }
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
