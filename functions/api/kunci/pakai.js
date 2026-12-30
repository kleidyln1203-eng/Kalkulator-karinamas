// POST /api/kunci/pakai { kode, ref } -> menukar password sekali pakai. Berhasil sekali, lalu hangus.
import { log, json } from '../../../lib/auth.js';
import { rapikanKode, sidikKode } from '../../../lib/kunci.js';
const MAKS_SALAH = 5;

export async function onRequestPost({ request, env, data }) {
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const fk = 'f:kunci:' + data.user.u, gagal = Number(await env.PENGAJUAN.get(fk) || 0);
  if (gagal >= MAKS_SALAH) return json({ error: 'Terlalu banyak percobaan salah. Coba lagi 15 menit lagi.' }, 429);
  const kode = rapikanKode(b && b.kode), k = kode ? 'ot:' + await sidikKode(env, kode) : '';
  const raw = k ? await env.PENGAJUAN.get(k) : null;
  if (!raw) {
    await env.PENGAJUAN.put(fk, String(gagal + 1), { expirationTtl: 900 });
    return json({ error: 'Password salah, sudah dipakai, atau kedaluwarsa.' }, 400);
  }
  await env.PENGAJUAN.delete(k);
  if (gagal) await env.PENGAJUAN.delete(fk);
  const dari = JSON.parse(raw), ref = String((b && b.ref) || '').replace(/[^\w ./-]/g, '').slice(0, 40);
  await log(env, data.user, 'buka kunci berkas', 'password sekali pakai dari ' + dari.nama + (ref ? ', berkas ' + ref : ''));
  return json({ ok: true, dari: dari.nama });
}
