// Komite sirkuler online: konfigurasi BWMK, aturan keputusan, penyimpanan kasus.
//   cfg:komite  -> { tiers: [{ max: angka|null, label, anggota: [username] }] }
//   k:<id>      -> kasus komite (value lengkap; metadata ringkas untuk daftar)
//   km:<id>     -> dokumen MAK (HTML) untuk dibaca komite
import { getUser } from './auth.js';
import { dariKomite } from './los.js';
export const KEPUTUSAN = ['Setuju', 'Setuju dengan Syarat', 'Tolak'];
export const RETENSI_MAK_HARI = 14;      // MAK dihapus 14 hari setelah diputus
export const MAKS_TUNGGU_HARI = 30;     // MAK kasus yang belum diputus dihapus setelah 30 hari

export async function getCfg(env) {
  const r = await env.PENGAJUAN.get('cfg:komite');
  const c = r ? JSON.parse(r) : null;
  return c && Array.isArray(c.tiers) ? c : { tiers: [] };
}
export function tierFor(cfg, plafon) {
  const ts = [...cfg.tiers].sort((a, b) => (a.max == null ? Infinity : a.max) - (b.max == null ? Infinity : b.max));
  return ts.find(t => t.max == null || plafon <= t.max) || null;
}
// Aturan sama dengan Kartu komite di kalkulator, diperluas untuk n anggota.
export function hasil(votes, n) {
  const v = Object.values(votes);
  const setuju = v.filter(x => x.keputusan === 'Setuju').length, syarat = v.filter(x => x.keputusan === 'Setuju dengan Syarat').length, tolak = v.filter(x => x.keputusan === 'Tolak').length;
  const dukung = setuju + syarat;
  let kode, label;
  if (setuju === n) { kode = 'setuju'; label = 'DISETUJUI (BULAT)'; }
  else if (tolak > n / 2) { kode = 'tolak'; label = 'TIDAK DISETUJUI'; }
  else if (tolak === 0 && syarat > 0) { kode = 'syarat'; label = 'DISETUJUI DENGAN SYARAT'; }
  else if (dukung > n / 2 && tolak > 0) { kode = 'syarat'; label = 'DISETUJUI DENGAN SYARAT (Mayoritas ' + dukung + '/' + n + ')'; }
  else { kode = 'rapat'; label = 'PERLU RAPAT LANJUTAN'; }
  const pendukung = v.filter(x => x.keputusan !== 'Tolak');
  const plafon = kode === 'tolak' || kode === 'rapat' ? 0 : Math.min(...pendukung.map(x => x.plafon || Infinity));
  const tenor = kode === 'tolak' || kode === 'rapat' ? 0 : Math.min(...pendukung.map(x => x.tenor || Infinity));
  return { kode, label, setuju, syarat, tolak, plafon: isFinite(plafon) ? plafon : 0, tenor: isFinite(tenor) ? tenor : 0 };
}
export const STATUS_LABEL = { menunggu: 'Menunggu suara', setuju: 'Disetujui', syarat: 'Disetujui dgn syarat', tolak: 'Ditolak komite', rapat: 'Perlu rapat lanjutan', ditarik: 'Ditarik' };
export function meta(k) {
  return { id: k.id, n: (k.n || '').slice(0, 60), u: (k.u || '').slice(0, 60), p: k.p, rk: k.rk, ca: (k.ca || '').slice(0, 40), by: k.by, at: k.at,
    status: k.status, need: k.need.map(x => x.u), voted: Object.keys(k.votes), putusAt: k.putusAt || '', ronde: k.ronde || 1 };
}
export async function getKasus(env, id) { const r = await env.PENGAJUAN.get('k:' + id); return r ? JSON.parse(r) : null; }
export async function putKasus(env, k) { await env.PENGAJUAN.put('k:' + k.id, JSON.stringify(k), { metadata: meta(k) }); }
export async function anggotaInfo(env, names) {
  const out = [];
  for (const u of names) { const x = await getUser(env, u); if (x && x.aktif !== false) out.push({ u: x.u, nama: x.nama, jab: x.jab }); }
  return out;
}
// Status di dashboard pengajuan ikut berubah
export async function syncPengajuan(env, k, user) {
  try { await syncP(env, k); } finally { try { await dariKomite(env, k, user); } catch (e) { /* LOS tidak boleh menggagalkan komite */ } }
}
async function syncP(env, k) {
  const raw = await env.PENGAJUAN.get('p:' + k.id); if (!raw) return;
  const rec = JSON.parse(raw);
  const st = k.status === 'menunggu' ? 'Komite online: menunggu (' + Object.keys(k.votes).length + '/' + k.need.length + ')'
    : k.status === 'ditarik' ? rec.st : 'Komite: ' + ({ setuju: 'Disetujui', syarat: 'Disetujui dengan syarat', tolak: 'Tidak disetujui', rapat: 'Perlu rapat lanjutan' }[k.status] || k.status);
  rec.st = String(st).slice(0, 60);
  await env.PENGAJUAN.put('p:' + k.id, JSON.stringify(rec), { metadata: rec });
}
