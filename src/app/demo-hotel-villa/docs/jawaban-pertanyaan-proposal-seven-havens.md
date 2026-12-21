# Jawaban Teknis & Bisnis untuk Pembuat Proposal - Seven Havens

Dokumen ini siap disalin (copy-paste) ke pembuat proposal untuk menyelaraskan isi penawaran **Seven Havens Luxury Residence** (`sevenhavens.com`) sebelum dikirim sore ini.

---

## A. Klarifikasi Soal Website Saat Ini (Terkait Tombol "Book Now")

- **Jawaban singkat:** Benar, tombol *"Book Now"* memang ada di website saat ini. Yang saya maksud dengan "CTA & alur booking membingungkan" bukan ketiadaan tombol, melainkan **kondisi tampilan di bawahnya saat di-scroll**: komponen kartu kamar/unit sangat tidak rapi, tidak terstruktur, dan **calon tamu tidak mendapat gambaran jelas rupa masing-masing kamar** (3 villa: 2 unit 1-kamar dan 1 unit 3-kamar) sebelum memutuskan booking langsung. Akibatnya, tamu ragu memesan via direct booking dan akhirnya kembali ke OTA.
- **Saran redaksi untuk proposal:** Ubah kalimatnya menjadi: *"Tombol reservasi sudah tersedia, namun tata letak kartu kamar saat halaman digulir belum rapi dan visual unit kurang jelas, sehingga calon tamu kesulitan membandingkan pilihan villa sebelum melakukan direct booking."*

---

## B. Jawaban Pengecekan Teknis

### 1. Paket Lodgify (Logify) & Masalah Villa 3-Kamar (Utuh vs Per Kamar)
- **Status teknis:** Lodgify memang memiliki **Channel Manager Two-Way API resmi** ke **Airbnb, Booking.com, dan Expedia**. Namun, secara bawaan Lodgify dirancang sebagai software sewa properti liburan (*vacation rental*), sehingga **dukungan otomatis untuk skema Parent-Child (1 villa 3-kamar yang bisa dijual utuh sekaligus dijual per kamar terpisah)** sangat terbatas dan rawan selisih mapping di Booking.com/Expedia.
- **Langkah audit yang perlu dicek dari akun klien:**
  1. Cek paket Lodgify apa yang sedang aktif (Starter, Professional, atau Ultimate), karena fitur konektor lengkap dan pembatasan listing berbeda tiap paket.
  2. Cek apakah di Airbnb/Booking/Expedia saat ini villa 3-kamar sudah punya listing terpisah (1 listing utuh + 3 listing kamar).
- **Solusi termurah & teraman:**
  - **Jika paket Lodgify klien mendukung & bisa di-setup rapi:** tetap pakai Lodgify sebagai pusat kalender agar hemat biaya.
  - **Jika Lodgify tidak mampu menangani konflik Parent-Child villa 3-kamar:** lebih aman memakai channel manager ringan yang memang kuat di *derived/parent-child inventory* (misal **Beds24** atau **Channex**) sebagai pusat kalender.

### 2. Channel Manager Lama: iCal vs API & Kenapa Airbnb Belum Terhubung
- **Kenapa Airbnb belum terhubung:** Biasanya karena pada paket lama atau pengaturan awal, tim hanya menyambungkan Booking.com dan Expedia, atau hanya memakai tautan kalender **iCal (.ics)** tanpa setup Two-Way API.
- **Risiko iCal:** iCal hanya mengirim tanggal tertutup (tidak mengirim harga, nama tamu, atau aturan kamar) dan punya **jeda sinkronisasi 15 menit sampai beberapa jam**. Jika dipakai untuk villa 3-kamar (utuh vs per kamar), jeda ini sangat berisiko menyebabkan **double booking**.
- **Kesimpulan teknis untuk proposal:** Untuk operasional yang aman (apalagi ada konflik 3 kamar), koneksi OTA **wajib menggunakan Two-Way API melalui mitra resmi (Lodgify atau Beds24/Channex)**, bukan membuat koneksi API OTA dari nol dan bukan mengandalkan iCal saja.

### 3. Jika Website Baru Dibuat, Mana yang Jadi Source of Truth Kalender?
- **Aturan tegas:** **Tidak boleh ada dua kalender yang berdiri sendiri.**
- **Arsitektur yang dipakai:**
  - **Opsi 1 (Tetap Pakai Lodgify):** Lodgify menjadi *source of truth* kalender & OTA. Website baru (jika revamp) dan WhatsApp bot hanya membaca ketersediaan & mengirim booking ke Lodgify (atau widget/API-nya).
  - **Opsi 2 (Website Baru + Channel Manager Khusus):** Channel Manager (misal Beds24/Lodgify) tetap menjadi *source of truth* untuk seluruh OTA dan kalender. Website baru dan WhatsApp AI bot terhubung langsung ke API Channel Manager tersebut sehingga tidak pernah bentrok.

### 4. Kepemilikan Domain `sevenhavens.com`, Risiko SEO & Ulasan
- **Akses domain:** Sebelum eksekusi, wajib dipastikan akun registrar domain (`sevenhavens.com`) dan akses DNS dipegang penuh oleh pihak Seven Havens (atau admin yang ditunjuk).
- **Risiko SEO & Google Search:** Jika pindah dari Lodgify ke website baru, seluruh URL halaman lama yang sudah terindeks Google harus dipasangi **301 Redirect** ke URL baru yang setara agar ranking SEO tidak turun.
- **Ulasan:** Ulasan tamu dari Google Maps / OTA tetap aman karena melekat pada profil Google Business dan akun OTA masing-masing; di website baru ulasan tersebut bisa ditampilkan kembali (kurasi/embed).

### 5. WhatsApp AI AutoBooking: Provider, Verifikasi Meta, Biaya & Human Handoff
- **Nomor & Verifikasi:** Klien menyiapkan **1 nomor WhatsApp baru** khusus AutoBooking (tidak dipakai di HP karyawan). Nomor ini didaftarkan ke **WhatsApp Cloud API (Meta)** dengan proses **Meta Business Verification** (memakai dokumen legalitas usaha/NIB properti) atau via BSP resmi.
- **Mekanisme Alih ke Manusia (Human Agent):**
  - AI menangani FAQ multi-bahasa (Indonesia, Inggris, Mandarin, dll.), cek ketersediaan unit, kirim foto kamar, dan membuat ringkasan booking (`pending`).
  - Saat tamu **meminta bicara dengan staf**, **mengirim bukti transfer DP**, atau **negosiasi khusus**, bot otomatis berhenti membalas sesi tersebut (`AI Pause`) dan mengirim notifikasi ke nomor WhatsApp/Telegram admin agar resepsionis mengambil alih secara manual.

### 6. Pemantauan Harga 5 Kompetitor & Dynamic Pricing
- **Sumber data yang sah:** Tidak mengambil data secara agresif/melanggar ketentuan platform. Pemantauan dilakukan **1 sampai 2 kali sehari** melalui **aggregator data harga hotel publik yang legal** (seperti Google Hotels API / SerpApi) untuk 3 sampai 4 jendela tanggal ke depan (besok, akhir pekan, H+14, H+30), dengan pemetaan kamar setara dan normalisasi pajak.
- **Fase implementasi yang aman:** Dimulai dari **Mode Saran Harga** (sistem memberi rekomendasi angka harian + batas harga minimum/maksimum yang disetujui owner, lalu admin klik setuju untuk update) sebelum diaktifkan ke mode otomatis penuh.

### 7. Kepatuhan UU Pelindungan Data Pribadi (UU PDP)
- Data tamu (nama, nomor WhatsApp, tanggal inap, catatan, dan riwayat percakapan) hanya digunakan untuk pemrosesan reservasi Seven Havens.
- Penyimpanan memakai koneksi terenkripsi (HTTPS/TLS), akses dashboard dibatasi untuk admin berwenang, riwayat chat dibersihkan/diarsipkan sesuai masa retensi yang disepakati, dan tamu dapat meminta penghapusan data kapan saja.

---

## C. Jawaban Poin Bisnis, Harga & Etika Proposal

### 1. Biaya Riil Operasional Bot (1.000 Percakapan/Bulan) vs Biaya Perawatan
- **Estimasi biaya riil di sisi teknis (untuk 1.000 sesi percakapan/bulan):**
  - **Token AI LLM** (model cepat & hemat seperti DeepSeek / Gemini Flash / GPT-4o-mini, rata-rata 6 sampai 8 giliran chat per sesi): berkisar **Rp 50.000 sampai Rp 150.000 per bulan**.
  - **WhatsApp Cloud API (Meta):** Percakapan yang dimulai oleh tamu (*service conversation*) saat ini gratis dalam kuota bebas Meta, kecuali jika kita mengirim pesan template proaktif keluar (*utility/marketing*) yang dikenakan tarif per pesan (~Rp 300 sampai Rp 600 per template tergantung kategori).
  - **Server/Hosting Worker & API Harga Kompetitor (jika Paket 3 aktif):** berkisar **Rp 150.000 sampai Rp 400.000 per bulan** tergantung frekuensi cek harga 5 kompetitor.
- **Saran penetapan harga maintenance:** Pastikan biaya perawatan bulanan yang ditagihkan ke klien sudah menutup total biaya infrastruktur di atas **ditambah** margin jasa maintenance/monitoring (atau tetapkan skema: biaya langganan platform pihak ketiga seperti Lodgify/Beds24 & saldo API Meta ditagihkan terpisah secara transparan langsung ke klien, sedangkan jasa maintenance kita murni untuk pemeliharaan sistem).

### 2. Pemecahan Paket 3 Menjadi Beberapa Fase
- **Setuju, sangat disarankan.** Paket 3 sebaiknya dipecah menjadi **2 Fase** agar investasi awal klien lebih ringan dan hasilnya cepat terlihat:
  - **Fase 1 (Fondasi Direct Booking & Otomasi):** Perbaikan/pembuatan website baru (rapi, CTA jelas, foto kamar tertata) + Integrasi Channel Manager (Booking.com, Expedia, Airbnb, Parent-Child 3-kamar) + WhatsApp AI AutoBooking multi-bahasa dengan eskalasi admin.
  - **Fase 2 (Optimasi Margin & Pertumbuhan):** Modul Pemantauan 5 Kompetitor & Dynamic Pricing (dimulai dari mode saran harga) + Optimasi SEO/GEO lanjutan.

### 3. Penyelarasan Janji "Bisa" di Meeting vs Catatan Kelayakan di Proposal
- Di proposal tetap cantumkan kata **"Bisa"** yang disertai **batasan implementasi yang jelas** agar ekspektasi klien terkunci sejak awal:
  - Integrasi OTA berjalan melalui **Channel Manager resmi (Lodgify atau Beds24)**, bukan integrasi langsung tanpa mitra.
  - Dynamic pricing berjalan dengan **batas aman harga (floor & ceiling)** dan dimulai dari **persetujuan saran harga** agar tidak ada harga yang anjlok di luar kendali owner.

### 4. Contoh Studi Kasus "Lombok Transfer (7-10 Lead/Minggu)"
- **Keputusan aman:** Jika kita belum mengantongi izin tertulis dari pemilik Lombok Transfer untuk menyebut namanya dan belum melampirkan bukti data log yang siap diverifikasi, **hapus penyebutan nama dan angka spesifik tersebut dari proposal**. Ganti dengan penjelasan alur bagaimana SEO + GEO membantu tamu menemukan website secara organik tanpa iklan.

### 5. Pemberitahuan Rekaman Meeting ke Bu Wulan
- **Wajib disampaikan dengan sopan di email pengantar proposal.** Contoh kalimat yang bisa langsung dipakai:
  > *"Sebagai informasi, untuk memastikan seluruh detail kebutuhan Seven Havens (mulai dari pengaturan villa 3 kamar hingga alur WhatsApp dan pricing) tidak ada yang terlewat ke dalam proposal, kami sempat merekam dan membuat transkrip internal dari sesi diskusi kita kemarin. Jika Ibu berkenan menerima salinan ringkasannya atau ingin rekaman tersebut dihapus setelah proposal ini diterima, silakan beri tahu kami ya Bu."*
