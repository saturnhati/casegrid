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

const STUDY = block(0, 3, 0, 4);
const KITCHEN = block(0, 3, 5, 8);
const GARDEN = block(4, 8, 0, 8);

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
    grid: { rows: 9, cols: 9 },
    rooms: [
      { id: 'room-study', name: 'Study', color: '#eaf3fd', cells: STUDY, noble: false },
      { id: 'room-kitchen', name: 'Kitchen', color: '#fdf2e9', cells: KITCHEN, noble: false },
      { id: 'room-garden', name: 'Garden', color: '#eafaf1', cells: GARDEN, noble: false }
    ],
    void: [],
    windows: [],
    doors: [],
    objects: {
      '0,0': 'shelf',
      '0,4': 'tv',
      '1,0': 'plant',
      '2,2': 'chair',
      '3,3': 'box',
      '0,5': 'crate',
      '0,8': 'barrel',
      '2,7': 'plant',
      '3,5': 'shelf',
      '4,0': 'flowers',
      '5,1': 'tree',
      '6,3': 'horse',
      '6,6': 'bush',
      '7,3': 'boulder',
      '8,8': 'statue'
    },
    objectRotation: {},
    objectVariant: {},
    rugs: { '2,1': 'rug', '2,2': 'rug', '2,3': 'rug' },
    rugVariant: { '2,1': 'purple', '2,2': 'purple', '2,3': 'purple' },
    flooring: {
      ...floor('planks', '#cbb8a6', STUDY),
      ...floor('tiles', '#d8d3c8', KITCHEN),
      ...floor('grass', '#9dbb7c', GARDEN)
    },
    characters: [
      {
        id: 'char-anna',
        name: 'Anna',
        gender: 'female',
        clue: 'Anna never set foot in the kitchen.',
        letter: 'A',
        color: '#e74c3c',
        class: 'noble'
      },
      {
        id: 'char-bruno',
        name: 'Bruno',
        gender: 'male',
        clue: 'Bruno was seen near the garden at midnight.',
        letter: 'B',
        color: '#2980b9',
        class: 'knight'
      },
      {
        id: 'char-carla',
        name: 'Carla',
        gender: 'female',
        clue: 'Carla was the last to leave the study.',
        letter: 'C',
        color: '#27ae60',
        class: 'villager'
      }
    ],
    clues: [
      'The manor was quiet until the lights went out.',
      'Anna never set foot in the kitchen.',
      'Bruno was seen near the garden at midnight.',
      'Carla was the last to leave the study.'
    ].join('\n'),
    notes: 'A small example level to show how rooms, furniture, characters and clues fit together.',
    play: { pencils: {}, definitive: {}, marks: {} }
  };
}
