// Kesimpulan Komite Kredit: syarat kredit final (term sheet) + lembar tanda tangan.
// Dipakai di kalkulator (usulan dari analisa & rapat tatap muka), Komite Online (finalisasi setelah suara), dan server (pembersihan data).
// Tanpa import. Tidak berisi NIK / telepon / alamat.

export const METODE = ['Angsuran tetap (flat)', 'Anuitas (bunga efektif)', 'Bunga berjalan (pokok di akhir)'];
export const BASIS_BUNGA = { 'Angsuran tetap (flat)': '% flat per bulan', 'Anuitas (bunga efektif)': '% efektif per tahun', 'Bunga berjalan (pokok di akhir)': '% per bulan' };
export const ASURANSI = ['Didaftarkan', 'Sudah ada polis', 'Tidak'];
export const HOLD = ['Tidak', '1x angsuran', '1x bunga'];
export const PENGIKATAN = ['Fidusia (akta notaris)', 'Fidusia (bawah tangan)', 'Hak Tanggungan (APHT)', 'SKMHT', 'Gadai / blokir deposito', 'Cessie tagihan', 'Tanpa pengikatan'];

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
const num = v => { const n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };
const pct = v => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return !isFinite(n) || n < 0 ? 0 : n > 100 ? 100 : Math.round(n * 1000) / 1000; };
const pilih = (v, list, def) => list.includes(v) ? v : def;

// Bersihkan satu set syarat (dari browser). Hasilnya aman disimpan & dicetak.
export function bersihSyarat(b) {
  b = b || {};
  // Khusus restrukturisasi (hanya disimpan kalau diisi): masa tenggang pokok & cicilan tunggakan per bulan
  const grace = Math.min(120, Math.round(num(b.grace))), cicilTunggakan = Math.round(num(b.cicilTunggakan));
  return {
    ...(grace ? { grace } : {}), ...(cicilTunggakan ? { cicilTunggakan } : {}),
    metode: pilih(b.metode, METODE, METODE[0]),
    plafon: Math.round(num(b.plafon)),
    tenor: Math.min(360, Math.round(num(b.tenor))),
    bunga: pct(b.bunga),
    provisi: pct(b.provisi),
    admin: pct(b.admin),
    asuransi: pilih(b.asuransi, ASURANSI, ASURANSI[0]),
    hold: pilih(b.hold, HOLD, HOLD[0]),
    materai: Math.round(num(b.materai)),
    tabungan: b.tabungan === true || b.tabungan === 'Ya' || b.tabungan === 'true',
    setoranTabungan: Math.round(num(b.setoranTabungan)),
    pengikatan: str(b.pengikatan, 120),
    syarat: str(b.syarat, 1500),
  };
}

// Angsuran per bulan dari syarat (setelah masa tenggang, termasuk cicilan tunggakan bila restrukturisasi).
export function angsuran(s) {
  const P = s.plafon || 0, n = s.tenor || 0, r = (s.bunga || 0) / 100, m = Math.max(1, n - (s.grace || 0)), c = s.cicilTunggakan || 0;
  if (!P || !n) return 0;
  if (s.metode === METODE[1]) { const i = r / 12; return (i ? P * i / (1 - Math.pow(1 + i, -m)) : P / m) + c; }
  if (s.metode === METODE[2]) return P * r + c;
  return P / m + P * r + c;
}

const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const pf = n => String(n || 0).replace('.', ',') + '%';
const tglPanjang = iso => { try { return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }); } catch (e) { return ''; } };

export function barisSyarat(s) {
  const a = angsuran(s);
  return [
    ['Produk pinjaman', s.metode],
    ['Nominal pinjaman', rp(s.plafon)],
    ['Jangka waktu', (s.tenor || '-') + ' bulan'],
    ['Bunga', pf(s.bunga) + ' ' + (BASIS_BUNGA[s.metode] || '').replace(/^% /, '')],
    ['Angsuran per bulan', a ? rp(a) + (s.metode === METODE[2] ? ' (bunga saja; pokok dibayar di akhir)' : '') + (s.grace ? ' (mulai bulan ke-' + (s.grace + 1) + ')' : '') : '-'],
    ...(s.grace ? [['Masa tenggang pokok', s.grace + ' bulan, bayar ' + rp(s.plafon * s.bunga / 100 / (s.metode === METODE[1] ? 12 : 1) + (s.cicilTunggakan || 0)) + ' per bulan']] : []),
    ...(s.cicilTunggakan ? [['Cicilan tunggakan', rp(s.cicilTunggakan) + ' per bulan (sudah termasuk di angsuran)']] : []),
    ['Provisi', pf(s.provisi) + (s.plafon ? ' (' + rp(s.plafon * s.provisi / 100) + ')' : '')],
    ['Administrasi', pf(s.admin) + (s.plafon ? ' (' + rp(s.plafon * s.admin / 100) + ')' : '')],
    ['Asuransi jiwa', s.asuransi],
    ['Hold (ditahan di muka)', s.hold === 'Tidak' ? 'Tidak' : s.hold + (s.hold === '1x angsuran' && a ? ' (' + rp(a) + ')' : s.hold === '1x bunga' && s.plafon ? ' (' + rp(s.plafon * (s.metode === METODE[1] ? s.bunga / 12 : s.bunga) / 100) + ')' : '')],
    ['Materai', rp(s.materai)],
    ['Pembukaan rekening tabungan', s.tabungan ? 'Ya' + (s.setoranTabungan ? ', setoran awal ' + rp(s.setoranTabungan) : '') : 'Tidak'],
    ['Pengikatan agunan', s.pengikatan || '-'],
  ].concat(s.syarat ? [['Syarat lain', s.syarat]] : []);
}

// Lembar cetak: kesimpulan + suara + tanda tangan.
// d = { nama, usaha, produk, no, ca, ao, keputusan, tanggal(ISO), syarat, usulan(opsional), anggota:[{nama,jab,keputusan,catatan,ttd(dataURL opsional)}], catatanBawah, dicetakOleh, logo }
export function lembarHtml(d) {
  const s = d.syarat || {};
  // "usulan analisa" hanya untuk baris yang memang berasal dari analisa (bukan isian standar seperti materai/asuransi).
  const DARI_ANALISA = ['Produk pinjaman', 'Nominal pinjaman', 'Jangka waktu', 'Bunga', 'Provisi', 'Administrasi', 'Pengikatan agunan'];
  const beda = d.usulan ? barisSyarat(d.usulan).reduce((o, [k, v]) => (DARI_ANALISA.includes(k) && (o[k] = v), o), {}) : null;
  const rows = barisSyarat(s).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}${beda && beda[k] != null && beda[k] !== v ? `<div class="usul">usulan analisa: ${esc(beda[k])}</div>` : ''}</td></tr>`).join('');
  const ang = (d.anggota || []).filter(a => a && a.nama);
  const suara = ang.some(a => a.keputusan) ? `<h2>Suara anggota komite</h2><table class="sv"><tr><th>Anggota</th><th>Keputusan</th><th>Catatan</th></tr>${ang.map(a => `<tr><td>${esc(a.nama)}<br><span class="m">${esc(a.jab || '')}</span></td><td>${esc(a.keputusan || '-')}</td><td>${esc(a.catatan || '-')}</td></tr>`).join('')}</table>` : '';
  const ttd = ang.length ? ang : [{ nama: '' }, { nama: '' }, { nama: '' }];
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Kesimpulan Komite Kredit - ${esc(d.nama || '')}</title><style>
  @page{size:A4;margin:16mm}body{font:11pt/1.45 Arial,'Helvetica Neue',sans-serif;color:#111;margin:0}
  .bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.bar img{height:40px}
  .frame{border:2px solid #111;padding:0}.hd{border-bottom:2px solid #111;text-align:center;padding:10px 12px 8px}.hd h1{font-size:16pt;margin:0;letter-spacing:.02em}
  .hd p{margin:4px 0 0;font-size:11pt}.bd{padding:12px 16px}
  table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:5px 6px;border-bottom:1px solid #ccc}
  .ks th{width:38%;font-weight:700;text-transform:uppercase;font-size:10pt}.ks td{font-size:11pt}.usul{font-size:8.5pt;color:#8a5a00}
  .kep{border:2px solid #111;padding:8px 10px;margin:12px 0;font-size:11.5pt}
  h2{font-size:11pt;margin:14px 0 4px;text-transform:uppercase}.sv th{background:#eee;font-size:9.5pt}.sv td{font-size:9.5pt}.m{color:#555;font-size:8.5pt}
  .ttd{display:grid;grid-template-columns:repeat(${Math.min(3, ttd.length)},1fr);gap:14px 18px;margin-top:10px}.ttd div{text-align:center;font-size:10pt}
  .ttd .sp{height:70px;border-bottom:1px solid #111;margin:6px 6px 4px;display:flex;align-items:flex-end;justify-content:center}.ttd .sp img{max-height:66px;max-width:100%}
  .foot{font-size:8.5pt;color:#555;margin-top:12px}.tb{margin:0 0 10px}.tb button{padding:8px 14px;font-size:12px}
  @media print{.tb{display:none}}</style></head><body>
  <div class="tb"><button onclick="window.print()">🖨 Cetak / Simpan PDF</button></div>
  <div class="bar">${d.logo ? `<img src="${esc(d.logo)}" alt="">` : '<b>PT BPR Karinamas Permai</b>'}<span class="m">${esc(d.no ? 'No. ' + d.no : '')}</span></div>
  <div class="frame"><div class="hd"><h1>KESIMPULAN KOMITE KREDIT</h1><p>a.n. <b>${esc(d.nama || '..............................')}</b>${d.usaha && d.usaha !== d.nama ? ' · ' + esc(d.usaha) : ''}</p></div>
  <div class="bd">
  <table class="ks">${rows}</table>
  <div class="kep"><b>KEPUTUSAN: ${esc(d.keputusan || '..............................')}</b>${d.tanggal ? ' · ' + esc(tglPanjang(d.tanggal)) : ''}${d.ket ? '<br>' + esc(d.ket) : ''}</div>
  ${suara}
  <h2>Tanda tangan anggota komite</h2>
  <div class="ttd">${ttd.map(a => `<div><div>${esc(a.jab || 'Anggota Komite')}</div><div class="sp">${a.ttd && /^data:image\/(png|jpeg);base64,/.test(a.ttd) ? `<img src="${a.ttd}" alt="">` : ''}</div><b>${esc(a.nama || '(........................)')}</b></div>`).join('')}</div>
  <div class="ttd" style="grid-template-columns:repeat(2,1fr);margin-top:16px"><div><div>Diusulkan oleh (Credit Analyst)</div><div class="sp"></div><b>${esc(d.ca || '(........................)')}</b></div><div><div>Account Officer</div><div class="sp"></div><b>${esc(d.ao || '(........................)')}</b></div></div>
  </div></div>
  <p class="foot">${esc(d.catatanBawah || '')}${d.dicetakOleh ? ' Dicetak ' + esc(new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })) + ' oleh ' + esc(d.dicetakOleh) + '.' : ''}</p>
  </body></html>`;
}
