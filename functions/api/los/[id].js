// LOS: detail (GET), ubah data / penugasan (PATCH), hapus (DELETE, Admin)
import { json, log, isAdmin } from '../../../lib/auth.js';
import { getLos, putLos, event, orang, bersihPemohon, bersihKredit, cekData, syncDashboard, ID_RE, TAHAP_KEYS, getCfg } from '../../../lib/los.js';
import { getKasus } from '../../../lib/komite.js';
import { hak, bisaUbahData } from '../../../lib/akses.js';

const LBL = { jenis: 'jenis pemohon', nama: 'nama', nik: 'NIK', hp: 'no. HP', alamat: 'alamat', usaha: 'nama usaha', bidang: 'bidang usaha', lamaUsaha: 'lama usaha', pekerjaan: 'pekerjaan',
  produk: 'produk', plafon: 'plafon', tenor: 'tenor', tujuan: 'tujuan', agunan: 'agunan', taksiran: 'taksiran agunan' };

export async function onRequestGet({ env, params }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  const k = await getKasus(env, x.id);
  const adaBerkas = !!(await env.PENGAJUAN.list({ prefix: 'lb:' + x.id, limit: 1 })).keys.length;
  return json({ item: x, cfg: await getCfg(env), komite: k ? { status: k.status, ronde: k.ronde || 1, voted: Object.keys(k.votes).length, need: k.need.length, hasil: k.hasil || null } : null, adaBerkas });
}

export async function onRequestPatch({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const admin = isAdmin(data);
  if (x.status !== 'proses' && !admin) return json({ error: 'Pengajuan sudah selesai/ditutup. Hanya Admin yang bisa mengubah.' }, 403);
  const ket = [];
  if (b.pemohon || b.kredit) {
    if (!bisaUbahData(data.user, x)) return json({ error: 'Data pemohon/kredit hanya bisa Anda ubah selama tahap Permohonan & berkas.' }, 403);
    if (!admin && TAHAP_KEYS.indexOf(x.tahap) >= TAHAP_KEYS.indexOf('komite')) return json({ error: 'Data pemohon/kredit dikunci setelah masuk Komite. Minta Admin kalau perlu koreksi.' }, 403);
    const p = bersihPemohon(b.pemohon, x.pemohon), kr = bersihKredit(b.kredit, x.kredit);
    Object.keys(p).forEach(k => { if ((x.pemohon[k] || '') !== (p[k] || '')) ket.push(LBL[k] || k); });
    Object.keys(kr).forEach(k => { if ((x.kredit[k] || '') !== (kr[k] || '')) ket.push(LBL[k] || k); });
    x.pemohon = p; x.kredit = kr;
    const err = cekData(x); if (err) return json({ error: err }, 400);
  }
  for (const r of ['ao', 'ca']) {
    if (b[r] === undefined) continue;
    if (!hak(data.user).penugasan) return json({ error: 'Penugasan AO / CA tidak termasuk hak akses jabatan Anda.' }, 403);
    const o = b[r] ? await orang(env, b[r]) : null;
    if (b[r] && !o) return json({ error: 'User ' + b[r] + ' tidak ditemukan / nonaktif.' }, 400);
    if (r === 'ao' && !o) return json({ error: 'AO wajib diisi.' }, 400);
    if ((x[r] && x[r].u) !== (o && o.u)) { x[r] = o; ket.push((r === 'ao' ? 'AO → ' : 'CA → ') + (o ? o.nama : '(kosong)')); }
  }
  if (!ket.length) return json({ ok: true, item: x });
  event(x, data.user, 'Data diubah', ket.join(', '));
  await putLos(env, x); await syncDashboard(env, x);
  await log(env, data.user, 'LOS ubah', `${x.no} ${ket.join(', ')}`.slice(0, 180));
  return json({ ok: true, item: x });
}

export async function onRequestDelete({ env, params, data }) {
  if (!isAdmin(data)) return json({ error: 'Khusus Admin.' }, 403);
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  for (const d of x.docs) await env.PENGAJUAN.delete('d:' + x.id + ':' + d.id);
  await env.PENGAJUAN.delete('lb:' + x.id);
  await env.PENGAJUAN.delete('an:' + x.id);
  await env.PENGAJUAN.delete('kkk:' + x.id);
  await env.PENGAJUAN.delete('rs:' + x.id);
  await env.PENGAJUAN.delete('lm:' + x.id);
  await env.PENGAJUAN.delete('los:' + x.id);
  await log(env, data.user, 'LOS hapus', `${x.no} ${x.pemohon.nama}`);
  return json({ ok: true });
}
