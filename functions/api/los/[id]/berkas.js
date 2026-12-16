// Berkas kalkulator (isian lengkap + foto) milik pengajuan LOS, supaya CA bisa lanjut dari komputer mana pun.
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE } from '../../../../lib/los.js';
export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const raw = await env.PENGAJUAN.get('lb:' + params.id);
  if (!raw) return json({ error: 'Belum ada berkas di server.' }, 404);
  return new Response(raw, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  const raw = await request.text();
  if (raw.length > 24e6) return json({ error: 'Berkas terlalu besar (maks ±24 MB). Kurangi ukuran/jumlah foto.' }, 413);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'Berkas tidak valid.' }, 400); }
  if (!b || b.app !== 'kalkulator-kredit-karinamas' || !b.state || !b.vals) return json({ error: 'Bukan berkas kalkulator.' }, 400);
  await env.PENGAJUAN.put('lb:' + x.id, raw);
  const pertama = !x.berkasAt;
  x.berkasAt = new Date().toISOString(); x.berkasBy = data.user.u;
  if (pertama) event(x, data.user, 'Berkas kalkulator disimpan ke server', '');
  await putLos(env, x);
  if (pertama) await log(env, data.user, 'LOS berkas', x.no);
  return json({ ok: true, at: x.berkasAt });
}
