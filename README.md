# Kalkulator Analisa Kredit — BPR Karinamas

Menu utama (index.html), kalkulator (kalkulator.html, dibuka di /kalkulator) dan dashboard pengajuan. Perhitungan jalan di browser; server hanya menyimpan ringkasan pengajuan (tanpa NIK, telepon, alamat, foto, dokumen).

## Akses
Login per user (username + password), dikelola Admin di `/admin` (tambah user, reset password, nonaktifkan, log aktivitas).
- Peran **Admin**: ubah status akhir, hapus data pengajuan, kelola user. Peran **Staf**: analisa, simpan berkas, lihat dashboard.
- **Hak akses per jabatan** diatur di `lib/akses.js` dan dicek di server (`_middleware.js` + API), bukan cuma disembunyikan di layar. **AO**: hanya menu Pipeline Kredit, hanya melihat pengajuan yang AO-nya dia sendiri, bisa input pengajuan baru, unggah berkas, centang checklist, catatan, dan kirim berkas ke SLIK. Tidak bisa membuka kalkulator, dashboard, komite, analisa rekening & SLIK, atau mengubah penugasan. Jabatan lain belum dibatasi.
- Password user disimpan sebagai hash PBKDF2 di Workers KV (binding `PENGAJUAN`), bukan teks asli.
- **Kunci darurat**: username `admin` + password `KALK_PASS` (Cloudflare Pages → Settings → Variables and secrets, tipe Secret). Mengganti `KALK_PASS` membuat semua sesi keluar.
- **Password sekali pakai** (`/admin`): membuka kunci berkas kalkulator satu kali, berlaku 24 jam (`functions/api/kunci.js`, prefix KV `ot:`, tidak ikut backup). Password edit MAK yang lama tetap berlaku.
- Sesi berlaku 12 jam. Reset password / nonaktifkan user langsung mengeluarkan sesinya.

## Komite Online
Komite sirkuler tanpa tatap muka (`/komite`). CA klik "Ajukan ke Komite Online" setelah Generate MAK; anggota komite ditentukan dari Pengaturan Komite (BWMK) di `/admin` berdasarkan plafon rekomendasi. Keputusan final dihitung otomatis setelah semua anggota memberi suara, status di dashboard ikut berubah, dan hasilnya bisa diambil ke bagian Keputusan Rapat Komite di kalkulator.
Dokumen MAK disimpan di KV hanya untuk komite: terhapus otomatis 14 hari setelah diputus (maks. 30 hari kalau belum diputus), atau langsung saat pengajuan ditarik.

## Pipeline Kredit (LOS) — `/los`
Alur mengikuti SOP BK-002-1 "Prosedur Pemberian Kredit" (SLA 20 Mei 2026):
Permohonan & berkas (3 HK) → SLIK & screening (1) → Survey (3) → Analisa & usulan (3) → Opini MR & Kepatuhan (2) → Komite (1) → SPPK (2) → Akad (5) → Pencairan (1). SLA bisa diubah Admin di `/admin`.
- Dokumen minimal sebelum SLIK: KTP + KK (badan usaha: KTP pengurus + legalitas) sesuai BK-004-2. File iDeb SLIK tidak diunggah.
- Wewenang: terima/tolak di SLIK = PE Bisnis/Direksi; opini MR = MR & Kepatuhan/Direksi; hasil rapat komite manual = Direksi/PE Bisnis; konfirmasi cair = PE Operasional/Direksi. Admin selalu boleh.
- Analisa: tombol di pipeline membuka `/kalkulator?los=<id>`. Simpan berkas tersimpan di server; Generate MAK otomatis menyelesaikan tahap Analisa.
- Komite Online baru bisa diajukan setelah opini MR tercatat; hasilnya otomatis memindahkan pengajuan ke SPPK (atau Ditolak).
- Peringatan SOP otomatis: tenor > 60 bln (BK-002-18), plafon > 70% taksiran (BK-001-7/BK-002-12), usia saat lunas (BK-002-2), wilayah black list & profesi kategori khusus (BK-002-12), emas maks 3 bln/Rp30 jt (BK-002-25), take over > Rp100 jt (BK-002-35).

Penyimpanan (Workers KV `PENGAJUAN`): `los:` pengajuan, `d:` dokumen, `lb:` berkas kalkulator, `cfg:los` SLA.

## Backup & pindah ke server sendiri
1. `/admin` → **Unduh backup semua data** (file `.kbak`, isinya data pribadi: simpan di tempat terkunci).
2. Di server baru: jalankan kode yang sama dengan `npx wrangler pages dev . --kv PENGAJUAN --binding KALK_PASS=<kunci darurat>` (atau workerd), login `admin` + kunci darurat.
3. `/admin` → **Pulihkan dari file backup** → pilih file `.kbak`. Semua user, pipeline, dokumen, komite ikut pindah.
Catatan regulasi: penempatan sistem elektronik & data nasabah wajib memenuhi POJK 75/POJK.03/2016 (TI BPR) dan UU 27/2022 (PDP). Cek versi terbaru.

## Update
Setiap push ke `main` otomatis di-deploy Cloudflare Pages dalam 1–2 menit.

## Analisa Rekening & SLIK (`/analisa`)

- Buka dari menu utama (mode lepas, tidak tersimpan) atau dari detail pengajuan di Pipeline (`/analisa?los=<id>`, tersimpan di KV `an:<id>`, ikut backup).
- Impor rekening koran PDF e-statement BCA/BRI (`lib/analisa-pdf.js`, dicek: total vs ringkasan PDF, saldo berjalan, aplikasi pembuat file) atau Excel/CSV (kolom dideteksi otomatis). Beberapa bulan dari rekening yang sama digabung otomatis.
- SLIK dari Excel analisa SLIK atau input manual. File iDeb tidak disimpan.
- Mesin di `lib/analisa-core.js`: klasifikasi transaksi (omzet QR/EDC, transfer ke rekening sendiri, pencairan pinjaman, angsuran, dana numpang lewat, kata kunci pinjol/judi), cek saldo berjalan, indikator risiko SLIK, estimasi angsuran (multifinance flat, bank anuitas), pencocokan angsuran SLIK ↔ mutasi (nomor akad / nominal di sekitar jatuh tempo).
- Arus kas bersih & DSCR (Debt Service Coverage Ratio) versi rekening koran, netting dua sisi (`arusKas()` di `lib/analisa-core.js`):
  - Dana masuk bersih = kredit − antar rekening sendiri − pencairan pinjaman − dana numpang lewat − dana bukan dari usaha (refund, kiriman keluarga).
  - Dana keluar dikelompokkan (`KELUAR`): biaya usaha (belanja/pemasok/gaji/sewa, pembayaran & tagihan, transfer keluar, biaya bank, debit lain), tarik tunai (porsi usaha diatur analis), dan yang tidak dihitung biaya: angsuran (masuk pembagi), pindah ke rekening sendiri, dana numpang lewat yang keluar lagi, penarikan pribadi/keluarga.
  - Biaya rumah tangga yang dipakai = yang lebih besar antara isian analis dan penarikan pribadi yang tercatat. Hanya bulan penuh yang dihitung; ditampilkan rata-rata, nilai tengah, bulan terlemah, dan angsuran baru maksimal (DSCR 1,25×).
  - Pengaturan tersimpan di `dscr` dalam data analisa; ringkasan DSCR ikut ke pengajuan (`analisaRingkas.dscr`).
- Kalkulator (`?los=`) punya tombol "Ambil hasil analisa rekening & SLIK" untuk mengisi Kartu #3 Kewajiban, dana masuk per bulan (dasar penerimaan sama dengan halaman Analisa), biaya operasional usaha per kelompok, beban rumah tangga, dan pendapatan tambahan.

## Agunan kecil tapi kemampuan bayar kuat (Modal Kerja & Korporat)
- Kartu Appraisal Agunan punya bagian "Mitigasi selain agunan fisik": cessie tagihan kontrak (diakui default 70%, hanya kalau pembayaran pemberi kerja masuk ke rekening di Karinamas), deposito/tabungan diblokir (100%), dan daftar periksa bernilai 0 (cover giro, jaminan pribadi, jaminan perusahaan, pencairan per termin, asuransi kredit).
- Cakupan = agunan fisik × LTV + cessie diakui + dana diblokir. Porsi tanpa agunan = plafon − cakupan. Batas porsi tanpa agunan default 30% (kolom `mitBatas`).
- Plafon rekomendasi = terkecil dari plafon diajukan, batas arus kas, dan cakupan ÷ (1 − batas). Status baru: "LAYAK — SEBAGIAN TANPA AGUNAN" (dalam batas, diputus minimal Direksi) atau "LAYAK BAYAR — AGUNAN & MITIGASI BELUM CUKUP" (lewat batas). Ikut ke Memorandum Analisa Kredit.

## MAK tersimpan & langkah berikutnya
- Setiap **Generate MAK** dari kalkulator yang tersambung ke Pipeline, dokumen MAK ikut disimpan di server (`lm:<id>`, ikut backup) lewat `PUT /api/los/:id/mak`. Kalau tahapnya Analisa, pengajuan otomatis lanjut ke Opini MR & Kepatuhan.
- Pipeline menampilkan tombol **📄 Lihat MAK / ⬇ Unduh MAK** (dibuka dengan sandbox, skrip tidak jalan) di tahap Analisa, Opini MR, dan Komite. AO tidak punya akses.
- Bilah atas kalkulator menunjukkan langkah berikutnya sesuai tahap Pipeline, termasuk tombol **📤 Kirim MAK ke Pipeline** (kalau MAK dibuat sebelum tahap Analisa) dan **📨 Ajukan ke Komite Online** di tahap Komite.

## Kesimpulan Komite Kredit (syarat kredit final + lembar tanda tangan)
- Urutannya: **suara dulu, baru kesimpulan.** Saat diajukan dari kalkulator, usulan syarat dari analisa ikut terkirim (cara angsuran, nominal, jangka waktu, bunga, provisi, administrasi, pengikatan agunan).
- Setelah semua anggota memberi suara dan hasilnya disetujui, anggota komite pengajuan itu (atau Admin) membuka kasusnya di Komite Online. Isian kesimpulan sudah terisi dari usulan analisa + plafon/tenor hasil suara + syarat dari anggota yang "Setuju dengan Syarat". Ubah bila perlu, klik **Simpan kesimpulan**. Plafon dan tenor final ikut ke Pipeline Kredit.
- **Cetak kesimpulan + lembar tanda tangan**: format seperti form kertas; baris yang diubah komite menampilkan "usulan analisa" sebagai pembanding.
- Rapat tatap muka: di kalkulator, bagian Keputusan Rapat Komite punya blok **Kesimpulan Komite Kredit** yang terisi otomatis dari analisa. Kolom yang diubah komite ditandai "diubah komite" dan tidak tertimpa lagi. Tanda tangan yang dicoret di kotak komite ikut tercetak.

## Analisa Restrukturisasi (`/restrukturisasi`)
- Untuk debitur Karinamas yang kesulitan membayar. Dasar: BK-001-3, BK-002-29, POJK 1 Tahun 2024 Pasal 13, 19, 20, 29–34. Hitungan di `lib/restru-core.js`, memo di `lib/restru-memo.js`.
- Ukuran sama dengan kalkulator (DSCR pengusaha, sisa penghasilan karyawan, coverage agunan), batasnya dilonggarkan (arahan Direksi 23 Des 2026): `STANDAR` = kredit baru, `LONGGAR` = restrukturisasi. Angka di `LONGGAR`, `EKSEKUSI`, dan `BUNGA_LANTAI` adalah usulan. Kelonggaran yang dipakai dicatat di memo.
- Alur: di Pipeline pilih jenis permohonan **Restrukturisasi** (plafon = sisa pokok) → Analisa Restrukturisasi → Kirim memo ke Pipeline (tahap Analisa selesai) → Opini MR → Ajukan ke Komite Online. Tersimpan di `rs:<id>`, tanpa NIK / telepon.
- Sisa pokok sudah termasuk tunggakan pokok. Yang bisa dijadikan pokok baru hanya tunggakan bunga, bukan denda.
- Restrukturisasi yang selesai berstatus **Restrukturisasi berlaku** dan tidak ikut angka Dicairkan.

## Panduan A–Z (`/panduan`)
- Halaman panduan untuk semua staf: alur kredit biasa dari permohonan sampai pencairan, Kredit Kolektif Karyawan, top-up, masalah yang sering muncul, dan arti istilah. Bisa difilter per jabatan dan dicetak.
- Tautannya ada di Menu utama, Pipeline, Analisa Rekening, Komite Online, Scoring Karyawan, dan panduan simpan berkas di kalkulator.

## Slip gaji di Scoring Karyawan
- Rincian slip gaji (pokok, tunjangan tetap, tunjangan tidak tetap, BPJS & PPh 21, koperasi/kasbon) menghitung gaji bersih dan potongan otomatis. Rata-rata gaji 3 bulan yang masuk rekening dibandingkan dengan gaji bersih dikurangi potongan koperasi/kasbon: gagal hanya kalau lebih kecil dari 90%-nya; lebih besar tidak pernah gagal (arahan Direksi 22 Des 2026). Kemampuan bayar tetap memakai angka slip.
- Kartu **Dokumen penghasilan** (kalau dibuka dari Pipeline): unggah slip gaji, rekening koran 3 bulan, SK pegawai tetap, atau tandai ada fisik. Kriteria gaji sesuai slip dan dokumen lengkap ikut status checklist ini.

## Top-up Kredit Kolektif Karyawan
- Di Scoring Karyawan centang **Ini pengajuan top-up** (otomatis kalau jenis permohonan di Pipeline = Top-up). Isi data kredit lama: tenor, angsuran yang sudah dibayar, sisa pokok, angsuran lama, kolektibilitas, top-up ke berapa.
- Kredit Kolektif Karyawan tidak ikut syarat setengah tenor BK-002-21. Kriteria top-up: minimal 6x angsuran kredit lama sudah dibayar (ketentuan Direksi 22 Des 2026) dan plafon baru lebih besar dari sisa pokok. Top-up kedua dan seterusnya wajib survey rumah. Top-up kredit biasa tetap ikut BK-002-21.
- Dana diterima = plafon baru − pelunasan sisa pokok lama − provisi − administrasi (provisi & administrasi dihitung dari plafon baru).

## Scoring Kredit Kolektif Karyawan (`/kkk`)
Menu terpisah dari Kalkulator Analisa Kredit, untuk kredit payroll karyawan perusahaan mitra (PT Siantar Top Tbk Cabang Bekasi, RS Cikarang Medika).
- Parameter tiap perusahaan (bunga, provisi, plafon staf / Kepala Bagian, tenor, masa kerja minimal, usia maksimal, plafon induk) ada di `lib/kkk-core.js` → `PERUSAHAAN`, mengikuti PKS dan term sheet. Term sheet Siantar Top masih draft.
- Alur: kriteria RAC (syarat mutlak) → skor 0–100 (kapasitas bayar 35, stabilitas kerja 25, riwayat kredit 25, kualitatif 15) → grade A/B/C/D → plafon rekomendasi, pemutus, dan apakah survey rumah tetap wajib. Bobot dan batas masih usulan (dokumen "Draft RAC Kredit Kolektif Karyawan").
- MAK versi ringkas dan ringkasan otomatis: `lib/kkk-memo.js`. Dikirim ke Pipeline dengan `PUT /api/los/<id>/mak` (`jenis: 'kkk'`), tidak lewat kalkulator.
- Dibuka dari Pipeline Kredit (tahap SLIK / analisa, pemohon tipe Karyawan) supaya hasilnya tersimpan di pengajuan (`kkk:<id>`, ringkasan + timeline). Isinya hanya angka & centang, tanpa NIK / telepon. AO tidak punya akses menu ini.
