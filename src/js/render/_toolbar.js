import { store, roomById } from '../state/index.js';
import { objectById } from '../defaults/index.js';

function toolBtn(type, label, active) {
  return `<button class="tool-btn${active ? ' active' : ''}" data-action="tool" data-tool="${type}">${label}</button>`;
}

function toolSep() {
  return '<span class="tool-sep" aria-hidden="true"></span>';
}

/**
 * Renders the edit or play toolbar for the current tool.
 * @returns {void}
 */
export function renderToolbar() {
  const bar = document.getElementById('toolbar');
  const doc = store.doc;
  if (store.mode === 'edit') {
    const t = store.tool;
    const selectedRoom = roomById(doc, store.selectedRoomId);
    const roomLabel = selectedRoom ? `Room: ${selectedRoom.name}` : 'Room';
    const rotateArrows = ['↑', '→', '↓', '←'];
    const activeObj = t.type === 'object' ? objectById(t.objectType) : null;
    let rotControls = '';
    if (activeObj && activeObj.rotatable) {
      rotControls = `<button class="tool-btn" data-action="rotate" title="Rotate 90° (R)">⟳</button>
         <button class="tool-btn" data-action="mirror" title="Mirror (M)">⇋ ${rotateArrows[store.rotation]}</button>`;
    } else if (activeObj && activeObj.mirrorable) {
      rotControls = `<button class="tool-btn${store.mirrored ? ' active' : ''}" data-action="mirror" title="Mirror (M)">⇋ Mirror</button>`;
    }
    bar.innerHTML = `
      <div class="tool-group">
        ${toolBtn('select', '⟲ Select', t.type === 'select')}
        ${toolBtn('grid', '▢ Grid', t.type === 'grid')}
        ${toolBtn('void', '⛶ Void', t.type === 'void')}
        ${toolBtn('room', `▦ <span class="tool-name">${roomLabel}</span>`, t.type === 'room')}
        ${toolBtn('wand', '✧ Wand', t.type === 'wand')}
        ${toolBtn('floor', '▥ Floor', t.type === 'floor')}
      </div>
      ${toolSep()}
      <div class="tool-group">
        ${toolBtn('window', '▭ Window', t.type === 'window')}
        ${toolBtn('door', '⊞ Door', t.type === 'door')}
      </div>
      ${rotControls ? `${toolSep()}<div class="tool-group">${rotControls}</div>` : ''}
      ${toolSep()}
      <div class="tool-group zoom">
        <button class="tool-btn" data-action="zoom-out" title="Zoom out">−</button>
        <span class="zoom-label">${Math.round((store.zoom || 1) * 100)}%</span>
        <button class="tool-btn" data-action="zoom-in" title="Zoom in">+</button>
        <button class="tool-btn" data-action="zoom-reset" title="Reset zoom">1:1</button>
      </div>
    `;
  } else {
    const t = store.tool;
    const ch = store.activeCharacterId ? store.doc.characters.find((c) => c.id === store.activeCharacterId) : null;
    const chLabel = ch ? `✎ ${ch.letter} · ${ch.name}` : '✎ Character';
    bar.innerHTML = `
      <div class="tool-group">
        ${toolBtn('character', `<span class="tool-name">${chLabel}</span>`, t.type === 'character')}
        ${toolBtn('mark', '✕ Mark', t.type === 'mark')}
        ${toolBtn('erase', '⌫ Erase', t.type === 'erase')}
      </div>
      <div class="tool-hint">
        <span>Tap = small letter</span>
        <span>Long-press = lock + cross row/column</span>
      </div>
    `;
  }

  bindToolbarFade();
  requestAnimationFrame(updateToolbarFade);
}

let fadeBound = false;

function bindToolbarFade() {
  if (fadeBound) return;
  const bar = document.getElementById('toolbar');
  if (!bar) return;
  fadeBound = true;
  bar.addEventListener('scroll', updateToolbarFade, { passive: true });
  window.addEventListener('resize', updateToolbarFade);
}

function updateToolbarFade() {
  const bar = document.getElementById('toolbar');
  if (!bar) return;
  const wrap = bar.closest('.toolbar-wrap');
  if (!wrap) return;
  const max = bar.scrollWidth - bar.clientWidth;
  wrap.classList.toggle('fade-left', bar.scrollLeft > 2);
  wrap.classList.toggle('fade-right', max - bar.scrollLeft > 2);
}
