// Analisa Restrukturisasi milik satu pengajuan LOS. Isinya angka, pilihan, dan catatan analis, tanpa NIK / telepon.
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE, str } from '../../../../lib/los.js';
const KODE = ['layak', 'syarat', 'tidak', 'belum'];
export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const raw = await env.PENGAJUAN.get('rs:' + params.id);
  if (!raw) return json({ error: 'Belum ada analisa restrukturisasi untuk pengajuan ini.' }, 404);
  return new Response(raw, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  const raw = await request.text();
  if (raw.length > 60000) return json({ error: 'Data terlalu besar.' }, 413);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || b.app !== 'restru-analisa' || !b.input || typeof b.input !== 'object' || !b.ringkas) return json({ error: 'Bukan data analisa restrukturisasi.' }, 400);
  const r = b.ringkas, num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };
  const ringkas = { kode: KODE.includes(r.kode) ? r.kode : 'belum', label: str(r.label, 60), skema: str(r.skema, 60), bentuk: str(r.bentuk, 40), pokok: num(r.pokok), tenor: Math.min(360, num(r.tenor)), angs: num(r.angs), angsLama: num(r.angsLama), mampu: str(r.mampu, 80), kol: Math.min(5, num(r.kol)), kolBaru: Math.min(5, num(r.kolBaru)) };
  const rec = { app: 'restru-analisa', v: 1, input: b.input, ringkas, at: new Date().toISOString(), by: data.user.u, byN: data.user.nama };
  await env.PENGAJUAN.put('rs:' + x.id, JSON.stringify(rec));
  const pertama = !x.restruAt;
  x.restruAt = rec.at; x.restruRingkas = ringkas;
  event(x, data.user, pertama ? 'Analisa restrukturisasi dibuat' : 'Analisa restrukturisasi diperbarui',
    `${ringkas.label} · ${ringkas.skema || '-'} · pokok Rp${ringkas.pokok.toLocaleString('id-ID')} / ${ringkas.tenor} bln · angsuran Rp${ringkas.angs.toLocaleString('id-ID')}${ringkas.mampu ? ' · ' + ringkas.mampu : ''}`);
  await putLos(env, x);
  if (pertama) await log(env, data.user, 'LOS analisa restrukturisasi', x.no);
  return json({ ok: true, at: rec.at });
}
