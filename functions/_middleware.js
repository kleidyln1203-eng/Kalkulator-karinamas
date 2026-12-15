// Proteksi login: semua halaman wajib login lewat form.
// Password dari Cloudflare Pages -> Settings -> Variables and secrets: KALK_PASS (tipe Secret).
// Cukup password (tanpa username). Ganti password = semua sesi lama otomatis keluar.
const COOKIE = 'kalk_sess';
const MAX_AGE = 60 * 60 * 12; // 12 jam

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function sign(env, payload) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('kalk|' + env.KALK_PASS),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function validSession(env, cookieHeader) {
  const m = (cookieHeader || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  if (!exp || !sig || !(Number(exp) > Date.now() / 1000)) return false;
  return safeEqual(sig, await sign(env, 'ok|' + exp));
}
const H = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
function loginPage(msg) {
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Login — Kalkulator Analisa Kredit</title><style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#EEF0E8;font:15px/1.4 system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#1F2A22}
form{background:#fff;padding:28px 26px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08);width:min(340px,90vw)}
h1{font-size:17px;margin:0 0 4px}p{margin:0 0 18px;color:#666;font-size:13px}
label{display:block;font-size:12.5px;font-weight:600;margin:12px 0 5px}
input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #CCD2C4;border-radius:8px;font-size:15px}
button{margin-top:18px;width:100%;padding:12px;border:0;border-radius:8px;background:#1F2A22;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
.err{background:#FBE3E0;color:#9B1C14;padding:8px 10px;border-radius:7px;font-size:13px;margin-bottom:6px}
</style></head><body><form method="POST" action="/__login">
<h1>Kalkulator Analisa Kredit</h1><p>BPR Karinamas Permai — khusus internal</p>
${msg ? `<div class="err">${msg}</div>` : ''}
<label for="p">Password</label><input id="p" name="p" type="password" autocomplete="current-password" required autofocus>
<button type="submit">Masuk</button></form></body></html>`;
}

export async function onRequest({ request, env, next }) {
  if (!env.KALK_PASS) {
    return new Response('Kalkulator belum dibuka (password belum diatur).', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const url = new URL(request.url);

  if (url.pathname === '/__logout') {
    return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' } });
  }
  if (url.pathname === '/__login' && request.method === 'POST') {
    const f = await request.formData();
    const p = String(f.get('p') || '');
    if (safeEqual(p, env.KALK_PASS)) {
      const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
      const tok = exp + '.' + await sign(env, 'ok|' + exp);
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=${encodeURIComponent(tok)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' } });
    }
    await new Promise(r => setTimeout(r, 800));
    return new Response(loginPage('Password salah.'), { status: 401, headers: H });
  }
  if (await validSession(env, request.headers.get('Cookie'))) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set('cache-control', 'no-store');
    out.headers.set('x-robots-tag', 'noindex, nofollow');
    return out;
  }
  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'login' }), { status: 401, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  return new Response(loginPage(''), { status: 401, headers: H });
}
