import { store } from '../state/index.js';
import { DIFFICULTIES, FLOOR_PATTERNS, FLOOR_COLORS, OBJECT_TYPES, SETTINGS, CHARACTER_CLASSES, classById } from '../defaults/index.js';
import { shade, esc } from './_util.js';
import { tintFilter, rgbCss } from './_tint.js';
import { objectLayers } from './_grid.js';

function classIcon(cls) {
  const c = classById(cls);
  return c ? c.icon : '';
}

function charItem(ch, editable, medieval) {
  const genderIcon = ch.gender === 'male' ? '♂' : '♀';
  const clsBadge = medieval ? ` · ${classIcon(ch.class)}` : '';
  const victimTag = ch.victim ? ' <span class="victim-tag">victim</span>' : '';
  if (!editable) {
    const active = store.activeCharacterId === ch.id ? ' active' : '';
    return `<li class="char-item selectable${active}" data-action="select-character" data-id="${ch.id}">
      <span class="dot" style="background:${ch.color}"></span>
      <span class="badge" style="color:${ch.color}">${ch.letter}</span>
      <span class="char-main">
        <span class="char-name">${esc(ch.name)} <small>${genderIcon}${clsBadge}</small>${victimTag}</span>
        ${ch.clue ? `<span class="char-clue-text">${esc(ch.clue)}</span>` : ''}
      </span>
    </li>`;
  }
  return `<li class="char-item">
    <span class="dot" style="background:${ch.color}"></span>
    <span class="badge" style="color:${ch.color}">${ch.letter}</span>
    <span class="char-name">${esc(ch.name)} <small>${genderIcon}${clsBadge}</small>${victimTag}</span>
    <span class="char-actions">
      <button data-action="edit-character" data-id="${ch.id}">✎</button>
      <button data-action="delete-character" data-id="${ch.id}">✕</button>
    </span>
  </li>`;
}

const SIDEBAR_TABS = [
  { id: 'level', label: 'Level' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'objects', label: 'Objects' },
  { id: 'characters', label: 'Characters' }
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
      <label class="field-label">Setting</label>
      <select id="level-setting">
        ${SETTINGS.map((s) => `<option value="${s.id}"${doc.setting === s.id ? ' selected' : ''}>${s.label}</option>`).join('')}
      </select>
      <label class="field-label">Theme</label>
      <select id="theme-mode">
        <option value="system"${store.themeMode === 'system' ? ' selected' : ''}>System</option>
        <option value="light"${store.themeMode === 'light' ? ' selected' : ''}>Light</option>
        <option value="dark"${store.themeMode === 'dark' ? ' selected' : ''}>Dark</option>
      </select>
      <label class="field-label">Grid size</label>
      <div class="grid-size-row">
        <input type="number" id="grid-rows" min="2" max="40" value="${doc.grid.rows}">
        <span>×</span>
        <input type="number" id="grid-cols" min="2" max="40" value="${doc.grid.cols}">
        <button class="btn small" data-action="resize">Apply</button>
      </div>
    </section>

    <section class="side-section">
      <h2>Start from an example</h2>
      <p class="hint">A ready-made case with rooms, furniture, suspects and clues. You can undo it.</p>
      <button class="btn full" data-action="load-example">Load example level</button>
    </section>`;
}

function charactersTabHTML(doc) {
  const medieval = doc.setting === 'medieval';
  const classSelect = medieval ? `
        <select id="char-class">
          ${CHARACTER_CLASSES.map((c) => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join('')}
        </select>` : '';
  return `
    <section class="side-section">
      <h2>Characters</h2>
      <form class="char-form" id="char-form" autocomplete="off">
        <input type="text" id="char-name" placeholder="Name" required>
        <select id="char-gender">
          <option value="female">♀ Female</option>
          <option value="male">♂ Male</option>
        </select>${classSelect}
        <input type="text" id="char-clue" placeholder="Clue (optional)">
        <button type="submit" class="primary" id="char-submit">+ Add</button>
        <button type="button" class="hidden" id="char-cancel" data-action="cancel-edit-character">Cancel</button>
      </form>
      <ul class="char-list">${doc.characters.map((c) => charItem(c, true, medieval)).join('')}</ul>
    </section>

    <section class="side-section">
      <h2>General clues</h2>
      <textarea id="clues-input" rows="6" placeholder="General clues for this level...">${esc(doc.clues)}</textarea>
    </section>`;
}

function floorTileHTML(p) {
  const active = store.tool.type === 'floor' && store.floorType === p.id ? ' active' : '';
  const previewColor = p.color || store.floorColor;
  return `<button class="floor-tile${active}" data-action="floor-pattern" data-type="${p.id}" data-color="${p.color || ''}" title="${p.label}">
    <span class="floor-tile-preview floor-${p.id}" style="--cell:40px;--floor-color:${previewColor};--floor-color2:${shade(previewColor, -18)}"></span>
    <small>${p.label}</small>
  </button>`;
}

function floorGroupHTML(group, label) {
  return `<div class="floor-group-label">${label}</div>
    <div class="floor-grid">${FLOOR_PATTERNS.filter((p) => p.group === group).map(floorTileHTML).join('')}</div>`;
}

function roomsTabHTML(doc) {
  const medieval = doc.setting === 'medieval';
  return `
    <section class="side-section">
      <h2>Rooms</h2>
      <ul class="room-list">
        ${doc.rooms.length === 0 ? '<li class="hint">No rooms yet. Pick the Room tool and drag on the grid.</li>' : doc.rooms.map((room) => {
          const active = store.selectedRoomId === room.id ? ' active' : '';
          const nobleBtn = medieval ? `<button class="noble-toggle${room.noble ? ' active' : ''}" data-action="toggle-noble" data-id="${room.id}" title="Noble area (purple outline)">♛</button>` : '';
          return `<li class="room-item${active}" data-action="select-room" data-id="${room.id}">
            <span class="swatch" style="background:${room.color}"></span>
            <input class="room-name-input" data-room-name="${room.id}" value="${esc(room.name)}" title="Rename room">
            ${nobleBtn}
            <span class="count">${room.cells.length}</span>
            <button data-action="delete-room" data-id="${room.id}">✕</button>
          </li>`;
        }).join('')}
      </ul>
      <button class="btn full" data-action="add-room">+ Add room</button>
    </section>

    <section class="side-section">
      <h2>Flooring</h2>

      ${floorGroupHTML('pattern', 'Wood &amp; tiles')}

      <label class="field-label">Color</label>
      <div class="floor-colors">
        ${FLOOR_COLORS.map((c) => `<button class="color-swatch${store.floorColor === c ? ' active' : ''}" data-action="floor-color" data-color="${c}" style="background:${c}"></button>`).join('')}
        <label class="color-picker" title="Custom color"><input type="color" id="floor-color-picker" value="${store.floorColor}"><span>Custom</span></label>
      </div>

      ${floorGroupHTML('ground', 'Ground')}

      <div class="floor-group-label">Water</div>
      <div class="floor-grid">
        <button class="floor-tile${store.tool.type === 'floor' && store.floorType === 'water' ? ' active' : ''}" data-action="floor-water" title="Water">
          <span class="floor-tile-preview floor-water" style="--cell:40px"></span>
          <small>Water</small>
        </button>
        <button class="floor-tile" data-action="floor-eraser" title="Remove floor">
          <span class="floor-tile-preview floor-eraser">⌫</span>
          <small>Remove</small>
        </button>
      </div>
      <label class="walk-toggle"><input type="checkbox" id="water-walkable" ${store.waterWalkable ? 'checked' : ''}> Water is walkable</label>
      <p class="hint">Pick a floor tile, then paint cells with the Floor tool in the toolbar.</p>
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
          const dots = o.variants ? `<span class="variant-dots">${o.variants.map(() => '●').join('')}</span>` : '';
          if (o.variants) {
            const v0 = o.variants[0];
            if (v0.layers || o.layers) {
              glyph = `<span class="obj-thumb-stack">${objectLayers(o, v0.id).map((l) => `<img class="obj-thumb" src="${l.img}" alt="${o.label}" style="filter:${tintFilter(l.color) || 'none'}">`).join('')}</span>${dots}`;
            } else if (v0.img) glyph = `<img class="obj-thumb" src="${v0.img}" alt="${o.label}">${dots}`;
            else if (o.tiles && o.tiles.single) glyph = `<img class="obj-thumb" src="${o.tiles.single}" alt="${o.label}" style="filter:${v0.filter || 'none'}">${dots}`;
            else if (v0.color) glyph = `<span class="obj-swatch" style="background:${rgbCss(v0.color)}"></span>${dots}`;
            else glyph = `<span class="obj-swatch" style="background:${o.color}"></span>${dots}`;
          } else if (o.layers) {
            glyph = `<span class="obj-thumb-stack">${o.layers.map((l) => `<img class="obj-thumb" src="${l.img}" alt="${o.label}" style="filter:${tintFilter(l.color) || 'none'}">`).join('')}</span>`;
          } else if (o.img) {
            glyph = `<img class="obj-thumb" src="${o.img}" alt="${o.label}">`;
          } else if (o.color) {
            glyph = `<span class="obj-swatch" style="background:${rgbCss(o.color)}"></span>`;
          } else {
            glyph = `<span>${o.icon}</span>`;
          }
          return `<button class="obj-btn${active}" data-action="object" data-type="${o.id}" title="${o.label} (${o.walkable ? 'walkable' : 'blocking'})">${glyph}<small>${o.label}</small></button>`;
        }).join('')}
        <button class="obj-btn${store.tool.type === 'object' && store.tool.objectType === null ? ' active' : ''}" data-action="eraser" title="Remove objects"><span>⌫</span><small>Eraser</small></button>
      </div>
    </section>`;
}

const MOBILE_HEAD = `<div class="sidebar-mobile-head">
  <span class="sheet-handle" aria-hidden="true"></span>
  <div class="sidebar-mobile-bar">
    <span class="sidebar-mobile-brand">CASEGRID</span>
    <button class="sidebar-close" data-action="close-sidebar" aria-label="Close sidebar">✕</button>
  </div>
</div>`;

export function renderSidebar() {
  const sb = document.getElementById('sidebar');
  const doc = store.doc;

  if (store.mode === 'edit') {
    let content = '';
    if (store.sidebarTab === 'level') content = levelTabHTML(doc);
    else if (store.sidebarTab === 'characters') content = charactersTabHTML(doc);
    else if (store.sidebarTab === 'rooms') content = roomsTabHTML(doc);
    else content = objectsTabHTML();
    sb.innerHTML = `${MOBILE_HEAD}${tabBar()}<div class="tab-content">${content}</div>`;
  } else {
    sb.innerHTML = `${MOBILE_HEAD}
      <section class="side-section">
        <h2>Characters</h2>
        <ul class="char-list">${doc.characters.map((c) => charItem(c, false, doc.setting === 'medieval')).join('')}</ul>
        <p class="hint">Pick a character, then tap a cell for a small letter or long-press to lock it in.</p>
      </section>

      <section class="side-section">
        <h2>Notes</h2>
        <textarea id="notes-input" rows="10" placeholder="Free notes...">${esc(doc.notes)}</textarea>
      </section>
    `;
  }
}
