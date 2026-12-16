// Proteksi login: semua halaman wajib login.
// - Login per user (username + password) — user dikelola Admin di /admin.
// - Kunci darurat: username "admin" + password KALK_PASS (Cloudflare Pages -> Settings -> Variables and secrets).
//   Ganti KALK_PASS = semua sesi otomatis keluar.
import { hak, bolehMenu, menuUntuk, losIdDari, bisaLihatLos, MENU } from '../lib/akses.js';
import { COOKIE, MAX_AGE, ADMIN_DARURAT, safeEqual, makeToken, readToken, hashPw, getUser, putUser, publicUser, log, json } from '../lib/auth.js';

const H = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function loginPage(msg, u) {
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Login — BPR Karinamas Permai</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0F1115;font:15px/1.4 'IBM Plex Sans',system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#111827;padding:16px}
body::before{content:"";position:fixed;right:-160px;top:-200px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(212,167,44,.25),rgba(212,167,44,0) 65%)}
form{position:relative;background:#fff;padding:30px 28px;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.35);width:min(360px,100%);border-top:3px solid #D4A72C}
.eb{font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#A87B12;margin:0 0 8px}
h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#6B7280;font-size:13px}
label{display:block;font-size:12.5px;font-weight:600;margin:12px 0 5px;color:#374151}
input{width:100%;padding:11px 12px;border:1px solid #D1D5DB;border-radius:9px;font-size:15px}input:focus{outline:2px solid #D4A72C;border-color:#D4A72C}
button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:9px;background:#0F1115;color:#fff;font-weight:700;font-size:15px;cursor:pointer}button:hover{background:#1F2937}
.err{background:#FEE2E2;color:#991B1B;padding:9px 11px;border-radius:8px;font-size:13px;margin-bottom:4px}
.ft{margin:16px 0 0;font-size:11.5px;color:#9CA3AF;text-align:center}
</style></head><body><form method="POST" action="/__login">
<p class="eb">PT BPR Karinamas Permai</p><h1>Sistem Analisa Kredit</h1><p>Khusus internal. Masuk pakai akun masing-masing.</p>
${msg ? `<div class="err">${esc(msg)}</div>` : ''}
<label for="u">Username</label><input id="u" name="u" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(u || '')}" required ${u ? '' : 'autofocus'}>
<label for="p">Password</label><input id="p" name="p" type="password" autocomplete="current-password" required ${u ? 'autofocus' : ''}>
<button type="submit">Masuk</button><p class="ft">Lupa password? Minta Admin untuk reset.</p></form></body></html>`;
}
const setCookie = (tok, age) => `${COOKIE}=${tok ? encodeURIComponent(tok) : ''}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function doLogin(request, env) {
  const f = await request.formData();
  const u = String(f.get('u') || '').trim().toLowerCase(), p = String(f.get('p') || '');
  const fail = async (msg) => { await sleep(700); return new Response(loginPage(msg || 'Username atau password salah.', u), { status: 401, headers: H }); };
  if (!u || !p) return fail('Isi username dan password.');
  if (u === ADMIN_DARURAT) {
    if (!safeEqual(p, env.KALK_PASS)) return fail();
    const sess = { u: ADMIN_DARURAT, nama: 'Admin (kunci darurat)', role: 'admin', jab: 'Lainnya', v: 0 };
    await log(env, sess, 'login', 'kunci darurat');
    return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': setCookie(await makeToken(env, sess), MAX_AGE), 'cache-control': 'no-store' } });
  }
  if (!env.PENGAJUAN) return fail('Penyimpanan belum tersambung. Pakai kunci darurat Admin.');
  const fk = 'f:' + u, gagal = Number(await env.PENGAJUAN.get(fk) || 0);
  if (gagal >= 5) return fail('Terlalu banyak percobaan salah. Coba lagi 15 menit lagi atau minta Admin reset password.');
  const x = await getUser(env, u);
  const pwOk = !!x && safeEqual((await hashPw(p, x.salt)).hash, x.hash);
  if (!pwOk || x.aktif === false) {
    if (!pwOk) await env.PENGAJUAN.put(fk, String(gagal + 1), { expirationTtl: 900 });
    if (pwOk) return fail('Akun ini sudah dinonaktifkan. Hubungi Admin.');
    return fail();
  }
  if (gagal) await env.PENGAJUAN.delete(fk);
  x.login = new Date().toISOString(); await putUser(env, x);
  const sess = { u: x.u, nama: x.nama, role: x.role, jab: x.jab, v: x.v || 0 };
  await log(env, sess, 'login', '');
  return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': setCookie(await makeToken(env, sess), MAX_AGE), 'cache-control': 'no-store' } });
}

// Batasan menu per jabatan (lib/akses.js). Pengajuan LOS milik AO lain dianggap "tidak ditemukan".
function halamanTerlarang(menu) {
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tidak tersedia</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F4EE;font:15px/1.5 system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#111827;padding:16px}
div{background:#fff;padding:28px;border-radius:14px;max-width:380px;box-shadow:0 10px 30px rgba(0,0,0,.08);border-top:3px solid #D4A72C}h1{font-size:18px;margin:0 0 8px}p{margin:0 0 16px;color:#4B5563}
a{display:inline-block;padding:10px 16px;border-radius:9px;background:#0F1115;color:#fff;text-decoration:none;font-weight:600}</style></head>
<body><div><h1>Menu tidak tersedia</h1><p>${esc(MENU[menu] || 'Menu ini')} tidak termasuk hak akses jabatan Anda. Kalau perlu, minta Admin mengubah jabatan akun Anda.</p><a href="/">← Menu utama</a></div></body></html>`;
}
async function cekAkses(env, user, method, path) {
  const h = hak(user);
  const menu = menuUntuk(method, path);
  if (menu && !bolehMenu(user, menu)) {
    if (path.startsWith('/api/')) return json({ error: 'Menu ini tidak termasuk hak akses jabatan Anda.' }, 403);
    return new Response(halamanTerlarang(menu), { status: 403, headers: H });
  }
  const id = h.losSendiri ? losIdDari(path) : '';
  if (id && env.PENGAJUAN) {
    const raw = await env.PENGAJUAN.get('los:' + id);
    if (raw && !bisaLihatLos(user, JSON.parse(raw))) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  }
  return null;
}

export async function onRequest({ request, env, next, data }) {
  if (!env.KALK_PASS) {
    return new Response('Kalkulator belum dibuka (password belum diatur).', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const url = new URL(request.url);
  if (url.pathname === '/__logout') {
    return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': setCookie('', 0), 'cache-control': 'no-store' } });
  }
  if (url.pathname === '/__login' && request.method === 'POST') return doLogin(request, env);

  let sess = await readToken(env, request.headers.get('Cookie'));
  if (sess && sess.u !== ADMIN_DARURAT) {
    // cek akun masih aktif & password belum di-reset (v naik = sesi lama gugur)
    const x = env.PENGAJUAN ? await getUser(env, sess.u) : null;
    if (!x || x.aktif === false || (x.v || 0) !== sess.v) sess = null;
    else sess = Object.assign(sess, { nama: x.nama, role: x.role, jab: x.jab });
  }
  if (sess) {
    if (url.pathname.startsWith('/api/') && request.method !== 'GET') {
      const o = request.headers.get('Origin');
      if (o && o !== url.origin) return json({ error: 'Asal permintaan tidak dikenal.' }, 403);
    }
    data.user = { u: sess.u, nama: sess.nama, role: sess.role, jab: sess.jab };
    const tolak = await cekAkses(env, data.user, request.method, url.pathname);
    if (tolak) return tolak;
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set('cache-control', 'no-store');
    out.headers.set('x-robots-tag', 'noindex, nofollow');
    return out;
  }
  const clear = { 'Set-Cookie': setCookie('', 0) };
  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'login' }), { status: 401, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, clear) });
  }
  return new Response(loginPage(''), { status: 401, headers: Object.assign({}, H, clear) });
}
