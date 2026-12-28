import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-emotes.js';
const E = globalThis.CartEmotes;

test('only the faces that exist are shown, whatever another player sends', () => {
  E.FACES.forEach((_, f) => assert.ok(E.valid(f)));
  for (const bad of [-1, E.FACES.length, 1.5, '1', null, undefined, NaN, {}, [0]]) assert.equal(E.valid(bad), false);
});

test('one player can not flood the others with faces, and does not block somebody else', () => {
  const may = E.gate(1); assert.ok(may(1, 0)); assert.equal(may(1, .5), false); assert.ok(may(2, .5)); assert.ok(may(1, 1.1)); assert.equal(may(1, 1.2), false);
});

test('a face hangs above the bounty crown, the crown and the bomb', () => {
  const S = {mode: 'crown', bounty: 2, game: {own: 3}}; assert.ok(E.height(S, 2) > E.height(S, 3)); assert.ok(E.height(S, 3) > E.height(S, 1)); assert.ok(E.height({bounty: -1, game: {own: -1}}, 0) > 2);
  assert.equal(E.height({...S, mode: 'gold'}, 3), E.height(S, 1)); // the richest in Gold Rush has nothing on its head
});

test('the page loads the faces before the online part, and every face has a key', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.ok(page.indexOf('"./cart-emotes.js"') > 0 && page.indexOf('"./cart-emotes.js"') < page.indexOf('"./cart-online.js"')); assert.equal(E.FACES.length, 6);
});

test('on a phone the face button sits above Ram, and the six faces open beside that stack', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const n = (re) => { const m = page.match(re); assert.ok(m, re); return +m[1]; };
  const ramB = n(/#ram\{[^}]*bottom:calc\((\d+)px/), ramH = n(/#ram\{[^}]*height:(\d+)px/), ramR = n(/#ram\{[^}]*right:calc\((\d+)px/), ramW = n(/#ram\{[^}]*width:(\d+)px/);
  const openB = n(/\.touch #faces \.open\{[^}]*bottom:calc\((\d+)px/), openR = n(/\.touch #faces \.open\{[^}]*right:calc\((\d+)px/);
  const face = n(/\.touch #faces button\{[^}]*width:(\d+)px/), listR = n(/\.touch #faces \.list\{[^}]*right:calc\((\d+)px/), listB = n(/\.touch #faces \.list\{[^}]*bottom:calc\((\d+)px/);
  assert.ok(openB >= ramB + ramH + 8, 'face button clears Ram and its charge ring');
  assert.ok(openR >= ramR && openR + face <= ramR + ramW, 'face button stays over Ram, not beside it');
  assert.ok(listR >= ramR + ramW + 8, 'open faces sit beside Ram, not on it');
  assert.ok(listB >= ramB, 'open faces stay on screen with Ram');
  assert.match(page, /\.touch\.lefty #faces \.open\{right:auto;left:calc\(54px/);
  assert.match(page, /\.touch\.lefty #faces \.list\{right:auto;left:calc\(148px/);
  assert.match(page, /#faces \.open\{display:none\}/); // computer still uses the keys
});
