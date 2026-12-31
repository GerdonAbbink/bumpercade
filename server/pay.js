// Match pay: cap, ids, and Firebase writes. No Cloudflare imports, so the tests can use the sums.
export const MOST = 50000; // one match never pays more than this, same as CartStyle.MOST
export const PROJECT = 'beamcade-valtrix';

export const cleanUid = s => /^[A-Za-z0-9]{10,128}$/.test(s) ? s : '';
export const cleanMatch = s => /^[A-Za-z0-9_-]{4,40}$/.test(s) ? s : '';
export const cleanPay = n => { n = Math.floor(+n); return n > 0 && n <= MOST ? n : 0; };

export function parseSa(raw) {
  if (!raw) return null;
  try {
    const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return s && s.client_email && s.private_key && (s.project_id || PROJECT) ? s : null;
  } catch (e) { return null; }
}

export const cleanMode = s => typeof s === 'string' && /^[a-z]{2,12}$/.test(s) ? s : '';
export const cleanBet = n => { n = Math.floor(+n); return n > 0 && n <= MOST ? n : 0; };

// once: this pay has an id of its own, so it counts one time, also when it is sent again. n is then all of it. Pages from before that send
// raw style, and the Worker adds the mode of the day and the bet.
// guest: style from before you signed in. It may be more than one match
export function payBody(b) {
  if (!b || typeof b !== 'object') return null;
  const once = b.once === true, guest = once && b.guest === true, match = cleanMatch(b.match), n = guest ? Math.min(1e8, Math.max(0, Math.floor(+b.n) || 0)) : cleanPay(b.n);
  if (!n || !match) return null;
  return {n, match, once, guest, mode: cleanMode(b.mode), bet: once ? 0 : cleanBet(b.bet)};
}

const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
const b64urlJson = o => b64url(new TextEncoder().encode(JSON.stringify(o)));
const pemBytes = pem => Uint8Array.from(atob(String(pem).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));

async function pkcs8(pem) {
  return crypto.subtle.importKey('pkcs8', pemBytes(pem), {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']);
}

export async function googleToken(sa, now = Date.now()) {
  const iat = Math.floor(now / 1000), head = b64urlJson({alg: 'RS256', typ: 'JWT'});
  const claim = b64urlJson({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600});
  const key = await pkcs8(sa.private_key), sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const jwt = head + '.' + claim + '.' + b64url(sig);
  const r = await fetch('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt});
  const d = r.ok && await r.json();
  return d && d.access_token || '';
}

let jwkAt = 0, jwk = [];
async function keys() {
  if (jwk.length && Date.now() - jwkAt < 3600e3) return jwk;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const d = r.ok && await r.json(); jwk = d && Array.isArray(d.keys) ? d.keys : []; jwkAt = Date.now(); return jwk;
}

function jwtParts(token) {
  const p = String(token || '').split('.'); if (p.length !== 3) return null;
  const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  try { return {head: dec(p[0]), body: dec(p[1]), data: p[0] + '.' + p[1], sig: p[2]}; } catch (e) { return null; }
}

export async function verifyIdToken(token, project = PROJECT, now = Date.now()) {
  const p = jwtParts(token); if (!p || p.head.alg !== 'RS256' || !p.head.kid) return '';
  const k = (await keys()).find(x => x.kid === p.head.kid); if (!k) return '';
  const key = await crypto.subtle.importKey('jwk', k, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
  const sig = Uint8Array.from(atob(p.sig.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(p.data))) return '';
  const b = p.body, t = Math.floor(now / 1000);
  if (b.aud !== project || b.iss !== 'https://securetoken.google.com/' + project || !(b.exp > t) || !(b.iat <= t + 60)) return '';
  return cleanUid(b.sub || b.user_id);
}

const fsUrl = (project, path) => `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`;

function intVal(n) { return {integerValue: String(n | 0)}; }
function readInt(f) { return f && (f.integerValue != null ? +f.integerValue : f.doubleValue != null ? Math.floor(f.doubleValue) : 0); }

export async function readSave(token, project, col, uid) {
  const r = await fetch(fsUrl(project, col + '/' + uid), {headers: {Authorization: 'Bearer ' + token}});
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('firestore');
  return r.json();
}

// Adds style to an account. It only saves when nobody else saved in between, else it looks again: so a buy at the same moment is never undone
export async function addStyle(token, project, col, uid, n) {
  n = Math.floor(+n) || 0; if (!(n > 0)) return 0;
  for (let i = 0; i < 5; i++) {
    const cur = await readSave(token, project, col, uid), had = cur && cur.fields ? Math.max(0, readInt(cur.fields.style)) : 0, next = Math.min(1e8, had + n);
    const fields = cur ? {style: intVal(next)} : {style: intVal(next), own: {mapValue: {fields: {}}}, look: {mapValue: {fields: {}}}, ids: {arrayValue: {values: []}}};
    const when = cur ? 'updateMask.fieldPaths=style&currentDocument.updateTime=' + encodeURIComponent(cur.updateTime) : 'currentDocument.exists=false';
    const r = await fetch(fsUrl(project, col + '/' + uid) + '?' + when, {method: 'PATCH', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}, body: JSON.stringify({fields})});
    if (r.ok) return next;
    if (r.status !== 400 && r.status !== 409) break;
  }
  throw new Error('firestore');
}

export async function readName(token, project, col, key) {
  const r = await fetch(fsUrl(project, col + '/' + key), {headers: {Authorization: 'Bearer ' + token}});
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('firestore');
  const d = await r.json(), f = d.fields || {};
  const uid = f.uid && f.uid.stringValue, name = f.name && f.name.stringValue;
  return uid && name ? {uid, name} : null;
}

export const nameKey = s => { const n = String(s || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 10); return /^[A-Za-z0-9]{4,10}$/.test(n) ? n.toLowerCase() : ''; };
