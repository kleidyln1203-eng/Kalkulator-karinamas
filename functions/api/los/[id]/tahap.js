// LOS: aksi tahapan — simpan isian, selesai (maju), tolak, batal, catat, mundur/buka kembali (Admin)
import { json, log, isAdmin } from '../../../../lib/auth.js';
import { getLos, putLos, event, maju, akhiri, syncDashboard, ID_RE, TAHAP_KEYS, KOL, OPINI_MR, PENGIKATAN, str, num, tglOk, tahapLabel, boleh, dokWajibSlik, statusBerkas, DOK, restru } from '../../../../lib/los.js';
import { getKasus } from '../../../../lib/komite.js';
import { bisaAksi } from '../../../../lib/akses.js';

const rp = n => 'Rp' + (n || 0).toLocaleString('id-ID');
const KEP = ['Disetujui', 'Disetujui dengan syarat'];

// Bersihkan isian tiap tahap. wajib=true saat menyelesaikan tahap.
function isiTahap(t, b, lama, x, wajib) {
  b = b || {}; const o = Object.assign({}, lama || {});
  const s = (k, n) => { if (b[k] !== undefined) o[k] = str(b[k], n); };
  const d = k => { if (b[k] !== undefined) { if (b[k] && !tglOk(b[k])) throw new Error('Tanggal tidak valid.'); o[k] = b[k] || ''; } };
  const n = k => { if (b[k] !== undefined) o[k] = num(b[k]); };
  const c = k => { if (b[k] !== undefined) o[k] = b[k] === true || b[k] === 'true' || b[k] === 'on'; };
  const err = m => { throw new Error(m); };
  const adaAgunan = !/Tanpa agunan|Deposito/.test(x.kredit.jenisAgunan || '');
  const kendaraan = /BPKB/.test(x.kredit.jenisAgunan || '');
  s('catatan', 1500);
  if (t === 'slik') {
    d('tgl'); n('fasilitas'); n('baki'); s('petugasSurvey', 120);
    if (b.kol !== undefined) o.kol = KOL.includes(b.kol) ? b.kol : '';
    if (wajib && !o.tgl) err('Isi tanggal cek SLIK.');
    if (wajib && !o.kol) err('Pilih kolektibilitas terburuk.');
    if (wajib && !o.petugasSurvey) err('Tentukan petugas survey (BK-002-1: PE Bisnis menentukan survey).');
  } else if (t === 'survey') {
    d('jadwal'); d('tgl'); s('petugas', 120); c('fotoRumah'); c('fotoAgunan'); c('cekFisik'); c('cekBpkb');
    if (wajib) {
      if (!o.tgl) err('Isi tanggal survey.');
      if ((o.catatan || '').length < 5) err('Tulis ringkasan hasil survey.');
      if (!o.fotoRumah) err('Centang dokumentasi rumah & lingkungan (BK-002-1).');
      if (adaAgunan && !o.fotoAgunan) err('Centang dokumentasi agunan.');
      if (kendaraan && !o.cekFisik) err('Centang cek fisik kendaraan / gesek nomor rangka & mesin (BK-002-3).');
      if (kendaraan && !o.cekBpkb) err('Centang pemeriksaan keabsahan BPKB online/offline (BK-002-3).');
      if (!x.docs.some(a => a.jenis === 'Foto survey')) err('Unggah minimal 1 dokumen "Foto survey".');
      const kurang = statusBerkas(x).filter(d => d.st === 'kurang');
      if (kurang.length) err('Berkas persyaratan harus lengkap paling lambat saat survey (SLA BK-002-1). Masih kurang ' + kurang.length + ': ' + kurang.slice(0, 4).map(d => d.l).join(', ') + (kurang.length > 4 ? ', …' : '') + '. Unggah, tandai "ada fisik", atau "tidak berlaku".');
    }
  } else if (t === 'analisa') {
    n('rk'); c('verifTelp'); s('usulan', 1500);
    if (wajib && !o.rk) err('Isi plafon rekomendasi CA.');
    if (wajib && !o.verifTelp) err('Centang verifikasi hasil survey lewat telepon (BK-002-1).');
  } else if (t === 'mr') {
    if (b.opini !== undefined) o.opini = OPINI_MR.includes(b.opini) ? b.opini : '';
    d('tgl');
    if (wajib && !o.opini) err('Pilih opini MR & Kepatuhan.');
    if (wajib && !o.tgl) err('Isi tanggal opini.');
    if (wajib && o.opini !== 'Mendukung' && (o.catatan || '').length < 5) err('Tulis catatan opini.');
  } else if (t === 'komite') {
    if (b.keputusan !== undefined) o.keputusan = KEP.includes(b.keputusan) ? b.keputusan : '';
    n('plafon'); n('tenor'); d('tgl');
    if (wajib) {
      if (!o.keputusan) err('Pilih keputusan komite.');
      if (!o.plafon) err('Isi plafon yang disetujui.');
      if (!o.tenor) err('Isi tenor yang disetujui.');
      if (!o.tgl) err('Isi tanggal rapat komite.');
      const batas = Math.max(x.kredit.plafon || 0, (x.isi.analisa && x.isi.analisa.rk) || 0);
      if (o.plafon > batas) err('Plafon disetujui melebihi plafon diajukan/rekomendasi.');
      if (o.keputusan === 'Disetujui dengan syarat' && (o.catatan || '').length < 5) err('Tulis syarat dari komite.');
    }
  } else if (t === 'sppk') {
    d('tgl'); s('noSppk', 60); d('tglKembali'); c('jaminanAsli');
    if (wajib) {
      if (!o.tgl) err('Isi tanggal SPPK dikirim ke nasabah.');
      if (!o.tglKembali) err('Isi tanggal SPPK kembali / disetujui nasabah.');
      if (adaAgunan && !o.jaminanAsli) err('Centang jaminan asli sudah diterima Adm Kredit (BK-002-5).');
    }
  } else if (t === 'akad') {
    d('tgl'); s('noPK', 60); s('notaris', 80); c('verifDok'); c('dokumentasi');
    if (b.pengikatan !== undefined) o.pengikatan = PENGIKATAN.includes(b.pengikatan) ? b.pengikatan : '';
    if (wajib) {
      if (!o.tgl) err('Isi tanggal akad.');
      if (!o.noPK) err('Isi nomor perjanjian kredit.');
      if (adaAgunan && !o.pengikatan) err('Pilih jenis pengikatan agunan.');
      if (!o.verifDok) err('Centang verifikasi KTP, KK, surat nikah asli (BK-002-5).');
    }
  } else if (t === 'cair') {
    d('tgl'); n('nominal'); s('noRek', 30); c('verifPEO');
    if (wajib) {
      if (!o.tgl) err('Isi tanggal pencairan.');
      if (!o.nominal) err('Isi nominal yang dicairkan.');
      if (x.fin && o.nominal > x.fin) err('Nominal cair melebihi plafon yang disetujui (' + rp(x.fin) + ').');
      if (!o.verifPEO) err('Centang berkas akad sudah diverifikasi PE Operasional (BK-002-7).');
    }
  }
  return o;
}
const ya = (v, l) => v ? l : '';
function ringkas(t, o) {
  if (t === 'slik') return [o.tgl && 'Tgl ' + o.tgl, o.kol && 'Kol ' + o.kol, o.fasilitas ? o.fasilitas + ' fasilitas' : '', o.baki ? 'baki ' + rp(o.baki) : '', o.petugasSurvey && 'survey: ' + o.petugasSurvey, o.catatan].filter(Boolean).join(' · ');
  if (t === 'survey') return [o.jadwal && 'Jadwal ' + o.jadwal, o.tgl && 'Survey ' + o.tgl, o.petugas, o.catatan].filter(Boolean).join(' · ');
  if (t === 'analisa') return [o.rk ? 'Rekomendasi ' + rp(o.rk) : '', ya(o.verifTelp, 'verifikasi telepon ✓'), o.usulan && 'Usulan PE: ' + o.usulan, o.catatan].filter(Boolean).join(' · ');
  if (t === 'mr') return [o.opini, o.tgl && 'tgl ' + o.tgl, o.catatan].filter(Boolean).join(' · ');
  if (t === 'komite') return [o.keputusan, o.plafon ? rp(o.plafon) : '', o.tenor ? o.tenor + ' bln' : '', o.tgl && 'rapat ' + o.tgl, o.catatan].filter(Boolean).join(' · ');
  if (t === 'sppk') return [o.noSppk && 'No ' + o.noSppk, o.tgl && 'dikirim ' + o.tgl, o.tglKembali && 'disetujui nasabah ' + o.tglKembali, ya(o.jaminanAsli, 'jaminan asli diterima'), o.catatan].filter(Boolean).join(' · ');
  if (t === 'akad') return [o.tgl && 'Tgl ' + o.tgl, o.noPK && 'PK ' + o.noPK, o.pengikatan, o.notaris, o.catatan].filter(Boolean).join(' · ');
  if (t === 'cair') return [o.tgl && 'Tgl ' + o.tgl, o.nominal ? rp(o.nominal) : '', o.noRek && 'rek ' + o.noRek, o.catatan].filter(Boolean).join(' · ');
  return o.catatan || '';
}

export async function onRequestPost({ request, env, params, data }) {
  if (!ID_RE.test(params.id)) return json({ error: 'ID tidak valid.' }, 400);
  const x = await getLos(env, params.id); if (!x) return json({ error: 'Pengajuan tidak ditemukan.' }, 404);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  const aksi = String(b.aksi || ''), t = x.tahap, admin = isAdmin(data);
  if (b.tahap && b.tahap !== t) return json({ error: 'Tahap sudah berubah (sekarang: ' + tahapLabel(t) + '). Muat ulang halaman.' }, 409);
  const user = data.user;
  if (aksi !== 'mundur' && !bisaAksi(user, x, aksi)) return json({ error: 'Aksi ini tidak termasuk hak akses jabatan Anda. Anda tetap bisa unggah berkas dan menambah catatan.' }, 403);
  let st = null, buka = false;
  try {
    if (aksi === 'mundur') {
      if (!admin) return json({ error: 'Khusus Admin.' }, 403);
      if (x.status !== 'proses') { x.status = 'proses'; x.alasan = ''; x.selesaiAt = ''; buka = true; event(x, user, 'Dibuka kembali di tahap ' + tahapLabel(t), str(b.catatan, 300)); }
      else {
        const i = TAHAP_KEYS.indexOf(t); if (i <= 0) return json({ error: 'Sudah di tahap pertama.' }, 400);
        const prev = TAHAP_KEYS[i - 1];
        delete x.jalur[t]; x.jalur[prev] = { mulai: new Date().toISOString() }; x.tahap = prev;
        event(x, user, 'Dikembalikan ke ' + tahapLabel(prev), str(b.catatan, 300));
      }
      st = 'Tahap: ' + tahapLabel(x.tahap);
    } else {
      if (x.status !== 'proses') return json({ error: 'Pengajuan sudah ditutup (' + x.status + ').' }, 400);
      if (aksi === 'tandai') {
        const k = String(b.k || ''), v = String(b.v || '');
        if (!DOK[k] || !['', 'fisik', 'na'].includes(v)) return json({ error: 'Data tidak valid.' }, 400);
        if (v === 'na' && DOK[k].slik) return json({ error: DOK[k].l + ' wajib, tidak bisa ditandai "tidak berlaku".' }, 400);
        x.berkas = Object.assign({}, x.berkas); if (v) x.berkas[k] = v; else delete x.berkas[k];
        event(x, user, 'Checklist berkas', DOK[k].l + ': ' + (v === 'fisik' ? 'ada (fisik, belum diunggah)' : v === 'na' ? 'tidak berlaku' : 'dibatalkan'));
      } else if (aksi === 'catat') {
        const c = str(b.catatan, 1500); if (c.length < 2) return json({ error: 'Catatan kosong.' }, 400);
        event(x, user, 'Catatan', c);
      } else if (aksi === 'simpan') {
        x.isi[t] = isiTahap(t, b.isi, x.isi[t], x, false);
        event(x, user, 'Isian ' + tahapLabel(t) + ' disimpan', ringkas(t, x.isi[t]));
      } else if (aksi === 'selesai') {
        if (t === 'masuk') {
          const kurang = dokWajibSlik(x).filter(d => d.st !== 'ada' && d.st !== 'fisik');
          if (kurang.length) return json({ error: 'Sebelum minta SLIK, lengkapi dulu (unggah atau tandai "ada fisik"): ' + kurang.map(d => d.l).join(', ') + ' (BK-004-2).' }, 400);
        }
        if (t === 'slik' && !boleh(user, 'slik')) return json({ error: 'Keputusan terima permohonan (lanjut survey) oleh PE Bisnis / Direksi (BK-002-1). Anda tetap bisa menyimpan hasil SLIK.' }, 403);
        if (t === 'mr' && !boleh(user, 'mr')) return json({ error: 'Opini diisi oleh MR & Kepatuhan atau Direksi.' }, 403);
        if (t === 'cair' && !boleh(user, 'cair')) return json({ error: 'Pencairan dikonfirmasi PE Operasional / Direksi (BK-002-7).' }, 403);
        if (t === 'komite') {
          if (!boleh(user, 'komite')) return json({ error: 'Hasil komite manual hanya bisa diisi Direksi, PE Bisnis, atau Admin.' }, 403);
          const k = await getKasus(env, x.id);
          if (k && k.status === 'menunggu') return json({ error: 'Pengajuan ini sedang menunggu suara di Komite Online. Tunggu hasilnya (otomatis masuk) atau tarik dulu dari Komite Online.' }, 409);
        }
        x.isi[t] = isiTahap(t, b.isi, x.isi[t], x, true);
        if (t === 'komite') { x.fin = x.isi.komite.plafon; x.isi.komite.online = false; }
        if (t === 'cair') x.fin = x.isi.cair.nominal;
        maju(x, user, ringkas(t, x.isi[t]));
        st = ['analisa', 'komite'].includes(x.tahap) ? null : 'Tahap: ' + tahapLabel(x.tahap);
        if (x.status === 'cair') st = restru(x) ? 'Restrukturisasi berlaku' : 'Dicairkan';
      } else if (aksi === 'tolak' || aksi === 'batal') {
        if (aksi === 'tolak' && !boleh(user, 'tolak') && !(t === 'komite' && boleh(user, 'komite'))) return json({ error: 'Penolakan diputuskan PE Bisnis / Direksi. Kalau nasabah mundur, pakai "Batal / mundur".' }, 403);
        const c = str(b.catatan, 300); if (c.length < 5) return json({ error: aksi === 'tolak' ? 'Tulis alasan penolakan.' : 'Tulis alasan batal / mundur.' }, 400);
        akhiri(x, user, aksi, c);
        st = (aksi === 'tolak' ? 'Ditolak di ' : 'Batal di ') + tahapLabel(t);
      } else return json({ error: 'Aksi tidak dikenal.' }, 400);
    }
  } catch (e) { return json({ error: e.message }, 400); }
  await putLos(env, x);
  if (!['catat', 'simpan', 'tandai'].includes(aksi)) {
    await syncDashboard(env, x, { st, buka });
    await log(env, user, 'LOS ' + aksi, `${x.no} ${x.pemohon.nama} · ${tahapLabel(t)}`);
  }
  return json({ ok: true, item: x });
}
