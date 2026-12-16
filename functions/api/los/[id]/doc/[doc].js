// Lihat / unduh / hapus satu dokumen pengajuan
import { json, log, isAdmin } from '../../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE } from '../../../../../lib/los.js';
const DOC_RE = /^[a-z0-9]{6,20}$/;
export async function onRequestGet({ request, env, params }) {
  if (!ID_RE.test(params.id) || !DOC_RE.test(params.doc)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Tidak ditemukan.' }, 404);
  const d = x.docs.find(a => a.id === params.doc); if (!d) return json({ error: 'Dokumen tidak ditemukan.' }, 404);
  const buf = await env.PENGAJUAN.get('d:' + x.id + ':' + d.id, 'arrayBuffer'); if (!buf) return json({ error: 'Isi dokumen hilang.' }, 404);
  const dl = new URL(request.url).searchParams.get('download') === '1';
  const fn = d.nama.replace(/[^\w.\- ]+/g, '_');
  return new Response(buf, { headers: { 'content-type': d.type, 'content-disposition': `${dl ? 'attachment' : 'inline'}; filename="${fn}"`,
    'x-content-type-options': 'nosniff', 'cache-control': 'private, no-store',
    ...(d.type === 'application/pdf' ? {} : { 'content-security-policy': "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" }) } });
}
export async function onRequestDelete({ env, params, data }) {
  if (!ID_RE.test(params.id) || !DOC_RE.test(params.doc)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Tidak ditemukan.' }, 404);
  const i = x.docs.findIndex(a => a.id === params.doc); if (i < 0) return json({ error: 'Dokumen tidak ditemukan.' }, 404);
  const d = x.docs[i];
  if (!isAdmin(data) && (d.by !== data.user.u || x.status !== 'proses')) return json({ error: 'Hanya pengunggah (selama pengajuan masih berjalan) atau Admin yang bisa menghapus.' }, 403);
  await env.PENGAJUAN.delete('d:' + x.id + ':' + d.id);
  x.docs.splice(i, 1);
  event(x, data.user, 'Dokumen dihapus', d.jenis + ' · ' + d.nama);
  await putLos(env, x);
  await log(env, data.user, 'LOS hapus dok', `${x.no} ${d.jenis}`);
  return json({ ok: true });
}
