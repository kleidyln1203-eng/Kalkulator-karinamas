# Kalkulator Analisa Kredit — BPR Karinamas

Menu utama (index.html), kalkulator (kalkulator.html, dibuka di /kalkulator) dan dashboard pengajuan. Perhitungan jalan di browser; server hanya menyimpan ringkasan pengajuan (tanpa NIK, telepon, alamat, foto, dokumen).

## Akses
Login per user (username + password), dikelola Admin di `/admin` (tambah user, reset password, nonaktifkan, log aktivitas).
- Peran **Admin**: ubah status akhir, hapus data pengajuan, kelola user. Peran **Staf**: analisa, simpan berkas, lihat dashboard.
- Password user disimpan sebagai hash PBKDF2 di Workers KV (binding `PENGAJUAN`), bukan teks asli.
- **Kunci darurat**: username `admin` + password `KALK_PASS` (Cloudflare Pages → Settings → Variables and secrets, tipe Secret). Mengganti `KALK_PASS` membuat semua sesi keluar.
- Sesi berlaku 12 jam. Reset password / nonaktifkan user langsung mengeluarkan sesinya.

## Komite Online
Komite sirkuler tanpa tatap muka (`/komite`). CA klik "Ajukan ke Komite Online" setelah Generate MAK; anggota komite ditentukan dari Pengaturan Komite (BWMK) di `/admin` berdasarkan plafon rekomendasi. Keputusan final dihitung otomatis setelah semua anggota memberi suara, status di dashboard ikut berubah, dan hasilnya bisa diambil ke bagian Keputusan Rapat Komite di kalkulator.
Dokumen MAK disimpan di KV hanya untuk komite: terhapus otomatis 14 hari setelah diputus (maks. 30 hari kalau belum diputus), atau langsung saat pengajuan ditarik.

## Update
Setiap push ke `main` otomatis di-deploy Cloudflare Pages dalam 1–2 menit.
