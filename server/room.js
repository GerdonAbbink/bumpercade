// Small room rules without anything from Cloudflare, so the tests can use them.
export const MAX_PEERS = 8; // an online match has 8 carts
export const MAX_TV = 9; // TV rooms: the TV plus 8 phones
const MORE = {paint: [10, 13]}; // a mode with more carts: its room, and its TV room: 12 phones, 2 of them wait for the next match
export const cap = (mode, tv) => (Object.hasOwn(MORE, cleanMode(mode)) ? MORE[mode] : [MAX_PEERS, MAX_TV])[tv ? 1 : 0];
export const CODE = 6;
export const cleanCode = s => { const c = String(s || '').toUpperCase(); return /^[A-Z0-9]{6}$/.test(c) ? c : ''; };
export const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10) || 'Player';
export const nickOk = s => /^[A-Za-z0-9]{4,10}$/.test(String(s || ''));
export const cleanNick = s => { const n = String(s || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 10); return nickOk(n) ? n : 'Player'; };
export const cleanId = s => /^[a-z0-9]{8,16}$/.test(s) ? s : ''; // made up by the game on each device, only to know who was removed
export const cleanUid = s => /^[A-Za-z0-9]{10,128}$/.test(s) ? s : '';
export const cleanMode = s => typeof s === 'string' && /^[a-z]{1,10}$/.test(s) ? s : 'last';
// lobby names are cut to 10 letters, so Canyon Jump arrives as Canyon Jum
const RACE_MAPS = new Set(['toys', 'canyon', 'frost', 'Toy Town', 'Canyon Jump', 'Canyon Jum', 'Frost Pass']);
export const raceMap = s => RACE_MAPS.has(String(s || '')) || RACE_MAPS.has(cleanName(s));
// a name is cut to 10 letters, so Canal Works arrives as Canal Work
const OWN_MAPS = {ball: ['Stadium', 'stadium'], paint: ['Paint Yard', 'yard', 'Sky Fair', 'sky', 'Canal Work', 'canal']}, owned = Object.values(OWN_MAPS).flat(); // the modes that have maps of their own
export const cleanMap = (map, mode) => { const name = cleanName(map); const own = Object.hasOwn(OWN_MAPS, cleanMode(mode)) && OWN_MAPS[mode]; if (own) return own.includes(name) ? name : own[0]; if (owned.includes(name)) return cleanMode(mode) === 'race' ? 'Toy Town' : 'Fairground'; return cleanMode(mode) === 'race' ? (raceMap(name) ? name : 'Toy Town') : (raceMap(name) ? 'Fairground' : name); };
// used: the ids in the room. After a change from a bigger mode there can be more than max
export function freeId(used, max = MAX_PEERS) { if (used.length >= max) return -1; for (let i = 1; i < max; i++) if (!used.includes(i)) return i; return -1; }
