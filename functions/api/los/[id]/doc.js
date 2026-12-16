// Unggah dokumen pengajuan (gambar/PDF). Body = isi file mentah.
// Header: content-type, x-nama (nama file, encodeURIComponent), x-jenis (jenis dokumen)
import { json, log } from '../../../../lib/auth.js';
import { getLos, putLos, event, ID_RE, MAKS_DOK, MAKS_DOK_BYTE, TIPE_DOK, JENIS_DOK, str } from '../../../../lib/los.js';
export async function onRequestPost({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  if (x.status !== 'proses' && data.user.role !== 'admin') return json({ error: 'Pengajuan sudah ditutup.' }, 400);
  if (x.docs.length >= MAKS_DOK) return json({ error: 'Maksimal ' + MAKS_DOK + ' dokumen per pengajuan.' }, 400);
  const type = String(request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!TIPE_DOK.includes(type)) return json({ error: 'Hanya foto (JPG/PNG/WEBP) atau PDF.' }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return json({ error: 'File kosong.' }, 400);
  if (buf.byteLength > MAKS_DOK_BYTE) return json({ error: 'File maks 8 MB.' }, 413);
  // cek tanda tangan file supaya isi sesuai jenisnya
  const h = new Uint8Array(buf.slice(0, 12));
  const sig = { 'image/jpeg': h[0] === 0xff && h[1] === 0xd8, 'image/png': h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47,
    'image/webp': h[0] === 0x52 && h[1] === 0x49 && h[8] === 0x57 && h[9] === 0x45, 'application/pdf': h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46 };
  if (!sig[type]) return json({ error: 'Isi file tidak sesuai jenisnya.' }, 415);
  let nama = 'dokumen'; try { nama = decodeURIComponent(request.headers.get('x-nama') || 'dokumen'); } catch (e) {}
  nama = str(nama, 100).replace(/[\\/"<>]/g, '_') || 'dokumen';
  const jenis = JENIS_DOK.includes(request.headers.get('x-jenis')) ? request.headers.get('x-jenis') : 'Lainnya';
  const id = crypto.randomUUID().slice(0, 13).replace(/-/g, '');
  await env.PENGAJUAN.put('d:' + x.id + ':' + id, buf, { metadata: { type } });
  const d = { id, nama, jenis, type, size: buf.byteLength, by: data.user.u, byNama: data.user.nama, at: new Date().toISOString(), tahap: x.tahap };
  x.docs.push(d);
  event(x, data.user, 'Dokumen diunggah', jenis + ' · ' + nama);
  await putLos(env, x);
  await log(env, data.user, 'LOS dokumen', `${x.no} ${jenis}`);
  return json({ ok: true, doc: d });
}
