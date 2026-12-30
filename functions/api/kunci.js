// Password sekali pakai untuk membuka kunci berkas kalkulator (setelah Generate MAK).
// POST /api/kunci -> { kode, sampai }   khusus Admin. Kodenya hanya tampil sekali; yang disimpan cuma sidiknya (ot:<sidik>).
import { log, json, isAdmin } from '../../lib/auth.js';
import { KUNCI_JAM, buatKode, sidikKode } from '../../lib/kunci.js';

export async function onRequestPost({ env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  const kode = buatKode(), kini = Date.now(), ttl = KUNCI_JAM * 3600;
  await env.PENGAJUAN.put('ot:' + await sidikKode(env, kode), JSON.stringify({ oleh: data.user.u, nama: data.user.nama, dibuat: new Date(kini).toISOString() }), { expirationTtl: ttl });
  await log(env, data.user, 'buat password sekali pakai', 'buka kunci berkas, berlaku ' + KUNCI_JAM + ' jam');
  return json({ ok: true, kode: kode.slice(0, 4) + '-' + kode.slice(4), sampai: new Date(kini + ttl * 1000).toISOString() });
}
