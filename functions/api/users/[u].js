// Ubah user: nama, jabatan, peran, aktif/nonaktif, reset password (khusus Admin)
import { PERAN, JABATAN, USER_RE, getUser, putUser, publicUser, hashPw, pwProblem, log, json, isAdmin } from '../../../lib/auth.js';
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

export async function onRequestPatch({ request, env, data, params }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  const u = String(params.u || '').toLowerCase();
  if (!USER_RE.test(u)) return json({ error: 'Username tidak valid.' }, 400);
  const x = await getUser(env, u); if (!x) return json({ error: 'User tidak ditemukan.' }, 404);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const ubah = [];
  if (b.nama !== undefined) { const n = str(b.nama, 60); if (!n) return json({ error: 'Nama tidak boleh kosong.' }, 400); if (n !== x.nama) { ubah.push('nama'); x.nama = n; } }
  if (b.jab !== undefined && JABATAN.includes(b.jab) && b.jab !== x.jab) { ubah.push('jabatan ' + b.jab); x.jab = b.jab; }
  if (b.role !== undefined && PERAN.includes(b.role) && b.role !== x.role) {
    if (u === data.user.u && b.role !== 'admin') return json({ error: 'Tidak bisa menurunkan peran akun sendiri.' }, 400);
    ubah.push('peran ' + b.role); x.role = b.role; x.v = (x.v || 0) + 1;
  }
  if (b.aktif !== undefined && !!b.aktif !== (x.aktif !== false)) {
    if (u === data.user.u) return json({ error: 'Tidak bisa menonaktifkan akun sendiri.' }, 400);
    x.aktif = !!b.aktif; ubah.push(x.aktif ? 'diaktifkan' : 'dinonaktifkan'); x.v = (x.v || 0) + 1;
  }
  if (b.pw !== undefined) {
    const masalah = pwProblem(b.pw); if (masalah) return json({ error: masalah }, 400);
    Object.assign(x, await hashPw(b.pw)); x.v = (x.v || 0) + 1; ubah.push('reset password');
  }
  if (!ubah.length) return json({ ok: true, user: publicUser(x) });
  await putUser(env, x);
  await log(env, data.user, 'ubah user', `${u}: ${ubah.join(', ')}`);
  return json({ ok: true, user: publicUser(x) });
}
