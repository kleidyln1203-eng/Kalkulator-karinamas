// Mesin Analisa Rekening Koran & SLIK — dipakai di browser (analisa.html) dan bisa diuji di Node.
// Tanpa import. Semua angka Rupiah dalam number. Tanggal ISO 'YYYY-MM-DD'.

export const KAT = {
  usaha:   { l: 'Omzet usaha (QR/EDC/merchant)', omzet: true,  arah: 'c' },
  cek:     { l: 'Kredit rutin, perlu konfirmasi', omzet: false, arah: 'c' },
  masuk:   { l: 'Transfer masuk pihak lain',      omzet: false, arah: 'c' },
  sendiri: { l: 'Antar rekening sendiri',         omzet: false, arah: '' },
  pinjaman:{ l: 'Pencairan pinjaman',             omzet: false, arah: 'c' },
  pass:    { l: 'Dana numpang lewat',             omzet: false, arah: '' },
  nonusaha:{ l: 'Masuk bukan dari usaha (kiriman keluarga, refund)', omzet: false, arah: 'c' },
  angsuran:{ l: 'Angsuran / cicilan',             omzet: false, arah: 'd' },
  tunai:   { l: 'Tarik / setor tunai',            omzet: false, arah: '' },
  keluar:  { l: 'Transfer keluar',                omzet: false, arah: 'd' },
  belanja: { l: 'Belanja usaha / bayar pemasok, gaji, sewa', omzet: false, arah: 'd' },
  bayar:   { l: 'Pembayaran / belanja',           omzet: false, arah: 'd' },
  prive:   { l: 'Penarikan pribadi / keluarga',   omzet: false, arah: 'd' },
  biaya:   { l: 'Biaya bank / pajak / bunga',     omzet: false, arah: '' },
  lain:    { l: 'Lainnya',                        omzet: false, arah: '' },
};
export const FLAG = {
  judi:   'Kata kunci judi online',
  pinjol: 'Pinjol / paylater / fintech',
  leasing:'Leasing / multifinance',
  bulat:  'Nominal bulat besar',
  pass:   'Masuk lalu keluar ≤2 hari',
  malam:  'Transaksi tengah malam',
};

const RE = {
  judi: /\b(slot|togel|toto|casino|kasino|judi|gacor|poker|sbobet|betting|higgs|domino|jackpot|maxwin|zeus|olympus|pragmatic)\b/i,
  pinjol: /(kredivo|finaccel|akulaku|kredit ?pintar|adakami|easycash|rupiah ?cepat|julo|indodana|home ?credit|spaylater|shopee ?pinjam|spinjam|gopaylater|paylater|atome|uangme|tunaiku|danarupiah|maucash|kta ?kilat|pinjamwinwin|cashcepat|dana ?cicil|krom|seabank pinjam|traveloka paylater|pinjol|fintech)/i,
  leasing: /(\bacc\b|\bacc0|astra ?credit|sedaya|adira|\bfif\b|federal ?int|\bbaf\b|bussan|mandiri ?utama|\bmuf\b|wom ?fin|summit ?oto|\boto ?fin|mega ?fin|clipan|\bbfi\b|\bmtf\b|toyota ?astra|\btaf\b|mnc ?fin|radana|kreditplus|indomobil fin|smart ?fin)/i,
  qr: /(kr otomatis.*mid|\bqris\b|\bqr ?:|qr payment|merchant|settlement|\bedc\b|\bmdr\b|penjualan qr|\bnmid\b|setoran merchant)/i,
  tunai: /(tarik ?tunai|tarikan ?atm|trk ?tunai|cash ?withdrawal|penarikan tunai|setor ?tunai|setoran tunai|cardless|\bctunai\b)/i,
  biaya: /(biaya adm|biaya txn|biaya trf|biaya transfer|biaya administrasi|\bbiaya\b|pajak|\bpph\b|bunga|admin fee|\bbea\b|materai|meterai)/i,
  transfer: /(transfer|trsf|trf|bi-?fast|switching|\bskn\b|\brtgs\b|\bfrom\b|\bdari\b|\bke\b|kirim|overbook|\bob\b|pemindahan)/i,
  bayar: /(transaksi debit|\bqr\b|qris|pembayaran|bayar|payment|tagihan|pln|pdam|bpjs|telkom|pulsa|top ?up|topup|e-?wallet|gopay|ovo|dana\b|shopee|tokopedia|indomaret|alfamart|briva|va |virtual account|debit card|edc debit|purchase|pembelian)/i,
  usahaKeluar: /(\bgaji\b|\bupah\b|payroll|\bsewa\b|kontrakan|supplier|pemasok|\btoko\b|grosir|distributor|agen\b|ekspedisi|\bjne\b|j&t|sicepat|\bbbm\b|pertamina|\bspbu\b|\bppn\b|pajak|kulakan|bahan baku|\bstok\b|\bstock\b|belanja barang)/i,
  prive: /(\bspp\b|sekolah|kuliah|uang saku|arisan|rumah tangga|dapur|kiriman ortu|untuk (ibu|bapak|anak|istri|suami)|\bzakat\b|sedekah|infaq|kebutuhan rumah)/i,
  refund: /(refund|reversal|\breversal\b|pengembalian dana|koreksi|\bretur\b|cashback|pembatalan)/i,
  pinjamanKata: /(pencairan|disburse|loan|pinjaman|kredit cair|cair kredit)/i,
};

// ---------- angka, tanggal, nama ----------
export function angka(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  let s = String(v).trim();
  let neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-\s*$/.test(s);
  s = s.replace(/rp|idr|\s|\(|\)|-|cr|db|dr|d|k/gi, '');
  if (!s) return 0;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) {
    const dec = lc > ld ? ',' : '.';
    s = dec === ',' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lc >= 0 || ld >= 0) {
    const sep = lc >= 0 ? ',' : '.';
    const parts = s.split(sep);
    if (parts.length === 2 && parts[1].length <= 2) s = parts[0] + '.' + parts[1];
    else s = parts.join('');
  }
  const n = parseFloat(s.replace(/[^0-9.]/g, ''));
  return isFinite(n) ? (neg ? -n : n) : 0;
}
const BULAN = { jan:1, feb:2, mar:3, apr:4, mei:5, may:5, jun:6, jul:7, agu:8, agt:8, aug:8, ags:8, sep:9, okt:10, oct:10, nov:11, des:12, dec:12 };
const pad = n => String(n).padStart(2, '0');
export function tglISO(v, tahunDefault) {
  if (v == null || v === '') return '';
  if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
  if (typeof v === 'number' && v > 20000 && v < 80000) { // serial Excel
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
  if (m) {
    let y = m[3] ? Number(m[3]) : Number(tahunDefault || new Date().getFullYear());
    if (y < 100) y += 2000;
    const d = Number(m[1]), mo = Number(m[2]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  m = s.match(/^(\d{1,2})[\s\-\/]+([A-Za-z]{3,})[\s\-\/,]+(\d{2,4})/);
  if (m) {
    const mo = BULAN[m[2].slice(0, 3).toLowerCase()]; if (!mo) return '';
    let y = Number(m[3]); if (y < 100) y += 2000;
    return y + '-' + pad(mo) + '-' + pad(m[1]);
  }
  return '';
}
export const hari = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);
export const dariHari = h => new Date(h * 864e5).toISOString().slice(0, 10);
export const bulanDari = iso => iso.slice(0, 7);
const NAMA_BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
export const labelBulan = ym => NAMA_BLN[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4);
export function tambahBulan(ym, n) { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); }
export function selisihBulan(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
export const tokenNama = s => String(s || '').toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(t => t.length >= 3 && !['BIN','BINTI','IBU','BPK','BAPAK','SDR','SDRI','PT','CV','TBK'].includes(t));
const tokSama = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && lev(a, b) <= 1);
// Apakah teks mutasi menyebut nama pemilik (toleran salah eja: MARIANI ~ MARYANI)
export function sebutNama(teks, nama) {
  const t = tokenNama(teks), n = tokenNama(nama);
  if (!n.length || !t.length) return false;
  const hit = n.filter(x => t.some(y => tokSama(x, y)));
  if (n.length === 1) return hit.length === 1 && n[0].length >= 4;
  if (hit.length >= 2) return true;
  // nama depan saja (uraian sering terpotong: "BANK CENTRAL ASIA - WIWIK") — hanya kalau token itu kata terakhir
  return hit.length === 1 && hit[0] === n[0] && n[0].length >= 4 && tokSama(t[t.length - 1], n[0]);
}

// ---------- impor tabel (hasil baca Excel/CSV) ----------
const KOLOM = {
  tgl: /^(tanggal|tgl|date|tanggal transaksi|tgl transaksi|posting date|transaction date|tgl\.? ?trx)/i,
  jam: /^(waktu|jam|time)/i,
  ket: /^(uraian|keterangan|deskripsi|description|remark|rincian|detail|narasi|berita|uraian transaksi|keterangan transaksi)/i,
  db: /^(debet|debit|db|mutasi debet|mutasi debit|keluar|penarikan|withdrawal)/i,
  cr: /^(kredit|credit|cr|mutasi kredit|masuk|setoran|deposit)/i,
  amt: /^(mutasi|jumlah|nominal|amount|nilai)/i,
  dk: /^(d\/k|db\/cr|dk|tipe|type|jenis|d\/c|cr\/db)$/i,
  saldo: /^(saldo|balance)/i,
};
// buang sisa kop halaman rekening koran yang ikut terbaca di uraian (hasil ekstraksi PDF)
export const bersihKet = s => String(s || '').replace(/\s+/g, ' ').replace(/\s*(REKENING (TAHAPAN|GIRO|SIMPANAN|BRITAMA|TABUNGAN)\b|NO\. ?REKENING ?:|HALAMAN ?:|CATATAN ?:|PERIODE ?:|MATA UANG ?:|Bersambung ke halaman).*$/i, '').trim();
// rows: array of arrays (sel mentah). Cari baris header dan petakan kolom.
export function deteksiKolom(rows) {
  let best = null;
  for (let r = 0; r < Math.min(rows.length, 40); r++) {
    const row = rows[r] || []; const map = { ket: [] }; let skor = 0;
    row.forEach((c, i) => {
      const s = String(c == null ? '' : c).trim().replace(/\s*\(rp\)\s*$/i, '').replace(/\s+/g, ' ');
      if (!s || s.length > 40) return;
      for (const k of Object.keys(KOLOM)) {
        if (!KOLOM[k].test(s)) continue;
        if (k === 'ket') { map.ket.push(i); skor++; }
        else if (map[k] == null) { map[k] = i; skor++; }
        break;
      }
    });
    const ok = map.tgl != null && (map.db != null || map.cr != null || map.amt != null);
    if (ok && (!best || skor > best.skor)) best = { baris: r, map, skor };
  }
  return best;
}
export function barisKeTransaksi(rows, map, mulai, tahunDefault) {
  const out = [];
  for (let r = mulai; r < rows.length; r++) {
    const row = rows[r] || [];
    const t = tglISO(row[map.tgl], tahunDefault);
    if (!t) continue;
    let d = 0, c = 0;
    if (map.db != null || map.cr != null) {
      d = Math.abs(angka(map.db != null ? row[map.db] : 0));
      c = Math.abs(angka(map.cr != null ? row[map.cr] : 0));
    } else if (map.amt != null) {
      const raw = row[map.amt]; const v = angka(raw);
      const ind = String(map.dk != null ? row[map.dk] : raw).toUpperCase();
      if (/\b(DB|D|DR|DEBIT|DEBET)\b/.test(ind) || v < 0) d = Math.abs(v); else c = Math.abs(v);
    }
    if (!d && !c) continue;
    const ket = bersihKet((map.ket || []).map(i => row[i]).filter(x => x != null && String(x).trim()).join(' | '));
    let j = map.jam != null ? String(row[map.jam] || '') : '';
    if (typeof row[map.jam] === 'number' && row[map.jam] < 1) { const mnt = Math.round(row[map.jam] * 1440); j = pad(Math.floor(mnt / 60)) + ':' + pad(mnt % 60); }
    const s = map.saldo != null && row[map.saldo] !== '' && row[map.saldo] != null ? angka(row[map.saldo]) : null;
    out.push({ t, j: j.slice(0, 5), k: ket.slice(0, 300), d, c, s });
  }
  return out;
}

// ---------- SLIK ----------
const isMultifinance = k => /financ|finance|pembiayaan|multi ?finance|leasing|oto|sedaya|adira|summit/i.test(k || '') && !/\bbank\b/i.test(k || '');
// Estimasi angsuran bila iDeb tidak mencetaknya: multifinance = flat, bank = anuitas 
export function estimasiAngsuran(f) {
  const P = Number(f.plafonAwal || f.plafon || 0); if (!P) return 0;
  let n = Number(f.tenor || 0);
  if (!n && f.mulai && f.jt) n = Math.max(1, selisihBulan(f.mulai.slice(0, 7), f.jt.slice(0, 7)));
  if (!n) return 0;
  const r = Number(f.bunga || 0) / 100;
  if (!r) return P / n;
  if (isMultifinance(f.kreditur)) return P * (1 + r * n / 12) / n;
  const i = r / 12; return P * i / (1 - Math.pow(1 + i, -n));
}
export function siapkanFasilitas(f) {
  const x = Object.assign({}, f);
  if (typeof x.aktif === 'string') x.aktif = /^(ya|y|aktif|1|true)$/i.test(x.aktif.trim());
  if (x.aktif == null || x.aktif === '') x.aktif = /lunas|hapus ?buku|diambil ?alih/i.test(x.kondisi || '') ? false : Number(x.baki) > 0;
  x.aktif = !!x.aktif;
  if (!x.tenor && x.mulai && x.jt) x.tenor = Math.max(1, selisihBulan(x.mulai.slice(0, 7), x.jt.slice(0, 7)));
  const kosong = !(Number(x.angs) > 0);
  x.angsEst = kosong || x.angsSumber === 'kairos';
  if (kosong) x.angs = Math.round(estimasiAngsuran(x) * 100) / 100;
  return x;
}
const KONSUMTIF = /konsum/i, PRODUKTIF = /modal ?kerja|investasi|produktif/i;
const FINTECH_JENIS = /channeling|p2p|fintech|peer/i, BNPL = /bnpl|buy now|paylater/i;
export function analisaSlik(slik, hariIni) {
  const now = hariIni || new Date().toISOString().slice(0, 10);
  const fas = (slik && slik.fas || []).map(siapkanFasilitas);
  const ents = [...new Set(fas.map(f => f.ent || 'Debitur'))];
  (slik && slik.entitas || []).forEach(e => { if (!ents.includes(e.nama)) ents.push(e.nama); });
  const peran = n => ((slik && slik.entitas || []).find(e => e.nama === n) || {}).peran || '';
  const hasil = ents.map(nama => {
    const fs = fas.filter(f => (f.ent || 'Debitur') === nama), akt = fs.filter(f => f.aktif);
    const histMax = f => Math.max(Number(f.kol) || 1, ...Object.values(f.hist || {}).map(Number).filter(Boolean));
    const sum = (a, k) => a.reduce((s, f) => s + (Number(f[k]) || 0), 0);
    const baru = akt.filter(f => f.mulai && hari(now) - hari(f.mulai) <= 92);
    const ind = [];
    const add = (kat, nama, n, rek, berat) => ind.push({ kat, nama, n, ya: n > 0, rek, berat: berat || 1 });
    add('Kualitas pembayaran', 'Kolektibilitas aktif di atas KOL 1', akt.filter(f => (Number(f.kol) || 1) > 1).length, 'Minta penjelasan tertulis & mutasi 3 bulan terakhir; nilai ulang kemauan bayar.', 3);
    add('Kualitas pembayaran', 'Riwayat kolektibilitas di atas KOL 1 (24 bln)', fs.filter(f => histMax(f) > 1).length, 'Telusuri bulan kejadian di riwayat kol; nilai sekali atau berulang.', 2);
    add('Kualitas pembayaran', 'Ada tunggakan berjalan (DPD > 0)', akt.filter(f => Number(f.dpd) > 0).length, 'Konfirmasi tanggal bayar terakhir; cocokkan dengan mutasi rekening.', 1);
    add('Kualitas pembayaran', 'Riwayat tunggakan > 90 hari (KOL ≥ 3)', fs.filter(f => histMax(f) >= 3 || Number(f.dpd) > 90).length, 'Temuan mengikat; minta bukti penyelesaian dari kreditur lama.', 3);
    add('Kualitas pembayaran', 'Ada restrukturisasi', fs.filter(f => f.restru && f.restru !== '0' && f.restru !== 0 && !/tidak/i.test(f.restru)).length, 'Minta akad restrukturisasi & alasannya; nilai ulang kapasitas bayar.', 2);
    add('Kualitas pembayaran', 'Ada hapus buku / diambil alih', fs.filter(f => /hapus|diambil alih|write/i.test(f.kondisi || '')).length, 'Tolak kecuali ada surat keterangan lunas dari kreditur yang menghapusbukukan.', 3);
    add('Struktur utang', 'Utilisasi plafon ≥ 90%', akt.filter(f => { const p = Number(f.plafon) || Number(f.plafonAwal); return p > 0 && Number(f.baki) / p >= 0.9 && !/kartu/i.test(f.jenis || ''); }).length, 'Umumnya wajar untuk angsuran tetap; perhatikan bila fasilitas rekening koran/modal kerja.', 1);
    add('Struktur utang', 'Utilisasi kartu kredit ≥ 50%', akt.filter(f => /kartu/i.test(f.jenis || '') && Number(f.plafon) > 0 && Number(f.baki) / Number(f.plafon) >= 0.5).length, 'Minta tagihan kartu 3 bulan; utilisasi tinggi sering mendahului tunggakan.', 1);
    add('Eksposur berisiko', 'Ada pinjaman fintech / channeling', akt.filter(f => FINTECH_JENIS.test(f.jenis || '') || RE.pinjol.test(f.kreditur || '')).length, 'Verifikasi bunga efektif & jadwal angsuran; sering tidak diakui debitur.', 2);
    add('Eksposur berisiko', 'Ada paylater (BNPL)', akt.filter(f => BNPL.test(f.jenis || '')).length, 'Nilai kecil tapi menunjukkan pola konsumsi; cek frekuensinya.', 1);
    add('Eksposur berisiko', 'Ada pinjaman bunga tinggi (> 40% p.a.)', akt.filter(f => Number(f.bunga) > 40).length, 'Hitung ulang beban bulanan; pertimbangkan pelunasan sebagai syarat cair.', 2);
    add('Eksposur berisiko', 'Fasilitas baru < 3 bulan', baru.length, 'Tanyakan penggunaan dana fasilitas baru sebelum menambah eksposur.', 2);
    add('Eksposur berisiko', 'Banyak kreditur aktif (≥ 4)', new Set(akt.map(f => f.kreditur)).size >= 4 ? new Set(akt.map(f => f.kreditur)).size : 0, 'Minta daftar kewajiban lengkap; waspada gali lubang tutup lubang.', 2);
    const angs = sum(akt, 'angs');
    return {
      nama, peran: peran(nama),
      aktif: akt.length, lunas: fs.filter(f => !f.aktif).length,
      plafon: akt.reduce((s, f) => s + (Number(f.plafon) || Number(f.plafonAwal) || 0), 0),
      baki: sum(akt, 'baki'), angs,
      konsumtif: akt.filter(f => KONSUMTIF.test(f.kat || '')).length, bakiKonsumtif: sum(akt.filter(f => KONSUMTIF.test(f.kat || '')), 'baki'),
      produktif: akt.filter(f => PRODUKTIF.test(f.kat || '')).length, bakiProduktif: sum(akt.filter(f => PRODUKTIF.test(f.kat || '')), 'baki'),
      kolKini: akt.length ? Math.max(...akt.map(f => Number(f.kol) || 1)) : null,
      kolTerburuk: fs.length ? Math.max(...fs.map(histMax)) : null,
      dpd: akt.length ? Math.max(...akt.map(f => Number(f.dpd) || 0)) : 0,
      kreditur: new Set(fs.map(f => f.kreditur)).size,
      hapusBuku: fs.filter(f => /hapus/i.test(f.kondisi || '')).length,
      tunggakan: fs.filter(f => /hapus/i.test(f.kondisi || '') || f.aktif).reduce((s, f) => s + (Number(f.tPokok) || 0) + (Number(f.tBunga) || 0) + (Number(f.denda) || 0), 0),
      pendMinDsr40: angs / 0.4,
      indikator: ind, menyala: ind.filter(i => i.ya).length,
      fas: fs,
    };
  });
  // proyeksi angsuran 24 bulan ke depan (semua fasilitas aktif)
  const ym0 = now.slice(0, 7), proy = [];
  for (let i = 0; i < 24; i++) {
    const ym = tambahBulan(ym0, i);
    const rinci = fas.filter(f => f.aktif && (!f.jt || f.jt.slice(0, 7) >= ym));
    proy.push({ ym, total: rinci.reduce((s, f) => s + (Number(f.angs) || 0), 0), n: rinci.length });
  }
  return { entitas: hasil, fas, proyeksi: proy, totalAngs: hasil.reduce((s, e) => s + e.angs, 0), totalBaki: hasil.reduce((s, e) => s + e.baki, 0) };
}

// ---------- klasifikasi mutasi ----------
const digitsOf = s => String(s || '').replace(/\D/g, '');
const runsOf = s => (String(s || '').match(/\d{6,}/g) || []);
const adaNomor = (runs, no) => no.length >= 6 && runs.some(r => r.includes(no) || (r.length >= 9 && no.includes(r)));
function sigKode(k) {
  const toks = String(k || '').toUpperCase().replace(/[^A-Z0-9: ]/g, ' ').split(/\s+/).filter(t => t.length >= 6 && /[A-Z]/.test(t) && /\d/.test(t));
  if (!toks.length) return '';
  let t = toks[0]; const seg = t.split(':');
  if (seg.length > 2) t = seg.slice(0, -1).join(':');
  return t;
}
const BANK_RE = { BCA: /\bBCA\b|CENTRAL ASIA|^014\b|\| ?014\b/i, BRI: /\bBRI\b|RAKYAT INDONESIA|BRIMO|^002\b|\| ?002\b/i, Mandiri: /MANDIRI|\| ?008\b/i, BNI: /\bBNI\b|NEGARA INDONESIA|\| ?009\b/i, BSI: /\bBSI\b|SYARIAH INDONESIA|\| ?451\b/i, BTN: /\bBTN\b|TABUNGAN NEGARA|\| ?200\b/i };
const sebutBank = (k, bank) => !!(BANK_RE[bank] && BANK_RE[bank].test(k || ''));
const bulat = v => v >= 5e6 && v % 1e5 === 0;

// rekening: [{id, bank, nama, no, tx:[...]}]. slik: hasil analisaSlik (opsional). ubah: {"rekId:idx": kat}
export function klasifikasi(rekening, opsi) {
  opsi = opsi || {};
  const namaPemilik = opsi.nama || '';
  const fas = (opsi.slik && opsi.slik.fas) || [];
  const noRek = rekening.map(r => digitsOf(r.no)).filter(n => n.length >= 6);
  const semua = [];
  rekening.forEach(r => r.tx.forEach((x, i) => semua.push(Object.assign({}, x, { rek: r.id, bank: r.bank, idx: i, key: r.id + ':' + i, kat: '', flag: [], cat: [], dh: hari(x.t) }))));
  const akadList = fas.map(f => ({ f, dg: digitsOf(f.akad) })).filter(a => a.dg.length >= 6);

  for (const x of semua) {
    const k = x.k || '', up = k.toUpperCase(), nil = x.c || x.d;
    if (RE.judi.test(k)) x.flag.push('judi');
    if (RE.pinjol.test(k)) x.flag.push('pinjol');
    if (RE.leasing.test(k)) x.flag.push('leasing');
    if (bulat(nil)) x.flag.push('bulat');
    if (x.j && /^(0[0-4]):/.test(x.j)) x.flag.push('malam');
    const runs = runsOf(k);
    const akad = akadList.find(a => adaNomor(runs, a.dg));
    const rekLain = noRek.find(n => adaNomor(runs, n) && n !== digitsOf((rekening.find(r => r.id === x.rek) || {}).no));
    if (x.c) {
      if (akad) { x.kat = 'pinjaman'; x.cat.push('No. akad cocok dengan SLIK: ' + akad.f.kreditur); x.fas = fas.indexOf(akad.f); }
      else if (RE.qr.test(k)) x.kat = 'usaha';
      else if (rekLain || sebutNama(k, namaPemilik)) { x.kat = 'sendiri'; x.cat.push(rekLain ? 'Menyebut nomor rekening sendiri yang lain' : 'Menyebut nama pemilik rekening'); }
      else if (RE.tunai.test(k)) x.kat = 'tunai';
      else if (RE.pinjamanKata.test(k)) x.kat = 'pinjaman';
      else if (RE.biaya.test(k) && nil < 1e5) x.kat = 'biaya';
      else if (RE.refund.test(k)) x.kat = 'nonusaha';
      else x.kat = 'masuk';
    } else {
      if (akad) { x.kat = 'angsuran'; x.cat.push('No. akad cocok dengan SLIK: ' + akad.f.kreditur); x.fas = fas.indexOf(akad.f); }
      else if (RE.biaya.test(k) && nil <= 1e4) x.kat = 'biaya';
      else if (rekLain || (sebutNama(k, namaPemilik) && RE.transfer.test(k))) { x.kat = 'sendiri'; x.cat.push(rekLain ? 'Menyebut nomor rekening sendiri yang lain' : 'Menyebut nama pemilik rekening'); }
      else if (RE.tunai.test(k)) x.kat = 'tunai';
      else if (x.flag.includes('leasing') || x.flag.includes('pinjol')) x.kat = 'angsuran';
      else if (RE.biaya.test(k) && nil <= 1e5) x.kat = 'biaya';
      else if (RE.prive.test(k)) x.kat = 'prive';
      else if (RE.usahaKeluar.test(k)) x.kat = 'belanja';
      else if (RE.bayar.test(k)) x.kat = 'bayar';
      else if (RE.transfer.test(k)) x.kat = 'keluar';
      else x.kat = 'lain';
    }
  }

  const bankOf = id => (rekening.find(r => r.id === id) || {}).bank || '';
  // pasangan antar rekening sendiri: debit di rek A ≈ kredit di rek B, selisih ≤ 0,5% atau ≤ Rp6.500, beda ≤ 2 hari
  if (rekening.length > 1) {
    const kr = semua.filter(x => x.c && ['masuk', 'sendiri', 'lain', 'nonusaha'].includes(x.kat));
    for (const x of semua.filter(x => x.d && ['keluar', 'sendiri', 'lain', 'bayar', 'belanja', 'prive'].includes(x.kat))) {
      const p = kr.find(y => !y.pair && y.rek !== x.rek && Math.abs(y.dh - x.dh) <= 2 && Math.abs(y.c - x.d) <= Math.max(6500, x.d * 0.005) && x.d >= 1e5
        && (x.kat === 'sendiri' || y.kat === 'sendiri' || sebutBank(x.k, bankOf(y.rek)) || sebutBank(y.k, bankOf(x.rek))));
      if (p) { x.kat = p.kat = 'sendiri'; x.pair = p.key; p.pair = x.key; x.cat.push('Pasangan transfer ke rekening sendiri (' + (rekening.find(r => r.id === p.rek) || {}).bank + ')'); p.cat.push('Pasangan transfer dari rekening sendiri (' + (rekening.find(r => r.id === x.rek) || {}).bank + ')'); }
    }
  }

  // pencairan pinjaman dari SLIK: tanggal mulai ±3 hari & nominal 60–100% plafon awal
  for (const f of fas) {
    if (!f.mulai || !(Number(f.plafonAwal) > 0)) continue;
    const c = semua.find(x => x.c && ['masuk', 'lain', 'cek'].includes(x.kat) && Math.abs(x.dh - hari(f.mulai)) <= 3 && x.c >= 0.6 * f.plafonAwal && x.c <= f.plafonAwal * 1.001 && x.c >= 5e6);
    if (c) { c.kat = 'pinjaman'; c.fas = fas.indexOf(f); c.cat.push('Tanggal & nominal cocok dengan fasilitas baru ' + f.kreditur + ' (mulai ' + f.mulai + ')'); }
  }

  // angsuran dari SLIK: per jatuh tempo, cari debit yang nominalnya cocok (±3% bila ada kata kunci leasing/pinjol, ±0,5% bila tidak)
  const tAll = semua.map(x => x.dh); const hMin = Math.min(...tAll), hMax = Math.max(...tAll);
  fas.forEach((f, fi) => {
    const A = Number(f.angs); if (!(A >= 5e4) || !f.mulai) return;
    for (const D of jadwalJatuhTempo(f, dariHari(hMin - 30), dariHari(hMax))) {
      const dD = hari(D);
      if (semua.some(x => x.fas === fi && x.d && x.dh - dD >= -15 && x.dh - dD <= 45 && !x._slot)) { const y = semua.find(x => x.fas === fi && x.d && x.dh - dD >= -15 && x.dh - dD <= 45 && !x._slot); y._slot = D; continue; }
      const cand = semua.filter(x => x.d && x.fas == null && x.kat !== 'sendiri' && x.dh - dD >= -15 && x.dh - dD <= 45)
        .map(x => ({ x, sel: Math.abs(x.d - A) / A, tol: (x.flag.includes('leasing') || x.flag.includes('pinjol')) ? 0.03 : 0.005 }))
        .filter(c => c.sel <= c.tol).sort((p, q) => p.sel - q.sel || Math.abs(p.x.dh - dD) - Math.abs(q.x.dh - dD));
      if (cand.length) { const x = cand[0].x; x.kat = 'angsuran'; x.fas = fi; x._slot = D; x.cat.push('Nominal cocok dengan angsuran ' + f.kreditur + ' di SLIK (jatuh tempo ' + D + ')'); }
    }
  });

  // kredit rutin berkode sama (mis. settlement QRIS bank lain) → 'cek'
  const grup = {};
  for (const x of semua) if (x.c && x.kat === 'masuk') { const s = sigKode(x.k); if (s) (grup[x.rek + '|' + s] = grup[x.rek + '|' + s] || []).push(x); }
  const kodeRutin = [];
  for (const [g, xs] of Object.entries(grup)) {
    const hariUnik = new Set(xs.map(x => x.t)).size;
    if (hariUnik < 6) continue;
    const med = xs.map(x => x.c).sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const jam = {}; xs.forEach(x => { if (x.j) jam[x.j.slice(0, 2)] = (jam[x.j.slice(0, 2)] || 0) + 1; });
    const jamTop = Object.entries(jam).sort((a, b) => b[1] - a[1])[0];
    const diAwal = xs.filter(x => String(x.k || '').toUpperCase().replace(/[^A-Z0-9: ]/g, ' ').trim().indexOf(g.split('|')[1]) <= 12).length >= xs.length * 0.7;
    const jamSama = jamTop && jamTop[1] >= xs.length * 0.7;
    if (!diAwal && !jamSama) continue;
    const kecil = med < 5e6 && xs.filter(x => bulat(x.c)).length < xs.length / 2;
    const info = { rek: xs[0].rek, kode: g.split('|')[1], n: xs.length, hari: hariUnik, total: xs.reduce((s, x) => s + x.c, 0), median: med, jam: jamSama ? jamTop[0] + ':00' : '', dari: xs[0].t, sampai: xs[xs.length - 1].t, kecil };
    kodeRutin.push(info);
    if (kecil) xs.forEach(x => { x.kat = 'cek'; x.cat.push('Kredit rutin kode ' + info.kode + ' (' + hariUnik + ' hari' + (info.jam ? ', selalu sekitar jam ' + info.jam : '') + '). Kemungkinan settlement QRIS/merchant; konfirmasi.'); });
  }

  // dana numpang lewat: kredit ≥ 5 jt (bukan omzet/sendiri) yang ≥ 80% keluar lagi dalam 2 hari
  const perRek = {}; semua.forEach(x => (perRek[x.rek] = perRek[x.rek] || []).push(x));
  for (const xs of Object.values(perRek)) {
    for (const x of xs) {
      if (!x.c || x.c < 5e6 || ['usaha', 'sendiri', 'cek'].includes(x.kat)) continue;
      const ys = xs.filter(y => y.d && y.dh >= x.dh && y.dh <= x.dh + 2 && y.kat !== 'angsuran' && y.kat !== 'biaya' && y.kat !== 'sendiri' && y.kat !== 'pass');
      const out = ys.reduce((s, y) => s + y.d, 0);
      if (out >= 0.8 * x.c) {
        x.flag.push('pass');
        if (x.kat === 'masuk' || x.kat === 'lain') { x.kat = 'pass'; x.cat.push('Rp' + Math.round(out).toLocaleString('id-ID') + ' keluar lagi dalam 2 hari'); }
        // dana keluarnya ikut dikeluarkan dari biaya usaha (sampai sebesar dana masuknya), supaya arus kas tidak terpotong dua kali
        if (x.kat === 'pass' || x.kat === 'pinjaman') {
          let sisa = x.c;
          for (const y of ys.slice().sort((p, q) => q.d - p.d)) {
            if (sisa <= 0) break; if (y.d > sisa * 1.05) continue;
            y.kat = 'pass'; y.flag.push('pass'); y.cat.push('Keluar lagi dari dana masuk ' + x.t + ' Rp' + Math.round(x.c).toLocaleString('id-ID') + (x.kat === 'pinjaman' ? ' (pencairan pinjaman)' : ''));
            sisa -= y.d;
          }
        }
      }
    }
  }

  // koreksi analis
  const ubah = opsi.ubah || {};
  for (const x of semua) { x.katAuto = x.kat; if (ubah[x.key] && KAT[ubah[x.key]]) { x.kat = ubah[x.key]; x.diubah = true; } }
  return { tx: semua, kodeRutin };
}

// ---------- kelompok dana keluar (untuk arus kas & DSCR versi rekening koran) ----------
// Setiap debit masuk ke satu kelompok. 'tunai' dipisah karena porsinya (usaha vs pribadi) ditentukan analis.
export const KELUAR = {
  belanja: { l: 'Belanja usaha / bayar pemasok, gaji, sewa', usaha: true },
  bayar:   { l: 'Pembayaran & tagihan', usaha: true },
  keluar:  { l: 'Transfer keluar ke pihak lain', usaha: true },
  biaya:   { l: 'Biaya bank & pajak', usaha: true },
  lain:    { l: 'Debit lainnya', usaha: true },
  tunai:   { l: 'Tarik tunai', usaha: null },
  prive:   { l: 'Penarikan pribadi / keluarga', usaha: false },
  angsuran:{ l: 'Angsuran pinjaman', usaha: false },
  sendiri: { l: 'Pindah ke rekening sendiri', usaha: false },
  pass:    { l: 'Dana numpang lewat (keluar lagi)', usaha: false },
};
export const kelompokKeluar = kat => KELUAR[kat] ? kat : 'lain';
function rekapKeluar(m) {
  const o = {}; for (const k of Object.keys(KELUAR)) o['k_' + k] = 0;
  for (const x of m) if (x.d) o['k_' + kelompokKeluar(x.kat)] += x.d;
  return o;
}

// Arus kas bersih & DSCR per bulan dari rekening koran.
// opsi: { dasar:'bersih'|'omzet', tunai: 0..1 (porsi tarik tunai yang dianggap biaya usaha), rt: biaya rumah tangga/bln,
//         lain: penghasilan lain/bln, angsLama: angsuran berjalan/bln (null = pakai angsuran terbayar di mutasi), angsBaru, dscrMin, dscrOk }
export function arusKas(gab, opsi) {
  opsi = opsi || {};
  const porsi = Math.min(1, Math.max(0, opsi.tunai == null ? 1 : Number(opsi.tunai)));
  const penuh = gab.filter(g => !g.parsial), basis = penuh.length ? penuh : gab;
  const rows = gab.map(g => {
    const masuk = opsi.dasar === 'omzet' ? g.omzet : g.crBersih;
    const rinci = {}; let biaya = 0;
    for (const [k, v] of Object.entries(KELUAR)) {
      const n = g['k_' + k] || 0;
      const u = v.usaha === true ? n : v.usaha === null ? n * porsi : 0;
      if (u) { rinci[k] = u; biaya += u; }
    }
    const prive = (g.k_prive || 0) + (g.k_tunai || 0) * (1 - porsi);
    return { ym: g.ym, parsial: g.parsial, masuk, biaya, rinci, prive, angsuran: g.angsuran || 0, sendiri: g.k_sendiri || 0, labaKas: masuk - biaya };
  });
  const rb = rows.filter(r => basis.includes(gab.find(g => g.ym === r.ym)));
  const avg = f => rb.length ? rb.reduce((s, r) => s + f(r), 0) / rb.length : 0;
  const med = f => { const a = rb.map(f).sort((p, q) => p - q); if (!a.length) return 0; const i = Math.floor(a.length / 2); return a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2; };
  const priveRata = avg(r => r.prive);
  const rtInput = Math.max(0, Number(opsi.rt) || 0);
  const rt = Math.max(rtInput, priveRata);
  const lain = Math.max(0, Number(opsi.lain) || 0);
  const angsMutasi = avg(r => r.angsuran);
  const angsLama = opsi.angsLama != null && isFinite(opsi.angsLama) ? Math.max(0, Number(opsi.angsLama)) : angsMutasi;
  const angsBaru = Math.max(0, Number(opsi.angsBaru) || 0);
  const dscrMin = Number(opsi.dscrMin) || 1, dscrOk = Number(opsi.dscrOk) || 1.25;
  const kewajiban = angsLama + angsBaru;
  const bersih = r => r.labaKas - rt + lain;
  rows.forEach(r => { r.arusKas = bersih(r); r.dscr = kewajiban > 0 ? r.arusKas / kewajiban : null; r.dipakai = rb.includes(r); });
  const rinciRata = {}; for (const k of Object.keys(KELUAR)) { const v = avg(r => r.rinci[k] || 0); if (v) rinciRata[k] = v; }
  const ring = { masuk: avg(r => r.masuk), biaya: avg(r => r.biaya), labaKas: avg(r => r.labaKas), rinciRata, priveRata, rtInput, rt, lain, angsMutasi, angsLama, angsBaru, kewajiban };
  ring.arusKas = ring.labaKas - rt + lain;
  ring.arusKasMedian = med(r => r.labaKas) - rt + lain;
  ring.arusKasTerendah = rb.length ? Math.min(...rb.map(r => r.labaKas)) - rt + lain : 0;
  ring.dscr = kewajiban > 0 ? ring.arusKas / kewajiban : null;
  ring.dscrMedian = kewajiban > 0 ? ring.arusKasMedian / kewajiban : null;
  ring.dscrTerendah = kewajiban > 0 ? ring.arusKasTerendah / kewajiban : null;
  ring.angsMaks = Math.max(0, ring.arusKas / dscrOk - angsLama);
  ring.angsMaksMin = Math.max(0, ring.arusKas / dscrMin - angsLama);
  ring.rasioBiaya = ring.masuk > 0 ? ring.biaya / ring.masuk : null;
  ring.nBulan = rb.length; ring.parsialSaja = !penuh.length;
  ring.status = ring.dscr == null ? '' : ring.dscr >= dscrOk ? 'ok' : ring.dscr >= dscrMin ? 'tinjau' : 'kurang';
  return { rows, ring, dscrMin, dscrOk };
}

// ---------- rekap ----------
export function rekap(rekening, tx) {
  const bulan = [...new Set(tx.map(x => bulanDari(x.t)))].sort();
  const perRek = rekening.map(r => {
    const xs = tx.filter(x => x.rek === r.id).sort((a, b) => a.idx - b.idx);
    // saldo berjalan dari saldo tercetak pertama; cocokkan ke saldo tercetak berikutnya (deteksi rekening koran diedit)
    const i0 = xs.findIndex(x => x.s != null); const beda = [];
    if (i0 >= 0) {
      let buka = xs[i0].s; for (let i = 0; i <= i0; i++) buka -= (xs[i].c || 0) - (xs[i].d || 0);
      let run = buka;
      for (const x of xs) { run = Math.round((run + (x.c || 0) - (x.d || 0)) * 100) / 100; if (x.s != null && Math.abs(x.s - run) > 1) { beda.push({ t: x.t, k: x.k, tercetak: x.s, hitung: run }); run = x.s; } x.sr = run; }
    }
    const rows = bulan.map(ym => {
      const m = xs.filter(x => bulanDari(x.t) === ym);
      if (!m.length) return { ym, kosong: true };
      const first = m[0], last = m[m.length - 1];
      const awal = first.sr != null ? first.sr - (first.c || 0) + (first.d || 0) : null;
      const akhir = last.sr != null ? last.sr : null;
      // saldo rata-rata harian (saldo akhir hari dibawa ke hari berikutnya)
      let rata = null;
      if (awal != null) {
        const y = +ym.slice(0, 4), mo = +ym.slice(5, 7), nHari = new Date(Date.UTC(y, mo, 0)).getUTCDate();
        const maxHari = Math.min(nHari, +last.t.slice(8, 10) > 0 && ym === bulanDari(xs[xs.length - 1].t) ? +last.t.slice(8, 10) : nHari);
        let sal = awal, tot = 0, j = 0;
        for (let d = 1; d <= maxHari; d++) { const iso = ym + '-' + pad(d); while (j < m.length && m[j].t <= iso) { sal = m[j].sr; j++; } tot += sal; }
        rata = tot / maxHari;
      }
      const sum = (f) => m.filter(f).reduce((s, x) => s + (x.c || 0), 0);
      return {
        ym, n: m.length, awal, akhir, rata,
        db: m.reduce((s, x) => s + (x.d || 0), 0), cr: m.reduce((s, x) => s + (x.c || 0), 0),
        omzet: sum(x => KAT[x.kat] && KAT[x.kat].omzet), cek: sum(x => x.kat === 'cek'),
        sendiriCr: sum(x => x.kat === 'sendiri'), pinjaman: sum(x => x.kat === 'pinjaman'), pass: sum(x => x.kat === 'pass'),
        angsuran: m.filter(x => x.kat === 'angsuran').reduce((s, x) => s + (x.d || 0), 0),
        tunaiDb: m.filter(x => x.kat === 'tunai' && x.d).reduce((s, x) => s + x.d, 0),
        nonusaha: sum(x => x.kat === 'nonusaha'),
        ...rekapKeluar(m),
        selisihSaldo: (awal != null && akhir != null) ? Math.round((awal + m.reduce((s, x) => s + (x.c || 0) - (x.d || 0), 0) - akhir) * 100) / 100 : null,
      };
    });
    return { rek: r, rows, beda, saldoAda: i0 >= 0 };
  });
  const gab = bulan.map(ym => {
    const rs = perRek.map(p => p.rows.find(r => r.ym === ym)).filter(r => r && !r.kosong);
    const s = k => rs.reduce((a, r) => a + (r[k] || 0), 0);
    const cr = s('cr');
    const g = { ym, cr, db: s('db'), omzet: s('omzet'), cek: s('cek'), sendiri: s('sendiriCr'), pinjaman: s('pinjaman'), pass: s('pass'), nonusaha: s('nonusaha'), angsuran: s('angsuran'), crBersih: cr - s('sendiriCr') - s('pinjaman') - s('pass') - s('nonusaha'), rata: rs.every(r => r.rata != null) ? s('rata') : null, nRek: rs.length };
    for (const k of Object.keys(KELUAR)) g['k_' + k] = s('k_' + k);
    return g;
  });
  // bulan parsial (data tidak mulai tgl awal / tidak sampai akhir bulan)
  const tMin = tx.length ? tx.reduce((a, x) => x.t < a ? x.t : a, tx[0].t) : '', tMax = tx.length ? tx.reduce((a, x) => x.t > a ? x.t : a, tx[0].t) : '';
  gab.forEach(g => {
    const y = +g.ym.slice(0, 4), mo = +g.ym.slice(5, 7), n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    g.parsial = (g.ym === tMax.slice(0, 7) && +tMax.slice(8, 10) < n - 3) || (g.ym === tMin.slice(0, 7) && +tMin.slice(8, 10) > 4);
    g.hariData = g.ym === tMax.slice(0, 7) ? +tMax.slice(8, 10) : n;
  });
  return { bulan, perRek, gab, tMin, tMax };
}

// ---------- ketepatan bayar per fasilitas SLIK ----------
export function jadwalJatuhTempo(f, dari, sampai) {
  if (!f.mulai) return [];
  const tgl = +f.mulai.slice(8, 10), out = [];
  let ym = tambahBulan(f.mulai.slice(0, 7), 1);
  while (ym <= sampai.slice(0, 7)) {
    const y = +ym.slice(0, 4), mo = +ym.slice(5, 7), n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const d = ym + '-' + pad(Math.min(tgl, n));
    if (f.jt && d > f.jt) break;
    if (d >= dari && d <= sampai) out.push(d);
    ym = tambahBulan(ym, 1);
  }
  return out;
}
export function ketepatanBayar(fas, tx, tMin, tMax) {
  const out = [];
  fas.forEach((f, fi) => {
    const bayar = tx.filter(x => x.d && x.fas === fi && x.kat === 'angsuran').sort((a, b) => a.dh - b.dh);
    const cair = tx.filter(x => x.c && x.fas === fi && x.kat === 'pinjaman');
    if (!bayar.length && !cair.length && !(f.aktif && Number(f.angs) > 0)) return;
    const dues = jadwalJatuhTempo(f, dariHari(hari(tMin) - 45), tMax), pakai = new Set(), rinci = [];
    for (const b of bayar) {
      let best = -1;
      dues.forEach((d, i) => { const sel = b.dh - hari(d); if (pakai.has(i) || sel < -15 || sel > 45) return; if (best < 0 || Math.abs(sel) < Math.abs(b.dh - hari(dues[best]))) best = i; });
      if (best < 0) { rinci.push({ t: b.t, nil: b.d, rek: b.bank, jt: null, telat: null }); continue; }
      pakai.add(best); rinci.push({ t: b.t, nil: b.d, rek: b.bank, jt: dues[best], telat: b.dh - hari(dues[best]) });
    }
    const terlewat = bayar.length ? dues.filter((d, i) => !pakai.has(i) && hari(d) >= hari(tMin) && hari(d) + 10 <= hari(tMax)) : [];
    const tel = rinci.filter(r => r.telat != null).map(r => r.telat);
    out.push({ fi, f, rinci, cair, terlewat, tglJt: f.mulai ? +f.mulai.slice(8, 10) : null,
      telatMaks: tel.length ? Math.max(...tel) : null, telatMin: tel.length ? Math.min(...tel) : null,
      rataBayar: bayar.length ? bayar.reduce((s, b) => s + b.d, 0) / bayar.length : null });
  });
  return out;
}

// ---------- temuan otomatis (kalimat) ----------
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const jt = n => 'Rp' + (Math.round((n || 0) / 1e5) / 10).toLocaleString('id-ID') + ' jt';
export function temuan(ctx) {
  const { rek, kls, slikA, tepat, margin } = ctx;
  const T = [];
  const add = (lvl, teks) => T.push({ lvl, teks });
  const penuh = rek.gab.filter(g => !g.parsial);
  const omz = (penuh.length ? penuh : rek.gab).map(g => g.omzet);
  const rataOmz = omz.length ? omz.reduce((a, b) => a + b, 0) / omz.length : 0;
  if (rek.gab.length) add('info', 'Omzet usaha teridentifikasi rata-rata ' + jt(rataOmz) + '/bulan' + (penuh.length < rek.gab.length ? ' (bulan tidak penuh tidak dihitung)' : '') + '. Total kredit masuk ' + jt(rek.gab.reduce((s, g) => s + g.cr, 0)) + ', yang bukan omzet dikeluarkan.');
  const sendiri = rek.gab.reduce((s, g) => s + g.sendiri, 0);
  if (sendiri > 0) add('warn', 'Transfer antar rekening sendiri ' + jt(sendiri) + ' dikeluarkan dari dana masuk supaya tidak terhitung dua kali.');
  kls.kodeRutin.filter(k => k.kecil).forEach(k => kls.tx.filter(x => x.rek === k.rek && x.c && x.cat.some(c => c.includes('kode ' + k.kode))).every(x => x.kat === 'usaha')
    ? add('info', 'Kredit rutin berkode "' + k.kode + '" (' + k.hari + ' hari, total ' + jt(k.total) + ') sudah ditandai analis sebagai omzet usaha. Pastikan bukti merchant/QRIS ada di berkas.')
    : add('warn', 'Ada kredit rutin berkode "' + k.kode + '" di ' + k.hari + ' hari berbeda (' + k.dari + ' s/d ' + k.sampai + (k.jam ? ', selalu sekitar jam ' + k.jam : '') + '), total ' + jt(k.total) + '. Polanya mirip settlement QRIS/merchant. Minta bukti merchant; kalau benar, ubah kategorinya jadi Omzet usaha.'));
  const pass = kls.tx.filter(x => x.kat === 'pass');
  if (pass.length) add('warn', pass.length + ' dana masuk besar (total ' + jt(pass.reduce((s, x) => s + x.c, 0)) + ') langsung keluar lagi ≤2 hari. Ini bukan omzet; tanyakan asal dan tujuannya.');
  const cair = kls.tx.filter(x => x.kat === 'pinjaman');
  cair.forEach(x => add('bad', 'Pencairan pinjaman ' + rp(x.c) + ' tgl ' + x.t + (x.fas != null && slikA ? ' dari ' + slikA.fas[x.fas].kreditur : '') + '. ' + (x.cat[0] || '')));
  (tepat || []).forEach(p => {
    if (!p.f.aktif && !(p.telatMaks > 0)) return;
    if (!p.rinci.length) { if (p.f.aktif && Number(p.f.angs) > 0) add('warn', 'Angsuran ' + p.f.kreditur + ' (' + rp(p.f.angs) + '/bln) tidak terlihat di rekening yang diunggah. Tanyakan dibayar dari mana.'); return; }
    const tel = p.rinci.filter(r => r.telat != null);
    const bank = [...new Set(p.rinci.map(r => r.rek))].join(' & ');
    let s = 'Angsuran ' + p.f.kreditur + ' ±' + rp(p.f.angs) + '/bln terbayar ' + p.rinci.length + 'x dari ' + bank;
    if (tel.length) { const mx = p.telatMaks, mn = p.telatMin; s += mx > 0 ? (mn > 0 ? ', selalu telat ' + (mn === mx ? mx : mn + '–' + mx) + ' hari' : ', paling telat ' + mx + ' hari') + ' dari jatuh tempo tgl ' + p.tglJt : (p.terlewat.length ? ', yang terlihat tepat waktu' : ', tepat waktu'); }
    if (p.rataBayar && p.f.angsEst && Math.abs(p.rataBayar - p.f.angs) / p.f.angs > 0.05) s += '. Nominal riil di rekening ' + rp(p.rataBayar) + ' (estimasi SLIK ' + rp(p.f.angs) + ')';
    if (p.terlewat.length) s += '. Jatuh tempo tanpa pembayaran terlihat: ' + p.terlewat.join(', ');
    add(tel.some(r => r.telat > 0) || p.terlewat.length ? 'warn' : 'ok', s + '.');
  });
  const judi = kls.tx.filter(x => x.flag.includes('judi'));
  if (judi.length) add('bad', judi.length + ' transaksi mengandung kata kunci judi online. Cek manual di tab Mutasi.');
  else if (kls.tx.length) add('info', 'Tidak ada kata kunci judi online di uraian. Ini bukan bukti tidak ada aktivitas judi.');
  if (slikA) {
    slikA.entitas.forEach(e => {
      if (e.hapusBuku) add('bad', e.nama + (e.peran ? ' (' + e.peran + ')' : '') + ': ada ' + e.hapusBuku + ' fasilitas hapus buku, sisa kewajiban ' + jt(e.tunggakan) + '. Sesuai praktik, minta surat lunas sebelum diproses.');
      else if (e.kolTerburuk >= 3) add('bad', e.nama + ': kolektibilitas terburuk 24 bulan KOL ' + e.kolTerburuk + '.');
    });
    if (slikA.totalAngs > 0 && rataOmz > 0) {
      const m = margin || 0.35, laba = rataOmz * m, rasio = slikA.totalAngs / laba;
      add(rasio >= 1 ? 'bad' : rasio >= 0.6 ? 'warn' : 'ok', 'Angsuran berjalan di SLIK ' + jt(slikA.totalAngs) + '/bln = ' + Math.round(slikA.totalAngs / rataOmz * 100) + '% dari omzet, atau ' + Math.round(rasio * 100) + '% dari perkiraan laba (margin ' + Math.round(m * 100) + '%).' + (rasio >= 1 ? ' Kapasitas bayar sudah habis sebelum kredit baru.' : ''));
    }
  }
  return T;
}

// ---------- impor ekspor SLIK Kairos (sheet "Detail Fasilitas" + "Riwayat Kolektibilitas") ----------
export function dariKairos(det, hist) {
  const h = (det[0] || []).map(x => String(x || '').trim().toLowerCase());
  const col = n => h.findIndex(x => x === n.toLowerCase());
  const C = { ent: col('Entitas'), kreditur: col('Kreditur'), jenis: col('Jenis Kredit'), kat: col('Kategori'), akad: col('No Akad'), plafonAwal: col('Plafon Awal'), plafon: col('Plafon'), baki: col('Baki Debet'), bunga: col('Bunga % p.a.'), tenor: col('Tenor (bln)'), angs: col('Angsuran / bln'), mulai: col('Tgl Mulai'), jt: col('Jatuh Tempo'), kol: col('Kol'), dpd: col('Hari Tunggakan'), tPokok: col('Tunggakan Pokok'), tBunga: col('Tunggakan Bunga'), denda: col('Denda'), kondisi: col('Kondisi'), aktif: col('Aktif?'), agunan: col('Nilai Agunan'), restru: col('Restrukturisasi') };
  if (C.kreditur < 0 || C.baki < 0) return null;
  const num = new Set(['plafonAwal', 'plafon', 'baki', 'bunga', 'tenor', 'angs', 'kol', 'dpd', 'tPokok', 'tBunga', 'denda', 'agunan']);
  const fas = [];
  for (let r = 1; r < det.length; r++) {
    const row = det[r]; if (!row || !row[C.kreditur]) continue;
    const f = {};
    for (const [k, i] of Object.entries(C)) { if (i < 0) continue; let v = row[i]; if (num.has(k)) v = angka(v); else if (k === 'mulai' || k === 'jt') v = tglISO(v); else v = v == null ? '' : String(v).trim(); f[k] = v; }
    f.angsSumber = 'kairos';
    fas.push(f);
  }
  if (hist && hist.length > 1) {
    const hh = hist[0].map(x => String(x || ''));
    const cK = hh.findIndex(x => /kreditur/i.test(x)), cE = hh.findIndex(x => /entitas/i.test(x));
    const cols = hh.map((x, i) => /^\d{4}-\d{2}$/.test(x) ? i : -1).filter(i => i >= 0);
    for (let r = 1; r < hist.length; r++) {
      const f = fas[r - 1]; const row = hist[r]; if (!f || !row) continue;
      if (cK >= 0 && row[cK] && String(row[cK]).trim() !== f.kreditur) continue;
      f.hist = {}; cols.forEach(i => { const v = Number(row[i]); if (v) f.hist[hh[i]] = v; });
    }
  }
  const ents = [...new Set(fas.map(f => f.ent))].map((nama, i) => ({ nama, peran: i === 0 ? '' : '' }));
  return { sumber: 'Excel', fas, entitas: ents };
}
