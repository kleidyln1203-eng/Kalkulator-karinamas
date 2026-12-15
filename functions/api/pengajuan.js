// Dashboard pengajuan: hanya DATA RINGKAS (tanpa NIK, telepon, alamat, foto, dokumen).
// Disimpan di Workers KV (binding: PENGAJUAN). Akses sudah dijaga login di _middleware.js.
const ID_RE = /^[a-z0-9-]{8,64}$/;
const STATUS_MANUAL = ['', 'Dicairkan', 'Ditolak', 'Batal / Mundur'];
const LIM = { n: 80, u: 80, p: 40, ca: 60, st: 60, no: 30 };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const str = (v, k) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, LIM[k] || 60);
const num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };

export function clean(b, prev) {
  return {
    id: b.id,
    n: str(b.n, 'n'), u: str(b.u, 'u'), p: str(b.p, 'p'), ca: str(b.ca, 'ca'),
    pl: num(b.pl), rk: num(b.rk), st: str(b.st, 'st'), no: str(b.no, 'no'),
    sm: prev && STATUS_MANUAL.includes(prev.sm) ? prev.sm : '',
    dibuat: prev && prev.dibuat ? prev.dibuat : new Date().toISOString(),
    up: new Date().toISOString(),
  };
}

export async function onRequestGet({ env }) {
  if (!env.PENGAJUAN) return json({ error: 'Penyimpanan belum disambungkan.' }, 503);
  const out = []; let cursor;
  do {
    const r = await env.PENGAJUAN.list({ prefix: 'p:', cursor });
    r.keys.forEach(k => { if (k.metadata) out.push(k.metadata); });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => String(b.up).localeCompare(String(a.up)));
  return json({ items: out });
}

export async function onRequestPost({ request, env }) {
  if (!env.PENGAJUAN) return json({ error: 'Penyimpanan belum disambungkan.' }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || !ID_RE.test(String(b.id || ''))) return json({ error: 'ID tidak valid.' }, 400);
  const key = 'p:' + b.id;
  const prevRaw = await env.PENGAJUAN.get(key);
  const prev = prevRaw ? JSON.parse(prevRaw) : null;
  const rec = clean(b, prev);
  while (new TextEncoder().encode(JSON.stringify(rec)).length > 1000 && (rec.n.length > 20 || rec.u.length > 20)) { rec.n = rec.n.slice(0, -5); rec.u = rec.u.slice(0, -5); }
  if (!rec.n && !rec.u) return json({ error: 'Nama pemohon kosong.' }, 400);
  await env.PENGAJUAN.put(key, JSON.stringify(rec), { metadata: rec });
  return json({ ok: true, item: rec });
}
