// The list of public rooms. Nothing from Cloudflare in here, so the tests can use it.
import {cleanCode, cleanMap, cleanMode, MAX_PEERS} from './room.js';
export const STALE = 45000; // a room that is silent this long is gone; its host calls every 20 seconds

export class Lobby {
  constructor(rows = []) { this.rooms = new Map(rows.map(r => [r.code, r])); }
  set({code, map, mode, players}, now = Date.now()) {
    code = cleanCode(code); if (!code) return;
    this.rooms.set(code, {code, map: cleanMap(map, mode), mode: cleanMode(mode), players: Math.max(1, Math.min(MAX_PEERS, players | 0)), max: MAX_PEERS, at: now});
  }
  drop(code) { this.rooms.delete(cleanCode(code)); }
  list(now = Date.now()) {
    for (const [code, r] of this.rooms) if (now - r.at > STALE) this.rooms.delete(code);
    return [...this.rooms.values()].sort((a, b) => b.players - a.players || b.at - a.at).slice(0, 50);
  }
}
