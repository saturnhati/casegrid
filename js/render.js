import { store, buildRoomIndex, isVoidCell, key, roomById, isWallEdge, stampAnchorFor } from './state.js';
import { objectById, OBJECT_TYPES, DIFFICULTIES, FLOOR_PATTERNS, FLOOR_COLORS } from './defaults.js';

let conflictKeys = new Set();

export function setConflicts(keys) {
  conflictKeys = keys ? new Set(keys) : new Set();
}

function letterColorMap(doc) {
  const m = {};
  for (const ch of doc.characters) m[ch.letter] = ch.color;
  return m;
}

function collect(doc) {
  const idx = buildRoomIndex(doc);
  const voidSet = new Set(doc.void.map(([r, c]) => key(r, c)));
  const roomMap = {};
  for (const room of doc.rooms) roomMap[room.id] = room;
  return {
    idx,
    voidSet,
    roomMap,
    objects: doc.objects,
    objectVariant: doc.objectVariant || {},
    flooring: doc.flooring || {},
    pencils: doc.play.pencils,
    definitive: doc.play.definitive,
    marks: doc.play.marks,
    letterColor: letterColorMap(doc),
    rows: doc.grid.rows,
    cols: doc.grid.cols
  };
}

function borders(s, r, c) {
  const roomId = s.idx[key(r, c)];
  const kind = (rr, cc) => {
    if (rr < 0 || cc < 0 || rr >= s.rows || cc >= s.cols) return 'outside';
    const k = key(rr, cc);
    if (s.voidSet.has(k)) return 'void';
    return s.idx[k];
  };
  const wall = '3px solid var(--wall-color)';
  const thin = '1px solid var(--gridline)';
  const none = '0 solid transparent';

  const topKind = kind(r - 1, c);
  const leftKind = kind(r, c - 1);
  const rightKind = kind(r, c + 1);
  const bottomKind = kind(r + 1, c);

  const top = (topKind === 'outside' || topKind === 'void' || topKind !== roomId) ? wall : thin;
  const left = (leftKind === 'outside' || leftKind === 'void' || leftKind !== roomId) ? wall : thin;
  let right, bottom;
  if (rightKind === 'outside' || rightKind === 'void') right = wall;
  else if (rightKind === roomId) right = thin;
  else right = none;
  if (bottomKind === 'outside' || bottomKind === 'void') bottom = wall;
  else if (bottomKind === roomId) bottom = thin;
  else bottom = none;

  return { top, left, right, bottom };
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  if (Number.isNaN(n)) return hex;
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

function cellHTML(r, c, s) {
  const k = key(r, c);
  if (s.voidSet.has(k)) {
    return `<div class="cell void" data-r="${r}" data-c="${c}"></div>`;
  }
  const roomId = s.idx[k];
  const room = s.roomMap[roomId];
  const b = borders(s, r, c);
  const conflict = conflictKeys.has(k) ? ' conflict' : '';
  const floor = s.flooring[k];
  let bgStyle = '';
  let floorCls = '';
  if (floor) {
    if (floor.type === 'water') {
      floorCls = ' floor-water';
    } else {
      floorCls = ` floor-${floor.type}`;
      bgStyle = `--floor-color:${floor.color};--floor-color2:${shade(floor.color, -18)};`;
    }
  } else {
    bgStyle = `background:${room ? room.color : 'var(--cell-bg)'};`;
  }
  let content = '';
  const objType = s.objects[k];
  if (objType && objType !== 'bed') {
    const o = objectById(objType);
    if (o) {
      const dim = o.walkable ? ' obj-dim' : '';
      if (o.variants) {
        const v = o.variants.find((x) => x.id === s.objectVariant[k]) || o.variants[0];
        content += `<img class="obj-img${dim}" src="${v.img}" alt="${o.label}" draggable="false">`;
      } else if (o.img) {
        content += `<img class="obj-img${dim}" src="${o.img}" alt="${o.label}" draggable="false">`;
      } else if (o.color) {
        content += shapeHTML(r, c, s, objType, dim);
      } else {
        content += `<div class="obj-icon${dim}">${o.icon}</div>`;
      }
    }
  }
  const def = s.definitive[k];
  if (def) {
    const color = s.letterColor[def] || '#111';
    content += `<div class="def-letter" style="color:${color};border-color:${color}">${def}</div>`;
  } else if (s.marks[k]) {
    content += `<div class="xmark">✕</div>`;
  } else {
    const pencils = s.pencils[k] || [];
    if (pencils.length) {
      content += `<div class="pencils">${pencils.map((l) => `<span style="color:${s.letterColor[l] || '#111'}">${l}</span>`).join('')}</div>`;
    }
  }
  return `<div class="cell${floorCls}${conflict}" data-r="${r}" data-c="${c}" style="${bgStyle}border-top:${b.top};border-left:${b.left};border-right:${b.right};border-bottom:${b.bottom}">${content}</div>`;
}

function shapeHTML(r, c, s, type, dim = '') {
  const o = objectById(type);
  const same = (rr, cc) => rr >= 0 && cc >= 0 && rr < s.rows && cc < s.cols && s.objects[key(rr, cc)] === type;
  const hasTop = same(r - 1, c);
  const hasBottom = same(r + 1, c);
  const hasLeft = same(r, c - 1);
  const hasRight = same(r, c + 1);

  const inset = 'calc(var(--cell) * 0.06)';
  const rad = 'calc(var(--cell) * 0.14)';
  const mt = hasTop ? '0' : inset;
  const mb = hasBottom ? '0' : inset;
  const ml = hasLeft ? '0' : inset;
  const mr = hasRight ? '0' : inset;
  const rtl = (!hasTop && !hasLeft) ? rad : '0';
  const rtr = (!hasTop && !hasRight) ? rad : '0';
  const rbr = (!hasBottom && !hasRight) ? rad : '0';
  const rbl = (!hasBottom && !hasLeft) ? rad : '0';

  return `<div class="shape${dim}" style="background:${o.color};margin:${mt} ${mr} ${mb} ${ml};border-radius:${rtl} ${rtr} ${rbr} ${rbl};"></div>`;
}

export function renderGrid() {
  const grid = document.getElementById('grid');
  const doc = store.doc;
  const { rows, cols } = doc.grid;

  const drawing = store.mode === 'play' || (store.tool.type !== 'select');
  grid.classList.toggle('drawing', drawing);

  const wrap = document.getElementById('canvas-wrap');
  const scrollEl = grid.closest('.grid-scroll');
  const availW = Math.max(0, wrap.clientWidth - 24);
  const availH = Math.max(0, scrollEl ? scrollEl.clientHeight - 32 : 0);

  let cell;
  if (store.mode === 'play') {
    cell = Math.floor(Math.min(availW / cols, availH / rows));
    cell = Math.max(22, Math.min(120, cell));
  } else {
    const base = Math.max(22, Math.min(60, Math.floor(availW / cols)));
    cell = Math.max(14, Math.min(200, Math.round(base * (store.zoom || 1))));
  }

  grid.style.setProperty('--cell', `${cell}px`);
  grid.style.gridTemplateColumns = `repeat(${cols}, ${cell}px)`;

  const s = collect(doc);
  let html = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) html += cellHTML(r, c, s);
  grid.innerHTML = html;

  renderWindows(grid, doc, cell);
  renderDoors(grid, doc, cell);
  renderRoomNames(grid, doc, s, cell);
  renderBeds(grid, doc, s, cell);
  renderGhostStamp(grid, cell);
}

function bedHolderHTML(w, h, rot, cell, ghost) {
  const inset = Math.max(1, Math.round(cell * 0.05));
  const holderW = w * cell - inset * 2;
  const holderH = h * cell - inset * 2;
  const long = Math.max(w, h) * cell - inset * 2;
  const short = Math.min(w, h) * cell - inset * 2;
  const imgStyle = `width:${short}px;height:${long}px;transform:translate(-50%,-50%) rotate(${rot * 90}deg);`;
  const cls = ghost ? 'bed ghost' : 'bed';
  return `<div class="${cls}" style="left:${inset}px;top:${inset}px;width:${holderW}px;height:${holderH}px;"><img src="assets/bed.png" alt="Bed" draggable="false" style="${imgStyle}"></div>`;
}

function renderGhostStamp(grid, cell) {
  if (store.tool.type !== 'object') return;
  const o = objectById(store.tool.objectType);
  if (!o || !(o.cells > 1)) return;
  if (!store.preview) return;
  const a = stampAnchorFor(o.id, store.preview.r, store.preview.c);
  const anchor = grid.querySelector(`.cell[data-r="${a.r0}"][data-c="${a.c0}"]`);
  if (!anchor) return;
  if (o.id === 'bed') {
    const w = a.vertical ? 1 : a.n;
    const h = a.vertical ? a.n : 1;
    anchor.insertAdjacentHTML('beforeend', bedHolderHTML(w, h, store.rotation, cell, true));
  } else {
    const holderW = (a.vertical ? 1 : a.n) * cell - 4;
    const holderH = (a.vertical ? a.n : 1) * cell - 4;
    anchor.insertAdjacentHTML('beforeend', `<div class="stamp-ghost" style="left:2px;top:2px;width:${holderW}px;height:${holderH}px;"></div>`);
  }
}

function renderBeds(grid, doc, s, cell) {
  const { rows, cols } = doc.grid;
  const visited = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = key(r, c);
    if (s.objects[k] !== 'bed' || visited.has(k)) continue;
    const region = [];
    const q = [[r, c]];
    visited.add(k);
    while (q.length) {
      const [cr, cc] = q.shift();
      region.push([cr, cc]);
      for (const [nr, nc] of [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]]) {
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        const nk = key(nr, nc);
        if (visited.has(nk) || s.objects[nk] !== 'bed') continue;
        visited.add(nk);
        q.push([nr, nc]);
      }
    }
    const minR = Math.min(...region.map((x) => x[0]));
    const maxR = Math.max(...region.map((x) => x[0]));
    const minC = Math.min(...region.map((x) => x[1]));
    const maxC = Math.max(...region.map((x) => x[1]));
    const w = maxC - minC + 1;
    const h = maxR - minR + 1;
    const horizontal = w >= h;
    let rot = doc.objectRotation && doc.objectRotation[key(minR, minC)];
    if (rot === undefined) rot = horizontal ? 1 : 0;
    if (horizontal) rot = (rot % 2 === 0) ? 1 : rot;
    else rot = (rot % 2 === 1) ? 0 : rot;
    const anchor = grid.querySelector(`.cell[data-r="${minR}"][data-c="${minC}"]`);
    if (!anchor) continue;
    anchor.insertAdjacentHTML('beforeend', bedHolderHTML(w, h, rot, cell, false));
  }
}

function renderWindows(grid, doc, cell) {
  for (const w of doc.windows) {
    if (!isWallEdge(doc, w.r, w.c, w.side)) continue;
    const cellEl = grid.querySelector(`.cell[data-r="${w.r}"][data-c="${w.c}"]`);
    if (!cellEl) continue;
    const mark = document.createElement('div');
    mark.className = `window w-${w.side}`;
    cellEl.appendChild(mark);
  }
}

function renderDoors(grid, doc, cell) {
  for (const d of doc.doors) {
    if (!isWallEdge(doc, d.r, d.c, d.side)) continue;
    const cellEl = grid.querySelector(`.cell[data-r="${d.r}"][data-c="${d.c}"]`);
    if (!cellEl) continue;
    const mark = document.createElement('div');
    mark.className = `door w-${d.side}`;
    cellEl.appendChild(mark);
  }
}

function renderRoomNames(grid, doc, s, cell) {
  const seen = new Set();
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const k = key(r, c);
    const roomId = s.idx[k];
    if (!roomId || seen.has(roomId)) continue;
    const room = s.roomMap[roomId];
    if (!room || !room.name) continue;
    seen.add(roomId);
    const cellEl = grid.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) continue;
    const label = document.createElement('div');
    label.className = 'room-name';
    label.textContent = room.name;
    cellEl.appendChild(label);
  }
}

function toolBtn(type, label, active) {
  return `<button class="tool-btn${active ? ' active' : ''}" data-action="tool" data-tool="${type}">${label}</button>`;
}

export function renderToolbar() {
  const bar = document.getElementById('toolbar');
  const doc = store.doc;
  if (store.mode === 'edit') {
    const t = store.tool;
    const roomLabel = roomById(doc, store.selectedRoomId) ? `Room: ${roomById(doc, store.selectedRoomId).name}` : 'Room';
    const rotateArrows = ['↑', '→', '↓', '←'];
    const activeObj = t.type === 'object' ? objectById(t.objectType) : null;
    const rotControls = (activeObj && activeObj.rotatable)
      ? `<button class="tool-btn" data-action="rotate" title="Rotate 90° (R)">⟳</button>
         <button class="tool-btn" data-action="mirror" title="Mirror (M)">⇋ ${rotateArrows[store.rotation]}</button>`
      : '';
    bar.innerHTML = `
      <div class="tool-group">
        ${toolBtn('select', '⟲ Select', t.type === 'select')}
        ${toolBtn('grid', '▢ Grid', t.type === 'grid')}
        ${toolBtn('void', '⛶ Void', t.type === 'void')}
        ${toolBtn('room', `▦ ${roomLabel}`, t.type === 'room')}
        ${toolBtn('wand', `🪄 Wand`, t.type === 'wand')}
        ${toolBtn('floor', `▥ Floor`, t.type === 'floor')}
        ${toolBtn('window', '▭ Window', t.type === 'window')}
        ${toolBtn('door', '⊞ Door', t.type === 'door')}
      </div>
      ${rotControls ? `<div class="tool-group">${rotControls}</div>` : ''}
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
        ${toolBtn('character', chLabel, t.type === 'character')}
        ${toolBtn('mark', '✕ Mark', t.type === 'mark')}
        ${toolBtn('erase', '⌫ Erase', t.type === 'erase')}
      </div>
      <div class="tool-hint">
        <span>Tap = small letter</span>
        <span>Long-press = lock + cross row/column</span>
      </div>
    `;
  }
}

function charItem(ch, editable) {
  const genderIcon = ch.gender === 'male' ? '♂' : '♀';
  if (!editable) {
    const active = store.activeCharacterId === ch.id ? ' active' : '';
    return `<li class="char-item selectable${active}" data-action="select-character" data-id="${ch.id}">
      <span class="dot" style="background:${ch.color}"></span>
      <span class="badge" style="color:${ch.color}">${ch.letter}</span>
      <span class="char-main">
        <span class="char-name">${esc(ch.name)} <small>${genderIcon}</small></span>
        ${ch.clue ? `<span class="char-clue-text">${esc(ch.clue)}</span>` : ''}
      </span>
    </li>`;
  }
  return `<li class="char-item">
    <span class="dot" style="background:${ch.color}"></span>
    <span class="badge" style="color:${ch.color}">${ch.letter}</span>
    <span class="char-name">${esc(ch.name)} <small>${genderIcon}</small></span>
    <span class="char-actions">
      <button data-action="edit-character" data-id="${ch.id}">✎</button>
      <button data-action="delete-character" data-id="${ch.id}">✕</button>
    </span>
  </li>`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

const SIDEBAR_TABS = [
  { id: 'level', label: 'Level' },
  { id: 'characters', label: 'Characters' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'objects', label: 'Objects' }
];

function tabBar() {
  return `<div class="tabs">${SIDEBAR_TABS.map((t) =>
    `<button class="tab${store.sidebarTab === t.id ? ' active' : ''}" data-action="tab" data-tab="${t.id}">${t.label}</button>`
  ).join('')}</div>`;
}

function levelTabHTML(doc) {
  return `
    <section class="side-section">
      <h2>Level info</h2>
      <label class="field-label">Name</label>
      <input type="text" id="level-name" value="${esc(doc.name)}" placeholder="Level name">
      <label class="field-label">Difficulty</label>
      <select id="level-difficulty">
        ${DIFFICULTIES.map((d) => `<option value="${d}"${doc.difficulty === d ? ' selected' : ''}>${d}</option>`).join('')}
      </select>
      <label class="field-label">Grid size</label>
      <div class="grid-size-row">
        <input type="number" id="grid-rows" min="2" max="40" value="${doc.grid.rows}">
        <span>×</span>
        <input type="number" id="grid-cols" min="2" max="40" value="${doc.grid.cols}">
        <button class="btn small" data-action="resize">Apply</button>
      </div>
    </section>`;
}

function charactersTabHTML(doc) {
  return `
    <section class="side-section">
      <h2>Characters</h2>
      <form class="char-form" id="char-form" autocomplete="off">
        <input type="text" id="char-name" placeholder="Name" required>
        <select id="char-gender">
          <option value="female">♀ Female</option>
          <option value="male">♂ Male</option>
        </select>
        <input type="text" id="char-clue" placeholder="Clue (optional)">
        <button type="submit" class="primary" id="char-submit">+ Add</button>
        <button type="button" class="hidden" id="char-cancel" data-action="cancel-edit-character">Cancel</button>
      </form>
      <ul class="char-list">${doc.characters.map((c) => charItem(c, true)).join('')}</ul>
    </section>

    <section class="side-section">
      <h2>General clues</h2>
      <textarea id="clues-input" rows="6" placeholder="General clues for this level...">${esc(doc.clues)}</textarea>
    </section>`;
}

function roomsTabHTML(doc) {
  return `
    <section class="side-section">
      <h2>Rooms</h2>
      <ul class="room-list">
        ${doc.rooms.map((room) => {
          const active = store.selectedRoomId === room.id ? ' active' : '';
          return `<li class="room-item${active}" data-action="select-room" data-id="${room.id}">
            <span class="swatch" style="background:${room.color}"></span>
            <input class="room-name-input" data-room-name="${room.id}" value="${esc(room.name)}" title="Rename room">
            <span class="count">${room.cells.length}</span>
            <button data-action="delete-room" data-id="${room.id}">✕</button>
          </li>`;
        }).join('')}
      </ul>
      <button class="btn full" data-action="add-room">+ Add room</button>
    </section>

    <section class="side-section">
      <h2>Flooring</h2>
      <label class="field-label">Pattern</label>
      <div class="floor-grid">
        ${FLOOR_PATTERNS.map((p) => {
          const active = store.tool.type === 'floor' && store.floorType === p.id ? ' active' : '';
          return `<button class="floor-swatch floor-${p.id}${active}" data-action="floor-pattern" data-type="${p.id}" data-color="${p.color || ''}" title="${p.label}" style="--floor-color:${store.floorColor};--floor-color2:${shade(store.floorColor, -18)}"></button>`;
        }).join('')}
        <button class="floor-swatch floor-water${store.tool.type === 'floor' && store.floorType === 'water' ? ' active' : ''}" data-action="floor-water" title="Water"></button>
        <button class="floor-swatch floor-eraser" data-action="floor-eraser" title="Remove floor">⌫</button>
      </div>
      <label class="field-label">Color</label>
      <div class="floor-colors">
        ${FLOOR_COLORS.map((c) => `<button class="color-swatch${store.floorColor === c ? ' active' : ''}" data-action="floor-color" data-color="${c}" style="background:${c}"></button>`).join('')}
        <label class="color-picker" title="Custom color"><input type="color" id="floor-color-picker" value="${store.floorColor}"><span>Custom</span></label>
      </div>
      <label class="walk-toggle"><input type="checkbox" id="water-walkable" ${store.waterWalkable ? 'checked' : ''}> Water is walkable</label>
      <p class="hint">Pick a pattern/color, then paint cells with the Floor tool in the toolbar.</p>
    </section>`;
}

function objectsTabHTML() {
  return `
    <section class="side-section">
      <h2>Objects</h2>
      <div class="object-grid">
        ${OBJECT_TYPES.map((o) => {
          const active = store.tool.type === 'object' && store.tool.objectType === o.id ? ' active' : '';
          let glyph;
          if (o.variants) {
            glyph = `<img class="obj-thumb" src="${o.variants[0].img}" alt="${o.label}"><span class="variant-dots">${o.variants.map(() => '●').join('')}</span>`;
          } else if (o.img) {
            glyph = `<img class="obj-thumb" src="${o.img}" alt="${o.label}">`;
          } else if (o.color) {
            glyph = `<span class="obj-swatch" style="background:${o.color}"></span>`;
          } else {
            glyph = `<span>${o.icon}</span>`;
          }
          return `<button class="obj-btn${active}" data-action="object" data-type="${o.id}" title="${o.label} (${o.walkable ? 'walkable' : 'blocking'})">${glyph}<small>${o.label}</small></button>`;
        }).join('')}
        <button class="obj-btn${store.tool.type === 'object' && store.tool.objectType === null ? ' active' : ''}" data-action="eraser" title="Remove objects"><span>⌫</span><small>Eraser</small></button>
      </div>
    </section>`;
}

export function renderSidebar() {
  const sb = document.getElementById('sidebar');
  const doc = store.doc;

  if (store.mode === 'edit') {
    let content = '';
    if (store.sidebarTab === 'level') content = levelTabHTML(doc);
    else if (store.sidebarTab === 'characters') content = charactersTabHTML(doc);
    else if (store.sidebarTab === 'rooms') content = roomsTabHTML(doc);
    else content = objectsTabHTML();
    sb.innerHTML = `${tabBar()}<div class="tab-content">${content}</div>`;
  } else {
    sb.innerHTML = `
      <section class="side-section">
        <h2>Characters</h2>
        <ul class="char-list">${doc.characters.map((c) => charItem(c, false)).join('')}</ul>
        <p class="hint">Pick a character, then tap a cell for a small letter or long-press to lock it in.</p>
      </section>

      <section class="side-section">
        <h2>Notes</h2>
        <textarea id="notes-input" rows="10" placeholder="Free notes...">${esc(doc.notes)}</textarea>
      </section>
    `;
  }
}

export function renderAll() {
  renderToolbar();
  renderSidebar();
  renderGrid();
  updateTopbar();
}

export function updateTopbar() {
  document.getElementById('btn-mode-edit').classList.toggle('active', store.mode === 'edit');
  document.getElementById('btn-mode-play').classList.toggle('active', store.mode === 'play');
  document.getElementById('btn-verify').classList.toggle('hidden', store.mode !== 'play');
  document.getElementById('btn-undo').classList.toggle('hidden', !store.undoEnabled && store.history.length === 0);
}
