// Memo Analisa Restrukturisasi Kredit (HTML) untuk Manajemen Risiko, Komite, dan arsip. Tanpa skrip supaya tetap tampil di mode sandbox.
// Tidak memuat NIK / telepon / alamat.
import { KOL, METODE, AGUNAN, PERLAKUAN, NILAI, CEK, LANGKAH, rp, des, teksMampu, likuidasi } from './restru-core.js';
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v) || 0;
const kv = rows => '<table class="kv">' + rows.filter(Boolean).map(([a, b]) => `<tr><th>${esc(a)}</th><td>${b}</td></tr>`).join('') + '</table>';
const li = a => '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
const kolT = k => k + ' - ' + KOL[k];

// d = { h (hasil hitung), inp, nama, usaha, no, ao, ca, tanggal (ISO), logo (data URL) }
export function memoHtml(d) {
  const h = d.h, { L, U, P, kualitas: q, eks } = h, tgl = new Date(d.tanggal || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  const sk = h.skema.map((x, i) => ({ x, i })).filter(a => a.x);
  const baris = (l, f) => `<tr><th>${esc(l)}</th>${sk.map(a => `<td class="${a.i === h.pilih ? 'on' : ''}">${f(a.x)}</td>`).join('')}</tr>`;
  const ST = { ok: '✓ Terpenuhi', cukup: '△ Dengan syarat', gagal: '✕ Tidak terpenuhi', belum: '… Belum dipastikan' };
  const cek = d.inp.cek || {}, ph = h.ph;
  const ttd = (jab, nama) => `<div><div>${esc(jab)}</div><div class="sp"></div><b>${esc(nama || '(........................)')}</b></div>`;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Memo Restrukturisasi - ${esc(d.nama || '')}</title><style>
  @page{size:A4;margin:15mm}*{box-sizing:border-box}body{font:10.5pt/1.45 Arial,'Helvetica Neue',sans-serif;color:#111;margin:0 auto;max-width:190mm;padding:8px}
  .top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #D4A72C;padding-bottom:8px}.top img{height:42px}.top p{margin:0;text-align:right;font-size:9pt;color:#555}
  h1{font-size:15pt;margin:12px 0 2px}h2{font-size:11.5pt;margin:16px 0 5px;border-left:4px solid #D4A72C;padding-left:7px;break-after:avoid}.m{color:#555;font-size:9pt;margin:3px 0}
  table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}thead th{background:#111;color:#fff}.kv th{width:38%;background:#f6f4ee;font-weight:600}
  .sk th{background:#f6f4ee;font-weight:600}.sk thead th{background:#111;color:#fff}.sk td{text-align:right}.sk td.on{background:#FBF3DC;font-weight:700}
  .kep{border:2px solid #111;padding:9px 12px;margin:10px 0}.kep b{font-size:12pt}ul{margin:4px 0 4px 18px;padding:0}li{margin:2px 0}tr{break-inside:avoid}
  .ttd{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:12px;break-inside:avoid}.ttd div{text-align:center;font-size:9.5pt}.ttd .sp{height:60px;border-bottom:1px solid #111;margin:4px 8px}
  .j td,.j th{text-align:right;padding:2px 6px;font-size:8.5pt}.pb{break-before:page}@media print{thead th,.sk thead th{background:#eee;color:#111}}</style></head><body>
  <div class="top">${d.logo ? `<img src="${esc(d.logo)}" alt="Bank Karinamas">` : '<b>PT BPR KARINAMAS PERMAI</b>'}<p>${d.no ? 'No. ' + esc(d.no) + '<br>' : ''}${esc(tgl)}</p></div>
  <h1>Memo Analisa Restrukturisasi Kredit</h1><p class="m">a.n. <b>${esc(d.nama || '-')}</b>${d.usaha && d.usaha !== d.nama ? ' · ' + esc(d.usaha) : ''} · Account Officer ${esc(d.ao || '-')} · Credit Analyst ${esc(d.ca || '-')}</p>
  <div class="kep"><b>${esc(h.label)}</b><br>${esc(h.ket)}<br><span class="m">Diputus oleh ${esc(h.pemutus)}.</span></div>
  ${P ? `<h2>1. Usulan</h2>${kv([['Skema', `<b>${esc(P.s.nama)}</b> (${esc(P.bentuk)})`], ['Pokok setelah restrukturisasi', rp(P.pokok)], ['Jangka waktu baru', n(P.s.tenor) + ' bulan'], ['Bunga', des(P.s.bunga) + '% per bulan, ' + esc(METODE[P.s.metode])],
    P.grace && ['Masa tenggang pokok', P.grace + ' bulan, bayar ' + rp(P.angsGrace) + ' per bulan'], ['Angsuran per bulan', `<b>${rp(P.angs)}</b>${P.grace ? ' mulai bulan ke-' + (P.grace + 1) : ''} (sebelumnya ${rp(L.angsuran)})`], P.angsAkhir && ['Pembayaran bulan terakhir', rp(P.angsAkhir)],
    n(L.tunggBunga) && ['Tunggakan bunga ' + rp(L.tunggBunga), esc(PERLAKUAN[P.s.tgBunga])], n(L.denda) && ['Denda ' + rp(L.denda), esc(PERLAKUAN[P.s.denda])], P.muka && ['Dibayar di muka', rp(P.muka)]])}` : ''}
  <h2>2. Kondisi kredit saat ini</h2>${kv([['Plafon awal / tenor awal', rp(L.plafonAwal) + ' / ' + n(L.tenorAwal) + ' bulan, sudah dibayar ' + n(L.sudahBayar) + ' angsuran'], ['Bunga lama', des(L.bunga) + '% per bulan, ' + esc(METODE[L.metode] || '')], ['Sisa pokok (baki debet)', rp(L.sisaPokok) + (n(L.tunggPokok) ? ', termasuk tunggakan pokok ' + rp(L.tunggPokok) : '')],
    ['Tunggakan bunga / denda', rp(L.tunggBunga) + ' / ' + rp(L.denda)], ['Total kewajiban', rp(h.kewajiban)], ['Hari tunggakan / kolektibilitas', n(L.hari) + ' hari / ' + kolT(h.kol) + (h.kolH > h.kol ? ' (menurut hari tunggakan: ' + kolT(h.kolH) + ')' : '')], ['Restrukturisasi sebelumnya', n(L.ke) ? n(L.ke) + ' kali' : 'Belum pernah']])}
  <h2>3. Penyebab dan kemampuan bayar</h2>${kv([['Penyebab kesulitan', esc(U.sebab || '-') + (U.sebabKet ? '. ' + esc(U.sebabKet) : '')], ['Prospek / itikad baik', esc(NILAI[U.prospek] || '-') + ' / ' + esc(NILAI[U.itikad] || '-')],
    ph.usaha ? ['Omzet − biaya usaha', rp(U.omzet) + ' − ' + rp(U.biayaUsaha)] : ['Gaji bersih', rp(U.gaji)], ['Penghasilan tambahan / biaya hidup', rp(U.tambahan) + ' / ' + rp(U.biayaHidup)], ['Penghasilan efektif', rp(ph.kini.efektif) + ' per bulan'], ['Angsuran di tempat lain', rp(U.angsLain)],
    ['Sebelum restrukturisasi', esc(teksMampu(h.qLama, U))], P && ['Setelah restrukturisasi', '<b>' + esc(teksMampu(P.q, U)) + '</b>' + (P.proyeksi ? ' (memakai perkiraan penghasilan pulih ' + rp(U.pulih) + ' setelah masa tenggang)' : '')]])}
  <h2>4. Perbandingan skema</h2><table class="sk"><thead><tr><th></th>${sk.map(a => `<th>${esc(a.x.s.nama)}${a.i === h.pilih ? ' ★' : ''}</th>`).join('')}</tr></thead><tbody>
  ${baris('Bentuk', x => esc(x.bentuk))}${baris('Pokok baru', x => rp(x.pokok))}${baris('Tenor / bunga', x => n(x.s.tenor) + ' bln / ' + des(x.s.bunga) + '%')}${baris('Masa tenggang pokok', x => x.grace ? x.grace + ' bulan' : '-')}${baris('Angsuran per bulan', x => rp(x.angs))}${baris(ph.usaha ? 'DSCR' : 'Sisa penghasilan', x => ph.usaha ? des(x.q.dscr) + '×' : rp(x.q.sisa))}${baris('Keringanan dari bank', x => rp(x.keringanan))}${baris('Nilai kini penerimaan', x => rp(x.pv))}</tbody></table>
  <p class="m">★ skema yang diusulkan. Keringanan = selisih bunga dibanding bunga lama + tunggakan yang dihapus. Nilai kini memakai bunga efektif kredit lama (${des(h.i * 100)}% per bulan).</p>
  <h2>5. Kelayakan</h2><table><thead><tr><th>Kriteria</th><th>Hasil</th><th>Keterangan</th></tr></thead><tbody>${h.layak.map(x => `<tr><td>${esc(x.l)}<div class="m">${esc(x.ref)}</div></td><td>${ST[x.s]}</td><td>${esc(x.ket)}</td></tr>`).join('')}</tbody></table>
  ${h.longgar.length ? `<h2>6. Kelonggaran dibanding standar kredit baru</h2><table><thead><tr><th>Hal</th><th>Standar kredit baru</th><th>Usulan ini</th></tr></thead><tbody>${h.longgar.map(x => `<tr><td>${esc(x.l)}</td><td>${esc(x.std)}</td><td>${esc(x.kini)}</td></tr>`).join('')}</tbody></table>` : `<h2>6. Kelonggaran dibanding standar kredit baru</h2><p>Tidak ada. Semua ukuran memenuhi standar kredit baru.</p>`}
  <h2>7. Agunan dan pembanding eksekusi</h2>${h.agunan.length ? `<table><thead><tr><th>Agunan</th><th>Nilai pasar</th><th>Nilai likuidasi</th></tr></thead><tbody>${h.agunan.map(a => `<tr><td>${esc((AGUNAN[a.jenis] || AGUNAN.lain).l)}</td><td>${rp(a.nilai)}</td><td>${rp(likuidasi([a]))}</td></tr>`).join('')}</tbody></table>` : '<p>Tanpa agunan.</p>'}
  ${P ? kv([['Coverage terhadap pokok baru', des(h.cc * 100, 0) + '%'], ['Restrukturisasi: nilai kini penerimaan', rp(P.pv) + ' bila debitur membayar sesuai jadwal'], ['Eksekusi agunan: perkiraan hasil bersih', rp(eks.hasil) + ' (biaya ' + des(eks.biaya) + '%), nilai kini ' + rp(eks.pv) + ' bila selesai ' + n(eks.bulan) + ' bulan'], ['Sisa kewajiban yang tidak tertutup eksekusi', rp(eks.kurang)]]) : ''}
  ${q ? `<h2>8. Kolektibilitas dan PPKA</h2><table><thead><tr><th>Waktu</th><th>Kolektibilitas</th><th>PPKA minimal</th></tr></thead><tbody><tr><td>Sebelum restrukturisasi</td><td>${kolT(q.sebelum)}</td><td>${rp(q.ppkaKini)}</td></tr>
  ${q.tenggang ? `<tr><td>Selama masa tenggang (${P.grace} bulan)</td><td>${kolT(q.tenggang)}</td><td>${rp(q.ppkaTenggang)}</td></tr>` : ''}<tr><td>Setelah restrukturisasi${q.tenggang ? ' dan masa tenggang selesai' : ''}</td><td>${q.sesudah === 3 && q.sebelum > 3 ? 'paling tinggi ' : ''}${kolT(q.sesudah)}</td><td>${rp(q.ppkaSesudah)}</td></tr>
  <tr><td>Setelah 3 angsuran berturut-turut tanpa tunggakan (paling cepat bulan ke-${q.lancarBulan})</td><td>dapat menjadi ${kolT(1)}</td><td>${rp(q.ppkaLancar)}</td></tr><tr><td>Bila menunggak lagi dalam 3 periode itu</td><td>kembali ke ${kolT(q.sebelum)}</td><td>${rp(q.ppkaGagal)}</td></tr></tbody></table>
  <p class="m">POJK 1 Tahun 2024 Pasal 19, 20, 31, dan 33. Penetapan akhir tetap melihat prospek usaha, kinerja, dan kemampuan membayar (Pasal 7). PPKA dihitung dari pokok awal skema; baris Lancar dari sisa pokok saat itu.</p>` : ''}
  <h2>9. Syarat dan catatan</h2>${h.syarat.length ? li(h.syarat) : '<p>Tidak ada syarat khusus.</p>'}${h.ingat.length ? '<p class="m"><b>Perlu diperhatikan:</b></p>' + li(h.ingat) : ''}${d.inp.catatan ? '<p><b>Catatan analis:</b> ' + esc(d.inp.catatan) + '</p>' : ''}
  <h2>10. Kelengkapan dan langkah setelah disetujui</h2><ul>${CEK.map(c => `<li>${cek[c.k] ? '☑' : '☐'} ${esc(c.l)} <span class="m">(${esc(c.ref)})</span></li>`).join('')}</ul>${li(LANGKAH)}
  <h2>Tanda tangan</h2><div class="ttd">${ttd('Account Officer', d.ao)}${ttd('Credit Analyst', d.ca)}${ttd('Pejabat Eksekutif Bisnis')}${ttd('Manajemen Risiko & Kepatuhan')}${ttd('Komite Kredit')}${ttd('Direksi')}</div>
  ${P ? `<div class="pb"></div><h2>Lampiran: jadwal angsuran skema ${esc(P.s.nama)}</h2><table class="j"><thead><tr><th>Bulan</th><th>Pokok</th><th>Bunga</th>${P.cicil ? '<th>Cicilan tunggakan</th>' : ''}<th>Total bayar</th><th>Sisa pokok</th></tr></thead><tbody>${P.j.map(x => `<tr><td>${x.i}</td><td>${rp(x.pokok)}</td><td>${rp(x.bunga)}</td>${P.cicil ? `<td>${rp(x.cicil)}</td>` : ''}<td>${rp(x.total)}</td><td>${rp(x.sisa)}</td></tr>`).join('')}</tbody></table>` : ''}
  </body></html>`;
}
