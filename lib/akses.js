// Hak akses per jabatan. Dipakai server (_middleware & API) dan halaman browser, jadi tidak boleh ada import / akses penyimpanan.
// Admin selalu penuh. Jabatan yang tidak tercantum di PROFIL = akses penuh seperti sebelumnya.
//   menu      : menu yang boleh dibuka (los, kalkulator, dashboard, komite, analisa, kkk, restru)
//   losSendiri: hanya melihat pengajuan LOS yang AO-nya dia sendiri
//   tahap     : tahap LOS yang boleh dia kerjakan (null = semua)
//   aksi      : aksi LOS yang boleh (null = semua)
//   ubahData  : tahap di mana dia boleh mengubah data pemohon/kredit (null = aturan umum)
//   penugasan : boleh mengganti AO / CA
export const MENU = { los: 'Pipeline Kredit (LOS)', kalkulator: 'Kalkulator Analisa Kredit', dashboard: 'Dashboard Pengajuan', komite: 'Komite Online', analisa: 'Analisa Rekening & SLIK', kkk: 'Scoring Kredit Kolektif Karyawan', restru: 'Analisa Restrukturisasi' };
const PENUH = { menu: Object.keys(MENU), losSendiri: false, tahap: null, aksi: null, ubahData: null, penugasan: true };
export const PROFIL = {
  // AO: input pengajuan, unggah berkas, pantau kredit yang dia pegang. Tidak bisa analisa, komite, atau lihat pengajuan AO lain.
  AO: { menu: ['los'], losSendiri: true, tahap: ['masuk'], aksi: ['tandai', 'catat', 'selesai'], ubahData: ['masuk'], penugasan: false,
    ket: 'Input pengajuan baru, unggah berkas & checklist, kirim berkas ke SLIK, dan pantau posisi kredit yang dia pegang.' },
};
export function hak(user) {
  if (!user) return null;
  if (user.role === 'admin') return PENUH;
  return Object.assign({}, PENUH, PROFIL[user.jab] || {});
}
export const bolehMenu = (user, m) => { const h = hak(user); return !!h && h.menu.includes(m); };
const aoDari = x => (x && typeof x.ao === 'object' && x.ao) ? x.ao.u : (x && x.ao) || '';
// x = pengajuan lengkap (x.ao = {u,...}) atau ringkasan papan (x.ao = 'username')
export function bisaLihatLos(user, x) { const h = hak(user); return !!h && (!h.losSendiri || aoDari(x) === user.u); }
export function bisaAksi(user, x, aksi) {
  const h = hak(user); if (!h) return false;
  if (!h.aksi) return true;
  if (!h.aksi.includes(aksi)) return false;
  if (aksi === 'tandai' || aksi === 'catat') return true;
  return !h.tahap || h.tahap.includes(x.tahap);
}
export function bisaUbahData(user, x) { const h = hak(user); return !!h && (!h.ubahData || h.ubahData.includes(x.tahap)); }

// Menu yang dibutuhkan sebuah alamat (halaman / API). '' = tidak dibatasi menu.
export function menuUntuk(method, path) {
  const p = path.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  if (p === '/kalkulator' || p === '/api/kunci/pakai') return 'kalkulator';
  if (p === '/analisa') return 'analisa';
  if (p === '/kkk') return 'kkk';
  if (/^\/api\/los\/[^/]+\/kkk$/.test(p)) return 'kkk';
  if (p === '/restrukturisasi' || /^\/api\/los\/[^/]+\/restru$/.test(p)) return 'restru';
  if (p === '/komite') return 'komite';
  if (/^\/api\/komite(-config)?(\/|$)/.test(p)) return 'komite';
  if (/^\/api\/pengajuan(\/|$)/.test(p)) return method === 'GET' && p === '/api/pengajuan' ? 'dashboard' : 'kalkulator';
  if (/^\/api\/los\/[^/]+\/berkas$/.test(p)) return 'kalkulator';
  if (/^\/api\/los\/[^/]+\/mak$/.test(p)) return 'kalkulator';
  if (/^\/api\/los\/[^/]+\/analisa$/.test(p)) return 'analisa';
  return '';
}
// id pengajuan LOS dari alamat /api/los/<id>/...
export const losIdDari = path => { const m = path.match(/^\/api\/los\/([a-z0-9-]{8,64})(\/|$)/); return m ? m[1] : ''; };
