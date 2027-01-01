// Badges of an account: bumperBadges/<uid>, and bumperTryBadges/<uid> for test addresses. Only the Worker writes there: no rule names
// these places, so the game itself can not reach them. The Worker does not see the match, so it can not know if a badge was really earned.
// A badge pays nothing, so a fake one only fools its owner.
export const IDS = ['wreck', 'win', 'fire', 'air', 'goal', 'all', 'team', 'daily', 'side', 'paint']; // the same as in cart-badges.js
export const cleanBadges = l => IDS.filter(id => Array.isArray(l) && l.includes(id));

// Adds badges, each one once, also when two devices do it at the same moment. Nothing ever takes one away. Gives all the account has
export async function addBadges(token, project, col, uid, add) {
  const base = `https://firestore.googleapis.com/v1/`, name = `projects/${project}/databases/(default)/documents/${col}/${uid}`, headers = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'};
  if (add.length) {
    const write = {update: {name, fields: {}}, updateMask: {fieldPaths: []}, updateTransforms: [{fieldPath: 'got', appendMissingElements: {values: add.map(id => ({stringValue: id}))}}]};
    const r = await fetch(`${base}projects/${project}/databases/(default)/documents:commit`, {method: 'POST', headers, body: JSON.stringify({writes: [write]})}); if (!r.ok) throw new Error('firestore');
  }
  const r = await fetch(base + name, {headers}); if (r.status === 404) return []; if (!r.ok) throw new Error('firestore');
  const d = await r.json(), got = d.fields && d.fields.got && d.fields.got.arrayValue; return cleanBadges((got && got.values || []).map(v => v.stringValue));
}
