// Kesimpulan Komite Kredit (syarat kredit final) setelah semua anggota memberi suara.
// Diisi/diubah oleh anggota komite pengajuan ini atau Admin. Plafon & tenor final ikut ke Pipeline Kredit.
import { json, log, isAdmin } from '../../../../lib/auth.js';
import { getKasus, putKasus } from '../../../../lib/komite.js';
import { getLos, putLos, event } from '../../../../lib/los.js';
import { bersihSyarat } from '../../../../lib/kesimpulan.js';
const ID_RE = /^[a-z0-9-]{8,64}$/;
export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const k = await getKasus(env, params.id); if (!k) return json({ error: 'Tidak ditemukan.' }, 404);
  if (!(isAdmin(data) || k.need.some(x => x.u === data.user.u))) return json({ error: 'Kesimpulan hanya bisa diisi anggota komite pengajuan ini atau Admin.' }, 403);
  if (!['setuju', 'syarat'].includes(k.status)) return json({ error: k.status === 'menunggu' ? 'Tunggu semua anggota memberi suara dulu.' : 'Kesimpulan hanya untuk pengajuan yang disetujui.' }, 400);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const s = bersihSyarat(b && b.syarat);
  if (!(s.plafon > 0)) return json({ error: 'Isi nominal pinjaman.' }, 400);
  if (!(s.tenor > 0)) return json({ error: 'Isi jangka waktu.' }, 400);
  if (s.plafon > Math.max(k.rk || 0, k.pl || 0)) return json({ error: 'Nominal tidak boleh melebihi plafon yang diajukan/direkomendasikan.' }, 400);
  const pertama = !k.kesimpulan;
  k.kesimpulan = Object.assign(s, { oleh: data.user.u, nama: data.user.nama, t: new Date().toISOString() });
  await putKasus(env, k);
  try {
    const x = await getLos(env, k.id);
    if (x && x.status === 'proses' && x.isi && x.isi.komite && x.isi.komite.online && x.isi.komite.ronde === (k.ronde || 1)) {
      x.isi.komite.plafon = s.plafon; x.isi.komite.tenor = s.tenor;
      x.fin = s.plafon;
      event(x, data.user, pertama ? 'Kesimpulan komite difinalkan' : 'Kesimpulan komite diubah', 'Rp' + s.plafon.toLocaleString('id-ID') + ' / ' + s.tenor + ' bln · bunga ' + s.bunga + '% · ' + s.metode);
      await putLos(env, x);
    }
  } catch (e) { /* Pipeline tidak boleh menggagalkan kesimpulan */ }
  await log(env, data.user, pertama ? 'kesimpulan komite' : 'ubah kesimpulan komite', `${k.n || k.u}: Rp${s.plafon.toLocaleString('id-ID')} / ${s.tenor} bln`);
  return json({ ok: true, item: k });
}
