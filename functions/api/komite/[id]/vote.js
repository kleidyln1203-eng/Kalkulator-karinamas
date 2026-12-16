// Suara anggota komite. Setelah semua anggota memberi suara, keputusan final dihitung otomatis.
import { json, log } from '../../../../lib/auth.js';
import { getKasus, putKasus, syncPengajuan, hasil, KEPUTUSAN, RETENSI_MAK_HARI } from '../../../../lib/komite.js';
const ID_RE = /^[a-z0-9-]{8,64}$/;
const num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };
export async function onRequestPost({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const k = await getKasus(env, params.id); if (!k) return json({ error: 'Tidak ditemukan.' }, 404);
  if (k.status !== 'menunggu') return json({ error: 'Pengajuan ini sudah tidak menunggu suara.' }, 400);
  const me = k.need.find(x => x.u === data.user.u);
  if (!me) return json({ error: 'Anda bukan anggota komite untuk pengajuan ini.' }, 403);
  if (k.votes[me.u]) return json({ error: 'Anda sudah memberi suara. Suara tidak bisa diubah; minta Admin menarik dan mengajukan ulang kalau perlu.' }, 400);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!KEPUTUSAN.includes(b.keputusan)) return json({ error: 'Pilih keputusan.' }, 400);
  const catatan = String(b.catatan || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1000);
  if (b.keputusan !== 'Setuju' && catatan.length < 5) return json({ error: b.keputusan === 'Tolak' ? 'Tulis alasan penolakan.' : 'Tulis syaratnya.' }, 400);
  const plafon = b.keputusan === 'Tolak' ? 0 : (num(b.plafon) || k.rk || k.pl);
  if (b.keputusan !== 'Tolak' && plafon > Math.max(k.rk || 0, k.pl || 0)) return json({ error: 'Plafon tidak boleh melebihi plafon yang diajukan/direkomendasikan.' }, 400);
  k.votes[me.u] = { u: me.u, nama: me.nama, jab: me.jab, keputusan: b.keputusan, plafon, tenor: b.keputusan === 'Tolak' ? 0 : (num(b.tenor) || k.tenor), catatan, t: new Date().toISOString() };
  let aksi = 'suara komite';
  if (Object.keys(k.votes).length >= k.need.length) {
    k.hasil = hasil(k.votes, k.need.length); k.status = k.hasil.kode; k.putusAt = new Date().toISOString(); aksi = 'komite diputus';
    const mak = await env.PENGAJUAN.get('km:' + k.id);
    if (mak) await env.PENGAJUAN.put('km:' + k.id, mak, { expirationTtl: 60 * 60 * 24 * RETENSI_MAK_HARI });
  }
  await putKasus(env, k); await syncPengajuan(env, k, data.user);
  await log(env, data.user, aksi, `${k.n || k.u}: ${b.keputusan}${k.hasil && aksi === 'komite diputus' ? ' → ' + k.hasil.label : ''}`);
  return json({ ok: true, item: k });
}
