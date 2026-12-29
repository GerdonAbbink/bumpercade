// Firestore emulator tests for server/bumper.rules. Run with npm run test:rules.
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {after, before, beforeEach} from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import {
  collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch
} from 'firebase/firestore';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const rules = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
${readFileSync(join(root, 'server/bumper.rules'), 'utf8')}
  }
}
`;

const ALICE = 'aliceuid01', BOB = 'bobuid0002', ZED = 'zeduid0003';
const pair = (a, b) => a < b ? a + '_' + b : b + '_' + a;
const bank = (style, extra = {}) => ({
  style, own: extra.own || {}, look: extra.look || {}, ids: extra.ids || [], t: extra.t || serverTimestamp()
});

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-bumpercade',
    firestore: {rules, host: '127.0.0.1', port: 8080}
  });
});
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env.cleanup(); });

const as = uid => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();

async function seed(fn) {
  await env.withSecurityRulesDisabled(async ctx => { await fn(ctx.firestore()); });
}

async function claim(db, uid, nick, {root = 'bumper', style = 1000} = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, root + 'Names', nick.toLowerCase()), {uid, name: nick});
  batch.set(doc(db, root, uid), bank(style, {look: {nick}}));
  await batch.commit();
}

async function friendsReady() {
  await assertSucceeds(claim(as(ALICE), ALICE, 'Alice'));
  await assertSucceeds(claim(as(BOB), BOB, 'Bobby'));
  const id = pair(ALICE, BOB);
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperFriends', id), {
    who: [ALICE, BOB].sort(), names: {[ALICE]: 'Alice', [BOB]: 'Bobby'}, from: ALICE, ok: false, t: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(doc(as(BOB), 'bumperFriends', id), {ok: true}));
  return id;
}

test('nicknames must be 4 to 10 letters or digits', async () => {
  const db = as(ALICE);
  for (const nick of ['Go', 'WayTooLong1', 'Bad-Name', 'has space', 'ab']) {
    await assertFails(claim(db, ALICE, nick));
    await assertFails(setDoc(doc(db, 'bumperNames', nick.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bad'), {uid: ALICE, name: nick}));
  }
  await assertSucceeds(setDoc(doc(db, 'bumper', ALICE), bank(0, {look: {nick: ''}})));
  await env.clearFirestore();
  await assertSucceeds(claim(db, ALICE, 'Hex9'));
  await assertSucceeds(getDoc(doc(db, 'bumper', ALICE)));
});

test('bumperNames and bumperTryNames: claim with the save, owner get only, valid names stay', async () => {
  await assertSucceeds(claim(as(ALICE), ALICE, 'Turbo'));
  await assertSucceeds(getDoc(doc(as(ALICE), 'bumperNames', 'turbo')));
  await assertFails(getDoc(doc(as(BOB), 'bumperNames', 'turbo')));
  await assertFails(getDocs(collection(as(BOB), 'bumperNames')));
  await assertFails(setDoc(doc(as(BOB), 'bumperNames', 'turbo'), {uid: BOB, name: 'Turbo'}));
  await assertFails(deleteDoc(doc(as(ALICE), 'bumperNames', 'turbo')));
  await assertFails(setDoc(doc(as(ALICE), 'bumper', ALICE), bank(1000, {look: {nick: 'Other'}})));

  await assertSucceeds(claim(as(ALICE), ALICE, 'TryMe', {root: 'bumperTry'}));
  await assertSucceeds(getDoc(doc(as(ALICE), 'bumperTryNames', 'tryme')));
  await assertFails(getDoc(doc(as(BOB), 'bumperTryNames', 'tryme')));
  await assertFails(deleteDoc(doc(as(ALICE), 'bumperTryNames', 'tryme')));
});

test('an old invalid nickname can be dropped, a name without a matching save can not', async () => {
  await seed(async db => {
    await setDoc(doc(db, 'bumper', ALICE), {style: 10, own: {}, look: {nick: 'Go'}, ids: [], t: Timestamp.fromMillis(Date.now() - 20000)});
    await setDoc(doc(db, 'bumperNames', 'go'), {uid: ALICE, name: 'Go'});
  });
  await assertSucceeds(deleteDoc(doc(as(ALICE), 'bumperNames', 'go')));
  await assertFails(setDoc(doc(as(ALICE), 'bumperNames', 'solo'), {uid: ALICE, name: 'Solo'}));
});

test('style bank: own read, create cap, spend prices, refund, timed rise', async () => {
  const db = as(ALICE);
  await assertFails(getDoc(doc(anon(), 'bumper', ALICE)));
  await assertSucceeds(setDoc(doc(db, 'bumper', ALICE), bank(10000)));
  await assertFails(getDoc(doc(as(BOB), 'bumper', ALICE)));
  await assertFails(setDoc(doc(db, 'bumper', ALICE), {...bank(10000), extra: 1}));
  await assertFails(setDoc(doc(as(BOB), 'bumper', ALICE), bank(1)));
  await assertFails(setDoc(doc(db, 'bumper', ZED), bank(100000001)));

  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 10000, own: {}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 20000)});
  });
  await assertSucceeds(setDoc(doc(db, 'bumper', ALICE), bank(5000, {own: {color: ['lime']}})));
  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 5000, own: {color: ['lime']}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 20000)});
  });
  await assertFails(setDoc(doc(db, 'bumper', ALICE), bank(4000, {own: {color: ['lime']}})));
  await assertFails(setDoc(doc(db, 'bumper', ALICE), bank(5000, {own: {color: ['lime', 'pink']}})));

  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 1000, own: {skin: ['carbon']}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 20000)});
  });
  await assertSucceeds(setDoc(doc(db, 'bumper', ALICE), bank(26000, {own: {skin: []}})));

  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 100, own: {}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 2000)});
  });
  await assertFails(setDoc(doc(db, 'bumper', ALICE), bank(200)));
  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 100, own: {}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 9000)});
  });
  await assertSucceeds(setDoc(doc(db, 'bumper', ALICE), bank(200)));
  await seed(async s => {
    await setDoc(doc(s, 'bumper', ALICE), {style: 100, own: {}, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 9000)});
  });
  await assertFails(setDoc(doc(db, 'bumper', ALICE), bank(50101)));
});

test('friend reads: members only, presence for you and accepted friends', async () => {
  await friendsReady();
  const id = pair(ALICE, BOB);
  await assertSucceeds(getDoc(doc(as(ALICE), 'bumperFriends', id)));
  await assertSucceeds(getDoc(doc(as(BOB), 'bumperFriends', id)));
  await assertFails(getDoc(doc(as(ZED), 'bumperFriends', id)));
  await assertFails(getDoc(doc(anon(), 'bumperFriends', id)));

  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperHere', ALICE), {at: 'home', code: '', t: serverTimestamp()}));
  await assertSucceeds(getDoc(doc(as(ALICE), 'bumperHere', ALICE)));
  await assertSucceeds(getDoc(doc(as(BOB), 'bumperHere', ALICE)));
  await assertFails(getDoc(doc(as(ZED), 'bumperHere', ALICE)));
  await assertFails(setDoc(doc(as(BOB), 'bumperHere', ALICE), {at: 'home', code: '', t: serverTimestamp()}));
  await assertFails(setDoc(doc(as(ALICE), 'bumperHere', ALICE), {at: 'pub', code: 'AB2C', t: serverTimestamp()}));
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperHere', ALICE), {at: 'pub', code: 'AB2C12', t: serverTimestamp()}));
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperHere', ALICE), {at: 'priv', code: '', t: serverTimestamp()}));
  await assertFails(setDoc(doc(as(ALICE), 'bumperHere', ALICE), {at: 'priv', code: 'AB2C12', t: serverTimestamp()}));

  await assertSucceeds(claim(as(ZED), ZED, 'ZedZed'));
  await assertSucceeds(setDoc(doc(as(ZED), 'bumperFriends', pair(ALICE, ZED)), {
    who: [ALICE, ZED].sort(), names: {[ALICE]: 'Alice', [ZED]: 'ZedZed'}, from: ZED, ok: false, t: serverTimestamp()
  }));
  await assertFails(getDoc(doc(as(ZED), 'bumperHere', ALICE)));
});

test('invites: sender nickname, 6-char code, friends only', async () => {
  await friendsReady();
  const id = BOB + '_' + ALICE;
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperInvites', id), {
    from: ALICE, to: BOB, name: 'Alice', code: 'AB2C12', t: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(as(BOB), 'bumperInvites', id)));
  await assertSucceeds(getDoc(doc(as(ALICE), 'bumperInvites', id)));
  await assertFails(getDoc(doc(as(ZED), 'bumperInvites', id)));
  await assertFails(setDoc(doc(as(ALICE), 'bumperInvites', id), {
    from: ALICE, to: BOB, name: 'Nope', code: 'AB2C12', t: serverTimestamp()
  }));
  await assertFails(setDoc(doc(as(ALICE), 'bumperInvites', id), {
    from: ALICE, to: BOB, name: 'Go', code: 'AB2C12', t: serverTimestamp()
  }));
  await assertFails(setDoc(doc(as(ALICE), 'bumperInvites', id), {
    from: ALICE, to: BOB, name: 'Alice', code: 'AB2C', t: serverTimestamp()
  }));
  await assertFails(setDoc(doc(as(ZED), 'bumperInvites', ZED + '_' + ALICE), {
    from: ZED, to: ALICE, name: 'ZedZed', code: 'AB2C12', t: serverTimestamp()
  }));

  await assertSucceeds(claim(as(ALICE), ALICE, 'TryAl', {root: 'bumperTry'}));
  await assertSucceeds(claim(as(BOB), BOB, 'TryBob', {root: 'bumperTry'}));
  const tid = pair(ALICE, BOB);
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperTryFriends', tid), {
    who: [ALICE, BOB].sort(), names: {[ALICE]: 'TryAl', [BOB]: 'TryBob'}, from: ALICE, ok: false, t: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(doc(as(BOB), 'bumperTryFriends', tid), {ok: true}));
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperTryInvites', BOB + '_' + ALICE), {
    from: ALICE, to: BOB, name: 'TryAl', code: 'ZZ99YY', t: serverTimestamp()
  }));
  await assertFails(setDoc(doc(as(ALICE), 'bumperTryInvites', BOB + '_' + ALICE), {
    from: ALICE, to: BOB, name: 'Alice', code: 'ZZ99YY', t: serverTimestamp()
  }));
});

test('friend ask needs real nicknames from the names list', async () => {
  await assertSucceeds(claim(as(ALICE), ALICE, 'Alice'));
  await assertSucceeds(claim(as(BOB), BOB, 'Bobby'));
  await assertFails(setDoc(doc(as(ALICE), 'bumperFriends', pair(ALICE, BOB)), {
    who: [ALICE, BOB].sort(), names: {[ALICE]: 'Alice', [BOB]: 'Nope1'}, from: ALICE, ok: false, t: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(as(ALICE), 'bumperFriends', pair(ALICE, BOB)), {
    who: [ALICE, BOB].sort(), names: {[ALICE]: 'Alice', [BOB]: 'Bobby'}, from: ALICE, ok: false, t: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(as(ALICE), 'bumperFriends', pair(ALICE, BOB)), {ok: true}));
  await assertSucceeds(updateDoc(doc(as(BOB), 'bumperFriends', pair(ALICE, BOB)), {ok: true}));
});
