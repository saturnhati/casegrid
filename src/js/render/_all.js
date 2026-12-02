import { renderToolbar } from './_toolbar.js';
import { renderSidebar } from './_sidebar.js';
import { renderGrid } from './_grid.js';
import { renderHint } from './_hint.js';
import { updateTopbar } from './_topbar.js';

export function renderAll() {
  renderToolbar();
  renderSidebar();
  renderGrid();
  renderHint();
  updateTopbar();
}
