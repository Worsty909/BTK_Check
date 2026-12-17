'use strict';

const byId = id => document.getElementById(id);
const input = byId('hexInput');
const grid = byId('sensors');
const guide = byId('guide');
const copyButton = byId('copyButton');
const pasteButton = byId('pasteButton');
const undoButton = byId('undoButton');
const redoButton = byId('redoButton');
const cells = [];
const segments = [];

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key, text) {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

const masks = new MaskHistory(parseHex(read('sensorHex') || '') ?? 0);
let noticeTimer;
function notify(text) {
  clearTimeout(noticeTimer);
  byId('notice').textContent = text;
  noticeTimer = setTimeout(() => { byId('notice').textContent = ''; }, 2600);
}

function setTheme(light) {
  const button = byId('theme');
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]').content = light ? '#e9ebee' : '#111214';
  button.querySelector('use').setAttribute('href', light ? '#moon' : '#sun');
  button.title = light ? 'Tmavý režim' : 'Světlý režim';
  button.setAttribute('aria-label', button.title);
}

function setNumbering(zeroBased) {
  byId('gridTitle').textContent = zeroBased ? 'Bity' : 'Senzory';
  byId('zeroBased').setAttribute('aria-pressed', zeroBased);
  byId('oneBased').setAttribute('aria-pressed', !zeroBased);
  cells.forEach((cell, bit) => {
    cell.textContent = String(zeroBased ? bit : bit + 1).padStart(2, '0');
    cell.title = zeroBased ? 'Bit ' + bit + ' · senzor ' + (bit + 1) : 'Senzor ' + (bit + 1) + ' · bit ' + bit;
    cell.setAttribute('aria-label', cell.title);
  });
}

// Preview typing and mouse strokes without creating a history step for each digit or key.
function preview(value) {
  let count = 0;
  cells.forEach((cell, bit) => {
    const active = bitIsOn(value, bit);
    cell.setAttribute('aria-pressed', active);
    segments[bit].classList.toggle('on', active);
    if (active) count++;
  });
  byId('activeCount').textContent = count;
  undoButton.disabled = !masks.past.length && value === masks.value;
  redoButton.disabled = !masks.future.length || value !== masks.value;
  byId('allButton').disabled = value === MAX_MASK;
  byId('resetButton').disabled = value === 0;
}

function validation(message = '') {
  input.parentElement.classList.toggle('prefixed', /^(?:0x|16#|dw)/i.test(input.value.trim()));
  input.setAttribute('aria-invalid', Boolean(message));
  byId('error').textContent = message;
  copyButton.disabled = Boolean(message);
}

function render() {
  input.value = toHex(masks.value);
  validation();
  preview(masks.value);
  byId('storageStatus').textContent = save('sensorHex', input.value)
    ? 'Uloženo v zařízení' : 'Bez ukládání';
}

function commit(value) {
  if (value !== masks.value) byId('notice').textContent = '';
  masks.set(value);
  render();
}

function editHex() {
  input.focus();
  input.select();
}

document.querySelector('.hex > span').addEventListener('click', editHex);
input.addEventListener('focus', () => input.select());
input.addEventListener('input', () => {
  byId('notice').textContent = '';
  const value = parseHex(input.value);
  validation(value === null ? 'Zadej 1 až 8 číslic HEX (0–9, A–F).' : '');
  preview(value ?? masks.value);
});

function finishEdit() {
  const value = parseHex(input.value);
  if (value === null) notify('Neplatný HEX. Původní hodnota zůstala zachovaná.');
  commit(value ?? masks.value);
}

input.addEventListener('blur', finishEdit);
input.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    input.value = toHex(masks.value);
    input.blur();
  } else if (event.key === 'Enter' && parseHex(input.value) !== null) {
    input.blur();
  }
});
window.addEventListener('pagehide', () => {
  if (document.activeElement === input) finishEdit();
});

function pasteHex(text) {
  const value = parseHex(text);
  if (value === null) {
    notify('Neplatný HEX. Vlož 1 až 8 číslic (0–9, A–F).');
    return;
  }
  commit(value);
  if (document.activeElement === input) input.select();
}

// Native paste works even when clipboard access is blocked.
document.addEventListener('paste', event => {
  if (guide.open || !event.clipboardData) return;
  if (event.target === input && input.selectionEnd - input.selectionStart < input.value.length) return;
  event.preventDefault();
  pasteHex(event.clipboardData.getData('text/plain'));
});

pasteButton.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    pasteHex(text);
  } catch {
    editHex();
    notify('Vlož hodnotu přímo do vybraného pole.');
  }
});

let copiedTimer;
copyButton.addEventListener('click', async () => {
  const hex = toHex(masks.value);
  try {
    await navigator.clipboard.writeText(hex);
  } catch {
    editHex();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Leave the value selected. */ }
    if (!copied) return notify('Zkopíruj vybranou hodnotu ručně.');
    copyButton.focus();
  }
  clearTimeout(copiedTimer);
  const icon = copyButton.querySelector('use');
  icon.setAttribute('href', '#check');
  notify('Zkopírováno · ' + hex);
  copiedTimer = setTimeout(() => icon.setAttribute('href', '#copy'), 1600);
});

function undo() { masks.undo(); render(); }
function redo() { masks.redo(); render(); }
undoButton.addEventListener('click', undo);
redoButton.addEventListener('click', redo);
byId('resetButton').addEventListener('click', () => commit(0));
byId('allButton').addEventListener('click', () => commit(MAX_MASK));
byId('invertButton').addEventListener('click', () => commit(MAX_MASK - masks.value));

byId('theme').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme !== 'light');
  save('btk-theme', document.documentElement.dataset.theme);
});
for (const id of ['oneBased', 'zeroBased']) {
  byId(id).addEventListener('click', () => {
    setNumbering(id === 'zeroBased');
    save('btk-numbering', id);
  });
}

// Mouse dragging sets each visited sensor to the same state. Touch keeps native scrolling.
let stroke = null;
let skipClick = false;
function startStroke(event, bit) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  if (document.activeElement === input) input.blur();
  stroke = { on: !bitIsOn(masks.value, bit), value: toggleBit(masks.value, bit), moved: false };
}

function extendStroke(event, bit) {
  if (!stroke || !(event.buttons & 1)) return;
  stroke.moved = true;
  if (bitIsOn(stroke.value, bit) !== stroke.on) stroke.value = toggleBit(stroke.value, bit);
  preview(stroke.value);
  input.value = toHex(stroke.value);
}

function cancelStroke() {
  if (!stroke) return;
  stroke = null;
  render();
}

window.addEventListener('pointerup', () => {
  if (stroke?.moved) {
    commit(stroke.value);
    skipClick = true;
    setTimeout(() => { skipClick = false; }, 0);
  }
  stroke = null;
});
window.addEventListener('pointercancel', cancelStroke);
window.addEventListener('blur', cancelStroke);

function createGrid() {
  for (let bit = 0; bit < 32; bit++) {
    const cell = document.createElement('button');
    cell.className = 'sensor';
    cell.type = 'button';
    cell.tabIndex = bit === 0 ? 0 : -1;
    cell.addEventListener('focus', () => {
      for (const other of cells) other.tabIndex = other === cell ? 0 : -1;
    });
    cell.addEventListener('pointerdown', event => startStroke(event, bit));
    cell.addEventListener('pointerenter', event => extendStroke(event, bit));
    cell.addEventListener('click', () => {
      if (!skipClick) commit(toggleBit(masks.value, bit));
    });
    cells.push(cell);
    grid.append(cell);
    const segment = document.createElement('i');
    segments.push(segment);
    byId('segments').append(segment);
  }
}

grid.addEventListener('keydown', event => {
  const bit = cells.indexOf(event.target);
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const destinations = {
    ArrowLeft: bit - 1, ArrowRight: bit + 1, ArrowUp: bit - columns, ArrowDown: bit + columns,
    Home: 0, End: 31,
  };
  if (!Object.hasOwn(destinations, event.key)) return;
  event.preventDefault();
  cells[destinations[event.key]]?.focus();
});

byId('helpButton').addEventListener('click', () => guide.showModal());
document.addEventListener('keydown', event => {
  if (guide.open || event.isComposing || event.altKey) return;
  if (event.target === input) {
    // Let the browser undo typing, but handle a complete pasted mask in panel history.
    if (!(event.metaKey || event.ctrlKey) || input.value !== toHex(masks.value)) return;
  }
  if (stroke) {
    if (event.key === 'Escape') cancelStroke();
    return;
  }
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    if (key === 'y' || event.shiftKey) redo();
    else undo();
  } else if (key === 'h') {
    event.preventDefault();
    editHex();
  } else if (key === '?') {
    guide.showModal();
  }
});

if (/Mac|iPhone|iPad/.test(navigator.platform)) {
  document.querySelectorAll('.mod').forEach(key => { key.textContent = '⌘'; });
}
createGrid();
setTheme(document.documentElement.dataset.theme === 'light');
setNumbering(read('btk-numbering') === 'zeroBased');
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {
    notify('Offline režim není k dispozici.');
  });
}
