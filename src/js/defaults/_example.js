function block(r0, r1, c0, c1) {
  const cells = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells.push([r, c]);
  return cells;
}

function floor(type, color, cells) {
  const out = {};
  for (const [r, c] of cells) out[`${r},${c}`] = { type, color };
  return out;
}

const LOUNGE = block(0, 3, 0, 5);
const STUDY = block(4, 5, 0, 5);

/**
 * Builds the built-in example level.
 * @returns {object} A complete level document.
 */
export function createExampleLevel() {
  return {
    version: 1,
    name: 'The Manor Case',
    difficulty: 'easy',
    setting: 'classic',
    grid: { rows: 6, cols: 6 },
    rooms: [
      { id: 'room-lounge', name: 'Lounge', color: '#eaf3fd', cells: LOUNGE, noble: false },
      { id: 'room-study', name: 'Study', color: '#fdf2e9', cells: STUDY, noble: false }
    ],
    void: [],
    windows: [],
    doors: [],
    objects: {
      '2,3': 'chair',
      '5,0': 'chair'
    },
    objectRotation: {},
    objectVariant: {},
    rugs: { '0,0': 'rug', '0,1': 'rug', '3,0': 'rug', '3,1': 'rug' },
    rugVariant: { '0,0': 'purple', '0,1': 'purple', '3,0': 'purple', '3,1': 'purple' },
    flooring: {
      ...floor('planks', '#cbb8a6', LOUNGE),
      ...floor('tiles', '#d8d3c8', STUDY)
    },
    characters: [
      {
        id: 'char-a',
        name: 'Anna',
        gender: 'female',
        clue: 'Anna was in the top row of the Lounge, third column.',
        letter: 'A',
        color: '#e74c3c',
        class: 'noble'
      },
      {
        id: 'char-b',
        name: 'Bruno',
        gender: 'male',
        clue: 'Bruno was in the bottom row of the Lounge, far right.',
        letter: 'B',
        color: '#2980b9',
        class: 'knight'
      },
      {
        id: 'char-c',
        name: 'Carla',
        gender: 'female',
        clue: 'Carla was right below Anna, in the first column.',
        letter: 'C',
        color: '#27ae60',
        class: 'villager'
      },
      {
        id: 'char-d',
        name: 'Dario',
        gender: 'male',
        clue: 'Dario was in the Lounge, fifth column.',
        letter: 'D',
        color: '#8e44ad',
        class: 'knight'
      },
      {
        id: 'char-e',
        name: 'Elena',
        gender: 'female',
        clue: 'Elena was in the Study, second column.',
        letter: 'E',
        color: '#d35400',
        class: 'noble'
      },
      {
        id: 'char-v',
        name: 'Victim',
        gender: 'male',
        clue: 'The victim was in the bottom row, fourth column.',
        letter: 'V',
        color: '#b91c1c',
        class: 'knight',
        victim: true
      }
    ],
    clues: [
      'Place every character, victim included: one person per row and one per column.',
      'The Lounge is the top four rows; the Study is the bottom two.',
      'The killer is the suspect alone with the victim in the Study.'
    ].join('\n'),
    notes: 'A small playable case: Anna and the victim are already placed. Use the clues to place Bruno, Carla, Dario and Elena, then press Verify.',
    play: { pencils: {}, definitive: { '0,2': 'A', '5,3': 'V' }, marks: {} }
  };
}
