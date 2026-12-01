const registered = new Set();
let defsEl = null;

function getDefs() {
  if (defsEl) return defsEl;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('id', 'tint-defs');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  svg.style.overflow = 'hidden';
  svg.style.pointerEvents = 'none';
  defsEl = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  svg.appendChild(defsEl);
  document.body.appendChild(svg);
  return defsEl;
}

export function tintFilter(rgb) {
  if (!rgb) return '';
  const [r, g, b] = rgb;
  const id = `tint-${r}-${g}-${b}`;
  if (!registered.has(id)) {
    registered.add(id);
    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.setAttribute('id', id);
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const fe = document.createElementNS('http://www.w3.org/2000/svg', 'feColorMatrix');
    fe.setAttribute('type', 'matrix');
    fe.setAttribute('values', `${r / 255} 0 0 0 0  0 ${g / 255} 0 0 0  0 0 ${b / 255} 0 0  0 0 0 1 0`);
    filter.appendChild(fe);
    getDefs().appendChild(filter);
  }
  return `url(#${id})`;
}

export function rgbCss(rgb) {
  if (!rgb) return '';
  if (typeof rgb === 'string') return rgb;
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

export const DROP_SHADOW = 'drop-shadow(rgba(0,0,0,0.35) 0px 2px 0px)';
