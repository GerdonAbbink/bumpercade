// Match pay: cap, ids, and Firebase writes. No Cloudflare imports, so the tests can use the sums.
export const MOST = 50000; // one match never pays more than this, same as CartStyle.MOST
export const PROJECT = 'beamcade-valtrix';
export const GAP = 8000; // ms between two awards for the same player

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

export function payBody(b) {
  if (!b || typeof b !== 'object') return null;
  const n = cleanPay(b.n), match = cleanMatch(b.match), code = typeof b.code === 'string' ? b.code : '';
  if (!n || !match) return null;
  return {n, match, code, bots: b.bots === true, mode: cleanMode(b.mode), bet: cleanBet(b.bet)};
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

export async function addStyle(token, project, col, uid, n) {
  n = cleanPay(n); if (!n) return 0;
  const cur = await readSave(token, project, col, uid);
  const had = cur && cur.fields ? Math.max(0, readInt(cur.fields.style)) : 0;
  const next = Math.min(1e8, had + n);
  const body = {fields: {...cur && cur.fields || {}, style: intVal(next)}};
  if (!body.fields.own) body.fields.own = {mapValue: {fields: {}}};
  if (!body.fields.look) body.fields.look = {mapValue: {fields: {}}};
  if (!body.fields.ids) body.fields.ids = {arrayValue: {values: []}};
  const r = await fetch(fsUrl(project, col + '/' + uid) + (cur ? '?updateMask.fieldPaths=style' : ''), {method: 'PATCH', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  if (!r.ok) throw new Error('firestore');
  return next;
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
