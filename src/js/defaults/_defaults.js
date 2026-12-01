export const DIFFICULTIES = ['very easy', 'easy', 'medium', 'hard', 'expert'];

export const SETTINGS = [
  { id: 'classic', label: 'Classic' },
  { id: 'medieval', label: 'Medieval' }
];

export const CHARACTER_CLASSES = [
  { id: 'noble', label: 'Noble', icon: '👑' },
  { id: 'villager', label: 'Villager', icon: '🧑‍🌾' },
  { id: 'knight', label: 'Knight', icon: '🛡️' }
];

export const classById = (id) => CHARACTER_CLASSES.find((c) => c.id === id);

export const FLOOR_PATTERNS = [
  { id: 'plain', label: 'Solid', group: 'pattern' },
  { id: 'checker', label: 'Chess tiles', group: 'pattern' },
  { id: 'planks', label: 'Wooden boards', group: 'pattern' },
  { id: 'tiles', label: 'Ceramic tiles', group: 'pattern' },
  { id: 'dots', label: 'Polka dots', group: 'pattern' },
  { id: 'stripes', label: 'Stripes', group: 'pattern' },
  { id: 'grass', label: 'Grass', color: '#9dbb7c', group: 'ground',
    img: 'assets/floor_grass.png',
    tiles: ['assets/floor_grass.png', 'assets/floor_grass_2.png', 'assets/floor_grass_3.png', 'assets/floor_grass_4.png'],
    mirror: true },
  { id: 'asphalt', label: 'Asphalt', color: '#8b9097', group: 'ground' },
  { id: 'stone', label: 'Cobblestone', color: '#b3b6b9', group: 'ground' },
  { id: 'sand', label: 'Sand', color: '#d8c9a6', group: 'ground' }
];

export const FLOOR_COLORS = [
  '#cbb8a6', '#b8c4c9', '#c9cfb0', '#d6c4a8',
  '#bfc0c9', '#c4b7c9', '#b9c6c0', '#cfc1b5'
];


export const OBJECT_TYPES = [
  { id: 'rug', label: 'Rug', icon: '🧶', walkable: true, multi: true, color: '#b39ddb', variants: [
    { id: 'purple', label: 'Purple', filter: '' },
    { id: 'blue', label: 'Blue', filter: 'hue-rotate(-40deg)' },
    { id: 'teal', label: 'Teal', filter: 'hue-rotate(-80deg)' },
    { id: 'green', label: 'Green', filter: 'hue-rotate(-130deg)' },
    { id: 'red', label: 'Red', filter: 'hue-rotate(100deg)' },
    { id: 'pink', label: 'Pink', filter: 'hue-rotate(60deg)' }
  ], tiles: {
    side: 'assets/rug_side.png',
    corner: 'assets/rug_corner.png',
    inner: 'assets/rug_inner.png',
    thin: 'assets/rug_thin.png',
    thinCorner: 'assets/rug_thin_corner.png',
    thinEnd: 'assets/rug_thin_end.png',
    sideInner: 'assets/rug_side_inner.png',
    sideInner2: 'assets/rug_side_inner2.png',
    thinInner: 'assets/rug_thin_inner.png',
    fourInner: 'assets/rug_four_inner.png',
    single: 'assets/rug_single.png'
  } },
  { id: 'chair', label: 'Armchair', aliases: ['chair'], icon: '🪑', walkable: true, variants: [
    { id: 'brown', label: 'Brown', img: 'assets/chair_brown.png' },
    { id: 'grey', label: 'Grey', img: 'assets/chair_grey.png' },
    { id: 'purple', label: 'Purple', img: 'assets/chair_purple.png' },
    { id: 'turquoise', label: 'Turquoise', img: 'assets/chair_turquoise.png' }
  ] },
  { id: 'bed', label: 'Bed', icon: '🛏️', walkable: true, cells: 2, rotatable: true, variants: [
    { id: 'blue', label: 'Blue', img: 'assets/bed_blue.png', imgH: 'assets/bed_blue_h.png' },
    { id: 'green', label: 'Green', img: 'assets/bed_green.png', imgH: 'assets/bed_green_h.png' },
    { id: 'grey', label: 'Grey', img: 'assets/bed_grey.png', imgH: 'assets/bed_grey_h.png' },
    { id: 'purple', label: 'Purple', img: 'assets/bed_purple.png', imgH: 'assets/bed_purple_h.png' },
    { id: 'red', label: 'Red', img: 'assets/bed_red.png', imgH: 'assets/bed_red_h.png' },
    { id: 'turquoise', label: 'Turquoise', img: 'assets/bed_turquoise.png', imgH: 'assets/bed_turquoise_h.png' }
  ] },
  { id: 'horse', label: 'Horse', icon: '🐴', walkable: true, img: 'assets/horse.png' },
  { id: 'oil_stain', label: 'Oil stain', icon: '⚫', walkable: true, layers: [
    { img: 'assets/oil_stain_1.png', color: [140, 95, 20] },
    { img: 'assets/oil_stain_2.png', color: [200, 152, 58] }
  ] },
  { id: 'tarp', label: 'Tarp', icon: '🟩', walkable: true, cells: 2, rotatable: true, variants: [
    { id: 'blue', label: 'Blue', img: 'assets/tarp_blue.png' },
    { id: 'green', label: 'Green', img: 'assets/tarp_green.png' },
    { id: 'pink', label: 'Pink', img: 'assets/tarp_pink.png' },
    { id: 'purple', label: 'Purple', img: 'assets/tarp_purple.png' },
    { id: 'red', label: 'Red', img: 'assets/tarp_red.png' },
    { id: 'turquoise', label: 'Turquoise', img: 'assets/tarp_turquoise.png' },
    { id: 'yellow', label: 'Yellow', img: 'assets/tarp_yellow.png' }
  ] },
  { id: 'car', label: 'Car', icon: '🚗', walkable: true, cells: 2, mirrorable: true, variants: [
    { id: 'black', label: 'Black', layers: [
      { img: 'assets/car_background.png', color: [45, 45, 48] },
      { img: 'assets/car_outline.png', color: [45, 45, 48] },
      { img: 'assets/car_wheels.png' }
    ] },
    { id: 'white', label: 'White', layers: [
      { img: 'assets/car_background.png', color: [240, 240, 242] },
      { img: 'assets/car_outline.png', color: [240, 240, 242] },
      { img: 'assets/car_wheels.png' }
    ] }
  ] },
  { id: 'bus', label: 'Bus', icon: '🚌', walkable: true, cells: 3, img: 'assets/bus.png' },
  { id: 'mud', label: 'Mud', icon: '🟫', walkable: true, layers: [
    { img: 'assets/oil_stain_1.png', color: [70, 48, 30] },
    { img: 'assets/oil_stain_2.png', color: [155, 110, 70] }
  ] },
  { id: 'house', label: 'House', icon: '🏠', walkable: true, img: 'assets/house.png' },
  { id: 'plant', label: 'Plant', icon: '🪴', walkable: false, variants: [
    { id: 'terracotta', label: 'Terracotta', layers: [
      { img: 'assets/plant_background.png', color: [95, 165, 90] },
      { img: 'assets/plant_outline.png', color: [165, 105, 60] }
    ] },
    { id: 'blue', label: 'Blue', layers: [
      { img: 'assets/plant_background.png', color: [95, 165, 90] },
      { img: 'assets/plant_outline.png', color: [85, 125, 180] }
    ] },
    { id: 'green', label: 'Green', layers: [
      { img: 'assets/plant_background.png', color: [95, 165, 90] },
      { img: 'assets/plant_outline.png', color: [70, 125, 85] }
    ] },
    { id: 'grey', label: 'Grey', layers: [
      { img: 'assets/plant_background.png', color: [95, 165, 90] },
      { img: 'assets/plant_outline.png', color: [140, 140, 145] }
    ] }
  ] },
  { id: 'table', label: 'Table', icon: '🪵', walkable: false, multi: true, img: 'assets/table.png' },
  { id: 'tv', label: 'TV', icon: '📺', walkable: false, img: 'assets/tv.png' },
  { id: 'shelf', label: 'Shelf', icon: '🗄️', walkable: false, img: 'assets/shelf.png' },
  { id: 'crate', label: 'Crate', icon: '🧰', walkable: false, img: 'assets/crate.png' },
  { id: 'box', label: 'Box', icon: '📦', walkable: false, img: 'assets/box.png' },
  { id: 'boulder', label: 'Boulder', icon: '🪨', walkable: false, img: 'assets/boulder.png' },
  { id: 'barrel', label: 'Barrel', icon: '🛢️', walkable: false, img: 'assets/barrel.png' },
  { id: 'lion', label: 'Lion', icon: '🦁', walkable: false, img: 'assets/lion.png' },
  { id: 'bush', label: 'Bush', icon: '🌿', walkable: false, layers: [
    { img: 'assets/shrub_background_solid.png', color: [80, 150, 90] },
    { img: 'assets/shrub_outline_solid.png', color: [58, 112, 68] }
  ] },
  { id: 'flowers', label: 'Flowers', icon: '🌼', walkable: false, variants: [
    { id: 'blue', label: 'Blue', img: 'assets/flowers_blue.png' },
    { id: 'orange', label: 'Orange', img: 'assets/flowers_orange.png' },
    { id: 'pink', label: 'Pink', img: 'assets/flowers_pink.png' },
    { id: 'purple', label: 'Purple', img: 'assets/flowers_purple.png' },
    { id: 'red', label: 'Red', img: 'assets/flowers_red.png' }
  ] },
  { id: 'tree', label: 'Tree', icon: '🌳', walkable: false, layers: [
    { img: 'assets/tree_outline.png', color: [120, 85, 55] },
    { img: 'assets/tree_background.png', color: [95, 170, 105] }
  ] },
  { id: 'cactus', label: 'Cactus', icon: '🌵', walkable: false, img: 'assets/cactus.png' },
  { id: 'statue', label: 'Statue', icon: '🗿', walkable: false, img: 'assets/statue.png' },
  { id: 'weapon_rack', label: 'Weapon rack', icon: '🗡️', walkable: false, img: 'assets/weapon_rack.png' },
  { id: 'cash_register', label: 'Cash register', icon: '🧾', walkable: false, img: 'assets/cash_register.png' },
  { id: 'trash_can', label: 'Trash can', icon: '🗑️', walkable: false, img: 'assets/trash_can.png' },
  { id: 'debris', label: 'Debris', icon: '🧱', walkable: false, img: 'assets/debris.png' },
  { id: 'gift_box', label: 'Gift box', icon: '🎁', walkable: false, img: 'assets/gift_box.png' },
  { id: 'locker', label: 'Locker', icon: '🗄️', walkable: false, img: 'assets/locker.png' },
  { id: 'punching_bag', label: 'Punching bag', icon: '🥊', walkable: false, img: 'assets/punching_bag.png' },
  { id: 'gas_pump', label: 'Gas pump', icon: '⛽', walkable: false, img: 'assets/gas_pump.png' },
  { id: 'catapult', label: 'Catapult', icon: '🎯', walkable: false, img: 'assets/catapult.png' },
  { id: 'vase', label: 'Vase', icon: '🏺', walkable: false, img: 'assets/vase.png' },
  { id: 'pumpkin', label: 'Pumpkin', icon: '🎃', walkable: false, img: 'assets/pumpkin.png' },
  { id: 'cow', label: 'Cow', icon: '🐮', walkable: false, img: 'assets/cow.png' },
  { id: 'bear', label: 'Bear', icon: '🐻', walkable: false, img: 'assets/bear.png' },
  { id: 'pig', label: 'Pig', icon: '🐷', walkable: false, img: 'assets/pig.png' }
];

export const CHARACTER_COLORS = [
  '#e74c3c', '#2980b9', '#27ae60', '#8e44ad', '#d35400', '#16a085',
  '#f39c12', '#c0392b', '#2c3e50', '#e84393', '#0984e3', '#6c5ce7',
  '#00b894', '#d63031', '#b8860b', '#7f8c8d'
];

export const ROOM_COLORS = [
  '#fdecea', '#eaf3fd', '#eafaf1', '#f5ecf7', '#fdf2e9', '#e8f8f5',
  '#fef9e7', '#fdedec', '#eef2f7', '#f9ebea'
];

export const objectById = (id) => {
  if (!id) return undefined;
  const key = String(id).toLowerCase();
  return OBJECT_TYPES.find((o) => o.id === id) ||
    OBJECT_TYPES.find((o) => (o.aliases || []).some((a) => a.toLowerCase() === key) || o.label.toLowerCase() === key);
};
