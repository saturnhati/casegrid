import { store, roomById } from '../state/index.js';
import { objectById, FLOOR_PATTERNS } from '../defaults/index.js';
import { esc } from './_util.js';

function toolBtn(type, label, active, title) {
  return `<button class="tool-btn${active ? ' active' : ''}" data-action="tool" data-tool="${type}" title="${title || ''}">${label}</button>`;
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
    const roomLabel = selectedRoom ? `Room: ${esc(selectedRoom.name)}` : 'Room';
    const floorPattern = FLOOR_PATTERNS.find((p) => p.id === store.floorType);
    const floorLabel = store.floorType === null ? 'Floor: Remove' : store.floorType === 'water' ? 'Floor: Water' : `Floor: ${floorPattern ? floorPattern.label : 'Floor'}`;
    const paintLabel = store.paintMode === 'floor' ? floorLabel : roomLabel;
    const paintActive = t.type === 'room' || t.type === 'floor';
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
        ${toolBtn('select', '✥ Pan', t.type === 'select', 'Pan: drag to move the grid when it is zoomed in, without drawing')}
        ${toolBtn('grid', '▢ Grid', t.type === 'grid', 'Grid: restore plain cells, clearing room and void')}
        ${toolBtn('void', '⛶ Void', t.type === 'void', 'Void: carve a hole; removes room, objects, floors and marks')}
        ${toolBtn('paint', `✎ <span class="tool-name">${paintLabel}</span>`, paintActive, `Paint ${paintLabel}; choose a room or floor in the sidebar to switch`)}
        ${toolBtn('wand', '✧ Wand', t.type === 'wand', 'Wand: fill a connected area into the selected room')}
      </div>
      ${toolSep()}
      <div class="tool-group">
        ${toolBtn('window', '▭ Window', t.type === 'window', 'Window: click a cell edge to add or remove a window')}
        ${toolBtn('door', '⊞ Door', t.type === 'door', 'Door: click a cell edge to add or remove a door')}
      </div>
      ${rotControls ? `${toolSep()}<div class="tool-group">${rotControls}</div>` : ''}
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
    const chLabel = ch ? `✎ ${ch.letter} · ${esc(ch.name)}` : '✎ Character';
    bar.innerHTML = `
      <div class="tool-group">
        ${toolBtn('character', `<span class="tool-name">${chLabel}</span>`, t.type === 'character', 'Character: choose the suspect, then click cells to place their letter')}
        ${toolBtn('mark', '✕ Mark', t.type === 'mark', 'Mark: cross out cells where the character cannot be')}
        ${toolBtn('erase', '⌫ Erase', t.type === 'erase', 'Erase: remove letters and marks')}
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
