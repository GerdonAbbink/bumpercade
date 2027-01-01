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

async function claim(db, uid, nick, {root = 'bumper', style = 0} = {}) {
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
  await assertFails(setDoc(doc(as(ALICE), 'bumper', ALICE), bank(0, {look: {nick: 'Other'}})));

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

test('style bank: own read, starts at 0, only spends, only Garage things', async () => {
  const db = as(ALICE), me = doc(db, 'bumper', ALICE);
  await assertFails(getDoc(doc(anon(), 'bumper', ALICE)));
  await assertFails(setDoc(me, bank(1)));
  await assertFails(setDoc(me, bank(0, {own: {color: ['lime']}})));
  await assertFails(setDoc(me, bank(0, {own: {skin: ['lava']}})));
  await assertFails(setDoc(doc(as(BOB), 'bumper', ALICE), bank(0)));
  await assertSucceeds(setDoc(me, bank(0)));
  await assertFails(getDoc(doc(as(BOB), 'bumper', ALICE)));
  await assertFails(setDoc(me, {...bank(0), extra: 1}));
  const put = (style, own) => seed(s => setDoc(doc(s, 'bumper', ALICE), {style, own, look: {}, ids: [], t: Timestamp.fromMillis(Date.now() - 20000)}));

  await put(10000, {});
  await assertFails(setDoc(me, bank(10001)));
  await assertFails(setDoc(me, bank(9999)));
  await assertFails(setDoc(me, bank(10000, {own: {color: ['lime']}})));
  await assertFails(setDoc(me, bank(10000, {own: {skin: ['carbon']}}))); // or it could be sold again and again
  await assertFails(setDoc(me, bank(10000, {own: {hat: ['new']}})));
  await assertFails(setDoc(me, bank(10000, {own: {skin: ['future']}})));
  await assertSucceeds(setDoc(me, bank(6500, {own: {color: ['lime']}, look: {color: 'lime'}})));
  await assertSucceeds(setDoc(me, bank(3000, {own: {color: ['lime', 'pink']}})));
  await assertFails(setDoc(me, bank(6500, {own: {color: ['lime']}}))); // no money back
  await put(10000, {}); await assertFails(setDoc(me, bank(6501, {own: {color: ['lime']}}))); await assertFails(setDoc(me, bank(2999, {own: {color: ['lime']}})));
  await assertSucceeds(setDoc(me, bank(5000, {own: {color: ['lime']}}))); // a page from before the price cut pays 5,000

  await put(50000, {}); // the antenna costs 2,000; a page from before that pays the old price
  await assertFails(setDoc(me, bank(48001, {own: {top: ['wheel']}})));
  await assertSucceeds(setDoc(me, bank(48000, {own: {top: ['wheel']}})));
  await put(50000, {}); await assertSucceeds(setDoc(me, bank(10000, {own: {top: ['wheel']}})));
  await put(50000, {}); await assertSucceeds(setDoc(me, bank(43000, {own: {top: ['dice']}})));
  await put(50000, {}); await assertFails(setDoc(me, bank(30000, {own: {top: ['dice']}})));

  await put(6000, {skin: ['carbon', 'chrome']});
  await assertSucceeds(setDoc(me, bank(27500, {own: {skin: ['chrome'], color: ['red']}}))); // paid back and spent in one save
  await assertFails(setDoc(me, bank(51000, {own: {skin: ['chrome'], color: ['red']}})));

  const all = {skin: ['chrome', 'duck', 'gold', 'teacup', 'pixel', 'galaxy', 'rainbow'], color: ['lime'], driver: ['robot'], shade: ['snow'], trail: ['wall'], spawn: ['portal'], kill: ['confetti'], death: ['parts'], horn: ['bit'], top: ['dice']};
  await put(3000000, {});
  await assertSucceeds(setDoc(me, bank(3000000 - 1275000 - 3500 - 20000 - 3500 - 40000 - 85000 - 17500 - 17500 - 10000 - 2000, {own: all})));
});

test('the test bank is apart, and there the game may still add style', async () => {
  const me = doc(as(ALICE), 'bumperTry', ALICE);
  await assertSucceeds(setDoc(me, bank(3000000)));
  await assertSucceeds(setDoc(me, bank(3000100)));
  await assertFails(setDoc(me, bank(2000000)));
  await assertFails(setDoc(doc(as(BOB), 'bumperTry', ALICE), bank(1)));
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
