// Inti LOS yang dipakai bersama oleh server (Pages Functions) dan halaman browser.
// Tidak boleh ada import / akses ke penyimpanan di file ini.
// Tahapan & SLA mengikuti SOP BK-002-1 "Prosedur Pemberian Kredit" (SLA ditetapkan 20 Mei 2026).
export const TAHAP = [
  { k: 'masuk',   label: 'Permohonan & berkas', oleh: 'AO / CS',                 sla: 3, sop: 'Pemberkasan data primer maks 3 HK sejak permohonan diterima' },
  { k: 'slik',    label: 'SLIK & screening',    oleh: 'Adm Kredit · IT · PE Bisnis', sla: 1, sop: 'Permintaan & hasil SLIK maks 1 HK sejak berkas diterima IT' },
  { k: 'survey',  label: 'Survey',              oleh: 'Tim survey',              sla: 3, sop: 'Survey maks 3 HK setelah data primer lengkap' },
  { k: 'analisa', label: 'Analisa & usulan',    oleh: 'CA · PE Bisnis',          sla: 3, sop: 'Analisa keuangan & usulan PE Bisnis maks 3 HK dari tanggal survey' },
  { k: 'mr',      label: 'Opini MR & Kepatuhan', oleh: 'MR & Kepatuhan',         sla: 2, sop: 'Opini MR & Kepatuhan maks 2 HK' },
  { k: 'komite',  label: 'Komite kredit',       oleh: 'Komite',                  sla: 1, sop: 'Komite maks 1 HK dari opini MR & Kepatuhan' },
  { k: 'sppk',    label: 'SPPK',                oleh: 'Adm Kredit & Legal',      sla: 2, sop: 'SPPK maks 2 HK dari hasil komite' },
  { k: 'akad',    label: 'Akad',                oleh: 'Direksi · Adm Kredit',    sla: 5, sop: 'Jadwal akad mengikuti notaris (± 1 minggu, BK-002-6)' },
  { k: 'cair',    label: 'Pencairan',           oleh: 'PE Operasional · Teller', sla: 1, sop: 'BK-002-7: PE Operasional verifikasi & tanda tangan perintah bayar' },
];
export const TAHAP_KEYS = TAHAP.map(t => t.k);
export const SOP_TARGET = { dari: 'survey', sampai: 'sppk', hari: 11 }; // "Total proses kredit maks 11 HK" (survey s/d SPPK)
export const STATUS = { proses: 'Dalam proses', cair: 'Dicairkan', tolak: 'Ditolak', batal: 'Batal / mundur' };
export const PRODUK = { modal_kerja: 'Modal Kerja', multiguna: 'Multiguna / Konsumtif', bedah_hutang: 'Bedah Hutang', tanpa_jaminan: 'Tanpa Jaminan (KTA)', korporat: 'Korporat' };
export const JENIS_PERMOHONAN = ['Baru', 'Repeat order', 'Top-up', 'Take over', 'Restrukturisasi'];
export const restru = x => !!(x && x.kredit && x.kredit.jenisPermohonan === 'Restrukturisasi');
export const JENIS_AGUNAN = ['Sertipikat (SHM/SHGB)', 'BPKB mobil', 'BPKB motor', 'Emas / logam mulia', 'Deposito', 'Tanpa agunan', 'Lainnya'];
export const KOL = ['Tidak ada fasilitas', '1 - Lancar', '2 - DPK', '3 - Kurang lancar', '4 - Diragukan', '5 - Macet'];
export const OPINI_MR = ['Mendukung', 'Mendukung dengan catatan', 'Tidak mendukung'];
export const PENGIKATAN = ['APHT', 'SKMHT', 'SKMHT + APHT', 'Fidusia', 'Gadai / blokir', 'Tanpa pengikatan'];
// Persyaratan kredit (form "Persyaratan Kredit" retail & daftar data pengajuan a.n. PT)
// g = kelompok, p = hanya kalau pemohon menikah (pasangan), slik = wajib sebelum minta SLIK (BK-004-2)
export const DOK = {
  mohonRestru: { l: 'Surat permohonan restrukturisasi', g: 'Restrukturisasi' },
  ktp:        { l: 'KTP pemohon', g: 'Identitas', slik: 1 },
  ktpPas:     { l: 'KTP pasangan (suami/istri)', g: 'Identitas', p: 1 },
  kk:         { l: 'Kartu Keluarga', g: 'Identitas', slik: 1 },
  nikah:      { l: 'Surat nikah / akta perkawinan', g: 'Identitas', p: 1, slik: 1 },
  pasFoto:    { l: 'Pas foto 3x4 pemohon & pasangan', g: 'Identitas' },
  npwp:       { l: 'NPWP pemohon', g: 'Identitas' },
  skPegawai:  { l: 'SK pengangkatan pegawai tetap', g: 'Penghasilan' },
  sket:       { l: 'Surat keterangan kerja (asli, terbaru)', g: 'Penghasilan' },
  slip:       { l: 'Slip gaji 3 bulan terakhir', g: 'Penghasilan' },
  rk3:        { l: 'Rekening koran tabungan 3 bulan terakhir', g: 'Penghasilan' },
  legalUsaha: { l: 'Legalitas usaha (NIB / SKU / SIUP)', g: 'Penghasilan' },
  rk6:        { l: 'Rekening koran usaha 6 bulan terakhir', g: 'Keuangan' },
  lapUsaha:   { l: 'Catatan / laporan keuangan usaha', g: 'Keuangan' },
  ptPengurus: { l: 'KTP & NPWP seluruh Dewan Komisaris dan Direksi', g: 'Legalitas PT', slik: 1 },
  ptPS:       { l: 'KTP & NPWP seluruh pemegang saham', g: 'Legalitas PT' },
  ptNpwp:     { l: 'NPWP PT', g: 'Legalitas PT', slik: 1 },
  ptNib:      { l: 'NIB', g: 'Legalitas PT' },
  ptAkta:     { l: 'Akta pendirian s/d akta perubahan terbaru + SK Menkumham', g: 'Legalitas PT', slik: 1 },
  lk6:        { l: 'Laporan keuangan 6 bulan terakhir (neraca & laba/rugi)', g: 'Keuangan' },
  lk3:        { l: 'Laporan keuangan 3 tahun terakhir', g: 'Keuangan' },
  shm:        { l: 'Sertipikat jaminan', g: 'Agunan' },
  imb:        { l: 'IMB / PBG', g: 'Agunan' },
  sppt:       { l: 'SPPT PBB tahun berjalan', g: 'Agunan' },
  stts:       { l: 'STTS PBB (bukti bayar PBB)', g: 'Agunan' },
  listrik:    { l: 'Bukti bayar listrik terbaru', g: 'Agunan' },
  pemilikJam: { l: 'KTP, KK, akta nikah & NPWP pemilik jaminan dan pasangan', g: 'Agunan' },
  bpkb:       { l: 'BPKB', g: 'Agunan' },
  stnk:       { l: 'STNK', g: 'Agunan' },
  faktur:     { l: 'Faktur / kwitansi pembelian kendaraan', g: 'Agunan' },
  sertNik:    { l: 'Sertifikat NIK kendaraan', g: 'Agunan' },
  emas:       { l: 'Surat / kwitansi pembelian emas', g: 'Agunan' },
  bilyet:     { l: 'Bilyet / rekening deposito', g: 'Agunan' },
};
// Daftar berkas yang dibutuhkan untuk satu pengajuan
export function daftarBerkas(x) {
  const p = x.pemohon || {}, k = x.kredit || {}, ja = k.jenisAgunan || '';
  const nikah = p.statusNikah === 'Menikah';
  let ks;
  if (p.jenis === 'Badan usaha') ks = ['ptPengurus', 'ptPS', 'ptNpwp', 'ptNib', 'ptAkta', 'rk6', 'lk6', 'lk3'];
  else {
    ks = ['ktp', 'ktpPas', 'kk', 'nikah', 'pasFoto', 'npwp'].filter(c => !DOK[c].p || nikah);
    ks = ks.concat(p.tipe === 'Karyawan' ? ['skPegawai', 'sket', 'slip', 'rk3'] : ['legalUsaha', 'rk6', 'lapUsaha']);
  }
  if (/Sertipikat/.test(ja)) ks = ks.concat(['shm', 'imb', 'sppt', 'stts', 'listrik'], p.jenis === 'Badan usaha' ? ['pemilikJam'] : []);
  else if (/BPKB/.test(ja)) ks = ks.concat(['bpkb', 'stnk', 'faktur', 'sertNik'], p.jenis === 'Badan usaha' ? ['pemilikJam'] : []);
  else if (/Emas/.test(ja)) ks.push('emas');
  else if (/Deposito/.test(ja)) ks.push('bilyet');
  if (restru(x)) ks.unshift('mohonRestru'); // BK-002-29
  return ks.map(c => Object.assign({ k: c }, DOK[c]));
}
// Status tiap berkas: ada (sudah diunggah) / fisik (ada di map fisik) / na (tidak berlaku) / kurang
export function statusBerkas(x) {
  const up = new Set((x.docs || []).map(d => d.jenis)), tanda = x.berkas || {};
  return daftarBerkas(x).map(d => Object.assign(d, { st: up.has(d.l) ? 'ada' : (tanda[d.k] === 'fisik' || tanda[d.k] === 'na') ? tanda[d.k] : 'kurang' }));
}
export const dokWajibSlik = x => statusBerkas(x).filter(d => d.slik);
export const JENIS_DOK = [...new Set(Object.values(DOK).map(d => d.l).concat(['Foto survey', 'Foto agunan', 'Cek fisik kendaraan (gesek rangka/mesin)', 'SPPK', 'Dokumentasi akad', 'Lainnya']))];
export const STATUS_NIKAH = ['Menikah', 'Belum menikah', 'Cerai'];
// Siapa yang boleh memutuskan di tahap tertentu (Admin selalu boleh). Selain ini: semua staf boleh mengisi.
export const WEWENANG = {
  slik: ['PE Bisnis', 'Direksi'],          // BK-002-1: PE Bisnis memutuskan terima/tolak & menentukan survey
  mr: ['MR & Kepatuhan', 'Direksi'],
  komite: ['Direksi', 'PE Bisnis'],         // hasil rapat komite tatap muka
  cair: ['PE Operasional', 'Direksi'],      // BK-002-7
  tolak: ['PE Bisnis', 'Direksi'],
};
export const boleh = (user, apa) => !!user && (user.role === 'admin' || (WEWENANG[apa] || []).includes(user.jab));
export const tahapLabel = k => (TAHAP.find(t => t.k === k) || {}).label || k;
// Pelaksana survey menurut nominal (BK-002-4, 12 Feb 2025)
export const pelaksanaSurvey = pl => pl <= 50e6 ? 'Analis Kredit' : pl <= 100e6 ? 'Analis Kredit dan/atau PE Kredit' : 'Analis Kredit dan/atau PE Kredit bersama Direksi yang membawahi kredit';
// Jenis pengikatan menurut kebijakan (BK-001-5, BK-001-6, BK-002-25)
export function saranPengikatan(jenisAgunan, plafon) {
  if (/Sertipikat/.test(jenisAgunan || '')) return plafon > 30e6 ? 'APHT (kredit > Rp30 jt)' : 'SKMHT dan/atau APHT (kredit Rp5–30 jt)';
  if (/BPKB/.test(jenisAgunan || '')) return 'Fidusia';
  if (/Emas/.test(jenisAgunan || '')) return 'Fidusia';
  return '';
}

const BLACKLIST_LOKASI = ['gabus', 'babelan', 'tambelang', 'sukatani', 'pebayuran', 'selang', 'serang', 'cibarusah', 'kp. jati', 'kp jati', 'kampung jati', 'wangkal'];
const PROFESI_KHUSUS = ['pekerja lepas', 'freelance', 'ormas', 'public figure', 'artis', 'selebgram', 'entertain', 'media', 'wartawan', 'pengacara', 'advokat', 'jaksa', 'mlm', 'pns', 'asn', 'tni', 'polisi', 'polri'];
// Cek kesesuaian dengan SOP/kebijakan. Hasilnya peringatan, bukan penolakan otomatis.
export function cekSop(x, now = Date.now()) {
  const p = x.pemohon || {}, k = x.kredit || {}, out = [];
  const add = (t, ref) => out.push({ t, ref });
  const tenor = k.tenor || 0, pl = k.plafon || 0, ja = k.jenisAgunan || '';
  if (/Emas/.test(ja)) {
    if (tenor > 3) add('Kredit agunan emas maksimal 3 bulan.', 'BK-002-25');
    if (pl > 30e6) add('Kredit agunan emas maksimal Rp30.000.000.', 'BK-002-25');
  } else if (tenor > 60 && !restru(x)) add('Tenor kredit baru maksimal 5 tahun (60 bulan).', 'BK-002-18');
  if (k.taksiran && pl) {
    const ltv = /Emas/.test(ja) ? 0.7 : 0.7;
    if (/Sertipikat|BPKB|Emas/.test(ja) && pl > k.taksiran * ltv) add('Plafon ' + Math.round(pl / k.taksiran * 100) + '% dari taksiran agunan (maks 70%' + (/Emas/.test(ja) ? '; logam mulia 90%' : '') + ').', /Sertipikat/.test(ja) ? 'BK-002-12 / BK-001-7' : /Emas/.test(ja) ? 'BK-002-25' : 'BK-001-7');
  }
  if (p.tglLahir && tenor) {
    const umur = (now - new Date(p.tglLahir).getTime()) / (365.25 * 86400e3), lunas = umur + tenor / 12;
    const maks = /Emas/.test(ja) ? 65 : p.tipe === 'Karyawan' ? 56 : 60;
    if (lunas > maks) add('Usia saat lunas ±' + Math.floor(lunas) + ' tahun (maks ' + maks + ' tahun untuk ' + (/Emas/.test(ja) ? 'kredit emas' : p.tipe === 'Karyawan' ? 'karyawan' : 'pengusaha') + ').', /Emas/.test(ja) ? 'BK-002-25' : 'BK-002-2 / BK-002-12');
  }
  const alamat = ((p.alamat || '') + ' ' + (k.agunan || '')).toLowerCase();
  const bl = BLACKLIST_LOKASI.filter(w => new RegExp('(^|[^a-z])' + w.replace('.', '\\.') + '([^a-z]|$)').test(alamat));
  if (bl.length && /Sertipikat/.test(ja)) add('Lokasi menyebut wilayah "black list" agunan sertipikat (' + bl.join(', ') + '). Pastikan lokasinya.', 'BK-002-12');
  else if (bl.length) add('Alamat menyebut wilayah ' + bl.join(', ') + ' (black list untuk agunan sertipikat). Cek ulang.', 'BK-002-12');
  const prof = ((p.bidang || '') + ' ' + (p.pekerjaan || '')).toLowerCase();
  const pk = PROFESI_KHUSUS.filter(w => new RegExp('(^|[^a-z])' + w + '([^a-z]|$)').test(prof));
  if (pk.length) add('Profesi termasuk "kategori khusus" (' + pk.join(', ') + ').', 'BK-002-12');
  if (k.jenisPermohonan === 'Take over' && pl > 100e6) add('Take over di atas Rp100 jt wajib persetujuan Direksi.', 'BK-002-35');
  if (k.jenisPermohonan === 'Top-up') add('Top-up: sisa kredit maks ½ tenor, tanpa tunggakan (maks DPK), agunan & cash flow cukup.', 'BK-002-21');
  if (restru(x)) {
    add('Restrukturisasi: wajib persetujuan Direksi dan Komite Kredit; kantor cabang juga persetujuan Kantor Pusat.', 'BK-001-3 / BK-002-29');
    if (/Tanpa agunan/.test(ja)) add('Restrukturisasi mensyaratkan agunan yang masih bernilai dan bisa diambil alih.', 'BK-001-3');
  }
  if (k.produk === 'tanpa_jaminan') add('KTA perorangan: usaha minimal 3 tahun, program KTA kewenangan Direksi.', 'BK-002-19');
  return out;
}

const WIB = 7 * 3600e3;
// Hari kerja (Senin–Jumat, WIB) yang sudah lewat sejak `dari` sampai `sampai`, dihitung per jam.
export function hariKerja(dariIso, sampaiMs = Date.now()) {
  const a = new Date(dariIso).getTime(); if (!isFinite(a) || sampaiMs <= a) return 0;
  let n = 0, t = a;
  const step = 3600e3, maxJam = 24 * 400;
  for (let i = 0; t < sampaiMs && i < maxJam; i++, t += step) {
    const d = new Date(t + WIB).getUTCDay();
    if (d !== 0 && d !== 6) n += Math.min(step, sampaiMs - t);
  }
  return n / 86400e3;
}
// Status SLA tahap berjalan: ok / dekat (>=75%) / lewat
export function slaInfo(mulaiIso, slaHari, sampaiMs = Date.now()) {
  const h = hariKerja(mulaiIso, sampaiMs);
  const s = slaHari > 0 ? slaHari : 1;
  return { hari: h, sla: s, lewat: h > s, dekat: h <= s && h >= s * 0.75, kode: h > s ? 'lewat' : (h >= s * 0.75 ? 'dekat' : 'ok') };
}
export const fmtHari = h => h < 1 ? Math.max(0, Math.round(h * 24)) + ' jam' : (Math.round(h * 10) / 10).toLocaleString('id-ID') + ' hk';
