import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-style.js';
import '../cart-looks.js';
const L = globalThis.CartLooks;

const r = readFileSync(new URL('../server/bumper.rules', import.meta.url), 'utf8');

test('the rules only let the game spend, with the things and prices of the Garage', () => {
  assert.ok(r.includes('d.style <= most && d.style >= most - spent') && r.includes('let most = oldS + bumperRefund(oldO, d.own) - spent'));
  const at = r.indexOf('function bumperReal'), real = r.slice(at, r.indexOf('// The game can only spend', at)), sums = r.slice(0, r.indexOf('function bumperSpent'));
  for (const s of L.SLOTS) if (s !== 'wreck') {
    assert.ok(real.includes(`neu.get('${s}', []).removeAll(old.get('${s}', [])).hasOnly([${L.ITEMS[s].map(i => `'${i.id}'`).join(', ')}])`), s);
    if (s === 'top') { assert.deepEqual([...new Set(L.ITEMS.top.slice(1).map(i => i.price))], [2000]); assert.ok(sums.includes('+ bumperTops(old, neu) * 2000;')); continue; } // one price for all
    const v = sums.match(new RegExp(`let (\\w+) = neu\\.get\\('${s}'`))[1], fn = sums.slice(sums.indexOf(`neu.get('${s}'`)), body = fn.slice(0, fn.indexOf('\n    }'));
    for (const i of L.ITEMS[s]) if (i.price) assert.ok(body.includes(`('${i.id}' in ${v} ? ${i.price} : 0)`), s + ' ' + i.id);
  }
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
