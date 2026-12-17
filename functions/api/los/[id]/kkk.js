// Scoring Kredit Kolektif Karyawan (RAC + skor) milik satu pengajuan LOS. Isinya angka & centang, tanpa NIK / telepon.
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE, str } from '../../../../lib/los.js';
export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const raw = await env.PENGAJUAN.get('kkk:' + params.id);
  if (!raw) return json({ error: 'Belum ada scoring untuk pengajuan ini.' }, 404);
  return new Response(raw, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  const raw = await request.text();
  if (raw.length > 50000) return json({ error: 'Data terlalu besar.' }, 413);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || b.app !== 'kkk-scoring' || !b.input || typeof b.input !== 'object' || !b.ringkas) return json({ error: 'Bukan data scoring Kredit Kolektif Karyawan.' }, 400);
  const r = b.ringkas, num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };
  const ringkas = { pt: str(r.pt, 40), skor: Math.min(100, num(r.skor)), grade: ['A', 'B', 'C', 'D'].includes(r.grade) ? r.grade : '', racGagal: num(r.racGagal),
    plafon: num(r.plafon), tenor: Math.min(360, num(r.tenor)), angs: num(r.angs), keputusan: str(r.keputusan, 200), pemutus: str(r.pemutus, 60) };
  const rec = { app: 'kkk-scoring', v: 1, input: b.input, ringkas, at: new Date().toISOString(), by: data.user.u, byN: data.user.nama };
  await env.PENGAJUAN.put('kkk:' + x.id, JSON.stringify(rec));
  const pertama = !x.kkkAt;
  x.kkkAt = rec.at; x.kkkRingkas = ringkas;
  event(x, data.user, pertama ? 'Scoring Kredit Kolektif Karyawan dibuat' : 'Scoring Kredit Kolektif Karyawan diperbarui',
    `${ringkas.pt} · skor ${ringkas.skor} (grade ${ringkas.grade})` + (ringkas.racGagal ? ` · RAC gagal ${ringkas.racGagal}` : ' · RAC lolos') + ` · plafon ${ringkas.plafon.toLocaleString('id-ID')} / ${ringkas.tenor} bln`);
  await putLos(env, x);
  if (pertama) await log(env, data.user, 'LOS scoring KKK', x.no);
  return json({ ok: true, at: rec.at });
}
