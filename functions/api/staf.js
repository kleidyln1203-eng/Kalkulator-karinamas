// Daftar staf aktif (nama & jabatan saja) untuk pilihan AO / CA. Semua user login boleh baca.
import { json } from '../../lib/auth.js';
export async function onRequestGet({ env }) {
  const out = []; let cursor;
  do {
    const r = await env.PENGAJUAN.list({ prefix: 'u:', cursor });
    r.keys.forEach(k => { const m = k.metadata; if (m && m.aktif !== false) out.push({ u: m.u, nama: m.nama, jab: m.jab }); });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
  return json({ items: out });
}
