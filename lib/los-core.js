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
export const JENIS_PERMOHONAN = ['Baru', 'Repeat order', 'Top-up', 'Take over'];
export const JENIS_AGUNAN = ['Sertipikat (SHM/SHGB)', 'BPKB mobil', 'BPKB motor', 'Emas / logam mulia', 'Deposito', 'Tanpa agunan', 'Lainnya'];
export const KOL = ['Tidak ada fasilitas', '1 - Lancar', '2 - DPK', '3 - Kurang lancar', '4 - Diragukan', '5 - Macet'];
export const OPINI_MR = ['Mendukung', 'Mendukung dengan catatan', 'Tidak mendukung'];
export const PENGIKATAN = ['APHT', 'SKMHT', 'SKMHT + APHT', 'Fidusia', 'Gadai / blokir', 'Tanpa pengikatan'];
export const JENIS_DOK = ['KTP pemohon', 'KTP pasangan', 'Kartu Keluarga', 'Surat nikah / cerai', 'NPWP', 'PBB + bukti bayar (STTS)', 'Rekening listrik',
  'Legalitas usaha (NIB/SIUP/Akta)', 'Keterangan penghasilan / slip gaji', 'Rekening koran / mutasi', 'Dokumen agunan (SHM/BPKB/dll)',
  'Foto survey', 'Foto agunan', 'Cek fisik kendaraan (gesek rangka/mesin)', 'SPPK', 'Dokumentasi akad', 'Lainnya'];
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
// Dokumen minimal sebelum minta SLIK (BK-004-2: KTP, KK, buku nikah; badan usaha: KTP pengurus + legalitas)
export const dokWajibSlik = x => x.pemohon.jenis === 'Badan usaha' ? ['KTP pemohon', 'Legalitas usaha (NIB/SIUP/Akta)'] : ['KTP pemohon', 'Kartu Keluarga'];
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
  } else if (tenor > 60) add('Tenor kredit baru maksimal 5 tahun (60 bulan).', 'BK-002-18');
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
