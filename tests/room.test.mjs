import test from 'node:test';
import assert from 'node:assert/strict';
import {cap, cleanCode, cleanId, cleanMap, cleanMode, cleanName, cleanNick, freeId, MAX_PEERS, MAX_TV, nickOk} from '../server/room.js';
for (const m of ['maps', 'style', 'power', 'rules', 'height', 'modes']) await import(`../cart-${m}.js`);

test('room codes are 6 letters or digits, nothing else', () => {
  assert.equal(cleanCode('ab2c12'), 'AB2C12');
  for (const bad of ['', 'ABC', 'AB2C', 'ABCDE', 'ABCDEFG', 'AB/C12', null]) assert.equal(cleanCode(bad), '');
});
test('names can not carry page code', () => {
  assert.equal(cleanName('<b>G</b>'), 'bGb');
  assert.equal(cleanName('  Zoë 2 '), 'Zoë 2');
  assert.equal(cleanName('<>'), 'Player');
});
test('relayed nicknames are 4 to 10 letters or digits', () => {
  assert.equal(nickOk('Bumper'), true); assert.equal(cleanNick('ab'), 'Player'); assert.equal(cleanNick('Turbo!'), 'Turbo');
  assert.equal(cleanNick('  Hex9  '), 'Hex9'); assert.equal(cleanNick('WayTooLongName'), 'WayTooLong');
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
test('Paint has room for 10 people, and for the TV plus 12 phones; the other modes stay at 8', () => {
  assert.deepEqual([cap('paint'), cap('paint', true), cap('last'), cap('last', true), cap(undefined), cap('toString')], [10, 13, 8, 9, 8, 8]);
  for (const mode of Object.keys(CartModes.MODES)) assert.equal(cap(mode), CartModes.seats(mode), mode); // the server and the game agree
  assert.equal(freeId([0, 1, 2, 3, 4, 5, 6, 7], cap('paint')), 8); assert.equal(freeId([0, 1, 2, 3, 4, 5, 6, 9], 8), -1); // 10 people, then another mode, two left: still full
});
test('a TV room takes the TV plus 8 phones', () => {
  assert.equal(MAX_TV, 9);
  assert.equal(freeId([0, 1, 2, 3, 4, 5, 6, 7], MAX_TV), 8);
  assert.equal(freeId([...Array(MAX_TV).keys()], MAX_TV), -1);
});
