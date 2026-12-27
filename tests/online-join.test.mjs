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
