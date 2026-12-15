const ID_RE = /^[a-z0-9-]{8,64}$/;
const STATUS_MANUAL = ['', 'Dicairkan', 'Ditolak', 'Batal / Mundur'];
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// Ubah status akhir (manual) dari dashboard
export async function onRequestPatch({ request, env, params }) {
  if (!env.PENGAJUAN) return json({ error: 'Penyimpanan belum disambungkan.' }, 503);
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const key = 'p:' + params.id, raw = await env.PENGAJUAN.get(key);
  if (!raw) return json({ error: 'Tidak ditemukan.' }, 404);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!STATUS_MANUAL.includes(b.sm)) return json({ error: 'Status tidak dikenal.' }, 400);
  const rec = Object.assign(JSON.parse(raw), { sm: b.sm, smAt: b.sm ? new Date().toISOString() : '' });
  await env.PENGAJUAN.put(key, JSON.stringify(rec), { metadata: rec });
  return json({ ok: true, item: rec });
}

export async function onRequestDelete({ env, params }) {
  if (!env.PENGAJUAN) return json({ error: 'Penyimpanan belum disambungkan.' }, 503);
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  await env.PENGAJUAN.delete('p:' + params.id);
  return json({ ok: true });
}
