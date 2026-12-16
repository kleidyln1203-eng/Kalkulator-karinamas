// Pembaca PDF rekening koran (BCA e-statement, BRI laporan transaksi, dan format tabel serupa).
// Masukan: pages = [{ items: [{ s, x, y, w }] }] (y dari atas, hasil pdf.js getTextContent), info = metadata PDF.
// Tanpa import supaya bisa dipakai di browser & diuji di Node.

const MONEY = /^-?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})$/;
const BULAN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12, january: 1, february: 2, march: 3, may: 5, june: 6, july: 7, august: 8, october: 10, december: 12 };
const pad = n => String(n).padStart(2, '0');
const uang = s => { s = String(s).trim(); const neg = s.startsWith('-'); s = s.replace(/^-/, ''); const dec = s.slice(-3, -2); const v = parseFloat(dec === ',' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')); return neg ? -v : v; };

export function kelompokBaris(items, tol) {
  tol = tol || 2.5;
  const xs = items.filter(i => String(i.s).trim()).slice().sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = [];
  for (const it of xs) {
    const L = lines.find(l => Math.abs(l.y - it.y) <= tol);
    if (L) L.items.push(it); else lines.push({ y: it.y, items: [it] });
  }
  lines.forEach(l => { l.items.sort((a, b) => a.x - b.x); l.text = l.items.map(i => i.s.trim()).join(' '); });
  return lines.sort((a, b) => a.y - b.y);
}

const EDITOR = /(ilovepdf|smallpdf|sejda|pdfescape|pdf-?xchange|foxit ?phantom|foxit ?pdf editor|nitro|wondershare|pdfelement|canva|microsoft.*word|libreoffice|openoffice|wps|google docs|photoshop|illustrator|inkscape|pdf ?candy|soda ?pdf|pdffiller|dochub|camscanner|adobe acrobat(?! distiller)|acrobat pro|pdf24|online2pdf|word ?to ?pdf|quartz pdfcontext)/i;
const POLA_BANK = {
  BCA: /bank central asia|e-?statement batch generator/i,
  BRI: /microsoft reporting services|bank rakyat|\bbri\b/i,
};
const tglPdf = s => { const m = String(s || '').match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/); return m ? m[1] + '-' + m[2] + '-' + m[3] + (m[4] ? ' ' + m[4] + ':' + (m[5] || '00') : '') : ''; };

export function cekMetadata(info, bank) {
  const out = [], creator = String(info.Creator || ''), producer = String(info.Producer || ''), author = String(info.Author || '');
  const sig = [creator, producer, author].filter(Boolean).join(' · ');
  if (EDITOR.test(creator + ' ' + producer)) out.push({ lvl: 'bad', teks: 'File dibuat/disimpan ulang dengan aplikasi pengolah PDF (' + sig + '). Rekening koran asli dari bank tidak dibuat dengan aplikasi ini; minta file asli atau cetak ulang dari bank.' });
  else if (POLA_BANK[bank] && !POLA_BANK[bank].test(sig)) out.push({ lvl: 'warn', teks: 'Pembuat file tidak sesuai pola e-statement ' + bank + ' yang dikenal (' + (sig || 'kosong') + '). Belum tentu palsu (bisa dari kanal lain), tapi cocokkan dengan aslinya.' });
  else if (POLA_BANK[bank]) out.push({ lvl: 'ok', teks: 'Pembuat file sesuai pola e-statement ' + bank + ' (' + (creator || producer) + ').' });
  const c = tglPdf(info.CreationDate), m = tglPdf(info.ModDate);
  if (c && m && m.slice(0, 13) !== c.slice(0, 13)) out.push({ lvl: 'warn', teks: 'File diubah setelah dibuat (dibuat ' + c + ', diubah ' + m + ').' });
  return { out, creator, producer, author, dibuat: c, diubah: m };
}

function deteksiBank(lines, info) {
  const t = lines.slice(0, 60).map(l => l.text).join(' ').toUpperCase() + ' ' + String(info.Author || '') + ' ' + String(info.Creator || '');
  if (/REKENING TAHAPAN|REKENING GIRO|BANK CENTRAL ASIA|E-STATEMENT BATCH GENERATOR/i.test(t)) return 'BCA';
  if (/LAPORAN TRANSAKSI FINANSIAL|STATEMENT OF FINANCIAL TRANSACTION|SIMPEDES|BRITAMA|BANK RAKYAT/i.test(t)) return 'BRI';
  if (/MANDIRI/i.test(t)) return 'Mandiri';
  if (/\bBNI\b|NEGARA INDONESIA/i.test(t)) return 'BNI';
  return 'Lainnya';
}

// cari baris judul tabel & posisi kolom
const HDR = {
  tgl: /^(tanggal|tgl|date|tanggal transaksi|posting date|transaction date)$/i,
  ket: /^(keterangan|uraian|uraian transaksi|deskripsi|description|transaction description|remark)$/i,
  cbg: /^(cbg|cabang|teller|user id|kode)$/i,
  mut: /^(mutasi|jumlah|amount|nominal)$/i,
  db: /^(debet|debit|db|mutasi debet|mutasi debit)$/i,
  cr: /^(kredit|credit|cr|mutasi kredit)$/i,
  saldo: /^(saldo|balance)$/i,
};
function cariHeader(lines) {
  for (const l of lines) {
    const col = {};
    for (const it of l.items) { const s = it.s.trim(); for (const [k, re] of Object.entries(HDR)) if (col[k] == null && re.test(s)) { col[k] = { x: it.x, c: it.x + (it.w || 0) / 2, r: it.x + (it.w || 0) }; break; } }
    if (col.tgl && col.saldo && (col.mut || col.db || col.cr)) return { y: l.y, col };
  }
  return null;
}

export function bacaRekeningKoranPdf(pages, info) {
  info = info || {};
  const semua = []; pages.forEach((p, pi) => kelompokBaris(p.items).forEach(l => { l.page = pi; semua.push(l); }));
  const bank = deteksiBank(semua, info);
  const hasil = { bank, nama: '', no: '', periode: '', tahun: null, tx: [], total: {}, cek: [], halaman: pages.length };
  const teks = semua.map(l => l.text);
  // identitas
  const lNo = semua.find(l => /^no\.? ?rekening|^account no/i.test(l.text) || /NO\. ?REKENING/i.test(l.text));
  if (lNo) { const v = lNo.items.filter(i => /\d{6,}/.test(i.s.replace(/\s/g, ''))).pop(); if (v) hasil.no = v.s.replace(/\D/g, ''); }
  if (bank === 'BCA' && lNo) { const n = semua.filter(l => l.page === lNo.page && Math.abs(l.y - lNo.y) <= 4).flatMap(l => l.items).filter(i => i.x < 250 && /[A-Za-z]/.test(i.s)); if (n.length) hasil.nama = n.map(i => i.s.trim()).join(' '); }
  const lKpd = semua.findIndex(l => /kepada yth/i.test(l.text));
  if (lKpd >= 0) { const nx = semua.slice(lKpd + 1, lKpd + 4).find(l => l.items[0].x < 300 && /[A-Za-z]{3,}/.test(l.items[0].s) && !/statement|to\b/i.test(l.items[0].s)); if (nx) hasil.nama = nx.items[0].s.trim(); }
  const lPer = semua.find(l => /periode|period/i.test(l.text) && /\d{4}|\d{2}\/\d{2}\/\d{2}/.test(l.text));
  if (lPer) {
    hasil.periode = lPer.text.replace(/^.*?(periode( transaksi)?|period)\s*:?\s*/i, '').trim();
    const m = hasil.periode.match(/([A-Za-z]+)\s+(\d{4})/); if (m && BULAN[m[1].toLowerCase()]) { hasil.tahun = +m[2]; hasil.bulan = BULAN[m[1].toLowerCase()]; }
    const m2 = hasil.periode.match(/(\d{2})\/(\d{2})\/(\d{2,4})/); if (m2 && !hasil.tahun) { hasil.tahun = +m2[3] < 100 ? 2000 + +m2[3] : +m2[3]; hasil.bulan = +m2[2]; }
  }
  // tabel per halaman
  let hdr = null; let cur = null; let lastY = 0; let lastPage = -1; let stop = false; let sisaHdr = null;
  const STOP = /bersambung|^saldo awal\s*:|^mutasi (cr|db)\s*:|^saldo akhir\s*:|opening balance|^terbilang|total transaksi/i;
  const tutup = () => { if (cur) { hasil.tx.push(cur); cur = null; } };
  for (const l of semua) {
    if (l.page !== lastPage) { tutup(); lastPage = l.page; const h = cariHeader(semua.filter(x => x.page === l.page)); sisaHdr = h; if (h) hdr = h; }
    if (!hdr || stop) continue;
    if (sisaHdr && l.y <= sisaHdr.y + 2) continue; // kop & judul kolom halaman ini
    if (STOP.test(l.text) || STOP.test(l.items[0].s)) { tutup(); continue; }
    const C = hdr.col, first = l.items[0];
    const dm = first.x < (C.ket ? C.ket.x : 150) && first.s.trim().match(/^(\d{2})[\/\-](\d{2})(?:[\/\-](\d{2,4}))?(?:\s+(\d{2}:\d{2})(?::\d{2})?)?$/);
    const batasKet = Math.min(...[C.cbg, C.mut, C.db, C.cr].filter(Boolean).map(c => c.x)) - 12;
    if (dm) {
      tutup();
      let y = dm[3] ? +dm[3] : (hasil.tahun || new Date().getFullYear()); if (y < 100) y += 2000;
      if (!dm[3] && hasil.bulan === 1 && +dm[2] === 12) y -= 1;
      cur = { t: y + '-' + pad(dm[2]) + '-' + pad(dm[1]), j: dm[4] || '', k: [], d: 0, c: 0, s: null, saldoAwal: false };
      const isi = l.items.slice(1);
      const amt = isi.filter(i => MONEY.test(i.s.trim()));
      for (const a of amt) {
        const cx = a.x + (a.w || 0) / 2, v = uang(a.s);
        const dekat = Object.entries({ saldo: C.saldo, mut: C.mut, db: C.db, cr: C.cr }).filter(([, c]) => c).map(([k, c]) => [k, Math.min(Math.abs(cx - c.c), Math.abs(a.x + (a.w || 0) - c.r))]).sort((p, q) => p[1] - q[1])[0];
        if (!dekat) continue;
        if (dekat[0] === 'saldo') cur.s = v;
        else if (dekat[0] === 'db') cur.d += Math.abs(v);
        else if (dekat[0] === 'cr') cur.c += Math.abs(v);
        else { const tanda = isi.find(i => /^(DB|CR|D|K)$/i.test(i.s.trim()) && i.x > a.x && i.x - (a.x + (a.w || 0)) < 25); if (tanda && /^(DB|D)$/i.test(tanda.s.trim()) || v < 0) cur.d += Math.abs(v); else cur.c += Math.abs(v); }
      }
      cur.k.push(...isi.filter(i => !amt.includes(i) && i.x < batasKet && !/^(DB|CR)$/i.test(i.s.trim())).map(i => i.s.trim()));
      if (/^saldo awal$/i.test(cur.k.join(' ').trim())) { hasil.total.awalBaris = cur.s; cur = null; }
      lastY = l.y; continue;
    }
    if (cur && l.y - lastY <= 16) { cur.k.push(...l.items.filter(i => i.x < batasKet && i.x >= (C.ket ? C.ket.x - 120 : 0)).map(i => i.s.trim())); lastY = l.y; }
    else tutup();
  }
  tutup();
  hasil.tx = hasil.tx.filter(x => x.d || x.c).map(x => ({ t: x.t, j: x.j, k: x.k.join(' ').replace(/\s+/g, ' ').trim().slice(0, 300), d: Math.round(x.d * 100) / 100, c: Math.round(x.c * 100) / 100, s: x.s }));
  // ringkasan di akhir dokumen
  const nilai = l => l.items.filter(i => MONEY.test(i.s.trim())).map(i => uang(i.s));
  const angkaKecil = l => l.items.filter(i => /^\d{1,4}$/.test(i.s.trim())).map(i => +i.s.trim());
  for (const l of semua) {
    const t = l.text;
    if (/^saldo awal\s*:/i.test(t)) hasil.total.awal = nilai(l)[0];
    else if (/^mutasi cr\s*:/i.test(t)) { hasil.total.cr = nilai(l)[0]; hasil.total.ncr = angkaKecil(l)[0]; }
    else if (/^mutasi db\s*:/i.test(t)) { hasil.total.db = nilai(l)[0]; hasil.total.ndb = angkaKecil(l)[0]; }
    else if (/^saldo akhir\s*:/i.test(t)) hasil.total.akhir = nilai(l)[0];
  }
  const iRing = semua.findIndex(l => /saldo awal/i.test(l.text) && /saldo akhir/i.test(l.text));
  if (iRing >= 0) { const v = semua.slice(iRing + 1, iRing + 5).find(l => nilai(l).length >= 4); if (v) { const [a, b, c, d] = nilai(v); hasil.total.awal = a; hasil.total.db = b; hasil.total.cr = c; hasil.total.akhir = d; } }
  if (hasil.total.awal == null && hasil.total.awalBaris != null) hasil.total.awal = hasil.total.awalBaris;
  // kalau baris pertama tak punya saldo, isi saldo awal supaya saldo berjalan bisa dihitung
  if (hasil.total.awal != null && hasil.tx.length && hasil.tx[0].s == null) hasil.tx[0].sAwal = hasil.total.awal;
  // cek kelengkapan & keaslian
  const sum = k => Math.round(hasil.tx.reduce((s, x) => s + x[k], 0) * 100) / 100;
  const T = hasil.total, sd = sum('d'), sc = sum('c');
  const cek = hasil.cek;
  if (!hasil.tx.length) cek.push({ lvl: 'bad', teks: 'Tidak ada transaksi terbaca. Format PDF belum dikenal; kirim contohnya ke admin, sementara pakai Excel/CSV.' });
  if (T.db != null && T.cr != null) {
    const ok = Math.abs(T.db - sd) < 1 && Math.abs(T.cr - sc) < 1;
    cek.push(ok ? { lvl: 'ok', teks: 'Total debet & kredit hasil baca sama persis dengan ringkasan di PDF (DB Rp' + Math.round(sd).toLocaleString('id-ID') + ', CR Rp' + Math.round(sc).toLocaleString('id-ID') + ').' }
      : { lvl: 'bad', teks: 'Total hasil baca TIDAK sama dengan ringkasan di PDF: debet ' + Math.round(sd).toLocaleString('id-ID') + ' vs ' + Math.round(T.db).toLocaleString('id-ID') + ', kredit ' + Math.round(sc).toLocaleString('id-ID') + ' vs ' + Math.round(T.cr).toLocaleString('id-ID') + '. Ada baris yang tidak terbaca atau angka ringkasan tidak cocok dengan isi.' });
    if (T.ndb != null && T.ncr != null) { const nd = hasil.tx.filter(x => x.d).length, nc = hasil.tx.filter(x => x.c).length; if (nd !== T.ndb || nc !== T.ncr) cek.push({ lvl: 'warn', teks: 'Jumlah transaksi terbaca (' + nc + ' CR / ' + nd + ' DB) beda dengan ringkasan PDF (' + T.ncr + ' CR / ' + T.ndb + ' DB).' }); }
  } else if (hasil.tx.length) cek.push({ lvl: 'info', teks: 'PDF tidak memuat ringkasan total, jadi kelengkapan dicek dari saldo berjalan saja.' });
  if (T.awal != null && T.akhir != null && hasil.tx.length) {
    const hit = Math.round((T.awal + sc - sd) * 100) / 100;
    if (Math.abs(hit - T.akhir) >= 1) cek.push({ lvl: 'bad', teks: 'Saldo awal + kredit − debet = Rp' + hit.toLocaleString('id-ID') + ', tapi saldo akhir tercetak Rp' + T.akhir.toLocaleString('id-ID') + '.' });
    else cek.push({ lvl: 'ok', teks: 'Saldo awal + kredit − debet = saldo akhir tercetak (Rp' + T.akhir.toLocaleString('id-ID') + ').' });
  }
  // saldo per baris
  let run = T.awal != null ? T.awal : null, lompat = 0, contoh = '';
  for (const x of hasil.tx) { if (run != null) run = Math.round((run + x.c - x.d) * 100) / 100; if (x.s != null) { if (run != null && Math.abs(run - x.s) >= 1) { lompat++; if (!contoh) contoh = x.t; } run = x.s; } }
  if (lompat) cek.push({ lvl: 'bad', teks: lompat + ' titik saldo tidak nyambung dengan mutasinya (pertama ' + contoh + ').' });
  else if (hasil.tx.some(x => x.s != null)) cek.push({ lvl: 'ok', teks: 'Saldo per baris nyambung dari awal sampai akhir.' });
  const meta = cekMetadata(info, bank); hasil.meta = { creator: meta.creator, producer: meta.producer, dibuat: meta.dibuat, diubah: meta.diubah }; cek.push(...meta.out);
  return hasil;
}
