// Pengaturan anggota komite per batas plafon (BWMK). Baca: semua user. Ubah: Admin.
import { json, log, isAdmin, getUser } from '../../lib/auth.js';
import { getCfg } from '../../lib/komite.js';
export async function onRequestGet({ env }) { return json(await getCfg(env)); }
export async function onRequestPut({ request, env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || !Array.isArray(b.tiers) || b.tiers.length > 8) return json({ error: 'Maksimal 8 tingkat.' }, 400);
  const tiers = [];
  for (const t of b.tiers) {
    const max = t.max === null || t.max === '' || t.max === undefined ? null : Math.round(Number(t.max));
    if (max !== null && !(max > 0 && max < 1e13)) return json({ error: 'Batas plafon tidak valid.' }, 400);
    const anggota = [...new Set((Array.isArray(t.anggota) ? t.anggota : []).map(x => String(x).toLowerCase()))].slice(0, 9);
    for (const u of anggota) if (!(await getUser(env, u))) return json({ error: 'User "' + u + '" tidak ditemukan.' }, 400);
    if (!anggota.length) return json({ error: 'Tiap tingkat minimal 1 anggota.' }, 400);
    tiers.push({ max, label: String(t.label || '').slice(0, 60) || (max === null ? 'Di atas batas tertinggi' : 's/d Rp' + max.toLocaleString('id-ID')), anggota });
  }
  if (tiers.filter(t => t.max === null).length > 1) return json({ error: 'Hanya boleh satu tingkat tanpa batas atas.' }, 400);
  await env.PENGAJUAN.put('cfg:komite', JSON.stringify({ tiers }));
  await log(env, data.user, 'atur komite', tiers.map(t => t.label + ': ' + t.anggota.join('/')).join(' | '));
  return json({ ok: true, tiers });
}
