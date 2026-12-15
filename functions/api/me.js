// Info user yang sedang login + ganti password sendiri
import { ADMIN_DARURAT, getUser, putUser, hashPw, pwProblem, safeEqual, log, json } from '../../lib/auth.js';

export async function onRequestGet({ data }) { return json({ user: data.user }); }

export async function onRequestPost({ request, env, data }) {
  if (data.user.u === ADMIN_DARURAT) return json({ error: 'Kunci darurat diganti lewat Cloudflare (KALK_PASS), bukan dari sini.' }, 400);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const x = await getUser(env, data.user.u);
  if (!x) return json({ error: 'Akun tidak ditemukan.' }, 404);
  if (!safeEqual((await hashPw(String(b.lama || ''), x.salt)).hash, x.hash)) return json({ error: 'Password lama salah.' }, 400);
  const masalah = pwProblem(b.baru); if (masalah) return json({ error: masalah }, 400);
  Object.assign(x, await hashPw(b.baru)); x.v = (x.v || 0) + 1;
  await putUser(env, x);
  await log(env, data.user, 'ganti password', 'password sendiri');
  return json({ ok: true, relogin: true });
}
