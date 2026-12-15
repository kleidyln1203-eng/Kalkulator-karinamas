// Log aktivitas (khusus Admin): 300 entri terbaru
import { json, isAdmin } from '../../lib/auth.js';
export async function onRequestGet({ env, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  const r = await env.PENGAJUAN.list({ prefix: 'l:', limit: 300 });
  return json({ items: r.keys.map(k => k.metadata).filter(Boolean) });
}
