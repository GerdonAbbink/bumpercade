import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const r = readFileSync(new URL('../server/bumper.rules', import.meta.url), 'utf8');

test('style writes are capped, timed, and garage drops must match prices', () => {
  for (const s of ['d.style - oldS <= 50000', 'duration.value(8, \'s\')', 'bumperSpent(', 'bumperRefund(', 'bumperStyle(', 'skin\', \'chrome\', 75000', 'skin\', \'lava\') ? 250000']) assert.ok(r.includes(s), s);
  assert.equal(r.includes('d.style <= 100000000'), true);
});

test('invite names must be the sender nickname, and names are not public to every signed-in user', () => {
  assert.ok(r.includes('bumperIs(names, d.from, d.name)'));
  assert.ok(r.includes("allow get: if request.auth != null && resource.data.uid == request.auth.uid"));
  assert.equal((r.match(/allow get: if request.auth != null && resource.data.uid == request.auth.uid/g) || []).length, 2);
  assert.ok(r.includes("d.code.matches('^[A-Z0-9]{6}$')"));
  assert.equal(r.includes("d.code.matches('^[A-Z0-9]{4}$')"), false);
  assert.ok(r.includes("nick.matches('^[A-Za-z0-9]{4,10}$')"));
  assert.ok(r.includes('allow delete: if request.auth != null && resource.data.uid == request.auth.uid && !bumperNickOk'));
});
