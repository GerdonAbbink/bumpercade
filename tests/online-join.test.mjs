import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const online = readFileSync(new URL('../cart-online.js', import.meta.url), 'utf8');
const friends = readFileSync(new URL('../cart-friends.js', import.meta.url), 'utf8');

test('the room field can be edited while ?room= is in the address', () => {
  assert.match(online, /c\.onkeydown = e => \{ if \(e\.key === 'Enter'\) go\(\); \}/);
  assert.doesNotMatch(online, /e\.key === 'Enter' && go\(\)/);
  assert.match(online, /Y\.roomField\(/);
  assert.match(online, /c\.oninput = \(\) => \{ codeWant = c\.value; dropRoomQuery\(\); \}/);
  assert.doesNotMatch(online, /q\.get\('room'\) \|\| ''\)\.slice\(0, 4\)/);
});

test('invite Join calls join at once, and does not wait for a second click', () => {
  assert.match(friends, /toast\(id, `\$\{inv\.name\} invites you to room \$\{inv\.code\}`, \[\['Join', \(\) => take\(inv\)\]\]\)/);
  assert.match(friends, /inviteJoin\(inv, join\)/);
  const take = friends.slice(friends.indexOf('async function take'), friends.indexOf('async function take') + 280);
  assert.ok(take.indexOf('inviteJoin(inv, join)') >= 0);
  assert.ok(take.indexOf('inviteJoin(inv, join)') < take.indexOf('deleteDoc'));
  assert.match(online, /window\.online = \{start, join,/);
  assert.match(online, /if \(state === 'room'\) leave\(\); else if \(G\.net\) G\.stopNet\(\);/);
});

test('a guest always uses CartSim.TUNE and never the tune the host sent', () => {
  assert.doesNotMatch(online, /m\.opts\.tune/);
  assert.match(online, /new N\.Guest\(\{n: MD\.seats\(m\.opts\.mode\), skill: 1, map:/);
});

test('short landscape toasts sit below Pause and the style meter', () => {
  assert.match(online, /@media \(max-height:480px\)\{[^@]*#toasts\{left:auto;right:calc\(12px \+ var\(--sr\)\);transform:none;top:calc\(64px \+ var\(--st\)\)/);
  assert.doesNotMatch(online, /#toasts\{[^}]*top:calc\(8px \+ var\(--st\)\)/);
});

test('short screens keep Back, Join, Host, Public, Friends, Refresh and Sign in at least 44px', () => {
  assert.match(online, /#pub button\{min-height:44px/);
  assert.match(online, /#pub \.row button\{height:44px\}/);
  assert.match(online, /@media \(max-height:480px\)\{[^@]*#mpL \.b:not\(#quick\),#mp input,#mpL \.row button\{min-height:44px;height:44px\}/);
  assert.match(online, /@media \(max-height:480px\)\{[^@]*\.bar \.b\{min-height:44px\}/);
});

test('toast, kick, invite and friend Add/Edit stay at least 44px', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(online, /#toasts \.b\{min-height:44px;min-width:44px/);
  assert.match(online, /#toasts \.x\{width:44px;height:44px/);
  assert.match(online, /#who button\{min-height:44px;min-width:44px/);
  assert.match(online, /#invF \.b\{min-height:44px;min-width:44px/);
  assert.match(online, /#mp #addF :is\(input,\.b\)\{height:44px;min-height:44px\}/);
  assert.match(page, /#acct \.b\{[^}]*min-height:48px;min-width:44px/);
  assert.doesNotMatch(online, /min-height:40px/);
  assert.doesNotMatch(online, /height:42px/);
});

test('short Customize Back and mode, map, skill and team buttons stay at least 44px', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /#pick \.bar \.b\{min-height:44px\}/);
  assert.match(page, /#pick \.row button\{height:44px\}/);
  assert.doesNotMatch(page, /#pick \.bar \.b\{min-height:38px\}/);
  assert.doesNotMatch(page, /#pick \.row button\{height:3[26]px\}/);
});
