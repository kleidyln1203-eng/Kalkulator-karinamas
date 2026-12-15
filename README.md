# Kalkulator Analisa Kredit — BPR Karinamas

Menu utama (index.html), kalkulator (kalkulator.html, dibuka di /kalkulator) dan dashboard pengajuan. Perhitungan jalan di browser; server hanya menyimpan ringkasan pengajuan (tanpa NIK, telepon, alamat, foto, dokumen).

## Akses
Login per user (username + password), dikelola Admin di `/admin` (tambah user, reset password, nonaktifkan, log aktivitas).
- Peran **Admin**: ubah status akhir, hapus data pengajuan, kelola user. Peran **Staf**: analisa, simpan berkas, lihat dashboard.
- Password user disimpan sebagai hash PBKDF2 di Workers KV (binding `PENGAJUAN`), bukan teks asli.
- **Kunci darurat**: username `admin` + password `KALK_PASS` (Cloudflare Pages → Settings → Variables and secrets, tipe Secret). Mengganti `KALK_PASS` membuat semua sesi keluar.
- Sesi berlaku 12 jam. Reset password / nonaktifkan user langsung mengeluarkan sesinya.

## Update
Setiap push ke `main` otomatis di-deploy Cloudflare Pages dalam 1–2 menit.
