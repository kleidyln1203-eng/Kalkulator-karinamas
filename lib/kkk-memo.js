// Ringkasan & MAK versi ringkas Kredit Kolektif Karyawan, dari hasil scoring (lib/kkk-core.js).
// Tanpa skrip supaya tetap tampil di mode sandbox. Tidak memuat NIK / telepon / alamat.
import { ASPEK, DSR_MAKS, jt, pct } from './kkk-core.js';
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v) || 0;
const des = v => n(v).toLocaleString('id-ID', { maximumFractionDigits: 2 });
export const rp = v => (v < 0 ? '−' : '') + 'Rp' + Math.abs(Math.round(v || 0)).toLocaleString('id-ID');
export const REKOMENDASI = ['Disetujui', 'Disetujui dengan syarat', 'Perlu pengecualian Direksi', 'Ditolak'];
const KOL = ['', 'Lancar', 'Dalam Perhatian Khusus', 'Kurang Lancar', 'Diragukan', 'Macet'];
const kolT = k => (n(k) || 1) + ' - ' + (KOL[n(k) || 1] || '');
const FLAG = { alamat: 'Alamat / domisili tidak cocok dengan KTP/KK', judi: 'Indikasi judi online di mutasi rekening', hrRagu: 'HR ragu memberi rekomendasi', topup2: 'Top-up kedua atau seterusnya' };
const TIDAK_ADA = 'Tidak ada.';

// d = { h (hasil hitung), inp, nama, tujuan }
export function ringkasan(d) {
  const { h, inp } = d, s = inp.slik || {}, c = inp.cek || {}, t = h.topup, gagal = h.racGagal.length, nama = d.nama || 'Pemohon';
  const kalimat = [
    `${nama}, ${c.tetap ? 'karyawan tetap' : 'karyawan'} ${h.pt.nama} (${h.jab === 'kabag' ? 'Kepala Bagian ke atas' : 'staf'}, masa kerja ${des(inp.masaKerja)} tahun, usia ${des(inp.usia)} tahun), mengajukan ${t ? 'top-up' : 'kredit'} ${rp(inp.plafon)} selama ${n(inp.tenor)} bulan${d.tujuan ? ' untuk ' + String(d.tujuan).trim().replace(/\.$/, '') : ''}.`,
    ...(t ? [`Sisa pokok kredit lama ${rp(t.sisaPokok)} dilunasi dari pencairan. Kredit lama sudah dibayar ${t.sudahBayar} dari ${t.tenorLama || '-'} bulan.`] : []),
    `Skor ${h.skor} dari 100 (grade ${h.grade}). ` + (gagal ? `${gagal} dari ${h.rac.length} kriteria RAC tidak terpenuhi.` : `Seluruh ${h.rac.length} kriteria RAC terpenuhi.`),
    h.thp ? `Gaji bersih ${rp(h.thp)} per bulan. Dengan angsuran baru ${rp(h.angsRek)}, total angsuran menjadi ${pct(h.dsrRek)} dari gaji bersih (batas ${pct(DSR_MAKS)}).` : 'Gaji bersih belum diisi.',
    `SLIK: kolektibilitas saat ini ${kolT(s.kolKini)}, terburuk 12 bulan ${kolT(s.kolTerburuk12)}, ${n(s.fasilitasLain) ? n(s.fasilitasLain) + ' fasilitas aktif lain' : 'tidak ada fasilitas aktif lain'}${n(s.pinjol) ? ', ' + n(s.pinjol) + ' pinjaman online aktif' : ''}${s.hapusBuku ? ', ada fasilitas hapus buku' : ''}.`,
    gagal ? `Plafon menurut hitungan ${rp(h.plafonRek)} / ${h.tenorRek} bulan, hanya berlaku kalau pengecualian disetujui.` : `Plafon yang bisa diberikan ${rp(h.plafonRek)} selama ${h.tenorRek} bulan, diterima debitur ${rp(h.netCair)} sebelum asuransi jiwa.`,
  ];
  const ket = x => x.l + (x.ket && x.ket !== '-' ? ': ' + x.ket : '');
  const bobot = h.sk.filter(x => x.grup !== 'Kualitatif');
  const kuat = bobot.filter(x => x.nilai === x.maks).map(ket).concat(ASPEK.filter(a => (inp.kual || {})[a.k] === 'baik').map(a => a.l + ' dinilai baik'));
  const perhatian = h.racGagal.map(x => 'RAC tidak terpenuhi: ' + x.l + (x.ket ? ' (' + x.ket + ')' : ''))
    .concat(bobot.filter(x => x.nilai <= x.maks * 0.4).map(x => 'Skor rendah: ' + ket(x)), ASPEK.filter(a => (inp.kual || {})[a.k] === 'kurang').map(a => a.l + ' dinilai kurang'),
      h.porsiTidakTetap > 0.3 ? ['Tunjangan tidak tetap ' + pct(h.porsiTidakTetap) + ' dari gaji bersih, bisa turun sewaktu-waktu'] : [],
      Object.keys(FLAG).filter(k => k !== 'topup2' && (inp.flag || {})[k]).map(k => FLAG[k]),
      t && h.plafonRek <= t.sisaPokok ? ['Plafon menurut hitungan tidak cukup untuk melunasi kredit lama'] : []);
  const syarat = (h.survey.length ? ['Survey rumah sebelum diputus: ' + h.survey.join('; ')] : []).concat(
    s.dilunasi ? ['Fasilitas yang tidak lancar dilunasi dari pencairan, dana ditransfer langsung ke kreditur lama'] : [],
    t ? ['Sisa pokok kredit lama ' + rp(t.sisaPokok) + ' dilunasi dari pencairan'] : [],
    ['Surat kuasa potong gaji dan hak preferen ditandatangani, diketahui koordinator perusahaan' + (c.kuasa ? ' (sudah ada)' : ' (belum ada)'), 'Surat pernyataan angsuran pertama' + (c.pernyataan ? ' (sudah ada)' : ' (belum ada)') + '. ' + h.pt.cutoff, 'Asuransi jiwa didaftarkan']);
  return { kalimat, kuat, perhatian, syarat };
}
export function ringkasanTeks(d) {
  const r = ringkasan(d), daftar = (j, a) => a.length ? '\n\n' + j + ':\n' + a.map(x => '- ' + x).join('\n') : '';
  return r.kalimat.join(' ') + daftar('Hal yang mendukung', r.kuat) + daftar('Perlu diperhatikan', r.perhatian) + '\n\nHasil scoring: ' + d.h.keputusan + '\nPemutus: ' + d.h.pemutus
    + (d.inp.rekCA ? '\nRekomendasi Credit Analyst: ' + d.inp.rekCA : '') + (d.inp.catatanCA ? '\nCatatan: ' + d.inp.catatanCA : '');
}

// Usulan syarat kredit untuk Komite Online (dibersihkan lagi oleh lib/kesimpulan.js).
export function keSyarat(d) {
  const { h } = d, persen = v => h.plafonRek ? Math.round(v / h.plafonRek * 100000) / 1000 : 0;
  return { metode: 'Angsuran tetap (flat)', plafon: Math.round(h.plafonRek), tenor: h.tenorRek, bunga: h.pt.bunga, provisi: persen(h.provisi), admin: persen(h.admin), asuransi: 'Didaftarkan', hold: 'Tidak', materai: 0,
    tabungan: false, setoranTabungan: 0, pengikatan: 'Kuasa potong gaji dan hak preferen', syarat: ringkasan(d).syarat.map(x => x + '.').join('\n').slice(0, 1500) };
}

const kv = rows => '<table class="kv">' + rows.filter(Boolean).map(([a, b]) => `<tr><th>${esc(a)}</th><td>${b}</td></tr>`).join('') + '</table>';
const li = a => a.length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : `<p>${TIDAK_ADA}</p>`;
const br = v => esc(v).replace(/\n/g, '<br>');

// d = { h, inp, nama, tujuan, jenis, no, ao, ca, tanggal (ISO), logo (data URL) }
export function memoHtml(d) {
  const { h, inp } = d, r = ringkasan(d), s = inp.slik || {}, sl = inp.slip || {}, t = h.topup, q = inp.kual || {}, gaji = inp.gaji || [];
  const tgl = new Date(d.tanggal || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  const grup = [...new Set(h.sk.map(x => x.grup))], jml = (g, k) => h.sk.filter(x => x.grup === g).reduce((a, x) => a + x[k], 0), flag = Object.keys(FLAG).filter(k => (inp.flag || {})[k]).map(k => FLAG[k]);
  const ttd = (jab, nama) => `<div><div>${esc(jab)}</div><div class="sp"></div><b>${esc(nama || '(........................)')}</b></div>`;
  let no = 1; const H = j => `<h2>${no++}. ${esc(j)}</h2>`;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>MAK Kredit Kolektif Karyawan - ${esc(d.nama || '')}</title><style>
  @page{size:A4;margin:12mm 14mm}*{box-sizing:border-box}body{font:10pt/1.4 Arial,'Helvetica Neue',sans-serif;color:#111;margin:0 auto;max-width:190mm;padding:8px}
  .top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #D4A72C;padding-bottom:8px}.top img{height:42px}.top p{margin:0;text-align:right;font-size:9pt;color:#555}
  h1{font-size:15pt;margin:12px 0 2px}h2{font-size:11pt;margin:12px 0 4px;border-left:4px solid #D4A72C;padding-left:7px;break-after:avoid}h3{font-size:10pt;margin:8px 0 2px}.m{color:#555;font-size:9pt;margin:3px 0}
  table{width:100%;border-collapse:collapse;font-size:9pt}p{margin:6px 0}th,td{border:1px solid #ccc;padding:2.5px 6px;text-align:left;vertical-align:top}thead th{background:#eee}.kv th{width:38%;background:#f6f4ee;font-weight:600}.n{text-align:right;white-space:nowrap}
  .kep{border:2px solid #111;padding:9px 12px;margin:10px 0;display:flex;gap:14px;align-items:center}.kep .g{font-size:26pt;font-weight:700;line-height:1;min-width:44px;text-align:center}.kep b{font-size:12pt}.kep p{margin:2px 0}
  .dua{display:grid;grid-template-columns:1fr 1fr;gap:14px}.dua ul{font-size:9.5pt}.gg td{background:#f6f4ee;font-weight:700}
  ul{margin:4px 0 4px 18px;padding:0}li{margin:2px 0}tr{break-inside:avoid}.ttd{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:12px}.ttd div{text-align:center;font-size:9.5pt}.ttd .sp{height:60px;border-bottom:1px solid #111;margin:4px 8px}.utuh{break-inside:avoid}</style></head><body>
  <div class="top">${d.logo ? `<img src="${esc(d.logo)}" alt="Bank Karinamas">` : '<b>PT BPR KARINAMAS PERMAI</b>'}<p>${d.no ? 'No. ' + esc(d.no) + '<br>' : ''}${esc(tgl)}</p></div>
  <h1>Memorandum Analisa Kredit: Kredit Kolektif Karyawan</h1><p class="m">a.n. <b>${esc(d.nama || '-')}</b> · ${esc(h.pt.nama)} · Account Officer ${esc(d.ao || '-')} · Credit Analyst ${esc(d.ca || '-')}</p>
  <div class="kep"><div class="g">${h.racGagal.length ? '✕' : esc(h.grade)}</div><div><b>${esc(h.keputusan)}</b><p>Skor ${h.skor} / 100 · RAC ${h.rac.length - h.racGagal.length} dari ${h.rac.length} terpenuhi</p><p class="m">Diputus oleh ${esc(h.pemutus)}.</p></div></div>
  ${H('Ringkasan')}<p>${esc(r.kalimat.join(' '))}</p>
  <div class="dua"><div><h3>Hal yang mendukung</h3>${li(r.kuat)}</div><div><h3>Perlu diperhatikan</h3>${li(r.perhatian)}</div></div>
  <p><b>Rekomendasi Credit Analyst:</b> ${esc(inp.rekCA || 'belum diisi')}${inp.catatanCA ? '<br>' + br(inp.catatanCA) : ''}</p>
  ${H(h.racGagal.length ? 'Struktur kredit menurut hitungan (bila pengecualian disetujui)' : 'Struktur kredit yang diusulkan')}${kv([['Plafon diminta', rp(inp.plafon) + ' / ' + n(inp.tenor) + ' bulan'], [h.racGagal.length ? 'Plafon menurut hitungan' : 'Plafon rekomendasi', `<b>${rp(h.plafonRek)}</b> / ${h.tenorRek} bulan`], ['Bunga', des(h.pt.bunga) + '% flat per bulan'], ['Angsuran per bulan', `<b>${rp(h.angsRek)}</b>`],
    ['Provisi dan administrasi', rp(h.provisi) + ' + ' + rp(h.admin)], t && ['Pelunasan sisa pokok kredit lama', rp(t.pelunasan)], ['Diterima debitur (sebelum asuransi jiwa)', rp(h.netCair)], ['Plafon maksimal (kemampuan bayar & batas jabatan)', rp(h.plafonMaks)],
    ['Pembayaran', 'Potong gaji oleh perusahaan'], d.tujuan && ['Tujuan kredit', esc(d.tujuan)], ['Perjanjian Kerja Sama', esc(h.pt.pks)]])}
  ${t ? H('Top-up') + kv([['Top-up ke', t.ke], ['Kredit lama', rp(t.plafonLama) + ' / ' + (t.tenorLama || '-') + ' bulan, sudah dibayar ' + t.sudahBayar + ' angsuran'], ['Sisa pokok / kolektibilitas', rp(t.sisaPokok) + ' / ' + esc(kolT(t.kolLama))], ['Angsuran lama → baru', rp(t.angsLama) + ' → ' + rp(h.angsRek)]]) : ''}
  ${H('Karyawan dan kemampuan bayar')}${kv([['Jabatan / masa kerja / usia', (h.jab === 'kabag' ? 'Kepala Bagian ke atas' : 'Staf') + ' / ' + des(inp.masaKerja) + ' tahun / ' + des(inp.usia) + ' tahun'],
    h.pakaiSlip && ['Gaji pokok + tunjangan tetap + tidak tetap', rp(sl.pokok) + ' + ' + rp(sl.tetap) + ' + ' + rp(sl.tidakTetap)], h.pakaiSlip && ['Potongan BPJS & PPh 21', rp(sl.wajib)], ['Gaji bersih', `<b>${rp(h.thp)}</b>`], ['Potongan gaji lain', rp(h.potLain)], ['Gaji masuk rekening 3 bulan', gaji.map(rp).join(' · ')],
    ['Angsuran pinjaman lain', rp(inp.angsLain)], ['Total angsuran ÷ gaji bersih', `<b>${pct(h.dsrRek)}</b> (batas ${pct(DSR_MAKS)})`]])}
  ${H('SLIK dan riwayat kredit')}${kv([['Kolektibilitas saat ini / terburuk 12 bulan', esc(kolT(s.kolKini)) + ' / ' + esc(kolT(s.kolTerburuk12))], ['Fasilitas aktif lain / pinjaman online', n(s.fasilitasLain) + ' / ' + n(s.pinjol)], ['Catatan', [s.telat && 'Pernah telat 1–30 hari dalam 12 bulan', s.hapusBuku && 'Ada fasilitas hapus buku', s.dilunasi && 'Fasilitas tidak lancar dilunasi dari pencairan'].filter(Boolean).join('; ') || 'Tidak ada'],
    ['Riwayat di BPR Karinamas', { lunas: 'Pernah kredit, lunas lancar', telat: 'Pernah telat lebih dari 30 hari' }[inp.riwayat] || 'Debitur baru']])}
  ${H('Kriteria penerimaan risiko (RAC)')}<table><thead><tr><th>Kriteria</th><th>Hasil</th><th>Keterangan</th></tr></thead><tbody>${h.rac.map(x => `<tr><td>${esc(x.l)}</td><td class="n">${x.ok ? '✓ Terpenuhi' : '<b>✕ Tidak</b>'}</td><td>${esc(x.ket || '')}</td></tr>`).join('')}</tbody></table>
  ${H('Rincian skor')}<table><thead><tr><th>Faktor</th><th>Keterangan</th><th class="n">Poin</th></tr></thead><tbody>${grup.map(g => `<tr class="gg"><td colspan="2">${esc(g)}</td><td class="n">${jml(g, 'nilai')} / ${jml(g, 'maks')}</td></tr>` + h.sk.filter(x => x.grup === g && g !== 'Kualitatif').map(x => `<tr><td>${esc(x.l)}</td><td>${esc(x.ket)}</td><td class="n">${x.nilai} / ${x.maks}</td></tr>`).join('')
    + (g === 'Kualitatif' ? ASPEK.map(a => `<tr><td>${esc(a.l)}</td><td colspan="2">${esc(q[a.k] ? q[a.k][0].toUpperCase() + q[a.k].slice(1) : 'belum dinilai')}</td></tr>`).join('') : '')).join('')}<tr class="gg"><td colspan="2">Total (grade ${esc(h.grade)})</td><td class="n">${h.skor} / 100</td></tr></tbody></table>
  <p class="m">Grade A ≥80 · B 65–79 · C 50–64 · D &lt;50. Kriteria dan bobot mengikuti Draft RAC Kredit Kolektif Karyawan yang belum disahkan sebagai SOP.</p>
  ${H('Red flag dan syarat pencairan')}<p><b>Red flag:</b> ${esc(flag.join('; ') || 'Tidak ada')}.</p>${li(r.syarat)}
  <div class="utuh"><h2>Tanda tangan</h2><div class="ttd">${ttd('Account Officer', d.ao)}${ttd('Credit Analyst', d.ca)}${ttd('Pejabat Eksekutif Bisnis')}${ttd('Manajemen Risiko & Kepatuhan')}${/Komite/.test(h.pemutus) ? ttd('Komite Kredit') : ''}${ttd('Direksi')}</div></div>
  </body></html>`;
}
