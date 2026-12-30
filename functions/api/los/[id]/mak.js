// Dokumen MAK (HTML) terakhir yang di-generate di kalkulator untuk satu pengajuan LOS.
// Disimpan supaya MR & Kepatuhan, Direksi, dan komite bisa membacanya langsung dari Pipeline tanpa membuka kalkulator.
// Disajikan dengan CSP sandbox: skrip di dalam dokumen tidak dijalankan.
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, maju, ID_RE, num } from '../../../../lib/los.js';
const MAKS = 20e6;
const CSP = "sandbox allow-modals; script-src 'none'; default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:";

export async function onRequestGet({ request, env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  const html = await env.PENGAJUAN.get('lm:' + x.id);
  if (!html) return new Response('<!DOCTYPE html><meta charset="utf-8"><p style="font:14px system-ui;padding:20px;color:#555">MAK untuk pengajuan ini belum tersimpan di server. Minta CA membuka kalkulator pengajuan ini lalu klik <b>Generate MAK</b> (atau tombol <b>Kirim MAK ke Pipeline</b> di bilah atas kalkulator).</p>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "sandbox; script-src 'none'", 'cache-control': 'no-store' } });
  const dl = new URL(request.url).searchParams.get('download') === '1';
  const fname = ('MAK_' + (x.no || '') + '_' + ((x.pemohon && (x.pemohon.usaha || x.pemohon.nama)) || '')).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 70) + '.html';
  const body = dl ? html : html.replace('</head>', '<style>.toolbar{display:none !important}</style></head>');
  return new Response(body, { headers: { ...(dl ? { 'content-disposition': `attachment; filename="${fname}"` } : {}), 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP, 'cache-control': 'no-store', 'x-frame-options': 'SAMEORIGIN' } });
}

export async function onRequestPut({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan LOS tidak ditemukan.' }, 404);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const html = b && typeof b.html === 'string' ? b.html : '';
  if (!/^<!DOCTYPE html>/i.test(html)) return json({ error: 'Bukan dokumen MAK.' }, 400);
  if (html.length > MAKS) return json({ error: 'Dokumen MAK terlalu besar (maks ±20 MB). Kurangi ukuran/jumlah foto.' }, 413);
  await env.PENGAJUAN.put('lm:' + x.id, html);
  const pertama = !x.makAt, rk = num(b.rk), jenis = ['restru', 'kkk'].includes(b.jenis) ? b.jenis : '';
  const apa = { restru: 'Memo restrukturisasi', kkk: 'MAK Kredit Kolektif Karyawan' }[jenis] || 'MAK', cara = jenis ? ' dikirim' : ' dibuat di kalkulator';
  x.makAt = new Date().toISOString(); x.makBy = data.user.u; x.makByN = data.user.nama; x.makRk = rk;
  if (jenis) x.makJenis = jenis; else delete x.makJenis;
  let maju1 = false;
  if (x.status === 'proses' && x.tahap === 'analisa') {
    x.isi.analisa = Object.assign({}, x.isi.analisa, { rk: rk || (x.isi.analisa && x.isi.analisa.rk) || 0, otomatis: true });
    maju(x, data.user, apa + cara + (rk ? ' · rekomendasi Rp' + rk.toLocaleString('id-ID') : ''));
    maju1 = true;
  } else event(x, data.user, pertama ? apa + cara : apa + ' diperbarui', rk ? 'Rekomendasi Rp' + rk.toLocaleString('id-ID') : '');
  await putLos(env, x);
  if (pertama) await log(env, data.user, 'LOS MAK', x.no);
  return json({ ok: true, at: x.makAt, tahap: x.tahap, maju: maju1 });
}
