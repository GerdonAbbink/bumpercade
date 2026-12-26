import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanCode, cleanName, freeId, MAX_PEERS} from '../server/room.js';

test('room codes are 4 letters or digits, nothing else', () => {
  assert.equal(cleanCode('ab2c'), 'AB2C');
  for (const bad of ['', 'ABC', 'ABCDE', 'AB/C', null]) assert.equal(cleanCode(bad), '');
});
test('names can not carry page code', () => {
  assert.equal(cleanName('<b>G</b>'), 'bGb');
  assert.equal(cleanName('  Zoë 2 '), 'Zoë 2');
  assert.equal(cleanName('<>'), 'Player');
});
test('a room is full at 5 people, and a free place is used again', () => {
  assert.equal(freeId([0]), 1);
  assert.equal(freeId([0, 1, 3]), 2);
  assert.equal(freeId([...Array(MAX_PEERS).keys()]), -1);
});
