// Backup & pindah server: ekspor / impor SEMUA data (Admin saja).
// GET  /api/backup?prefix=p:&cursor=...  -> { items:[{k, v | b64, m, exp}], cursor }
// POST /api/backup  { items:[...] }      -> tulis ulang ke penyimpanan (menimpa key yang sama)
import { json, log, isAdmin } from '../../lib/auth.js';
const PREFIX = ['u:', 'cfg:', 'p:', 'los:', 'd:', 'lb:', 'lm:', 'an:', 'kkk:', 'rs:', 'k:', 'km:', 'l:'];
const BESAR = ['d:', 'lb:', 'lm:', 'an:', 'km:']; // isi besar: ambil sedikit per halaman
const toB64 = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function onRequestGet({ request, env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  const q = new URL(request.url).searchParams, prefix = q.get('prefix') || '';
  if (!PREFIX.includes(prefix)) return json({ error: 'Prefix tidak dikenal.', prefix: PREFIX }, 400);
  const r = await env.PENGAJUAN.list({ prefix, cursor: q.get('cursor') || undefined, limit: BESAR.includes(prefix) ? 3 : 200 });
  const items = [];
  for (const k of r.keys) {
    const it = { k: k.name };
    if (k.metadata) it.m = k.metadata;
    if (k.expiration) it.exp = k.expiration;
    if (prefix === 'd:') { const b = await env.PENGAJUAN.get(k.name, 'arrayBuffer'); if (b == null) continue; it.b64 = toB64(b); }
    else { const v = await env.PENGAJUAN.get(k.name); if (v == null) continue; it.v = v; }
    items.push(it);
  }
  if (prefix === 'u:' && !q.get('cursor')) await log(env, data.user, 'ekspor data', 'backup semua data dimulai');
  return json({ items, cursor: r.list_complete ? null : r.cursor });
}

export async function onRequestPost({ request, env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || !Array.isArray(b.items) || b.items.length > 500) return json({ error: 'Format salah.' }, 400);
  const now = Math.floor(Date.now() / 1000); let n = 0, lewat = 0;
  for (const it of b.items) {
    const k = String(it && it.k || '');
    if (!PREFIX.some(p => k.startsWith(p)) || k.length > 512) return json({ error: 'Key tidak dikenal: ' + k.slice(0, 40) }, 400);
    if (it.exp && it.exp <= now + 60) { lewat++; continue; }
    const opt = {};
    if (it.m && typeof it.m === 'object') opt.metadata = it.m;
    if (it.exp) opt.expiration = it.exp;
    const val = typeof it.b64 === 'string' ? fromB64(it.b64) : typeof it.v === 'string' ? it.v : null;
    if (val == null) continue;
    await env.PENGAJUAN.put(k, val, opt); n++;
  }
  if (b.akhir) await log(env, data.user, 'impor data', 'pemulihan data dari file backup selesai');
  return json({ ok: true, ditulis: n, kedaluwarsa: lewat });
}
