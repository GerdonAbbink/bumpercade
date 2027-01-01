// Who may call the room server from a browser. Missing Origin is not a browser, so it is out.
export const PAGES = ['https://bumpercade.nl', 'https://gerdonabbink.github.io']; // the second is the old address, it sends players on

export function originOk(request) {
  const o = request.headers.get('Origin');
  if (!o) return false;
  try {
    const u = new URL(o);
    return PAGES.includes(u.origin) || u.host === new URL(request.url).host || u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  } catch (e) { return false; }
}

export function corsHeaders(request) {
  const o = request.headers.get('Origin') || '', h = {
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  };
  if (o && originOk(request)) h['Access-Control-Allow-Origin'] = o;
  return h;
}

export const tryBank = request => {
  try {
    const h = new URL(request.headers.get('Origin') || '').hostname;
    return h === 'localhost' || h === '127.0.0.1' || h.endsWith('.workers.dev') && h !== 'bumpercade.gerdon262.workers.dev';
  } catch (e) { return false; }
};
