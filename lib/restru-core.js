// Analisa Restrukturisasi Kredit: hitungan skema, kelayakan, kolektibilitas, PPKA, dan pembanding eksekusi agunan.
// Dipakai halaman /restrukturisasi dan uji Node. Tidak boleh ada import / akses penyimpanan di file ini.
// Dasar: POJK 1 Tahun 2024 (Kualitas Aset BPR) Pasal 13, 19, 20, 29-34; SOP BK-001-3 dan BK-002-29 (Restrukturisasi Kredit), BK-002-18, BK-001-2.
// Angka bertanda USULAN bukan dari POJK / SOP dan bisa diubah Direksi.

// Ukuran sama dengan Kalkulator Analisa Kredit (pengusaha: DSCR; karyawan: sisa penghasilan; coverage agunan), batasnya dilonggarkan
// khusus restrukturisasi (arahan Direksi 23 Des 2026). Angka longgarnya usulan. Di bawah DSCR 1 tetap tidak lolos: POJK 1/2024 Pasal 29
// mensyaratkan debitur mampu membayar setelah restrukturisasi.
export const STANDAR = { dscr: 1.25, sisa: 0, dsr: 0.40, cc: 1.00, tenor: 60 };   // kredit baru, dari kalkulator & BK-002-18
export const LONGGAR = { dscr: 1.10, dscrMin: 1.00, sisa: 0, sisaTol: 500000, dsr: 0.50, cc: 0.70 };
export const BUNGA_LANTAI = 1;       // usulan: bunga terendah (% per bulan) yang dicoba skema otomatis
export const TENOR_MAKS_AUTO = 60;   // skema otomatis tidak melewati 60 bulan (BK-002-18 untuk kredit baru; restrukturisasi mengikuti keputusan Komite)
export const EKSEKUSI = { biaya: 10, bulan: 12 }; // usulan: biaya eksekusi %, lama proses

export const KOL = { 1: 'Lancar', 2: 'Dalam Perhatian Khusus', 3: 'Kurang Lancar', 4: 'Diragukan', 5: 'Macet' };
export const PPKA_TARIF = { 1: 0.005, 2: 0.03, 3: 0.10, 4: 0.50, 5: 1 }; // POJK 1/2024 Pasal 19
export const METODE = { flat: 'Angsuran tetap (flat)', anuitas: 'Anuitas (bunga efektif)', bunga: 'Bunga berjalan (pokok di akhir)' };
// lik = nilai likuidasi % dari nilai pasar (tanah 60%, kendaraan 70%, tunai 100% sama dengan kalkulator; lainnya usulan).
// Bobot agunan pengurang PPKA (POJK 1/2024 Pasal 20). g = kelompok penyusutan setelah macet: tanah (2 & 4 tahun), kendaraan (1 & 2 tahun)
export const AGUNAN = {
  ht:        { l: 'Tanah/bangunan bersertipikat, sudah Hak Tanggungan', bobot: 0.8, lik: 60, g: 'tanah', dasar: 'Nilai Hak Tanggungan' },
  tanpaHt:   { l: 'Tanah/bangunan bersertipikat, belum Hak Tanggungan', bobot: 0.6, lik: 60, g: 'tanah', dasar: 'NJOP atau nilai penilai independen' },
  girik:     { l: 'Tanah girik / letter C / petok D', bobot: 0.5, lik: 50, g: 'tanah', dasar: 'NJOP atau nilai penilai independen' },
  kios:      { l: 'Kios / los / lapak dengan surat kuasa menjual notaris', bobot: 0.5, lik: 50, g: 'tanah', dasar: 'Nilai pasar' },
  kendaraan: { l: 'Kendaraan / mesin, sudah fidusia', bobot: 0.5, lik: 70, g: 'kendaraan', dasar: 'Nilai fidusia' },
  emas:      { l: 'Emas perhiasan', bobot: 0.85, lik: 70, g: 'tanah', dasar: 'Nilai pasar' },
  tunai:     { l: 'Tabungan / deposito / logam mulia diblokir', bobot: 1, lik: 100, g: '', dasar: 'Saldo atau nilai yang diblokir' },
  lain:      { l: 'Lainnya / belum diikat (tidak mengurangi PPKA)', bobot: 0, lik: 50, g: '', dasar: '-' },
};
export const SEBAB = ['Omzet / usaha turun', 'Gagal bayar dari pelanggan usaha', 'Sakit / musibah keluarga', 'Bencana / kebakaran / kehilangan', 'Kehilangan pekerjaan / penghasilan berkurang', 'Terlalu banyak utang di tempat lain', 'Musiman / siklus usaha', 'Lainnya'];
export const NILAI = { baik: 'Baik', cukup: 'Cukup', kurang: 'Kurang' };
export const PERLAKUAN = { bayar: 'Dibayar lunas di muka', kapital: 'Dijadikan pokok baru', cicil: 'Dicicil tanpa bunga', hapus: 'Dihapus (keringanan)' };
export const CEK = [
  { k: 'permohonan', l: 'Surat permohonan restrukturisasi dari debitur', ref: 'BK-002-29' },
  { k: 'pengkinian', l: 'Dokumen dan data debitur sudah diperbarui', ref: 'BK-002-29' },
  { k: 'survey', l: 'Survey dan analisa baru atas kemampuan debitur', ref: 'BK-002-29' },
  { k: 'agunanAda', l: 'Agunan sudah dicek: ada, dikuasai, dan bisa dieksekusi', ref: 'BK-001-3' },
  { k: 'bebasBenturan', l: 'Pengusul dan pemutus tidak punya benturan kepentingan dengan debitur', ref: 'POJK 1/2024 Pasal 30 ayat (2)' },
  { k: 'bukanKosmetik', l: 'Tujuannya bukan hanya menghindari penurunan kualitas kredit, kenaikan PPKA, atau penghentian bunga akrual', ref: 'POJK 1/2024 Pasal 30 ayat (1)' },
];
export const LANGKAH = [
  'Kantor cabang: minta persetujuan Kantor Pusat (Komite Pusat / Direksi).',
  'Terbitkan surat persetujuan restrukturisasi, ditandatangani debitur bila setuju.',
  'Debitur menandatangani surat pernyataan kesanggupan dan surat lain sesuai perjanjian kredit (termasuk pasangan dan pemilik jaminan).',
  'Tanda tangani addendum perjanjian kredit yang merujuk perjanjian sebelumnya; cek apakah pengikatan agunan dan asuransi perlu disesuaikan.',
  'Ubah jadwal di core banking dan laporkan status restrukturisasi di SLIK.',
  'Pantau tiap bulan. Kolektibilitas baru bisa naik ke Lancar setelah 3 kali periode pembayaran berturut-turut tanpa tunggakan.',
];

const n = v => { const x = Number(v); return isFinite(x) ? x : 0; };
const jml = (a, f) => a.reduce((t, x) => t + f(x), 0);
export const rp = v => (v < 0 ? '−' : '') + 'Rp' + Math.abs(Math.round(v || 0)).toLocaleString('id-ID');
export const des = (v, d = 2) => (Math.round(n(v) * 10 ** d) / 10 ** d).toLocaleString('id-ID', { maximumFractionDigits: d });

// Kolektibilitas menurut ketepatan pembayaran (POJK 1/2024 Lampiran, kredit dengan angsuran 1 bulan atau lebih)
export function kolHari(hari, hariJT = 0) {
  const a = hari > 360 ? 5 : hari > 180 ? 4 : hari > 90 ? 3 : hari > 30 ? 2 : 1;
  const b = hariJT > 60 ? 5 : hariJT > 30 ? 4 : hariJT > 15 ? 3 : hariJT > 0 ? 2 : 1;
  return Math.max(a, b);
}

// Jadwal per bulan. bunga = % per bulan (flat dari pokok awal; anuitas & bunga berjalan dari sisa pokok). grace = bulan hanya bayar bunga.
export function jadwal({ pokok, tenor, bunga, metode, grace = 0, cicil = 0 }) {
  const N = Math.max(0, Math.round(n(tenor))), g = Math.min(Math.max(0, Math.round(n(grace))), Math.max(0, N - 1)), r = n(bunga) / 100, out = [];
  let sisa = pokok; const m = N - g, pmt = r ? pokok * r / (1 - Math.pow(1 + r, -m)) : pokok / m;
  for (let i = 1; i <= N; i++) {
    const b = (metode === 'flat' ? pokok : sisa) * r;
    let p = 0;
    if (metode === 'bunga') p = i === N ? sisa : 0;
    else if (i > g) p = metode === 'flat' ? pokok / m : pmt - b;
    if (i === N) p = sisa;
    sisa = Math.max(0, sisa - p);
    out.push({ i, pokok: p, bunga: b, cicil: cicil / N, total: p + b + cicil / N, sisa });
  }
  return out;
}
// Bunga efektif per bulan dari kredit lama (untuk nilai kini). Flat dicari dengan bagi dua.
export function efektifBulanan(bunga, metode, tenorAwal) {
  const r = n(bunga) / 100, N = Math.round(n(tenorAwal));
  if (metode !== 'flat' || !r || !N) return r;
  const a = 1 / N + r; let lo = 0, hi = r * 3;
  for (let k = 0; k < 60; k++) { const i = (lo + hi) / 2; ((1 - Math.pow(1 + i, -N)) / i > 1 / a) ? lo = i : hi = i; }
  return (lo + hi) / 2;
}
const nilaiKini = (arus, i) => jml(arus, x => x.total / Math.pow(1 + i, x.i));

export function agunanDiperhitungkan(list, kol, macetBulan) {
  return jml(list || [], a => {
    const d = AGUNAN[a.jenis] || AGUNAN.lain, dasar = n(a.dasar) || n(a.nilai);
    let f = d.bobot;
    if (kol === 5 && d.g) { const [t1, t2] = d.g === 'kendaraan' ? [12, 24] : [24, 48]; f *= macetBulan > t2 ? 0 : macetBulan > t1 ? 0.5 : 1; }
    return dasar * f;
  });
}
// PPKA minimal: Lancar 0,5% (di luar bagian yang dijamin agunan tunai); kol 2-5 dari baki debet setelah dikurangi agunan.
export function ppka(baki, kol, list, macetBulan = 0) {
  const kurang = kol === 1 ? jml((list || []).filter(a => a.jenis === 'tunai'), a => n(a.dasar) || n(a.nilai)) : agunanDiperhitungkan(list, kol, macetBulan);
  return Math.max(0, baki - kurang) * PPKA_TARIF[kol];
}

// Bentuk restrukturisasi (POJK 1/2024 Pasal 29 ayat (2) / BK-002-29)
export function bentuk(lama, s) {
  if (s.tgBunga === 'kapital' && n(lama.tunggBunga) > 0) return 'Penataan kembali';
  const hapus = (s.tgBunga === 'hapus' && n(lama.tunggBunga) > 0) || (s.denda === 'hapus' && n(lama.denda) > 0);
  if (n(s.bunga) !== n(lama.bunga) || s.metode !== lama.metode || hapus) return 'Persyaratan kembali';
  return 'Penjadwalan kembali';
}

export const likuidasi = list => jml(list || [], a => n(a.nilai) * (n(a.lik) || (AGUNAN[a.jenis] || AGUNAN.lain).lik) / 100);

// Penghasilan dengan susunan yang sama seperti kalkulator. pulih = perkiraan laba usaha / gaji setelah masa tenggang (opsional).
export function penghasilan(U) {
  const usaha = U.tipe !== 'Karyawan', pokok = usaha ? n(U.omzet) - n(U.biayaUsaha) : n(U.gaji), susun = v => ({ bruto: v + n(U.tambahan), efektif: v + n(U.tambahan) - n(U.biayaHidup) });
  return { usaha, ada: usaha ? n(U.omzet) > 0 : n(U.gaji) > 0, kini: susun(pokok), pulih: susun(n(U.pulih) > 0 ? n(U.pulih) : pokok) };
}
// Rasio seperti kalkulator: DSCR = penghasilan efektif / total angsuran; sisa = penghasilan efektif - total angsuran; DSR = total angsuran / penghasilan sebelum biaya hidup
const rasio = (p, angs, lain) => { const t = angs + lain; return { dscr: t > 0 ? p.efektif / t : 0, sisa: p.efektif - t, dsr: p.bruto > 0 ? t / p.bruto : 0 }; };
const terburuk = (a, b) => !a ? b : { dscr: Math.min(a.dscr, b.dscr), sisa: Math.min(a.sisa, b.sisa), dsr: Math.max(a.dsr, b.dsr) };
export function nilaiMampu(q, U) {
  if (U.tipe === 'Karyawan') return q.sisa >= LONGGAR.sisa ? 'ok' : q.sisa >= -LONGGAR.sisaTol ? 'cukup' : 'gagal';
  return q.dscr >= (n(U.dscrMin) || LONGGAR.dscr) ? 'ok' : q.dscr >= LONGGAR.dscrMin ? 'cukup' : 'gagal';
}
export const teksMampu = (q, U) => U.tipe === 'Karyawan' ? 'sisa penghasilan ' + rp(q.sisa) + ' (DSR ' + des(q.dsr * 100, 0) + '%)' : 'DSCR ' + des(q.dscr) + '×';

export function hitungSkema(lama, s, usaha, i) {
  const tb = n(lama.tunggBunga), dn = n(lama.denda), pokok = n(lama.sisaPokok) + (s.tgBunga === 'kapital' ? tb : 0);
  const muka = (s.tgBunga === 'bayar' ? tb : 0) + (s.denda === 'bayar' ? dn : 0);
  const cicil = (s.tgBunga === 'cicil' ? tb : 0) + (s.denda === 'cicil' ? dn : 0);
  const j = jadwal({ pokok, tenor: s.tenor, bunga: s.bunga, metode: s.metode, grace: s.grace, cicil });
  if (!j.length || !pokok) return null;
  const g = s.metode === 'bunga' ? 0 : Math.min(n(s.grace), j.length - 1);
  const angsGrace = g > 0 ? j[0].total : 0, angs = j[g].total;
  const ph = penghasilan(usaha), lain = n(usaha.angsLain), H = g > 0 ? ph.pulih : ph.kini;
  const qTenggang = g > 0 ? rasio(ph.kini, angsGrace, lain) : null, qKini = rasio(ph.kini, angs, lain), qNanti = rasio(H, angs, lain), q = terburuk(qTenggang, qNanti);
  const mampu = nilaiMampu(q, usaha), proyeksi = g > 0 && n(usaha.pulih) > 0 && nilaiMampu(qKini, usaha) !== 'ok' && mampu !== 'gagal';
  const bungaLama = jml(jadwal({ pokok, tenor: s.tenor, bunga: lama.bunga, metode: lama.metode, grace: s.grace }), x => x.bunga), bungaBaru = jml(j, x => x.bunga);
  const hapus = (s.tgBunga === 'hapus' ? tb : 0) + (s.denda === 'hapus' ? dn : 0);
  const bungaDilepas = Math.max(0, bungaLama - bungaBaru);
  return { s, bentuk: bentuk(lama, s), pokok, muka, cicil, j, grace: g, angsGrace, angs, angsAkhir: s.metode === 'bunga' ? j[j.length - 1].total : 0,
    qTenggang, qKini, qNanti, q, mampu, proyeksi,
    bungaBaru, bungaDilepas, hapus, keringanan: bungaDilepas + hapus, turun: n(lama.angsuran) - angs, totalTerima: muka + jml(j, x => x.total), pv: muka + nilaiKini(j, i) };
}

// Skema awal otomatis dari data kredit lama & kemampuan bayar sekarang. Semua angka bisa diubah analis.
export function skemaOtomatis(lama, usaha) {
  const i = efektifBulanan(lama.bunga, lama.metode, lama.tenorAwal);
  const sisa = Math.max(6, Math.round(n(lama.tenorAwal) - n(lama.sudahBayar)) || 12), batas = Math.max(TENOR_MAKS_AUTO, sisa);
  const metode = METODE[lama.metode] ? lama.metode : 'flat', dasar = { metode, grace: 0, tgBunga: 'cicil', denda: 'cicil' };
  const uji = (s, std) => { const h = hitungSkema(lama, s, usaha, i); return !!h && h.mampu === 'ok' && (!std || usaha.tipe === 'Karyawan' || h.q.dscr >= STANDAR.dscr); };
  const lolos = s => uji(s);
  // tenor terpendek yang memenuhi standar kredit baru; kalau tidak ada, yang memenuhi batas restrukturisasi
  const cariTenor = s => { for (const std of [true, false]) for (let t = sisa; t <= batas; t++) if (uji({ ...s, tenor: t }, std)) return t; return batas; };
  const lantai = Math.min(n(lama.bunga), BUNGA_LANTAI);
  const a = { ...dasar, nama: 'Perpanjang tenor', bunga: n(lama.bunga) }; a.tenor = cariTenor(a);
  const b = { ...dasar, nama: 'Turun bunga', tenor: sisa, bunga: n(lama.bunga) };
  while (!lolos(b) && b.bunga - 0.1 >= lantai - 1e-9) b.bunga = Math.round((b.bunga - 0.1) * 100) / 100;
  const c = { ...dasar, nama: 'Masa tenggang pokok', bunga: n(lama.bunga), grace: 6, tenor: sisa + 6 };
  const d = { ...dasar, nama: 'Gabungan', bunga: Math.round(Math.max(lantai, n(lama.bunga) - 0.3) * 100) / 100, tgBunga: 'kapital' }; d.tenor = cariTenor(d);
  return [a, b, c, d];
}

// inp: { lama:{plafonAwal,tenorAwal,sudahBayar,bunga(%/bln),metode,angsuran,sisaPokok,tunggPokok,tunggBunga,denda,hari,hariJT,kol,macetBulan,ke},
//        usaha:{sebab,sebabKet,prospek,itikad,tipe,omzet,biayaUsaha,gaji,tambahan,pulih,biayaHidup,angsLain,dscrMin,usia}, agunan:[{jenis,nilai,dasar,lik}],
//        eks:{biaya,bulan}, skema:[...], pilih (indeks), cek:{...}, catatan }
// sisaPokok = baki debet, SUDAH termasuk tunggakan pokok. Karena itu tunggakan pokok hanya informasi dan tidak dijumlahkan lagi.
export function hitung(inp) {
  const L = Object.assign({ metode: 'flat', kol: 1 }, inp.lama), U = Object.assign({}, inp.usaha), ag = inp.agunan || [], ck = inp.cek || {};
  const E = Object.assign({}, EKSEKUSI, inp.eks), ph = penghasilan(U), qLama = rasio(ph.kini, n(L.angsuran), n(U.angsLain));
  const kol = Math.min(5, Math.max(1, n(L.kol) || 1)), kolH = kolHari(n(L.hari), n(L.hariJT)), macet = n(L.macetBulan);
  const i = efektifBulanan(L.bunga, L.metode, L.tenorAwal);
  const kewajiban = n(L.sisaPokok) + n(L.tunggBunga) + n(L.denda);
  const kemampuan = ph.kini.efektif - n(U.angsLain);
  const skema = (inp.skema || []).map(s => hitungSkema(L, s, U, i));
  // saran sistem: mampu bayar, keringanan paling kecil, lalu nilai kini terbesar
  const ada = skema.map((h, k) => ({ h, k })).filter(x => x.h), mampu = ada.filter(x => x.h.mampu === 'ok' && !x.h.angsAkhir);
  const urut = mampu.length ? mampu.sort((a, b) => a.h.keringanan - b.h.keringanan || b.h.pv - a.h.pv) : ada.slice().sort((a, b) => b.h.q.sisa - a.h.q.sisa);
  const saran = urut.length ? urut[0].k : -1;
  const pilih = Number.isInteger(inp.pilih) && skema[inp.pilih] ? inp.pilih : saran, P = skema[pilih] || null;

  // kolektibilitas & PPKA
  const kolBaru = kol >= 4 ? 3 : kol;
  const ppkaKini = ppka(n(L.sisaPokok), kol, ag, macet);
  const kualitas = P ? { sebelum: kol, tenggang: P.grace > 0 ? kol : null, sesudah: kolBaru, lancarBulan: P.grace + 3,
    ppkaKini, ppkaTenggang: P.grace > 0 ? ppka(P.pokok, kol, ag, macet) : null, ppkaSesudah: ppka(P.pokok, kolBaru, ag, macet), ppkaLancar: ppka(P.j[P.grace + 2] ? P.j[P.grace + 2].sisa : 0, 1, ag), ppkaGagal: ppka(P.pokok, kol, ag, macet) } : null;

  // eksekusi agunan: hasil bersih tidak boleh melebihi kewajiban debitur (kelebihan harus dikembalikan)
  const nilaiAg = jml(ag, a => n(a.nilai)), hasilEks = Math.min(kewajiban, jml(ag, a => likuidasi([a]) * (a.jenis === 'tunai' ? 1 : 1 - n(E.biaya) / 100)));
  const nilaiLik = likuidasi(ag), cc = P ? nilaiLik / P.pokok : 0;
  const eks = { ...E, nilai: nilaiAg, likuidasi: nilaiLik, hasil: hasilEks, pv: hasilEks / Math.pow(1 + i, n(E.bulan)), kurang: Math.max(0, kewajiban - hasilEks) };

  // kelengkapan isian
  const kosong = [];
  if (!n(L.sisaPokok)) kosong.push('sisa pokok'); if (!n(L.tenorAwal)) kosong.push('tenor awal'); if (!n(L.bunga)) kosong.push('bunga lama');
  if (!n(L.angsuran)) kosong.push('angsuran lama'); if (!ph.ada) kosong.push(ph.usaha ? 'omzet sekarang' : 'gaji sekarang'); if (!n(U.biayaHidup)) kosong.push('biaya hidup'); if (!U.sebab) kosong.push('penyebab kesulitan'); if (!U.prospek) kosong.push('prospek usaha'); if (!U.itikad) kosong.push('itikad baik');
  if (!P) kosong.push('skema');

  // kelayakan: s = ok | cukup (jadi syarat) | gagal | belum
  const sulit = n(L.hari) > 0 || n(L.tunggPokok) + n(L.tunggBunga) > 0 || kol > 1 || (n(L.angsuran) > 0 && qLama.sisa < 0);
  const nilai3 = v => v === 'baik' ? 'ok' : v === 'cukup' ? 'cukup' : v === 'kurang' ? 'gagal' : 'belum';
  const layak = [
    { l: 'Debitur kesulitan membayar pokok dan/atau bunga', ref: 'POJK 1/2024 Pasal 29, BK-001-3', s: sulit && U.sebab ? 'ok' : !U.sebab ? 'belum' : 'gagal', ket: sulit ? (U.sebab || 'penyebab belum diisi') + (n(L.hari) ? ' · tunggakan ' + n(L.hari) + ' hari' : '') : 'Tidak ada tunggakan dan penghasilan masih menutup angsuran lama' },
    { l: 'Usaha / penghasilan masih punya prospek baik', ref: 'POJK 1/2024 Pasal 29, BK-001-3', s: nilai3(U.prospek), ket: NILAI[U.prospek] || 'belum dinilai' },
    { l: 'Mampu membayar angsuran baru', ref: 'POJK 1/2024 Pasal 29; ' + (ph.usaha ? 'batas restrukturisasi DSCR ' + des(n(U.dscrMin) || LONGGAR.dscr) + '× (kredit baru ' + des(STANDAR.dscr) + '×)' : 'sisa penghasilan minimal Rp0, toleransi ' + rp(LONGGAR.sisaTol)), s: !P || !ph.ada ? 'belum' : P.mampu, ket: P ? 'Setelah restrukturisasi ' + teksMampu(P.q, U) + ', sebelumnya ' + teksMampu(qLama, U) + (P.proyeksi ? ', mengandalkan perkiraan penghasilan pulih' : '') : '' },
    { l: 'Agunan masih bernilai dan bisa diambil alih', ref: 'BK-001-3', s: !nilaiAg ? 'cukup' : !ck.agunanAda ? 'belum' : cc >= LONGGAR.cc || !P ? 'ok' : 'cukup', ket: !nilaiAg ? 'Tanpa agunan: perlu persetujuan khusus Direksi' : 'Nilai likuidasi ' + rp(nilaiLik) + (P ? ', coverage ' + des(cc * 100, 0) + '% dari pokok baru' : '') + (ck.agunanAda ? '' : '; belum dicek fisik') },
    { l: 'Itikad baik dan kooperatif', ref: 'Penilaian bank', s: nilai3(U.itikad), ket: NILAI[U.itikad] || 'belum dinilai' },
    { l: 'Bukan hanya untuk memperbaiki kolektibilitas / PPKA di atas kertas', ref: 'POJK 1/2024 Pasal 30, BK-002-29', s: ck.bukanKosmetik ? 'ok' : 'belum', ket: ck.bukanKosmetik ? 'Dinyatakan analis' : 'belum dinyatakan' },
  ];

  // syarat & peringatan
  const syarat = [], ingat = [], longgar = []; // longgar = kelonggaran yang dipakai dibanding standar kredit baru
  if (P) {
    const um = n(U.usia) + n(P.s.tenor) / 12, mk = U.tipe === 'Karyawan' ? 56 : 60;
    if (ph.ada && P.mampu !== 'gagal') {
      if (ph.usaha && P.q.dscr < STANDAR.dscr) longgar.push({ l: 'DSCR', std: 'minimal ' + des(STANDAR.dscr) + '×', kini: des(P.q.dscr) + '×' });
      if (!ph.usaha && P.q.sisa < 0) longgar.push({ l: 'Sisa penghasilan setelah angsuran', std: 'minimal Rp0', kini: rp(P.q.sisa) });
      if (!ph.usaha && P.q.dsr > STANDAR.dsr) longgar.push({ l: 'Total angsuran dibanding penghasilan (DSR)', std: 'maksimal ' + des(STANDAR.dsr * 100, 0) + '%', kini: des(P.q.dsr * 100, 0) + '%' });
    }
    if (cc < STANDAR.cc) longgar.push({ l: 'Coverage agunan (nilai likuidasi dibanding pokok)', std: 'minimal 100%', kini: des(cc * 100, 0) + '%' });
    if (n(P.s.tenor) > STANDAR.tenor) longgar.push({ l: 'Jangka waktu', std: 'maksimal 60 bulan (BK-002-18)', kini: P.s.tenor + ' bulan, mengikuti keputusan Komite' });
    if (n(P.s.bunga) < n(L.bunga)) longgar.push({ l: 'Bunga', std: 'bunga lama ' + des(L.bunga) + '% per bulan', kini: des(P.s.bunga) + '% per bulan' });
    if (P.grace) longgar.push({ l: 'Masa tenggang pokok', std: 'tidak ada', kini: P.grace + ' bulan' });
    if (n(U.usia) && um > mk) longgar.push({ l: 'Usia saat lunas', std: 'maksimal ' + mk + ' tahun (BK-002-2)', kini: '±' + Math.floor(um) + ' tahun' });
    if (P.muka) syarat.push('Debitur membayar ' + rp(P.muka) + ' di muka sebelum addendum ditandatangani.');
    if (ph.ada && P.mampu === 'cukup') syarat.push('Kemampuan bayar tipis (' + teksMampu(P.q, U) + '): minta tambahan sumber pembayaran atau penjamin, atau turunkan lagi angsurannya.');
    if (P.proyeksi) syarat.push('Setelah masa tenggang, angsuran naik ke ' + rp(P.angs) + ' dan baru aman kalau penghasilan pulih. Evaluasi usaha paling lambat bulan ke-' + Math.max(1, P.grace - 1) + '.');
    if (U.prospek === 'cukup') syarat.push('Laporan penjualan / mutasi rekening tiap 3 bulan untuk memantau prospek usaha.');
    if (U.itikad === 'cukup') syarat.push('Angsuran lewat autodebet atau standing instruction; kunjungan bulanan oleh AO.');
    if (P.keringanan > 0) syarat.push('Keringanan ' + rp(P.keringanan) + ' (bunga lebih rendah dan/atau tunggakan dihapus) disetujui Direksi (BK-001-2).');
    if (nilaiAg && cc < LONGGAR.cc) syarat.push('Coverage agunan ' + des(cc * 100, 0) + '%, di bawah ' + LONGGAR.cc * 100 + '%: usahakan tambahan agunan atau penjamin.');
    if (P.angsAkhir) syarat.push('Pokok dibayar sekaligus di akhir (' + rp(P.angsAkhir) + '): sumber pelunasannya harus jelas dan tertulis.');
    if (P.turun <= 0 && n(L.angsuran)) ingat.push('Angsuran baru (' + rp(P.angs) + ') tidak lebih ringan dari angsuran lama (' + rp(L.angsuran) + ').');
    if (n(U.usia) && um > mk) syarat.push('Usia debitur saat lunas ±' + Math.floor(um) + ' tahun, di atas ' + mk + ' tahun (BK-002-2): perlu asuransi jiwa atau penerus kewajiban.');
    if (P.grace > 0 && kol >= 4) ingat.push('Selama masa tenggang kolektibilitas tetap ' + KOL[kol] + ' (POJK 1/2024 Pasal 33); naik ke Kurang Lancar baru setelah masa tenggang selesai.');
  }
  if (n(L.ke) >= 1) syarat.push('Ini restrukturisasi ke-' + (n(L.ke) + 1) + '. Jelaskan kenapa yang sebelumnya gagal; pertimbangkan penyelesaian lewat agunan bila gagal lagi.');
  if (!nilaiAg) syarat.push('Minta tambahan agunan atau penjamin; tanpa agunan tidak memenuhi BK-001-3 huruf c.');
  if (kolH > kol) ingat.push('Menurut hari tunggakan, kolektibilitas seharusnya ' + kolH + ' - ' + KOL[kolH] + ', bukan ' + kol + ' - ' + KOL[kol] + '. Betulkan dulu supaya PPKA tidak kurang.');
  if (kol === 5 && ag.length && !macet) ingat.push('Isi sudah berapa bulan macet: agunan yang mengurangi PPKA menyusut setelah macet lebih dari 1 tahun (kendaraan) atau 2 tahun (tanah/bangunan, emas).');
  const cekKurang = CEK.filter(c => !ck[c.k] && !(c.k === 'agunanAda' && !nilaiAg) && c.k !== 'bukanKosmetik');
  if (P && eks.pv > P.pv) ingat.push('Nilai kini eksekusi agunan (' + rp(eks.pv) + ') lebih besar dari skema ini (' + rp(P.pv) + '). Jelaskan alasan memilih restrukturisasi.');

  let kode, label, ket;
  const gagal = layak.filter(x => x.s === 'gagal'), belum = layak.filter(x => x.s === 'belum');
  if (gagal.length && !kosong.length) { kode = 'tidak'; label = 'Tidak layak direstrukturisasi'; ket = gagal.map(x => x.l).join('; ') + '.' + (P && P.mampu === 'gagal' ? ' Ubah skemanya, atau proses penyelesaian kredit (BK-002-15).' : ' Proses penyelesaian kredit (BK-002-15).'); }
  else if (kosong.length || belum.length) { kode = 'belum'; label = 'Belum lengkap'; ket = kosong.length ? 'Isi dulu: ' + kosong.join(', ') + '.' : 'Pastikan dulu: ' + belum.map(x => x.l.toLowerCase()).join('; ') + '.'; }
  else if (syarat.length || cekKurang.length || layak.some(x => x.s === 'cukup')) { kode = 'syarat'; label = 'Layak dengan syarat'; ket = 'Skema ' + P.s.nama + ' bisa diajukan ke Komite dengan syarat di bawah.'; }
  else { kode = 'layak'; label = 'Layak direstrukturisasi'; ket = 'Skema ' + P.s.nama + ' bisa diajukan ke Komite.'; }

  return { L, U, ph, qLama, cc, longgar, kol, kolH, i, kewajiban, kemampuan, skema, saran, pilih, P, kualitas, ppkaKini, eks, agunan: ag, layak, syarat, ingat, cekKurang, kosong,
    kode, label, ket, pemutus: 'Komite Kredit dan Direksi (BK-001-3)' };
}

// Syarat kredit untuk Kesimpulan Komite (lib/kesimpulan.js). Anuitas memakai % per tahun di sana.
export function keSyarat(h) {
  const p = h.P, s = p.s, uraian = [p.bentuk + ' (restrukturisasi).'].concat(p.grace ? ['Masa tenggang pokok ' + p.grace + ' bulan: bayar ' + rp(p.angsGrace) + ' per bulan, lalu ' + rp(p.angs) + '.'] : [], h.syarat);
  return { metode: METODE[s.metode], plafon: Math.round(p.pokok), tenor: n(s.tenor), bunga: s.metode === 'anuitas' ? Math.round(n(s.bunga) * 12 * 1000) / 1000 : n(s.bunga), provisi: 0, admin: 0,
    asuransi: 'Didaftarkan', hold: 'Tidak', materai: 0, tabungan: false, setoranTabungan: 0, pengikatan: '', grace: p.grace, cicilTunggakan: Math.round(p.cicil / n(s.tenor)), syarat: uraian.join('\n').slice(0, 1500) };
}

// Isian awal penghasilan dari berkas kalkulator pengajuan yang sama (kalau CA sudah mengisinya).
export function dariBerkas(b) {
  if (!b || !b.state || !b.vals) return null;
  const st = b.state, v = b.vals, uang = id => Number(String(v[id] == null ? '' : v[id]).replace(/\D/g, '')) || 0, total = (a, k) => jml(a || [], x => n(parseFloat(x[k])));
  const pre = { multiguna: 'mg', bedah_hutang: 'bh', tanpa_jaminan: 'tj' }[st.product], o = {};
  if (st.product === 'modal_kerja') Object.assign(o, { tipe: 'Pengusaha', omzet: st.incomeMode === 'mutasi' ? total(st.mutasiRows, 'dana') / Math.max(1, (st.mutasiRows || []).length) : uang('mkOmzet'), biayaUsaha: total(st.expenseRows, 'jumlah'), tambahan: uang('mkPendapatanTambahan'), biayaHidup: uang('mkBebanRT') });
  else if (pre) {
    const usaha = st['applicantType' + pre[0].toUpperCase() + pre[1]] === 'pengusaha';
    Object.assign(o, usaha ? { tipe: 'Pengusaha', omzet: uang(pre + 'OmzetUsaha'), biayaUsaha: uang(pre + 'BiayaUsaha') } : { tipe: 'Karyawan', gaji: uang(pre + 'Penghasilan'), tambahan: uang(pre + 'PenghasilanTambahan') }, { biayaHidup: total(st.livingExpenseRows, 'jumlah') });
  } else return null;
  // kredit di Karinamas tidak ikut: itu yang direstrukturisasi
  o.angsLain = jml((st.debtRows || []).filter(x => !/karinamas/i.test(JSON.stringify(x))), x => n(parseFloat(x.angsuran))) + (pre === 'bh' ? uang(o.tipe === 'Karyawan' ? 'bhCicilanLain' : 'bhCicilanLainPengusaha') : 0);
  return o;
}
