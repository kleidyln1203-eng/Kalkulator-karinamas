// Dokumen MAK untuk dibaca komite. Hanya anggota komite kasus ini, pengaju, atau Admin.
// Disajikan dengan CSP sandbox: skrip di dalam dokumen tidak dijalankan.
import { json, isAdmin } from '../../../../lib/auth.js';
import { getKasus } from '../../../../lib/komite.js';
const ID_RE = /^[a-z0-9-]{8,64}$/;
export async function onRequestGet({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const k = await getKasus(env, params.id); if (!k) return json({ error: 'Tidak ditemukan.' }, 404);
  const boleh = isAdmin(data) || k.by === data.user.u || k.need.some(x => x.u === data.user.u);
  if (!boleh) return json({ error: 'Dokumen MAK hanya untuk anggota komite pengajuan ini.' }, 403);
  const html = await env.PENGAJUAN.get('km:' + k.id);
  if (!html) return new Response('<!DOCTYPE html><meta charset="utf-8"><p style="font:14px system-ui;padding:20px;color:#555">Dokumen MAK sudah tidak tersimpan di server (lewat masa simpan atau tidak diunggah). Minta file MAK ke CA.</p>', { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "sandbox; script-src 'none'", 'cache-control': 'no-store' } });
  const dl = new URL(request.url).searchParams.get('download') === '1';
  const fname = ('MAK_' + (k.u || k.n || 'pengajuan')).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) + '.html';
  const body = dl ? html : html.replace('</head>', '<style>.toolbar{display:none !important}</style></head>');
  return new Response(body, { headers: { ...(dl ? { 'content-disposition': `attachment; filename="${fname}"` } : {}), 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "sandbox allow-modals; script-src 'none'; default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:", 'cache-control': 'no-store', 'x-frame-options': 'SAMEORIGIN' } });
}
