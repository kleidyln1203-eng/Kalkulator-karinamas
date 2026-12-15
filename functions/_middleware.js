// Proteksi sederhana: semua halaman wajib login (HTTP Basic Auth).
// User & password diambil dari Environment variables di Cloudflare Pages:
//   KALK_USER dan KALK_PASS  (Settings -> Variables and Secrets, tipe Secret)
// Kalau belum diisi, situs ditutup total.
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function onRequest({ request, env, next }) {
  const user = env.KALK_USER, pass = env.KALK_PASS;
  if (!user || !pass) {
    return new Response('Kalkulator belum dibuka untuk umum (password belum diatur).', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const h = request.headers.get('Authorization') || '';
  if (h.startsWith('Basic ')) {
    let decoded = '';
    try { decoded = atob(h.slice(6)); } catch (e) {}
    const i = decoded.indexOf(':');
    if (i > 0 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), pass)) {
      const res = await next();
      const out = new Response(res.body, res);
      out.headers.set('cache-control', 'no-store');
      out.headers.set('x-robots-tag', 'noindex, nofollow');
      return out;
    }
  }
  return new Response('Perlu login.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Kalkulator Karinamas", charset="UTF-8"', 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
