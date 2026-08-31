import { store, togglePencil, placeDefinitive, toggleMark, eraseCell } from '../state/index.js';
import { cellFromPoint } from '../edit/index.js';
import { renderGrid, updateTopbar } from '../render/index.js';

let timer = null;
let longPressed = false;
let startCell = null;
let startX = 0;
let startY = 0;
let moved = false;

const LONG_PRESS_MS = 500;
const MOVE_THRESHOLD = 10;

function clearTimer() {
  if (timer) { clearTimeout(timer); timer = null; }
}

export function handlePointerDown(e) {
  const cell = cellFromPoint(e.clientX, e.clientY);
  if (!cell) return;
  startX = e.clientX;
  startY = e.clientY;
  moved = false;
  longPressed = false;

  if (store.tool.type === 'mark') {
    toggleMark(cell.r, cell.c);
    return;
  }
  if (store.tool.type === 'erase') {
    eraseCell(cell.r, cell.c);
    return;
  }
  if (store.tool.type === 'character') {
    startCell = cell;
    clearTimer();
    timer = setTimeout(() => {
      longPressed = true;
      if (startCell) placeDefinitive(startCell.r, startCell.c);
      startCell = null;
      renderGrid();
      updateTopbar();
      if (navigator.vibrate) navigator.vibrate(30);
    }, LONG_PRESS_MS);
  }
}

export function handlePointerMove(e) {
  if (store.tool.type !== 'character') return;
  if (Math.abs(e.clientX - startX) > MOVE_THRESHOLD || Math.abs(e.clientY - startY) > MOVE_THRESHOLD) {
    moved = true;
    clearTimer();
  }
}

export function handlePointerUp(e) {
  if (store.tool.type === 'character' && !moved && !longPressed && startCell) {
    togglePencil(startCell.r, startCell.c);
  }
  clearTimer();
  startCell = null;
  moved = false;
  longPressed = false;
}
