// Small room rules without anything from Cloudflare, so the tests can use them.
export const MAX_PEERS = 5; // the game has 5 carts
export const cleanCode = s => { const c = String(s || '').toUpperCase(); return /^[A-Z0-9]{4}$/.test(c) ? c : ''; };
export const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10) || 'Player';
export function freeId(used) { for (let i = 1; i < MAX_PEERS; i++) if (!used.includes(i)) return i; return -1; }
