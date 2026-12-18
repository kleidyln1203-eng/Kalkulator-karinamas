// Analisa rekening koran & SLIK milik satu pengajuan LOS (data transaksi + fasilitas SLIK + koreksi analis).
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE } from '../../../../lib/los.js';
const MAKS = 4e6;
export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const raw = await env.PENGAJUAN.get('an:' + params.id);
  if (!raw) return json({ error: 'Belum ada analisa rekening/SLIK untuk pengajuan ini.' }, 404);
  return new Response(raw, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  const raw = await request.text();
  if (raw.length > MAKS) return json({ error: 'Data analisa terlalu besar (maks ±4 MB). Kurangi periode atau jumlah rekening.' }, 413);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || b.app !== 'analisa-rekening-slik' || !Array.isArray(b.rek) || !b.slik || !Array.isArray(b.slik.fas)) return json({ error: 'Bukan data analisa rekening/SLIK.' }, 400);
  if (b.rek.length > 12 || b.slik.fas.length > 300) return json({ error: 'Terlalu banyak rekening/fasilitas.' }, 400);
  b.at = new Date().toISOString(); b.by = data.user.u; b.byN = data.user.nama;
  await env.PENGAJUAN.put('an:' + x.id, JSON.stringify(b));
  const pertama = !x.analisaAt;
  x.analisaAt = b.at; x.analisaBy = data.user.u;
  if (b.ringkas && typeof b.ringkas === 'object') x.analisaRingkas = { omzet: Number(b.ringkas.omzet) || 0, angs: Number(b.ringkas.angs) || 0, temuan: Number(b.ringkas.temuan) || 0, dscr: Number.isFinite(Number(b.ringkas.dscr)) && b.ringkas.dscr !== null ? Math.round(Number(b.ringkas.dscr) * 100) / 100 : null, arusKas: Number(b.ringkas.arusKas) || 0 };
  event(x, data.user, pertama ? 'Analisa rekening & SLIK dibuat' : 'Analisa rekening & SLIK diperbarui',
    (b.rek.length ? b.rek.length + ' rekening' : '') + (b.slik.fas.length ? (b.rek.length ? ', ' : '') + b.slik.fas.length + ' fasilitas SLIK' : ''));
  await putLos(env, x);
  if (pertama) await log(env, data.user, 'LOS analisa', x.no);
  return json({ ok: true, at: b.at });
}
export async function onRequestDelete({ env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  await env.PENGAJUAN.delete('an:' + x.id);
  delete x.analisaAt; delete x.analisaRingkas;
  event(x, data.user, 'Analisa rekening & SLIK dihapus', '');
  await putLos(env, x);
  return json({ ok: true });
}
