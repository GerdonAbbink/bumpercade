// Daily challenge: same pick for everybody on a UTC day, and the style it pays. No Cloudflare in here, so the tests can use it.
export const MOST = 2000; // one daily never pays more than this
export const POOL = [
  {id: 'even', say: 'Wreck a cart that wrecked you', need: 1, pay: 600, kind: 'trick', trick: 'back'},
  {id: 'king', say: 'Get 2 Kingslayer wrecks', need: 2, pay: 1000, kind: 'trick', trick: 'king'},
  {id: 'air', say: 'Get 3 Air mail wrecks', need: 3, pay: 800, kind: 'trick', trick: 'air'},
  {id: 'play', say: 'Finish 2 matches', need: 2, pay: 600, kind: 'play'},
  {id: 'win', say: 'Win a match', need: 1, pay: 800, kind: 'win'},
  {id: 'flank', say: 'Hit 5 carts from the side', need: 5, pay: 600, kind: 'ev', ev: 'spin', who: 'by', flank: 'side'},
  {id: 'rush', say: 'Get 2 Double wrecks', need: 2, pay: 800, kind: 'trick', trick: 'rush'},
  {id: 'wreck', say: 'Wreck 8 carts', need: 8, pay: 800, kind: 'wreck'},
  {id: 'race', say: 'Win a Race', need: 1, pay: 1000, kind: 'win', mode: 'race'},
  {id: 'crown', say: 'Hold the crown 20 s', need: 20, pay: 1000, kind: 'crown'},
  {id: 'last', say: 'Win Last standing', need: 1, pay: 1000, kind: 'win', mode: 'last'},
  {id: 'gold', say: 'Win Gold Rush', need: 1, pay: 1000, kind: 'win', mode: 'gold'},
  {id: 'infect', say: 'Win Infected', need: 1, pay: 1000, kind: 'win', mode: 'infect'},
  {id: 'flag', say: 'Score 2 flags', need: 2, pay: 1000, kind: 'flag'},
  {id: 'power', say: 'Take 4 power-ups', need: 4, pay: 600, kind: 'take'},
  {id: 'ball', say: 'Take a gold power-up', need: 1, pay: 800, kind: 'take', big: true},
  {id: 'ice', say: 'Win on Ice Rink', need: 1, pay: 1000, kind: 'win', map: 'ice'},
  {id: 'few', say: 'Wreck 3 carts', need: 3, pay: 500, kind: 'wreck'},
  {id: 'spin', say: 'Make 10 carts spin', need: 10, pay: 600, kind: 'ev', ev: 'spin', who: 'by'},
  {id: 'behind', say: 'Hit 3 carts from behind', need: 3, pay: 600, kind: 'ev', ev: 'spin', who: 'by', flank: 'back'},
  {id: 'fly', say: 'Get air time 3 times', need: 3, pay: 600, kind: 'ev', ev: 'float', who: 'id'},
  {id: 'coins', say: 'Grab 20 coins in Gold Rush', need: 20, pay: 600, kind: 'ev', ev: 'coin', who: 'id', sum: true},
  {id: 'grab', say: 'Take the crown 3 times', need: 3, pay: 600, kind: 'ev', ev: 'crown', who: 'id'},
  {id: 'pass', say: 'Pass the bomb 3 times', need: 3, pay: 600, kind: 'ev', ev: 'pass', who: 'by'},
  {id: 'steal', say: 'Pick up 3 flags in CTF', need: 3, pay: 600, kind: 'ev', ev: 'flagUp', who: 'id'},
  {id: 'goal', say: 'Score a goal in Bumper Ball', need: 1, pay: 800, kind: 'ev', ev: 'goal', who: 'id'},
  {id: 'line', say: 'Finish a Race', need: 1, pay: 600, kind: 'ev', ev: 'finish', who: 'id'},
  {id: 'paint', say: 'Finish a Paint match', need: 1, pay: 600, kind: 'play', mode: 'paint'},
  {id: 'team', say: 'Win Teams', need: 1, pay: 800, kind: 'win', mode: 'team'},
  {id: 'match', say: 'Win Bumper Ball', need: 1, pay: 1000, kind: 'win', mode: 'ball'}
];

export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const cleanDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
export function hashDay(day) {
  let h = 2166136261; for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function pick(day = utcDay()) {
  day = cleanDay(day) || utcDay();
  return POOL[hashDay(day) % POOL.length];
}
export function reward(now = Date.now()) {
  const n = Math.floor(+pick(utcDay(now)).pay) || 0;
  return n > 0 && n <= MOST ? n : 0;
}

// Mode of the day: same hash as the daily challenge, over the mode ids. Race can be it.
export const DAY_MODES = ['last', 'ffa', 'team', 'crown', 'bomb', 'infect', 'gold', 'flag', 'ball', 'paint', 'race'];
export function modeOf(day = utcDay()) {
  day = cleanDay(day) || utcDay();
  return DAY_MODES[hashDay(day) % DAY_MODES.length];
}
// Worker adds 25% only when the client mode matches today's pick. Cap is applied by the caller.
export function boostPay(n, mode, day = utcDay()) {
  n = Math.floor(+n) || 0; if (!(n > 0)) return 0;
  return mode === modeOf(day) ? Math.floor(n * 1.25) : n;
}
