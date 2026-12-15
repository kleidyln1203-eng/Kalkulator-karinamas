# Kalkulator Analisa Kredit — BPR Karinamas

Halaman statis (index.html). Semua perhitungan jalan di browser; tidak ada data nasabah yang dikirim ke server.

## Akses
Situs dilindungi login (username/password) lewat `functions/_middleware.js`. Atur di Cloudflare Pages → Settings → Variables and secrets: `KALK_USER`, `KALK_PASS` (tipe Secret). Perubahan password berlaku setelah deploy berikutnya.

## Update
Setiap push ke `main` otomatis di-deploy Cloudflare Pages dalam 1–2 menit.
