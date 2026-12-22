// Scoring & RAC (Risk Acceptance Criteria) Kredit Kolektif Karyawan (KKK).
// Dipakai halaman /kkk dan uji Node. Tidak boleh ada import / akses penyimpanan di file ini.
// Sumber angka: PKS + term sheet tiap perusahaan, dan dokumen "Draft RAC Kredit Kolektif Karyawan (KKK)".
// Angka bertanda USULAN masih harus dikalibrasi dengan data portofolio sebelum SOP disahkan.

export const PERUSAHAAN = {
  stt: {
    nama: 'PT Siantar Top Tbk (Cabang Bekasi)', singkat: 'Siantar Top',
    pks: '0215/DIR-BK/KRD/VIII/24 (9 Agustus 2024)', termSheet: 'Draft, belum ditandatangani',
    bunga: 1.5, provisi: 1, provisiMin: 100000, admin: 1.5,
    plafon: { staf: [5e6, 25e6], kabag: [5e6, 30e6] }, tenor: [12, 18, 24, 36],
    masaKerjaMin: 1, usiaMaks: 58, plafonInduk: 1e9, skLegalisir: true,
    cutoff: 'Angsuran pertama bulan berjalan bila cair di atas tanggal 15 (PKS); term sheet menyebut tanggal bayar 07',
  },
  cm: {
    nama: 'PT Haka Adi Putra Pratama Medika (RS Cikarang Medika)', singkat: 'Cikarang Medika',
    pks: '161/DIR-BK/KRD/IX/2025 (2 September 2025)', termSheet: '160/DIR-BK/KRD/VIII/2025 (25 Agustus 2025)',
    bunga: 1.4, provisi: 2, provisiMin: 100000, admin: 1.5,
    plafon: { staf: [5e6, 20e6], kabag: [5e6, 30e6] }, tenor: [12, 18, 24, 36],
    masaKerjaMin: 2, usiaMaks: 55, plafonInduk: 3e8, skLegalisir: false,
    cutoff: 'Angsuran pertama bulan berjalan bila cair sebelum tanggal 10',
  },
};
export const DSR_MAKS = 0.40;          // usulan
export const SLIP_TOLERANSI = 0.10;    // usulan: rata-rata gaji masuk rekening boleh LEBIH KECIL maksimal 10% dari slip. Lebih besar tidak pernah gagal (arahan Direksi 22 Des 2026).
export const BATAS_PE_BISNIS = 20e6;   // usulan: kewenangan Pejabat Eksekutif Bisnis
export const BATAS_KKK = 30e6;
export const TOPUP_MIN_ANGSURAN = 6;  // ketentuan Direksi 22 Des 2026, menggantikan syarat setengah tenor BK-002-21 untuk KKK         // di atas ini / pakai agunan: alur kredit biasa sampai komite
export const ASPEK = [
  { k: 'karakter', l: 'Karakter', ket: 'Konsistensi jawaban dengan data HR dan SLIK, keterbukaan soal utang lain', kunci: true },
  { k: 'tujuan', l: 'Tujuan kredit', ket: 'Wajar dan sesuai rekomendasi HR; bukan untuk menutup pinjol / utang informal tanpa rencana' },
  { k: 'pola', l: 'Pola keuangan', ket: 'Gaji tidak langsung habis ditarik/ditransfer, tidak ada judi online, tidak banyak pinjaman kecil baru', kunci: true },
  { k: 'stabil', l: 'Stabilitas', ket: 'Domisili sesuai KTP/KK, jarak rumah ke kantor wajar, tanggungan keluarga' },
  { k: 'hr', l: 'Konfirmasi HR', ket: 'Koordinator membenarkan data, status kerja bersih, bersedia memotong gaji' },
];
export const NILAI = { baik: 3, cukup: 2, kurang: 0 };

const n = v => { const x = Number(v); return isFinite(x) ? x : 0; };
export const bulatBawah = (v, step = 100000) => Math.max(0, Math.floor(v / step) * step);
export const angsuranFlat = (pokok, tenor, bungaPersen) => tenor > 0 ? pokok * (1 / tenor + bungaPersen / 100) : 0;
export const tenorMaksMasaKerja = mk => mk < 2 ? 12 : mk < 5 ? 24 : 36; // usulan

// Input (semua angka, tanpa data pribadi):
// pt, jabatan ('staf'|'kabag'), usia, masaKerja (tahun), thp, gaji:[3 bulan dari rekening], angsLain, potLain,
// plafon (diminta), tenor, bakiPerusahaan (baki debet KKK perusahaan saat ini, opsional),
// slik:{kolKini, kolTerburuk12, telat (pernah telat 1-30 hr), hapusBuku, fasilitasLain, pinjol, dilunasi (fasilitas bermasalah dilunasi dari pencairan)},
// riwayat ('lunas'|'baru'|'telat'), cek:{tetap, rekomendasi, bersih, kuasa, pernyataan, dokumen, tanpaKkkLain},
// flag:{alamat, judi, hrRagu, topup2}, kual:{karakter:'baik'|'cukup'|'kurang', ...}
// slip (opsional, rincian slip bulan terakhir): {pokok, tetap, tidakTetap, wajib (BPJS + PPh 21), koperasi (koperasi/kasbon/potongan lain)}
//   Kalau pokok > 0: thp = pokok + tetap + tidakTetap - wajib, potLain = koperasi.
//   thp = gaji bersih SEBELUM potongan koperasi/kasbon; yang masuk rekening = thp - potLain.
// dok (opsional, dari checklist Pipeline): {slip, rk3, sk} masing-masing 'ada' | 'fisik' | 'na' | 'kurang'
// topup (opsional): {aktif, plafonLama, tenorLama, sudahBayar (bulan), sisaPokok, angsLama, kolLama, ke (top-up ke berapa: 1, 2, ...)}
//   Kredit lama di Karinamas dilunasi dari pencairan, jadi angsuran lamanya JANGAN dimasukkan ke angsLain.
//   Kredit Kolektif Karyawan TIDAK ikut syarat top-up BK-002-21 (setengah tenor). Ketentuan Direksi (22 Des 2026): minimal 6x angsuran kredit lama sudah dibayar.
export function hitung(inp) {
  const pt = PERUSAHAAN[inp.pt] || PERUSAHAAN.stt;
  const jab = inp.jabatan === 'kabag' ? 'kabag' : 'staf';
  const sl = inp.slip || {}, pakaiSlip = n(sl.pokok) > 0;
  const thp = pakaiSlip ? Math.max(0, n(sl.pokok) + n(sl.tetap) + n(sl.tidakTetap) - n(sl.wajib)) : n(inp.thp);
  const plafon = n(inp.plafon), tenor = n(inp.tenor), usia = n(inp.usia), mk = n(inp.masaKerja);
  const angsLain = n(inp.angsLain), potLain = pakaiSlip ? n(sl.koperasi) : n(inp.potLain);
  const masukRek = Math.max(0, thp - potLain); // yang seharusnya masuk rekening tiap bulan
  const porsiTidakTetap = pakaiSlip && thp > 0 ? n(sl.tidakTetap) / thp : null;
  const dok = inp.dok || null;
  const s = inp.slik || {}, c = inp.cek || {}, f = inp.flag || {}, q = inp.kual || {};
  const gaji = (inp.gaji || []).map(n).filter(v => v > 0);
  const r = pt.bunga / 100;
  const tu = inp.topup && inp.topup.aktif ? {
    plafonLama: n(inp.topup.plafonLama), tenorLama: n(inp.topup.tenorLama), sudahBayar: n(inp.topup.sudahBayar),
    sisaPokok: n(inp.topup.sisaPokok), angsLama: n(inp.topup.angsLama), kolLama: n(inp.topup.kolLama || 1), ke: Math.max(1, n(inp.topup.ke || 1)),
  } : null;
  if (tu) tu.sisaTenor = Math.max(0, tu.tenorLama - tu.sudahBayar);

  // ---- plafon & kemampuan bayar
  const angs = angsuranFlat(plafon, tenor, pt.bunga);
  const dsr = thp ? (angs + angsLain + potLain) / thp : 1;
  const ruang = DSR_MAKS * thp - angsLain - potLain;
  const tMaksMk = tenorMaksMasaKerja(mk);
  const sisaBulan = Math.max(0, Math.floor((pt.usiaMaks - usia) * 12));
  const [pMin, pMax] = pt.plafon[jab];
  const hitungDgnTenor = t => t > 0 ? Math.max(0, ruang) / (1 / t + r) : 0;
  const kemampuan = hitungDgnTenor(tenor);
  const plafonMaks = bulatBawah(Math.min(kemampuan, pMax));
  const kaliGaji = thp ? plafon / thp : 0;
  const sisaInduk = inp.bakiPerusahaan === '' || inp.bakiPerusahaan == null ? null : pt.plafonInduk - n(inp.bakiPerusahaan);
  const tambahInduk = tu ? Math.max(0, plafon - tu.sisaPokok) : plafon; // top-up: baki lama sudah termasuk di baki perusahaan

  // ---- RAC lapis debitur (syarat mutlak)
  const rac = [];
  const add = (no, l, ok, ket) => rac.push({ no, l, ok: !!ok, ket });
  const variasi = gaji.length ? (Math.max(...gaji) - Math.min(...gaji)) / Math.max(...gaji) : null;
  const rataGaji = gaji.length ? gaji.reduce((a, b) => a + b, 0) / gaji.length : 0;
  const cocokSlip = gaji.length === 3 && masukRek > 0 && rataGaji >= masukRek * (1 - SLIP_TOLERANSI);
  const adaBulanKurang = gaji.some(g => g < masukRek * (1 - SLIP_TOLERANSI)), rataLebih = rataGaji > masukRek * (1 + SLIP_TOLERANSI);
  const dokSlipAda = !dok || !dok.slip || dok.slip === 'ada' || dok.slip === 'fisik';
  const slipOk = cocokSlip && dokSlipAda;
  add(1, 'Pegawai tetap (SK pengangkatan)', c.tetap, 'Karyawan kontrak, outsourcing, harian tidak boleh');
  add(2, 'Masa kerja tetap minimal ' + pt.masaKerjaMin + ' tahun', mk >= pt.masaKerjaMin, mk + ' tahun');
  add(3, 'Usia saat lunas maksimal ' + pt.usiaMaks + ' tahun', usia > 0 && usia + tenor / 12 <= pt.usiaMaks, usia ? 'usia saat lunas ' + (Math.round((usia + tenor / 12) * 10) / 10).toLocaleString('id-ID') + ' tahun' : 'isi usia');
  add(4, 'Rekomendasi tertulis koordinator (nama, gaji bersih, masa kerja, tujuan)', c.rekomendasi);
  add(5, 'Status kerja bersih (tidak sedang Surat Peringatan, proses PHK, atau resign)', c.bersih);
  const slikOk = !s.hapusBuku && n(s.kolTerburuk12 || 1) <= 2 && (n(s.kolKini || 1) <= 1 || s.dilunasi);
  add(6, 'SLIK lancar, kol terburuk 12 bulan maksimal 2, tanpa hapus buku', slikOk,
    s.hapusBuku ? 'ada hapus buku' : n(s.kolTerburuk12) > 2 ? 'kol terburuk 12 bulan ' + s.kolTerburuk12 : n(s.kolKini) > 1 ? (s.dilunasi ? 'fasilitas bermasalah dilunasi dari pencairan' : 'ada fasilitas tidak lancar saat ini') : '');
  const persenTol = Math.round(SLIP_TOLERANSI * 100) + '%';
  add(7, 'Gaji masuk rekening tidak lebih kecil dari slip (rata-rata 3 bulan)', slipOk,
    !dokSlipAda ? 'slip gaji belum diunggah atau ditandai ada fisik'
      : gaji.length < 3 ? 'isi gaji 3 bulan dari rekening'
      : !masukRek ? 'isi gaji bersih dari slip'
      : 'rata-rata masuk ' + jt(rataGaji) + ', menurut slip ' + jt(masukRek) + (!cocokSlip ? ': lebih kecil lebih dari ' + persenTol + '. ' + (pakaiSlip && !n(sl.wajib) ? 'Potongan BPJS & pajak di rincian slip belum diisi, isi dulu' : 'Cek ulang slip dan mutasi')
        : rataLebih ? '. Lebih besar dari slip, tidak masalah; kemampuan bayar tetap dihitung dari slip'
        : adaBulanKurang ? '. Ada bulan yang lebih kecil dari slip, tanyakan alasannya' : ''));
  add(8, 'Total angsuran maksimal ' + Math.round(DSR_MAKS * 100) + '% dari gaji bersih', thp > 0 && dsr <= DSR_MAKS, thp ? 'sekarang ' + pct(dsr) : 'isi gaji bersih');
  add(9, 'Plafon ' + jt(pMin) + '–' + jt(pMax) + ' (' + (jab === 'kabag' ? 'Kepala Bagian' : 'staf') + ')', plafon >= pMin && plafon <= pMax, plafon ? jt(plafon) : 'isi plafon');
  const tenorOk = pt.tenor.includes(tenor) && tenor <= tMaksMk && tenor <= sisaBulan;
  add(10, 'Tenor ' + pt.tenor.join('/') + ' bulan, sesuai masa kerja & sisa masa kerja', tenorOk,
    !pt.tenor.includes(tenor) ? 'tenor harus ' + pt.tenor.join(', ') + ' bulan' : tenor > tMaksMk ? 'masa kerja ' + mk + ' tahun: tenor maksimal ' + tMaksMk + ' bulan' : tenor > sisaBulan ? 'melewati usia ' + pt.usiaMaks : '');
  add(11, 'Kuasa potong gaji & hak preferen (diketahui koordinator, disetujui pasangan)', c.kuasa);
  add(12, 'Surat pernyataan angsuran pertama', c.pernyataan, pt.cutoff);
  const dokKurang = dok ? [['slip', 'slip gaji'], ['rk3', 'rekening 3 bulan'], ['sk', 'SK pegawai tetap']].filter(([k]) => dok[k] === 'kurang').map(([, l]) => l) : [];
  add(13, 'Dokumen lengkap' + (pt.skLegalisir ? ' (SK pegawai tetap dilegalisir)' : ''), c.dokumen && !dokKurang.length, dokKurang.length ? 'belum diunggah / ditandai ada fisik: ' + dokKurang.join(', ') : 'KTP, KK, buku nikah, NPWP, rekening 3 bulan, slip gaji, BPJS Ketenagakerjaan, SK');
  add(14, tu ? 'Tidak ada Kredit Kolektif Karyawan lain di BPR Karinamas selain kredit yang di-top-up' : 'Tidak ada Kredit Kolektif Karyawan lain di BPR Karinamas (kecuali top-up BK-002-21)', c.tanpaKkkLain);
  if (sisaInduk != null) add(15, 'Sisa plafon induk perusahaan cukup', sisaInduk >= tambahInduk, 'sisa ' + jt(Math.max(0, sisaInduk)) + ' dari ' + jt(pt.plafonInduk) + (tu ? '; top-up menambah baki ' + jt(tambahInduk) : ''));
  if (tu) {
    add(16, 'Top-up: kredit lama sudah dibayar minimal ' + TOPUP_MIN_ANGSURAN + 'x angsuran', tu.sudahBayar >= TOPUP_MIN_ANGSURAN,
      tu.tenorLama > 0 || tu.sudahBayar > 0 ? 'sudah bayar ' + tu.sudahBayar + (tu.tenorLama ? ' dari ' + tu.tenorLama : '') + ' angsuran' + (tu.sudahBayar < TOPUP_MIN_ANGSURAN ? ' (top-up baru boleh setelah angsuran ke-' + TOPUP_MIN_ANGSURAN + ' dibayar)' : '') : 'isi jumlah angsuran yang sudah dibayar');
    add(17, 'Top-up: plafon baru lebih besar dari sisa pokok kredit lama', tu.sisaPokok > 0 && plafon > tu.sisaPokok, tu.sisaPokok > 0 ? 'sisa pokok ' + jt(tu.sisaPokok) : 'isi sisa pokok kredit lama');
  }
  const racGagal = rac.filter(x => !x.ok);

  // ---- scoring (0-100)
  const sk = [];
  const pt_ = (grup, l, nilai, maks, ket) => sk.push({ grup, l, nilai, maks, ket });
  pt_('Kapasitas bayar', 'Total angsuran ÷ gaji bersih', !thp ? 0 : dsr <= 0.20 ? 15 : dsr <= 0.30 ? 11 : dsr <= 0.35 ? 7 : dsr <= 0.40 ? 3 : 0, 15, thp ? pct(dsr) : '-');
  pt_('Kapasitas bayar', 'Plafon dibanding gaji bersih', !thp ? 0 : kaliGaji <= 2 ? 10 : kaliGaji <= 3 ? 7 : kaliGaji <= 4 ? 4 : 0, 10, thp ? kaliGaji.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + 'x' : '-');
  pt_('Kapasitas bayar', 'Kestabilan gaji 3 bulan', variasi == null ? 0 : variasi <= 0.05 ? 10 : variasi <= 0.15 ? 6 : 2, 10, variasi == null ? '-' : 'selisih ' + pct(variasi));
  pt_('Stabilitas kerja', 'Masa kerja tetap', mk >= 10 ? 15 : mk >= 5 ? 12 : mk >= 3 ? 8 : mk >= 2 ? 5 : mk >= 1 ? 2 : 0, 15, mk + ' tahun');
  const rasioSisa = tenor ? sisaBulan / tenor : 0;
  pt_('Stabilitas kerja', 'Sisa masa kerja dibanding tenor', rasioSisa >= 2 ? 5 : rasioSisa >= 1.5 ? 3 : rasioSisa >= 1 ? 1 : 0, 5, tenor ? rasioSisa.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + 'x' : '-');
  pt_('Stabilitas kerja', 'Jabatan', jab === 'kabag' ? 5 : 3, 5, jab === 'kabag' ? 'Kepala Bagian ke atas' : 'staf tetap');
  const kt = n(s.kolTerburuk12 || 1);
  pt_('Riwayat kredit', 'SLIK 12 bulan terakhir', kt >= 2 ? 5 : s.telat ? 10 : 15, 15, kt >= 2 ? 'pernah kol 2' : s.telat ? 'pernah telat 1–30 hari' : 'selalu kol 1');
  const fl = n(s.fasilitasLain);
  pt_('Riwayat kredit', 'Fasilitas aktif lain', n(s.pinjol) > 0 ? 0 : fl <= 1 ? 5 : fl === 2 ? 3 : 1, 5, n(s.pinjol) > 0 ? s.pinjol + ' pinjol aktif' : fl + ' fasilitas');
  pt_('Riwayat kredit', 'Riwayat di BPR Karinamas', inp.riwayat === 'lunas' ? 5 : inp.riwayat === 'telat' ? 0 : 3, 5, { lunas: 'pernah lunas lancar', telat: 'pernah telat > 30 hari', baru: 'debitur baru' }[inp.riwayat || 'baru']);
  const kualNilai = ASPEK.reduce((t, a) => t + (NILAI[q[a.k]] ?? 0), 0);
  const kualLengkap = ASPEK.every(a => q[a.k]);
  pt_('Kualitatif', '5 aspek penilaian kualitatif', kualNilai, 15, kualLengkap ? ASPEK.map(a => a.l + ' ' + q[a.k]).join(', ') : 'belum lengkap');
  const skor = sk.reduce((t, x) => t + x.nilai, 0);
  const grade = skor >= 80 ? 'A' : skor >= 65 ? 'B' : skor >= 50 ? 'C' : 'D';

  // ---- survey rumah wajib?
  const survey = [];
  if (kaliGaji > 4) survey.push('Plafon di atas 4x gaji bersih (minta agunan)');
  if (plafon > BATAS_PE_BISNIS) survey.push('Plafon di atas ' + jt(BATAS_PE_BISNIS));
  if (n(s.pinjol) >= 3) survey.push(s.pinjol + ' pinjaman online aktif di SLIK');
  if (f.alamat) survey.push('Alamat / domisili tidak cocok');
  if (f.judi) survey.push('Indikasi judi online di mutasi rekening');
  if (f.hrRagu) survey.push('HR ragu memberi rekomendasi');
  if (f.topup2 || (tu && tu.ke >= 2)) survey.push('Top-up kedua atau seterusnya');
  const kualKunci = ASPEK.filter(a => a.kunci && q[a.k] === 'kurang').map(a => a.l);

  // ---- keputusan
  let keputusan, pemutus, kelas, plafonRek = Math.min(plafon, plafonMaks);
  if (grade === 'C') plafonRek = bulatBawah(Math.min(plafon, plafonMaks * 0.75));
  const tenorRek = grade === 'C' ? Math.min(tenor, 24) : tenor;
  if (racGagal.length) { kelas = 'bad'; keputusan = 'Tidak lolos kriteria RAC (' + racGagal.length + ' kriteria). Tolak, atau ajukan pengecualian.'; pemutus = 'Direksi, dengan opini Manajemen Risiko & Kepatuhan'; }
  else if (!kualLengkap) { kelas = 'warn'; keputusan = 'Lengkapi penilaian kualitatif dulu.'; pemutus = '-'; }
  else if (kualKunci.length) { kelas = 'bad'; keputusan = 'Nilai Kurang di ' + kualKunci.join(' & ') + ': tolak atau survey rumah.'; pemutus = 'Direksi'; }
  else if (plafon > BATAS_KKK) { kelas = 'warn'; keputusan = 'Di atas ' + jt(BATAS_KKK) + ': alur kredit biasa sampai komite.'; pemutus = 'Komite'; }
  else if (grade === 'D') { kelas = 'bad'; keputusan = 'Grade D: tolak, atau survey rumah lalu diputus Direksi.'; pemutus = 'Direksi'; }
  else if (grade === 'C') { kelas = 'warn'; keputusan = 'Grade C: plafon maksimal 75% hasil hitungan (' + jt(plafonRek) + '), tenor maksimal 24 bulan.'; pemutus = 'Direksi'; }
  else { kelas = 'ok'; keputusan = 'Grade ' + grade + ': disetujui sampai ' + jt(plafonRek) + '.'; pemutus = plafonRek <= BATAS_PE_BISNIS ? 'Pejabat Eksekutif Bisnis' : 'Direksi'; }
  if (!racGagal.length && survey.length && kelas !== 'bad') keputusan += ' Survey rumah wajib sebelum diputus.';

  const angsRek = angsuranFlat(plafonRek, tenorRek, pt.bunga);
  const provisi = Math.max(pt.provisiMin, plafonRek * pt.provisi / 100), admin = plafonRek * pt.admin / 100;
  return {
    pt, jab, thp, potLain, masukRek, porsiTidakTetap, pakaiSlip, angs, dsr, ruang, kemampuan, plafonMaks, kaliGaji, tMaksMk, sisaBulan, sisaInduk, variasi,
    rac, racGagal, sk, skor, grade, survey, kualKunci, kualLengkap,
    keputusan, pemutus, kelas, plafonRek, tenorRek, angsRek, dsrRek: thp ? (angsRek + angsLain + potLain) / thp : 0,
    provisi, admin, netCair: Math.max(0, plafonRek - provisi - admin - (tu ? tu.sisaPokok : 0)),
    topup: tu ? Object.assign({}, tu, { pelunasan: tu.sisaPokok, tambahAngs: angsRek - tu.angsLama, tambahPlafon: Math.max(0, plafonRek - tu.sisaPokok) }) : null,
  };
}
export const pct = v => (Math.round(v * 1000) / 10).toLocaleString('id-ID') + '%';
export const jt = v => { v = v || 0; return v >= 1e9 ? 'Rp' + (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M' : v >= 1e6 ? 'Rp' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : 'Rp' + Math.round(v).toLocaleString('id-ID'); };
