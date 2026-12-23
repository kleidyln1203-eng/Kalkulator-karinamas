// Dashboard pengajuan: hanya DATA RINGKAS (tanpa NIK, telepon, alamat, foto, dokumen).
import { dariKalkulator } from '../../lib/los.js';
// Disimpan di Workers KV (binding: PENGAJUAN). Akses sudah dijaga login di _middleware.js.
const ID_RE = /^[a-z0-9-]{8,64}$/;
const STATUS_MANUAL = ['', 'Dicairkan', 'Restrukturisasi berlaku', 'Ditolak', 'Batal / Mundur'];
const LIM = { n: 80, u: 80, p: 40, ca: 60, ao: 60, st: 60, no: 30 };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const str = (v, k) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, LIM[k] || 60);
const num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };

// Riwayat aktivitas: [hari, jumlah simpan] untuk 14 hari terakhir (hari = hari ke-n sejak 1970, WIB)
export function activity(prev, now = Date.now()) {
  const today = Math.floor((now + 7 * 3600e3) / 86400e3);
  const a = (prev && Array.isArray(prev.a) ? prev.a : []).filter(x => Array.isArray(x) && x[0] > today - 14 && x[0] <= today).map(x => [x[0] | 0, Math.min(999, x[1] | 0)]);
  const last = a[a.length - 1];
  if (last && last[0] === today) last[1]++; else a.push([today, 1]);
  return a.slice(-14);
}

export function clean(b, prev, by) {
  return {
    id: b.id,
    n: str(b.n, 'n'), u: str(b.u, 'u'), p: str(b.p, 'p'), ca: str(b.ca, 'ca'), ao: str(b.ao, 'ao'),
    pl: num(b.pl), rk: num(b.rk), st: str(b.st, 'st'), no: str(b.no, 'no') || (prev && prev.no) || '',
    sm: prev && STATUS_MANUAL.includes(prev.sm) ? prev.sm : '',
    smAt: prev && prev.smAt ? prev.smAt : '',
    a: activity(prev),
    by: String(by || '').slice(0, 30),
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

export async function onRequestPost({ request, env, data }) {
  if (!env.PENGAJUAN) return json({ error: 'Penyimpanan belum disambungkan.' }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || !ID_RE.test(String(b.id || ''))) return json({ error: 'ID tidak valid.' }, 400);
  const key = 'p:' + b.id;
  const prevRaw = await env.PENGAJUAN.get(key);
  const prev = prevRaw ? JSON.parse(prevRaw) : null;
  const rec = clean(b, prev, data && data.user && data.user.u);
  // metadata KV maks 1024 byte: pangkas teks panjang (huruf non-latin bisa 3 byte), lalu riwayat aktivitas
  const size = () => new TextEncoder().encode(JSON.stringify(rec)).length;
  for (const k of ['u', 'n', 'st', 'ca', 'ao', 'p', 'no', 'by']) { while (size() > 940 && rec[k].length > 12) rec[k] = rec[k].slice(0, -4); }
  while (size() > 940 && rec.a.length > 1) rec.a.shift();
  if (!rec.n && !rec.u) return json({ error: 'Nama pemohon kosong.' }, 400);
  await env.PENGAJUAN.put(key, JSON.stringify(rec), { metadata: rec });
  try { await dariKalkulator(env, b.id, data && data.user, b); } catch (e) { /* LOS tidak boleh menggagalkan simpan */ }
  return json({ ok: true, item: rec });
}
