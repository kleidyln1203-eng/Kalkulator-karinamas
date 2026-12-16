// Detail kasus komite (GET), tarik pengajuan (DELETE: pengaju/Admin, selama belum diputus)
import { json, log, isAdmin } from '../../../lib/auth.js';
import { getKasus, putKasus, syncPengajuan } from '../../../lib/komite.js';
const ID_RE = /^[a-z0-9-]{8,64}$/;
export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const k = await getKasus(env, params.id); if (!k) return json({ error: 'Tidak ditemukan.' }, 404);
  return json({ item: k });
}
export async function onRequestDelete({ env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const k = await getKasus(env, params.id); if (!k) return json({ error: 'Tidak ditemukan.' }, 404);
  if (k.status !== 'menunggu') return json({ error: 'Hanya pengajuan yang masih menunggu yang bisa ditarik.' }, 400);
  if (!(isAdmin(data) || (k.by === data.user.u && !Object.keys(k.votes).length))) return json({ error: 'Hanya pengaju (sebelum ada suara) atau Admin yang bisa menarik.' }, 403);
  k.status = 'ditarik'; k.putusAt = new Date().toISOString(); k.ditarikOleh = data.user.u;
  await putKasus(env, k); await syncPengajuan(env, k, data.user);
  await env.PENGAJUAN.delete('km:' + k.id);
  await log(env, data.user, 'tarik komite', k.n || k.u);
  return json({ ok: true, item: k });
}
