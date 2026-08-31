import { store } from '../state/index.js';

export function updateTopbar() {
  document.getElementById('btn-mode-edit').classList.toggle('active', store.mode === 'edit');
  document.getElementById('btn-mode-play').classList.toggle('active', store.mode === 'play');
  document.getElementById('btn-verify').classList.toggle('hidden', store.mode !== 'play');
  document.getElementById('btn-undo').classList.toggle('hidden', !store.undoEnabled && store.history.length === 0);
}
