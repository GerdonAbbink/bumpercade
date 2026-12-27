import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanCode, cleanId, cleanMap, cleanMode, cleanName, freeId, MAX_PEERS} from '../server/room.js';

test('room codes are 4 letters or digits, nothing else', () => {
  assert.equal(cleanCode('ab2c'), 'AB2C');
  for (const bad of ['', 'ABC', 'ABCDE', 'AB/C', null]) assert.equal(cleanCode(bad), '');
});
test('names can not carry page code', () => {
  assert.equal(cleanName('<b>G</b>'), 'bGb');
  assert.equal(cleanName('  Zoë 2 '), 'Zoë 2');
  assert.equal(cleanName('<>'), 'Player');
});
test('a device number and a mode can not carry anything strange', () => {
  assert.equal(cleanId('ab12cd34ef56'), 'ab12cd34ef56'); for (const bad of ['', 'short', 'A'.repeat(12), 'a'.repeat(99), null]) assert.equal(cleanId(bad), '');
  assert.equal(cleanMode('crown'), 'crown'); for (const mode of ['race', 'flag', 'gold', 'team', 'bomb', 'infect']) assert.equal(cleanMode(mode), mode); for (const bad of ['', '<b>', null, 'x'.repeat(50)]) assert.equal(cleanMode(bad), 'last');
});
test('a race track name stays only when the room is Race, and Race drops arena names', () => {
  assert.equal(cleanMap('Toy Town', 'race'), 'Toy Town'); assert.equal(cleanMap('Frost Pass', 'last'), 'Fairground');
  assert.equal(cleanMap('Canyon Jump', 'flag'), 'Fairground'); assert.equal(cleanMap('Fairground', 'ffa'), 'Fairground');
  assert.equal(cleanMap('Fairground', 'race'), 'Toy Town'); assert.equal(cleanMap('Ice Rink', 'race'), 'Toy Town');
  assert.equal(cleanMap('Car Wash', 'race'), 'Toy Town'); assert.equal(cleanMap('Broken Pier', 'race'), 'Toy Town');
});
test('a room is full at 8 people, and a free place is used again', () => {
  assert.equal(freeId([0]), 1);
  assert.equal(freeId([0, 1, 3]), 2);
  assert.equal(freeId([...Array(MAX_PEERS).keys()]), -1);
});
