// PR slow tests use SIM=small (default). Nightly uses SIM=full for the old 40-match balance.
const raw = String(process.env.SIM || 'small').toLowerCase();
export const SIM = raw === 'full' ? 'full' : 'small';
export const full = SIM === 'full';
export const n = (fullN, smallN) => full ? fullN : smallN;
