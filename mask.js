'use strict';

const MAX_MASK = 0xffffffff;

function parseHex(raw) {
  const digits = raw.trim().replace(/^(?:0x|(?:(?:dw|dword)#)?16#)/i, '');
  if (!/^[\da-f]+(?:[_ \t][\da-f]+)*$/i.test(digits)) return null;
  const hex = digits.replace(/[_ \t]/g, '');
  return hex.length > 8 ? null : Number.parseInt(hex, 16);
}

function toHex(value) {
  return value.toString(16).toUpperCase().padStart(8, '0');
}

function bitIsOn(value, bit) {
  return Boolean(value & (1 << bit));
}

function toggleBit(value, bit) {
  // Bitwise operations produce signed integers. Keep bit 31 positive.
  return (value ^ (1 << bit)) >>> 0;
}

class MaskHistory {
  constructor(initial) {
    this.value = initial;
    this.past = [];
    this.future = [];
  }

  set(value) {
    if (this.value === value) return;
    this.past.push(this.value);
    if (this.past.length > 100) this.past.shift();
    this.future.length = 0;
    this.value = value;
  }

  undo() {
    if (!this.past.length) return;
    this.future.push(this.value);
    this.value = this.past.pop();
  }

  redo() {
    if (!this.future.length) return;
    this.past.push(this.value);
    this.value = this.future.pop();
  }
}

if (typeof module !== 'undefined') {
  module.exports = { MAX_MASK, parseHex, toHex, bitIsOn, toggleBit, MaskHistory };
}
