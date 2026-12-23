// LOS (Loan Origination System) — penyimpanan & aturan tahapan di server.
//   los:<id>        -> pengajuan lengkap (data pemohon, tahapan, isian per tahap, daftar dokumen, timeline)
//                      metadata = ringkasan untuk papan pipeline
//   d:<id>:<docId>  -> isi dokumen (biner), metadata { type }
//   lb:<id>         -> berkas kalkulator (JSON) milik pengajuan ini
//   cfg:los         -> { sla: { masuk: 1, slik: 1, ... } } dalam hari kerja
// id LOS = id pengajuan di Dashboard (p:<id>) dan Komite (k:<id>), jadi ketiganya saling nyambung.
import { getUser } from './auth.js';
import { restru, TAHAP, TAHAP_KEYS, PRODUK, JENIS_PERMOHONAN, JENIS_AGUNAN, STATUS_NIKAH, tahapLabel, cekSop, statusBerkas } from './los-core.js';
export * from './los-core.js';

export const ID_RE = /^[a-z0-9-]{8,64}$/;
export const MAKS_DOK = 40;
export const MAKS_DOK_BYTE = 8 * 1024 * 1024;
export const TIPE_DOK = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAKS_EV = 300;

export const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
// angka rupiah: terima 120000000 atau "120.000.000" / "Rp120.000.000"
export const num = v => { const n = typeof v === 'number' ? Math.round(v) : Number(String(v == null ? '' : v).split(',')[0].replace(/\D/g, '')); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };
export const tglOk = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v).getTime());
export const newId = () => crypto.randomUUID().toLowerCase();

export async function getCfg(env) {
  const r = await env.PENGAJUAN.get('cfg:los');
  const c = r ? JSON.parse(r) : {};
  const sla = {};
  TAHAP.forEach(t => { const v = c.sla && Number(c.sla[t.k]); sla[t.k] = v > 0 && v <= 60 ? v : t.sla; });
  return { sla };
}

export function meta(x) {
  const m = {
    id: x.id, no: x.no, n: str(x.pemohon.nama, 60), us: str(x.pemohon.usaha, 50), p: x.kredit.produk, pl: x.kredit.plafon, tn: x.kredit.tenor,
    ao: x.ao ? x.ao.u : '', aoN: x.ao ? str(x.ao.nama, 40) : '', ca: x.ca ? x.ca.u : '', caN: x.ca ? str(x.ca.nama, 40) : '',
    tahap: x.tahap, status: x.status, mulai: (x.jalur[x.tahap] || {}).mulai || x.dibuat, dibuat: x.dibuat, up: x.up,
    nd: x.docs.length, fin: x.fin || 0, w: cekSop(x).length, bk: (sb => [sb.filter(d => d.st !== 'kurang').length, sb.length])(statusBerkas(x)), jp: x.kredit.jenisPermohonan || 'Baru', sel: x.selesaiAt || '', al: str(x.alasan, 60),
    // tanggal selesai tiap tahap (untuk statistik lama proses)
    j: TAHAP_KEYS.map(k => (x.jalur[k] && x.jalur[k].selesai) ? x.jalur[k].selesai.slice(0, 16) : ''),
  };
  const size = () => new TextEncoder().encode(JSON.stringify(m)).length;
  for (const k of ['n', 'us', 'aoN', 'caN', 'al']) while (size() > 1000 && m[k].length > 8) m[k] = m[k].slice(0, -4);
  return m;
}
export async function getLos(env, id) { const r = await env.PENGAJUAN.get('los:' + id); return r ? JSON.parse(r) : null; }
export async function putLos(env, x) {
  x.up = new Date().toISOString();
  if (x.ev.length > MAKS_EV) x.ev = x.ev.slice(-MAKS_EV);
  await env.PENGAJUAN.put('los:' + x.id, JSON.stringify(x), { metadata: meta(x) });
}
export function event(x, user, a, k) {
  x.ev.push({ t: new Date().toISOString(), u: user ? user.u : 'sistem', n: user ? user.nama : 'Sistem', a: str(a, 60), k: str(k, 600) });
}
export async function orang(env, u) {
  u = String(u || '').toLowerCase(); if (!u) return null;
  const x = await getUser(env, u);
  return x && x.aktif !== false ? { u: x.u, nama: x.nama, jab: x.jab } : null;
}

// Bersihkan data pemohon & kredit dari form
export function bersihPemohon(b, lama) {
  b = b || {}; const o = Object.assign({}, lama || {});
  const set = (k, n) => { if (b[k] !== undefined) o[k] = str(b[k], n); };
  set('jenis', 20); set('nama', 80); set('nik', 20); set('hp', 20); set('alamat', 200); set('usaha', 80); set('bidang', 80); set('lamaUsaha', 30); set('pekerjaan', 60);
  if (!['Perorangan', 'Badan usaha'].includes(o.jenis)) o.jenis = 'Perorangan';
  if (b.tipe !== undefined) o.tipe = ['Pengusaha', 'Karyawan'].includes(b.tipe) ? b.tipe : '';
  if (b.statusNikah !== undefined) o.statusNikah = STATUS_NIKAH.includes(b.statusNikah) ? b.statusNikah : '';
  if (b.tglLahir !== undefined) o.tglLahir = tglOk(b.tglLahir) ? b.tglLahir : '';
  o.nik = (o.nik || '').replace(/\D/g, ''); o.hp = (o.hp || '').replace(/[^\d+]/g, '');
  return o;
}
export function bersihKredit(b, lama) {
  b = b || {}; const o = Object.assign({}, lama || {});
  if (b.produk !== undefined) o.produk = PRODUK[b.produk] ? b.produk : '';
  if (b.plafon !== undefined) o.plafon = num(b.plafon);
  if (b.tenor !== undefined) o.tenor = Math.min(360, num(b.tenor));
  ['tujuan', 'agunan'].forEach(k => { if (b[k] !== undefined) o[k] = str(b[k], 200); });
  if (b.jenisPermohonan !== undefined) o.jenisPermohonan = JENIS_PERMOHONAN.includes(b.jenisPermohonan) ? b.jenisPermohonan : 'Baru';
  if (b.jenisAgunan !== undefined) o.jenisAgunan = JENIS_AGUNAN.includes(b.jenisAgunan) ? b.jenisAgunan : '';
  if (!o.jenisPermohonan) o.jenisPermohonan = 'Baru';
  if (b.taksiran !== undefined) o.taksiran = num(b.taksiran);
  return o;
}
export function cekData(x) {
  if (!x.pemohon.nama) return 'Nama pemohon wajib diisi.';
  if (x.pemohon.jenis !== 'Badan usaha' && !x.pemohon.statusNikah) return 'Pilih status perkawinan (menentukan berkas pasangan).';
  if (x.pemohon.nik && x.pemohon.nik.length !== 16) return 'NIK harus 16 digit (atau kosongkan dulu).';
  if (!x.kredit.produk) return 'Pilih produk kredit.';
  if (!(x.kredit.plafon > 0)) return 'Plafon yang diajukan wajib diisi.';
  if (!(x.kredit.tenor > 0)) return 'Tenor wajib diisi.';
  if (!x.kredit.jenisAgunan) return 'Pilih jenis agunan (atau "Tanpa agunan").';
  return '';
}

// Pindah tahap
export function maju(x, user, catatan) {
  const i = TAHAP_KEYS.indexOf(x.tahap), now = new Date().toISOString();
  x.jalur[x.tahap] = Object.assign({}, x.jalur[x.tahap], { selesai: now, oleh: user ? user.u : 'sistem' });
  if (i === TAHAP_KEYS.length - 1) { x.status = 'cair'; x.selesaiAt = now; event(x, user, tahapLabel(x.tahap) + ' selesai', catatan || ''); return; }
  const next = TAHAP_KEYS[i + 1];
  x.jalur[next] = { mulai: now };
  event(x, user, tahapLabel(x.tahap) + ' selesai → ' + tahapLabel(next), catatan || '');
  x.tahap = next;
}
export function akhiri(x, user, status, alasan) {
  x.status = status; x.alasan = str(alasan, 300); x.selesaiAt = new Date().toISOString();
  event(x, user, (status === 'tolak' ? 'Ditolak' : 'Batal / mundur') + ' di tahap ' + tahapLabel(x.tahap), alasan);
}

// Ringkasan di Dashboard (p:<id>) ikut diperbarui. Hanya data ringkas, tanpa NIK/telepon/alamat.
export async function syncDashboard(env, x, opt = {}) {
  const raw = await env.PENGAJUAN.get('p:' + x.id);
  const prev = raw ? JSON.parse(raw) : null;
  const rec = prev || { id: x.id, n: '', u: '', p: '', ca: '', ao: '', pl: 0, rk: 0, st: '', no: '', sm: '', smAt: '', a: [], by: x.by, dibuat: x.dibuat };
  rec.n = str(x.pemohon.nama, 80); rec.u = str(x.pemohon.usaha, 80); rec.pl = x.kredit.plafon;
  if (!prev || !prev.p) rec.p = PRODUK[x.kredit.produk] || '';
  if (x.ao) rec.ao = str(x.ao.nama, 60);
  if (x.ca && !rec.ca) rec.ca = str(x.ca.nama, 60);
  if (!rec.no) rec.no = x.no;
  if (opt.st) rec.st = str(opt.st, 60);
  else if (!prev || /^(LOS|Tahap): /.test(prev.st || '') || !prev.st) rec.st = 'Tahap: ' + tahapLabel(x.tahap);
  const SM = { cair: 'Dicairkan', tolak: 'Ditolak', batal: 'Batal / Mundur' };
  if (restru(x)) SM.cair = 'Restrukturisasi berlaku'; // bukan pencairan baru, jangan ikut angka Dicairkan
  if (SM[x.status]) { if (rec.sm !== SM[x.status]) { rec.sm = SM[x.status]; rec.smAt = new Date().toISOString(); } }
  else if (opt.buka && ['Dicairkan', 'Restrukturisasi berlaku', 'Ditolak', 'Batal / Mundur'].includes(rec.sm)) { rec.sm = ''; rec.smAt = ''; }
  rec.up = new Date().toISOString();
  const size = () => new TextEncoder().encode(JSON.stringify(rec)).length;
  for (const k of ['u', 'n', 'st', 'ca', 'ao', 'p', 'no', 'by']) { while (size() > 940 && String(rec[k] || '').length > 12) rec[k] = rec[k].slice(0, -4); }
  while (size() > 940 && rec.a && rec.a.length > 1) rec.a.shift();
  await env.PENGAJUAN.put('p:' + x.id, JSON.stringify(rec), { metadata: rec });
}

// Dipanggil dari kalkulator (Simpan berkas / Generate MAK): MAK dibuat -> tahap Analisa selesai, lanjut ke Opini MR & Kepatuhan
export async function dariKalkulator(env, id, user, b) {
  const x = await getLos(env, id); if (!x || x.status !== 'proses') return;
  if (x.tahap === 'analisa' && /^MAK dibuat/.test(String(b.st || ''))) {
    x.isi.analisa = Object.assign({}, x.isi.analisa, { rk: num(b.rk), otomatis: true });
    maju(x, user, 'MAK dibuat di kalkulator' + (num(b.rk) ? ' · rekomendasi Rp' + num(b.rk).toLocaleString('id-ID') : ''));
    await putLos(env, x);
  }
}
// Dipanggil setiap kasus komite online berubah (diajukan, suara masuk, diputus, ditarik)
export async function dariKomite(env, k, user) {
  const x = await getLos(env, k.id); if (!x || x.status !== 'proses') return;
  const ronde = k.ronde || 1, lastR = x.isi.komite && x.isi.komite.ronde;
  let ubah = false;
  if (k.status === 'menunggu') {
    if (x.tahap === 'komite' && lastR !== ronde && !(x.isi.komite && x.isi.komite.diajukanR === ronde)) {
      x.isi.komite = Object.assign({}, x.isi.komite, { diajukanR: ronde });
      event(x, user, 'Diajukan ke Komite Online' + (ronde > 1 ? ' (ronde ' + ronde + ')' : ''), (k.need || []).map(a => a.nama).join(', ')); ubah = true;
    }
  } else if (x.tahap === 'komite' && ['setuju', 'syarat', 'tolak', 'rapat'].includes(k.status) && lastR !== ronde) {
    const h = k.hasil || {};
    x.isi.komite = { ronde, online: true, keputusan: h.label || k.status, plafon: h.plafon || 0, tenor: h.tenor || 0, tgl: (k.putusAt || '').slice(0, 10), diajukanR: ronde };
    if (k.status === 'setuju' || k.status === 'syarat') {
      x.fin = h.plafon || 0;
      const syarat = Object.values(k.votes || {}).filter(v => v.keputusan === 'Setuju dengan Syarat').map(v => v.nama + ': ' + v.catatan).join(' | ');
      maju(x, null, 'Komite Online: ' + (h.label || '') + ' · plafon Rp' + (h.plafon || 0).toLocaleString('id-ID') + ' / ' + (h.tenor || 0) + ' bln' + (syarat ? ' · Syarat: ' + syarat : ''));
    } else if (k.status === 'tolak') {
      akhiri(x, null, 'tolak', 'Tidak disetujui Komite Online');
    } else event(x, null, 'Komite Online: perlu rapat lanjutan', 'Putuskan lewat rapat, lalu isi hasilnya di tahap Komite.');
    ubah = true;
  } else if (k.status === 'ditarik' && x.tahap === 'komite' && x.isi.komite && x.isi.komite.diajukanR === ronde && !x.isi.komite.ditarikR) {
    x.isi.komite.ditarikR = ronde; event(x, user, 'Pengajuan komite online ditarik', ''); ubah = true;
  }
  if (ubah) { await putLos(env, x); if (x.status !== 'proses') await syncDashboard(env, x); }
}
