// SLA per tahap LOS (hari kerja). Baca: semua user. Ubah: Admin.
import { json, log, isAdmin } from '../../lib/auth.js';
import { getCfg, TAHAP } from '../../lib/los.js';
export async function onRequestGet({ env }) { return json(await getCfg(env)); }
export async function onRequestPut({ request, env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const sla = {};
  for (const t of TAHAP) {
    const v = Number(b && b.sla && b.sla[t.k]);
    if (!(v > 0 && v <= 60)) return json({ error: 'SLA ' + t.label + ' harus 0,5–60 hari kerja.' }, 400);
    sla[t.k] = Math.round(v * 2) / 2;
  }
  await env.PENGAJUAN.put('cfg:los', JSON.stringify({ sla }));
  await log(env, data.user, 'atur SLA LOS', TAHAP.map(t => t.k + '=' + sla[t.k]).join(' '));
  return json({ ok: true, sla });
}
