// Utilitas login per user. Disimpan di Workers KV (binding PENGAJUAN):
//   u:<username>  -> data user (hash password PBKDF2, peran, status aktif)
//   l:<urutan>    -> log aktivitas (metadata), terbaru di depan
export const COOKIE = 'kalk_sess';
export const MAX_AGE = 60 * 60 * 12; // 12 jam
export const ADMIN_DARURAT = 'admin';
export const PERAN = ['admin', 'staf'];
export const JABATAN = ['CA', 'AO', 'PE Bisnis', 'Direksi', 'Admin Kredit & Legal', 'MR & Kepatuhan', 'PE Operasional', 'Teller / CS', 'Lainnya'];
export const USER_RE = /^[a-z0-9._-]{3,30}$/;
const ITER = 20000;
const enc = new TextEncoder();

export const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function hmac(env, s) {
  const key = await crypto.subtle.importKey('raw', enc.encode('kalk2|' + env.KALK_PASS), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(s)));
}
export async function makeToken(env, sess) {
  const body = b64u(enc.encode(JSON.stringify(Object.assign({}, sess, { exp: Math.floor(Date.now() / 1000) + MAX_AGE }))));
  return body + '.' + await hmac(env, body);
}
export async function readToken(env, cookieHeader) {
  const m = (cookieHeader || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  if (!m) return null;
  const [body, sig] = decodeURIComponent(m[1]).split('.');
  if (!body || !sig || !safeEqual(sig, await hmac(env, body))) return null;
  try { const s = JSON.parse(new TextDecoder().decode(unb64u(body))); return s.exp > Date.now() / 1000 ? s : null; } catch (e) { return null; }
}
export async function hashPw(pw, saltB64) {
  const salt = saltB64 ? unb64u(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return { salt: b64u(salt), hash: b64u(bits) };
}
export function pwProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password minimal 8 karakter.';
  if (pw.length > 100) return 'Password terlalu panjang.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password harus ada huruf dan angka.';
  return '';
}
export const getUser = async (env, u) => { const r = await env.PENGAJUAN.get('u:' + u); return r ? JSON.parse(r) : null; };
export const publicUser = x => ({ u: x.u, nama: x.nama, role: x.role, jab: x.jab, aktif: x.aktif !== false, dibuat: x.dibuat || '', login: x.login || '' });
export async function putUser(env, x) { await env.PENGAJUAN.put('u:' + x.u, JSON.stringify(x), { metadata: publicUser(x) }); }

export async function log(env, user, aksi, ket) {
  try {
    const t = Date.now(), k = 'l:' + String(9e15 - t).padStart(16, '0') + Math.random().toString(36).slice(2, 6);
    const m = { t: new Date(t).toISOString(), u: user ? user.u : '-', n: user ? user.nama : '-', a: String(aksi).slice(0, 40), k: String(ket || '').slice(0, 180) };
    await env.PENGAJUAN.put(k, '1', { metadata: m, expirationTtl: 60 * 60 * 24 * 400 });
  } catch (e) { /* log gagal tidak boleh menggagalkan aksi */ }
}
export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const isAdmin = data => !!(data && data.user && data.user.role === 'admin');
