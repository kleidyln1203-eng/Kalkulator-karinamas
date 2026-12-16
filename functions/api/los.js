// LOS: daftar pengajuan (GET) dan pengajuan baru (POST)
import { json, log } from '../../lib/auth.js';
import { hak, bisaLihatLos } from '../../lib/akses.js';
import { getLos, putLos, event, orang, bersihPemohon, bersihKredit, cekData, syncDashboard, newId, ID_RE, getCfg } from '../../lib/los.js';

export async function onRequestGet({ env, data }) {
  const out = []; let cursor;
  do {
    const r = await env.PENGAJUAN.list({ prefix: 'los:', cursor });
    r.keys.forEach(k => { if (k.metadata && bisaLihatLos(data.user, k.metadata)) out.push(k.metadata); });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => String(b.up).localeCompare(String(a.up)));
  return json({ items: out, cfg: await getCfg(env) });
}

export async function onRequestPost({ request, env, data }) {
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const now = new Date(), wib = new Date(now.getTime() + 7 * 3600e3);
  const no = 'LOS-' + String(wib.getUTCFullYear()).slice(2) + String(wib.getUTCMonth() + 1).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  let id = newId();
  // boleh pakai id dari kalkulator yang sudah ada (pengajuan lama dimasukkan ke LOS)
  if (b.id && ID_RE.test(String(b.id))) { if (await getLos(env, b.id)) return json({ error: 'Pengajuan ini sudah ada di LOS.' }, 409); id = b.id; }
  const atur = hak(data.user).penugasan;
  // yang tidak berhak menugaskan (mis. AO) otomatis jadi AO pengajuannya sendiri; CA ditentukan belakangan
  const ao = atur ? (await orang(env, b.ao) || (data.user.jab === 'AO' ? { u: data.user.u, nama: data.user.nama, jab: 'AO' } : null)) : { u: data.user.u, nama: data.user.nama, jab: data.user.jab };
  const x = {
    id, no, dibuat: now.toISOString(), up: now.toISOString(), by: data.user.u, byNama: data.user.nama,
    ao, ca: atur ? await orang(env, b.ca) : null,
    pemohon: bersihPemohon(b.pemohon), kredit: bersihKredit(b.kredit),
    tahap: 'masuk', status: 'proses', alasan: '', fin: 0,
    jalur: { masuk: { mulai: now.toISOString() } }, isi: {}, docs: [], ev: [],
  };
  const err = cekData(x); if (err) return json({ error: err }, 400);
  if (!x.ao) return json({ error: 'Pilih AO pemilik data.' }, 400);
  event(x, data.user, 'Pengajuan dibuat', `${x.no} · AO ${x.ao.nama}` + (x.ca ? ` · CA ${x.ca.nama}` : ''));
  await putLos(env, x);
  await syncDashboard(env, x, { st: 'Tahap: Permohonan & berkas' });
  await log(env, data.user, 'LOS baru', `${x.no} ${x.pemohon.nama}`);
  return json({ ok: true, item: x });
}
