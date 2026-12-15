# Kalkulator Analisa Kredit — BPR Karinamas

Menu utama (index.html), kalkulator (kalkulator.html, dibuka di /kalkulator) dan dashboard pengajuan. Perhitungan jalan di browser; server hanya menyimpan ringkasan pengajuan (tanpa NIK, telepon, alamat, foto, dokumen).

## Akses
Situs dilindungi halaman login (cukup password) lewat `functions/_middleware.js`. Atur di Cloudflare Pages → Settings → Variables and secrets: `KALK_PASS` (tipe Secret). Perubahan password berlaku setelah deploy berikutnya.

## Update
Setiap push ke `main` otomatis di-deploy Cloudflare Pages dalam 1–2 menit.
