// Kelola user (khusus Admin)
import { ADMIN_DARURAT, PERAN, JABATAN, USER_RE, getUser, putUser, publicUser, hashPw, pwProblem, log, json, isAdmin } from '../../lib/auth.js';
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

export async function onRequestGet({ env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  const out = []; let cursor;
  do {
    const r = await env.PENGAJUAN.list({ prefix: 'u:', cursor });
    r.keys.forEach(k => { if (k.metadata) out.push(k.metadata); });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => a.u.localeCompare(b.u));
  return json({ users: out, peran: PERAN, jabatan: JABATAN });
}

export async function onRequestPost({ request, env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const u = String(b.u || '').trim().toLowerCase();
  if (!USER_RE.test(u)) return json({ error: 'Username 3–30 karakter: huruf kecil, angka, titik, strip.' }, 400);
  if (u === ADMIN_DARURAT) return json({ error: 'Username "admin" dipakai untuk kunci darurat. Pilih yang lain.' }, 400);
  if (await getUser(env, u)) return json({ error: 'Username sudah dipakai.' }, 400);
  const nama = str(b.nama, 60); if (!nama) return json({ error: 'Nama lengkap wajib diisi.' }, 400);
  const role = PERAN.includes(b.role) ? b.role : 'staf', jab = JABATAN.includes(b.jab) ? b.jab : 'Lainnya';
  const masalah = pwProblem(b.pw); if (masalah) return json({ error: masalah }, 400);
  const x = Object.assign({ u, nama, role, jab, aktif: true, v: 0, dibuat: new Date().toISOString(), oleh: data.user.u }, await hashPw(b.pw));
  await putUser(env, x);
  await log(env, data.user, 'tambah user', `${u} (${nama}, ${jab}, ${role})`);
  return json({ ok: true, user: publicUser(x) });
}
