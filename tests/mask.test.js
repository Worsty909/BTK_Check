'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { MAX_MASK, bitIsOn, toggleBit, parseHex, toHex, MaskHistory } = require('../mask.js');

test('each sensor maps to one distinct unsigned bit, including bit 31', () => {
  let mask = 0;
  for (let bit = 0; bit < 32; bit++) {
    const single = toggleBit(0, bit);
    assert.equal(single, 2 ** bit);
    for (let check = 0; check < 32; check++) {
      assert.equal(bitIsOn(single, check), bit === check);
    }
    assert.equal(toggleBit(single, bit), 0);
    mask = toggleBit(mask, bit);
  }
  assert.equal(mask, MAX_MASK);
  assert.equal(toHex(mask), 'FFFFFFFF');
  assert.equal(toHex(toggleBit(mask, 31)), '7FFFFFFF');
});

test('clipboard formats preserve leading and trailing digits', () => {
  for (const raw of ['80000001', ' 0X80000001 ', '80 00 00 01', '16#8000_0001',
    'DW#16#8000_0001', 'dword#16#80000001']) {
    assert.equal(parseHex(raw), 0x80000001, raw);
  }
  assert.equal(toHex(parseHex('f')), '0000000F');
  assert.equal(toHex(parseHex('0')), '00000000');
  assert.equal(toHex(parseHex('0xabcdef98')), 'ABCDEF98');
});

test('invalid input and overflows cannot silently become a different mask', () => {
  for (const raw of ['', ' ', '0x', '16#', '-1', 'G1', '1.0', '00__AB', '_1',
    '100000000', '0x012345678', 'DW#16#FFFF_FFFF_0', '0x0x12', '1\n2']) {
    assert.equal(parseHex(raw), null, raw);
  }
});

test('undo reset, redo, skip unchanged masks and discard redo after a new edit', () => {
  const history = new MaskHistory(0x80000001);
  history.set(0);
  history.set(0);
  history.undo();
  assert.equal(history.value, 0x80000001);
  history.redo();
  assert.equal(history.value, 0);
  history.undo();
  history.set(MAX_MASK);
  history.redo();
  assert.equal(history.value, MAX_MASK);
  history.undo();
  assert.equal(history.value, 0x80000001);
});

test('only the last 100 changes are retained', () => {
  const history = new MaskHistory(0);
  for (let i = 1; i <= 105; i++) history.set(i);
  for (let i = 0; i < 105; i++) history.undo();
  assert.equal(history.value, 5);
  for (let i = 0; i < 105; i++) history.redo();
  assert.equal(history.value, 105);
});
