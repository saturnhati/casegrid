import { store } from '../state/index.js';

function currentStep() {
  const doc = store.doc;

  if (!doc.rooms.some((room) => room.cells.length > 0)) {
    return {
      n: 1,
      title: 'Draw your first room',
      text: 'Press Start drawing, then drag on the grid to outline a room.',
      action: 'start-room',
      label: 'Start drawing'
    };
  }

  if (Object.keys(doc.objects).length === 0) {
    return {
      n: 2,
      title: 'Add some furniture',
      text: 'Open Objects and place a few items inside the rooms.',
      action: 'goto-objects',
      label: 'Open objects'
    };
  }

  if (doc.characters.length === 0) {
    return {
      n: 3,
      title: 'Add the suspects',
      text: 'Create characters, each with a name and a short clue.',
      action: 'goto-characters',
      label: 'Add characters'
    };
  }

  if (!doc.clues.trim()) {
    return {
      n: 4,
      title: 'Write the case',
      text: 'Add the general clues, then verify the level and play it.',
      action: 'goto-clues',
      label: 'Write clues'
    };
  }

  return null;
}

/**
 * Renders the creation guide above the grid for the current level stage.
 * @returns {void}
 */
export function renderHint() {
  const wrap = document.getElementById('canvas-wrap');

  if (!wrap) {
    return;
  }

  const existing = document.getElementById('create-hint');
  const step = store.mode === 'edit' && !store.hintDismissed ? currentStep() : null;

  if (!step) {
    if (existing) {
      existing.remove();
    }

    return;
  }

  const el = existing || document.createElement('div');

  el.id = 'create-hint';
  el.className = 'create-hint';
  el.innerHTML = `
    <div class="create-hint-text">
      <span class="create-hint-step">Step ${step.n} of 4</span>
      <strong>${step.title}</strong>
      <span>${step.text}</span>
    </div>
    <div class="create-hint-actions">
      <button class="btn primary" data-action="${step.action}">${step.label}</button>
      ${step.n === 1 ? '<button class="btn" data-action="load-example">Load example</button>' : ''}
      <button class="create-hint-close" data-action="dismiss-hint" aria-label="Dismiss guide">✕</button>
    </div>`;

  if (!existing) {
    const scroll = wrap.querySelector('.grid-scroll');

    if (scroll) {
      wrap.insertBefore(el, scroll);
    } else {
      wrap.appendChild(el);
    }
  }
}
