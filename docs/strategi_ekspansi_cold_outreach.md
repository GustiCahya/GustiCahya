# Strategi Ekspansi Cold Outreach Bertahap (Pengingat Eksekusi)

Catatan pengingat sebelum menambah niche baru di luar **Klinik**, agar reputasi inbox aman dan peluang dapat proyek (>= Rp3.000.000) maksimal.

**Prinsip utama:** Biarkan mesin outreach Klinik berjalan **3 sampai 5 hari** dulu untuk membaca data respon nyata, baru tambah **1 niche berikutnya** secara bertahap (jangan langsung tambah 3 niche sekaligus dari satu email yang sama).

---

## Kenapa Jangan Ditambah 3 Sekaligus Sekarang?

1. **Satu inbox pengirim (`gusticahya.work@gmail.com`):**  
   Semua email keluar dari akun Gmail yang sama. Jika 4 niche mengirim bersamaan dan menaikkan volume harian terlalu cepat, reputasi pengirim bisa turun dan email masuk ke folder Spam. Batas aman gabungan semua project dari 1 akun Gmail berada di kisaran **15-20 email/hari**.
2. **Validasi respon Klinik terlebih dahulu:**  
   Batch awal Klinik baru mulai berjalan (total saat ini 37 leads ber-email terverifikasi dengan kuota kirim 10 email/hari). Tunggu sampai respon terbaca: apakah ada bounce, berapa yang membalas, dan apakah pesan + `gusticahya.com/demo-klinik` sudah efektif.
3. **Efisiensi waktu membuat demo:**  
   Membuat 3 halaman demo baru sebelum memastikan ketersediaan email prospek di niche tersebut berisiko membuang waktu. Cek dan kumpulkan dulu lead ber-email yang valid sebelum membangun halaman demonya.

---

## Urutan Prioritas Ekspansi Niche Berikutnya

### 1. Prioritas Pertama: Hotel & Villa
- **Peluang closing >= Rp3 juta:** Tinggi. Villa dan boutique hotel terbiasa mengeluarkan biaya untuk foto serta pemasaran, dan memiliki motivasi jelas: mengurangi potongan komisi OTA (Traveloka/Agoda/Booking.com) lewat *direct booking* WhatsApp di website sendiri.
- **Ketersediaan email:** Tinggi. Hampir semua villa dan hotel mencantumkan email reservasi publik di Google Maps, Instagram, atau direktori wisata.

### 2. Prioritas Kedua: Law Firm / Kantor Notaris
- **Peluang closing >= Rp3 juta:** Tinggi. Kredibilitas kantor sangat menentukan di jasa hukum, dan banyak firma hukum kecil-menengah mencantumkan email kontak resmi.
- **Tantangan:** Pengambilan keputusan lebih lambat dan lebih formal dibanding klinik atau villa.

### 3. Prioritas Ketiga: Kontraktor / Jasa Renovasi & Interior *(Update dari Property)*
- **Kenapa diganti dari Property:** Agen properti perorangan sering enggan membayar Rp3 juta+ karena mengandalkan Instagram atau portal listing. Property hanya layak jika difokuskan khusus ke developer perumahan atau kantor broker resmi.
- **Keunggulan Kontraktor & Interior:** Nilai proyek mereka puluhan hingga ratusan juta, sehingga biaya website portofolio Rp3-5 juta sangat terjangkau. Banyak CV/PT kontraktor dan studio interior mencantumkan email publik untuk menerima permintaan RAB/penawaran, serta membutuhkan galeri proyek dan tombol konsultasi WhatsApp.

*(Alternatif lain untuk B2B murni: Supplier / Distributor / Ekspedisi Kargo yang membutuhkan katalog produk/rute dan form penawaran harga via WhatsApp.)*

---

## Rencana Praktis

- **Minggu ini:** Biarkan `klinik-outreach` menghabiskan antrean leads klinik yang sudah masuk di VPS, lalu pantau balasan dan laporannya di bot Telegram (`/stats`).
- **Setelah hasil Klinik terbaca:** Tambah **1 niche dulu** (paling kuat: **Hotel & Villa**). Tetap jaga total kuota harian gabungan dari `gusticahya.work@gmail.com` maksimal 15-20 email/hari, atau siapkan 1 akun email sekunder terpisah jika ingin mengirim lebih dari 20 email/hari.

---

## Aturan Wajib Email Outreach & Pola Teks Multi-Niche

Aturan ini berlaku untuk outreach Klinik yang sedang berjalan dan menjadi acuan wajib bagi agent atau worker saat membuka outreach di niche bisnis lain.

### 1. Wajib Lampirkan Banner Visual Penawaran (`BANNER_PATH`)
- Setiap email outreach wajib melampirkan file gambar banner portfolio yang sesuai niche (`public/projects/<niche>-banner.png`) melalui `BANNER_PATH` di `outreach/vps_engine/config.py` dan `.env` VPS (`EmailMessage.add_attachment`).
- Tujuannya agar calon klien langsung melihat tampilan website demo dan info penawaran begitu membuka email, bahkan sebelum mengklik tautan.
- Di isi email, sebutkan secara natural bahwa gambar pratinjau tampilan sudah dilampirkan.

### 2. Pola Teks Email Outreach (Struktur Sellbird + Humanizer)
Gunakan pola lima bagian berikut agar email terasa seperti dikirim langsung oleh developer ke pemilik bisnis, mudah dibaca di layar HP, dan minim risiko masuk filter spam:

1. **Subject spesifik nama bisnis:** sebutkan manfaat utama demo dan nama prospek, misalnya `Contoh website [manfaat utama niche] untuk [Nama Bisnis]`.
2. **Sapaan & observasi faktual:** buka dengan `Halo tim [Nama Bisnis],` lalu perkenalkan diri (`Gusti Cahya`) bersama satu observasi nyata dari data prospek (belum memiliki website, website sulit diakses, masih bergantung ke pihak ketiga/OTA, atau belum menampilkan galeri proyek dan jadwal layanan).
3. **Solusi ringkas + link demo + info lampiran banner:** jelaskan fitur paling relevan untuk niche tersebut, cantumkan `DEMO_URL`, dan tambahkan kalimat singkat bahwa gambar pratinjau tampilannya sudah dilampirkan di email.
4. **Estimasi kerja, kisaran harga, & CTA ringan:** sebutkan waktu pengerjaan (`3 sampai 5 hari kerja` berbasis modul siap pakai) beserta angka paket awal agar prospek punya gambaran biaya, lalu akhiri dengan ajakan ringan untuk membalas email atau WhatsApp `0817-777-480`.
5. **Garis pemisah & opt-out sopan:** di bawah `---`, beri opsi jelas untuk membalas `berhenti` bila penerima tidak ingin dikirimi pesan lanjutan.

**Pedoman gaya bahasa:**
- Pakai bahasa Indonesia percakapan profesional yang wajar dan langsung ke inti, bukan brosur promosi atau kalimat hiperbola.
- Hindari jargon promosi kosong, daftar berlebihan, dan karakter em-dash atau en-dash. Worker wajib mempertahankan guardrail penghapus `\u2014` dan `\u2013` pada subject maupun body email.
- Pastikan bagian teks CTA WhatsApp tetap muncul juga di lampiran laporan Telegram atau draft WA agar alur konversi konsisten.

### 3. Referensi Asset Demo & Banner per Niche

| Niche Bisnis | Demo URL | Banner PNG (`BANNER_PATH`) | Fokus Penawaran Utama |
|---|---|---|---|
| **Klinik / Kesehatan** | `https://gusticahya.com/demo-klinik` | `public/projects/klinik-banner.png` | Info poli, jadwal praktik dokter, dan pendaftaran pasien ke WhatsApp admin |
| **Hotel & Villa** | `https://gusticahya.com/demo-hotel-villa` | `public/projects/hotel-villa-banner.png` | Galeri kamar/villa, cek ketersediaan, dan direct booking WA untuk menekan komisi OTA |
| **Law Firm / Kantor Notaris** | `https://gusticahya.com/demo-notaris-hukum` | `public/projects/law-firm-banner.png` | Kredibilitas firma/PPAT, daftar layanan hukum/akta, dan penjadwalan konsultasi WA |
| **Kontraktor / Jasa Interior** | `https://gusticahya.com/demo-interior-renovasi` | `public/projects/interior-renovasi-banner.png` | Portofolio hasil proyek, pilihan layanan renovasi, dan form permintaan survei/RAB ke WA |

### 4. Contoh Template Siap Adaptasi (Niche Baru)

```text
Subject: Contoh website [tujuan utama niche] untuk [Nama Bisnis]

Halo tim [Nama Bisnis],

Salam kenal, saya Gusti Cahya. [Observasi spesifik tentang kondisi digital prospek saat ini].

Saya baru saja menyiapkan contoh website khusus [niche] dengan [2-3 fitur paling berdampak untuk niche tersebut] yang langsung terhubung ke WhatsApp tim [Nama Bisnis]:
[DEMO_URL]

Saya juga melampirkan gambar pratinjau tampilannya di email ini sebagai gambaran cepat.

Karena memakai modul yang sudah siap, penyesuaian dengan profil, foto, dan materi [Nama Bisnis] biasanya selesai dalam 3 sampai 5 hari kerja (paket mulai Rp3 juta).

Kalau Bapak/Ibu berkenan, silakan balas email ini atau WhatsApp saya di 0817-777-480 jika ingin saya buatkan draft tampilannya.

Terima kasih,
Gusti Cahya
https://gusticahya.com

---
Jika saat ini belum membutuhkan atau tidak ingin menerima pesan lanjutan, balas 'berhenti' agar saya tidak mengirim email lagi.
```

### 5. Pemisahan Database & Kredensial Email per Niche
Untuk menjaga reputasi inbox dan memudahkan pengelolaan antar-niche, database dan konfigurasi setiap niche dipisahkan di direktori masing-masing di bawah `outreach/leads/`:

- **Hotel & Villa:** `outreach/leads/hotel-villa/` (`hotel-villa-prospects.csv`, `hotel-villa.db`, `env.hotel-villa.example`)
- **Law Firm / Notaris:** `outreach/leads/law-firm/` (`law-firm-prospects.csv`, `law-firm.db`, `env.law-firm.example`)
- **Kontraktor & Interior:** `outreach/leads/kontraktor/` (`kontraktor-prospects.csv`, `kontraktor.db`, `env.kontraktor.example`)

Setiap file `env.<niche>.example` sengaja mengosongkan `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `IMAP_USER`, dan `IMAP_PASS` (serta `DRY_RUN="true"`) agar kredensial email terpisah per niche bisa diisi saat siap menjalankan pengiriman. Pengumpulan dan pembaruan prospek diurutkan berdasarkan `region_tier` (`1_lombok`, `2_bali`, `3_indonesia`) melalui `outreach/scripts/build_niche_databases.py`.
