import { store, setMode, setTool, newLevel, undo, addRoom, renameRoom, deleteRoom, selectCharacter, addCharacter, updateCharacter, deleteCharacter, setClues, setNotes, resizeGrid, verify, ensureSelectedRoom, rotateCW, mirror, toggleMirrored, renameLevel, toggleRoomNoble } from '../state/index.js';
import { renderAll, renderGrid, renderSidebar, renderToolbar, renderHint, setConflicts, updateTopbar, tintFilter, rgbCss } from '../render/index.js';
import * as edit from '../edit/index.js';
import * as play from '../play/index.js';
import { saveToFile, loadFromFile, loadExampleDoc } from '../io/index.js';
import { objectById } from '../defaults/index.js';

let editingCharacterId = null;

const $ = (id) => document.getElementById(id);

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2200);
}

function refresh() {
  setConflicts(null);
  renderAll();
}

function zoomBy(factor) {
  store.zoom = Math.max(0.25, Math.min(4, (store.zoom || 1) * factor));
  renderToolbar();
  renderGrid();
}

const THEME_MODES = ['system', 'light', 'dark'];

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolvedTheme(mode) {
  return mode === 'system' ? systemTheme() : mode;
}

function applyTheme(mode, persist) {
  store.themeMode = THEME_MODES.includes(mode) ? mode : 'system';
  const resolved = resolvedTheme(store.themeMode);
  document.documentElement.setAttribute('data-theme', resolved);
  const btn = $('btn-theme');
  if (btn) {
    btn.textContent = store.themeMode === 'system' ? '🌗' : resolved === 'dark' ? '☀' : '🌙';
    btn.title = `Theme: ${store.themeMode} (${resolved})`;
    btn.setAttribute('aria-label', `Theme: ${store.themeMode}, ${resolved}`);
  }
  if (persist) {
    try { localStorage.setItem('casegrid-theme', store.themeMode); } catch {}
  }
}

function toggleTheme() {
  const next = resolvedTheme(store.themeMode) === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  if (store.sidebarTab === 'level') renderSidebar();
}

function openPopover(id, x, y) {
  store.popover = { id, x, y };
  renderPopover();
}

function closePopover() {
  store.popover = null;
  renderPopover();
}

function renderPopover() {
  let el = document.getElementById('popover');
  if (el) el.remove();
  if (!store.popover) return;
  const o = objectById(store.popover.id);
  if (!o || !o.variants) return;
  el = document.createElement('div');
  el.id = 'popover';
  el.className = 'popover';
  el.style.left = `${store.popover.x}px`;
  el.style.top = `${store.popover.y}px`;
  el.innerHTML = o.variants.map((v) => {
    const swatch = v.img
      ? `<img src="${v.img}" alt="${v.label}">`
      : (v.layers && v.layers.length)
        ? `<span class="variant-stack">${v.layers.map((l) => `<img src="${l.img}" alt="${v.label}" style="filter:${tintFilter(l.color) || 'none'}">`).join('')}</span>`
        : (o.layers && v.color)
          ? `<img src="${o.layers[0].img}" alt="${v.label}" style="filter:${tintFilter(v.color)}">`
          : v.color
            ? `<span class="variant-swatch" style="background:${rgbCss(v.color)}"></span>`
            : `<span class="variant-swatch" style="background:${o.color};filter:${v.filter || 'none'}"></span>`;
    return `<button class="variant-btn${store.objectVariant === v.id ? ' active' : ''}" data-action="variant" data-variant="${v.id}">${swatch}<small>${v.label}</small></button>`;
  }).join('');
  document.body.appendChild(el);
}

function openNewModal() {
  $('modal-title').textContent = 'New level';
  $('modal-hint').textContent = 'Start with an empty grid: carve holes with Void, then add Rooms and paint cells into them.';
  $('btn-modal-ok').textContent = 'Create';
  $('new-name').value = 'Untitled level';
  $('new-rows').value = store.doc.grid.rows;
  $('new-cols').value = store.doc.grid.cols;
  $('overlay').classList.remove('hidden');
}

function closeModal() {
  $('overlay').classList.add('hidden');
}

function closeSidebar() {
  document.body.classList.remove('sidebar-open');
  const btn = $('btn-sidebar-toggle');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function openSidebarOnMobile() {
  if (!window.matchMedia('(max-width: 760px)').matches) return;
  document.body.classList.add('sidebar-open');
  const btn = $('btn-sidebar-toggle');
  if (btn) btn.setAttribute('aria-expanded', 'true');
}

function submitCharacter() {
  const name = $('char-name').value.trim();
  const gender = $('char-gender').value;
  const clue = $('char-clue').value.trim();
  if (!name) return;
  const classEl = $('char-class');
  const cls = classEl ? classEl.value : 'knight';
  if (editingCharacterId) {
    const patch = { name, gender, clue };
    if (classEl) patch.class = cls;
    updateCharacter(editingCharacterId, patch);
    editingCharacterId = null;
  } else {
    addCharacter(name, gender, clue, cls);
  }
  resetCharForm();
  refresh();
}

function resetCharForm() {
  editingCharacterId = null;
  $('char-name').value = '';
  $('char-clue').value = '';
  $('char-gender').value = 'female';
  if ($('char-class')) $('char-class').value = 'knight';
  $('char-submit').textContent = '+ Add';
  $('char-cancel').classList.add('hidden');
}

function startEditCharacter(id) {
  const ch = store.doc.characters.find((c) => c.id === id);
  if (!ch) return;
  editingCharacterId = id;
  $('char-name').value = ch.name;
  $('char-gender').value = ch.gender || 'female';
  $('char-clue').value = ch.clue || '';
  if ($('char-class')) $('char-class').value = ch.class || 'knight';
  $('char-submit').textContent = 'Update';
  $('char-cancel').classList.remove('hidden');
}

function onClick(e) {
  if (e.target.matches('.room-name-input')) return;
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;

  switch (action) {
    case 'tool': {
      const tool = el.dataset.tool;
      if (tool === 'paint') {
        if (store.paintMode === 'floor') setTool({ type: 'floor', objectType: null });
        else { ensureSelectedRoom(); setTool({ type: 'room', objectType: null }); }
      } else if (tool === 'room') {
        store.paintMode = 'room';
        ensureSelectedRoom();
        setTool({ type: 'room', objectType: null });
      } else if (tool === 'select') setTool({ type: 'select', objectType: null });
      else if (tool === 'grid') setTool({ type: 'grid', objectType: null });
      else if (tool === 'void') setTool({ type: 'void', objectType: null });
      else if (tool === 'wand') { store.paintMode = 'room'; ensureSelectedRoom(); setTool({ type: 'wand', objectType: null }); }
      else if (tool === 'window') setTool({ type: 'window', objectType: null });
      else if (tool === 'door') setTool({ type: 'door', objectType: null });
      else if (tool === 'floor') { store.paintMode = 'floor'; setTool({ type: 'floor', objectType: null }); }
      else if (tool === 'character') setTool({ type: 'character', objectType: null });
      else if (tool === 'mark') setTool({ type: 'mark', objectType: null });
      else if (tool === 'erase') setTool({ type: 'erase', objectType: null });
      refresh();
      break;
    }
    case 'resize': {
      const rows = Math.max(2, Math.min(40, Number($('grid-rows').value) || 2));
      const cols = Math.max(2, Math.min(40, Number($('grid-cols').value) || 2));
      resizeGrid(rows, cols);
      refresh();
      break;
    }
    case 'object': {
      const o = objectById(el.dataset.type);
      if (o && o.variants) {
        const rect = el.getBoundingClientRect();
        if (store.popover && store.popover.id === o.id) closePopover();
        else openPopover(o.id, rect.left, rect.bottom + 4);
      } else {
        closePopover();
        store.objectVariant = null;
        setTool({ type: 'object', objectType: el.dataset.type });
        refresh();
      }
      break;
    }
    case 'variant': {
      store.objectVariant = el.dataset.variant;
      const oid = store.popover ? store.popover.id : null;
      closePopover();
      if (oid) setTool({ type: 'object', objectType: oid });
      refresh();
      break;
    }
    case 'eraser': setTool({ type: 'object', objectType: null }); refresh(); break;
    case 'floor-pattern': store.paintMode = 'floor'; store.floorType = el.dataset.type; if (el.dataset.color) store.floorColor = el.dataset.color; setTool({ type: 'floor', objectType: null }); refresh(); break;
    case 'floor-color': store.paintMode = 'floor'; store.floorColor = el.dataset.color; setTool({ type: 'floor', objectType: null }); refresh(); break;
    case 'floor-water': store.paintMode = 'floor'; store.floorType = 'water'; setTool({ type: 'floor', objectType: null }); refresh(); break;
    case 'floor-eraser': store.paintMode = 'floor'; store.floorType = null; setTool({ type: 'floor', objectType: null }); refresh(); break;
    case 'rotate': rotateCW(); refresh(); break;
    case 'mirror': {
      const mo = objectById(store.tool.objectType);
      if (mo && mo.mirrorable && !mo.rotatable) toggleMirrored();
      else mirror();
      refresh();
      break;
    }
    case 'zoom-in': zoomBy(1.2); break;
    case 'zoom-out': zoomBy(1 / 1.2); break;
    case 'zoom-reset': store.zoom = 1; refresh(); break;
    case 'select-room': {
      store.selectedRoomId = id;
      store.paintMode = 'room';
      setTool({ type: 'room', objectType: null });
      refresh();
      break;
    }
    case 'add-room': store.paintMode = 'room'; addRoom(); setTool({ type: 'room', objectType: null }); refresh(); break;
    case 'delete-room': deleteRoom(id); refresh(); break;
    case 'toggle-noble': toggleRoomNoble(id); refresh(); break;
    case 'edit-character': startEditCharacter(id); break;
    case 'cancel-edit-character': resetCharForm(); break;
    case 'delete-character': deleteCharacter(id); resetCharForm(); refresh(); break;
    case 'select-character': selectCharacter(id); refresh(); break;
    case 'tab': store.sidebarTab = el.dataset.tab; renderSidebar(); break;
    case 'close-sidebar': closeSidebar(); break;
    case 'start-room':
      store.paintMode = 'room';
      ensureSelectedRoom();
      setTool({ type: 'room', objectType: null });
      store.sidebarTab = 'rooms';
      refresh();
      break;
    case 'goto-objects':
      store.sidebarTab = 'objects';
      openSidebarOnMobile();
      renderSidebar();
      break;
    case 'goto-characters':
      store.sidebarTab = 'characters';
      openSidebarOnMobile();
      renderSidebar();
      break;
    case 'goto-clues':
      store.sidebarTab = 'characters';
      openSidebarOnMobile();
      renderSidebar();
      requestAnimationFrame(() => {
        const clues = $('clues-input');
        if (clues) clues.focus();
      });
      break;
    case 'dismiss-hint':
      store.hintDismissed = true;
      renderHint();
      break;
    case 'load-example':
      loadExampleDoc();
      refresh();
      toast('Example level loaded. Undo to go back.');
      break;
    default: break;
  }
}

function onChange(e) {
  if (e.target.matches('[data-room-name]')) {
    const id = e.target.dataset.roomName;
    renameRoom(id, e.target.value.trim() || 'Room');
    refresh();
  } else if (e.target.id === 'level-difficulty') {
    store.doc.difficulty = e.target.value;
  } else if (e.target.id === 'level-setting') {
    store.doc.setting = e.target.value;
    refresh();
  } else if (e.target.id === 'theme-mode') {
    applyTheme(e.target.value, true);
  } else if (e.target.id === 'water-walkable') {
    store.waterWalkable = e.target.checked;
  }
}

function onInput(e) {
  if (e.target.id === 'clues-input') setClues(e.target.value);
  else if (e.target.id === 'notes-input') setNotes(e.target.value);
  else if (e.target.id === 'level-name') renameLevel(e.target.value);
  else if (e.target.id === 'floor-color-picker') {
    store.floorColor = e.target.value;
    renderSidebar();
  }
}

let gridPointerActive = false;

function isStampActive() {
  if (store.mode !== 'edit' || store.tool.type !== 'object') return false;
  const o = objectById(store.tool.objectType);
  return !!(o && o.cells > 1);
}

function onPointerDown(e) {
  if (store.mode === 'edit' && store.tool.type === 'select') return;
  const cellEl = e.target.closest ? e.target.closest('.cell') : null;
  if (cellEl) {
    gridPointerActive = true;
    if (store.mode === 'edit') edit.handlePointerDown(e);
    else play.handlePointerDown(e);
    if (isStampActive()) store.preview = null;
    setConflicts(null);
    renderGrid();
    updateTopbar();
    store.dragging = store.mode === 'edit';
  } else {
    store.dragging = false;
  }
  store.dragStart = edit.cellFromPoint(e.clientX, e.clientY);
}

function onPointerMove(e) {
  if (isStampActive()) {
    const cell = edit.cellFromPoint(e.clientX, e.clientY);
    const prev = store.preview;
    if (cell) {
      if (!prev || prev.r !== cell.r || prev.c !== cell.c) {
        store.preview = { r: cell.r, c: cell.c };
        renderGrid();
      }
    } else if (prev) {
      store.preview = null;
      renderGrid();
    }
    return;
  }
  if (store.mode === 'edit') edit.handlePointerMove(e);
  else play.handlePointerMove(e);
  if (store.dragging) renderGrid();
}

function onPointerUp(e) {
  if (!gridPointerActive) return;
  gridPointerActive = false;
  if (store.mode === 'edit') edit.handlePointerUp();
  else play.handlePointerUp(e);
  store.dragging = false;
  store.dragStart = null;
  renderGrid();
  renderSidebar();
  renderHint();
  updateTopbar();
}

function bindUI() {
  $('btn-mode-edit').addEventListener('click', () => { setMode('edit'); setTool({ type: 'select', objectType: null }); refresh(); });
  $('btn-mode-play').addEventListener('click', () => { setMode('play'); setTool({ type: 'character', objectType: null }); refresh(); });

  $('btn-new').addEventListener('click', openNewModal);
  $('btn-save').addEventListener('click', () => { saveToFile(); toast('Saved JSON file.'); });
  $('btn-load').addEventListener('click', () => $('file-input').click());
  $('btn-undo').addEventListener('click', () => { if (undo()) { setConflicts(null); renderAll(); } });
  $('btn-verify').addEventListener('click', () => {
    const conflicts = verify();
    if (conflicts.length === 0) {
      setConflicts(null);
      renderAll();
      const placed = Object.values(store.doc.play.definitive);
      const characters = store.doc.characters;
      const missing = characters.filter((ch) => !placed.includes(ch.letter));
      if (missing.length === 0 && placed.length === characters.length) {
        toast('Case solved — everyone is in place.');
      } else {
        toast(`No conflicts. ${missing.length} character${missing.length === 1 ? '' : 's'} still to place.`);
      }
      return;
    }
    const keys = new Set();
    for (const cf of conflicts) for (const k of cf.cells) keys.add(k);
    setConflicts(keys);
    renderAll();
    toast(`${conflicts.length} conflict${conflicts.length > 1 ? 's' : ''} found`);
  });

  $('file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { await loadFromFile(file); refresh(); toast('Level loaded.'); } catch { toast('Invalid file.'); }
    e.target.value = '';
  });

  $('btn-modal-ok').addEventListener('click', () => {
    const rows = Math.max(2, Math.min(40, Number($('new-rows').value) || 9));
    const cols = Math.max(2, Math.min(40, Number($('new-cols').value) || 9));
    const name = $('new-name').value.trim() || 'Untitled level';
    newLevel(rows, cols, name);
    closeModal();
    refresh();
  });
  $('btn-modal-cancel').addEventListener('click', closeModal);
  $('btn-modal-close').addEventListener('click', closeModal);
  $('overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') closeModal(); });

  $('btn-sidebar-toggle').addEventListener('click', () => {
    const open = document.body.classList.toggle('sidebar-open');
    $('btn-sidebar-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    $('btn-sidebar-toggle').setAttribute('aria-label', open ? 'Close sidebar' : 'Open sidebar');
  });
  const backdrop = $('sidebar-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeSidebar);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
  });

  // Bottom sheet: drag the header down to dismiss (mobile only)
  let sheetDrag = null;
  document.addEventListener('pointerdown', (e) => {
    if (!document.body.classList.contains('sidebar-open')) return;
    if (!window.matchMedia('(max-width: 760px)').matches) return;
    if (e.target.closest('.sidebar-close')) return;
    const head = e.target.closest('.sidebar-mobile-head');
    if (!head) return;
    const sheet = $('sidebar');
    if (!sheet) return;
    sheetDrag = { y: e.clientY, dy: 0, sheet };
    e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (!sheetDrag) return;
    sheetDrag.dy = Math.max(0, e.clientY - sheetDrag.y);
    sheetDrag.sheet.style.transition = 'none';
    sheetDrag.sheet.style.transform = `translateY(${sheetDrag.dy}px)`;
  });
  document.addEventListener('pointerup', () => {
    if (!sheetDrag) return;
    const { sheet, dy } = sheetDrag;
    sheetDrag = null;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (dy > 80) closeSidebar();
  });

  $('btn-theme').addEventListener('click', toggleTheme);

  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);

  document.addEventListener('mouseover', (e) => {
    const item = e.target.closest ? e.target.closest('.char-item.selectable') : null;
    if (!item) return;
    const ch = store.doc.characters.find((c) => c.id === item.dataset.id);
    const letter = ch ? ch.letter : null;
    if (store.hoverLetter !== letter) { store.hoverLetter = letter; renderGrid(); }
  });
  document.addEventListener('mouseout', (e) => {
    const item = e.target.closest ? e.target.closest('.char-item.selectable') : null;
    if (!item) return;
    if (item.contains(e.relatedTarget)) return;
    if (store.hoverLetter !== null) { store.hoverLetter = null; renderGrid(); }
  });

  document.addEventListener('pointerdown', (e) => {
    if (store.popover && !e.target.closest('#popover') && !e.target.closest('[data-action="object"]')) {
      closePopover();
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'char-form') { e.preventDefault(); submitCharacter(); }
  });

  const grid = $('grid');
  grid.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  const scroll = document.querySelector('.grid-scroll');
  let panState = null;
  if (scroll) {
    scroll.addEventListener('pointerdown', (e) => {
      if (store.mode !== 'edit' || store.tool.type !== 'select') return;
      if (e.pointerType === 'touch' || e.button !== 0) return;
      panState = { id: e.pointerId, x: e.clientX, y: e.clientY, left: scroll.scrollLeft, top: scroll.scrollTop };
      scroll.classList.add('panning');
      scroll.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    scroll.addEventListener('pointermove', (e) => {
      if (!panState) return;
      scroll.scrollLeft = panState.left - (e.clientX - panState.x);
      scroll.scrollTop = panState.top - (e.clientY - panState.y);
    });
    const endPan = () => {
      if (!panState) return;
      if (scroll.hasPointerCapture(panState.id)) scroll.releasePointerCapture(panState.id);
      scroll.classList.remove('panning');
      panState = null;
    };
    scroll.addEventListener('pointerup', endPan);
    scroll.addEventListener('pointercancel', endPan);
  }
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
  grid.addEventListener('pointerleave', () => {
    if (store.preview) { store.preview = null; renderGrid(); }
  });

  grid.addEventListener('wheel', (e) => {
    if (store.mode !== 'edit') return;
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (store.mode !== 'edit' || store.tool.type !== 'object') return;
    const o = objectById(store.tool.objectType);
    if (!o) return;
    const k = e.key.toLowerCase();
    if (k === 'r') {
      if (!o.rotatable) return;
      e.preventDefault(); rotateCW();
    } else if (k === 'm') {
      if (!o.rotatable && !o.mirrorable) return;
      e.preventDefault();
      if (o.mirrorable && !o.rotatable) toggleMirrored();
      else mirror();
    } else return;
    renderToolbar();
    renderGrid();
  });

  window.addEventListener('resize', () => renderGrid());
}

export function init() {
  bindUI();
  store.selectedRoomId = store.doc.rooms[0] ? store.doc.rooms[0].id : null;
  let themeMode = 'system';
  try { themeMode = localStorage.getItem('casegrid-theme') || localStorage.getItem('murdoku-theme') || 'system'; } catch {}
  applyTheme(themeMode, false);
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', () => {
    if (store.themeMode === 'system') applyTheme('system', false);
  });
  renderAll();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
