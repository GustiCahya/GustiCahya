# PRD: WhatsApp AI AutoBooking untuk Website Hotel & Villa (`demo-hotel-villa`)

**Versi:** 1.0  
**Target Produk:** Modul Direct Booking Website Hotel & Villa (berbasis arsitektur `demo-hotel-villa` / `AERIS Sky Homes` & `Seven Havens Luxury Residence`)  
**Tujuan Utama:** Mengubah chat WhatsApp yang masuk dari website maupun organik menjadi reservasi terstruktur secara otomatis 24/7, tanpa kehilangan calon tamu di luar jam kerja resepsionis.

---

## 1. Latar Belakang & Masalah

1. **Respon lambat di luar jam kerja:** Banyak calon tamu (terutama tamu internasional atau pekerja) mencari villa di malam hari. Jika pesan WhatsApp baru dibalas keesokan paginya, tamu sering sudah berpindah ke OTA (Booking.com / Agoda) atau properti lain.
2. **Pertanyaan berulang menghabiskan waktu staf:** 70% sampai 80% chat awal menanyakan hal yang sama: kamar kosong tanggal tertentu, harga per malam, kapasitas tamu, fasilitas sarapan/antar-jemput, dan lokasi.
3. **Data reservasi tercecer di chat:** Tanpa pencatatan otomatis, admin harus menyalin manual nama tamu, tanggal inap, unit, dan estimasi harga dari WhatsApp ke rekap reservasi.

---

## 2. Tujuan & Metrik Keberhasilan (KPI)

| Metrik | Target | Cara Mengukur |
| :--- | :--- | :--- |
| Waktu respon pertama WA | Di bawah 5 detik (24/7) | Selisih timestamp pesan masuk vs balasan webhook |
| Konversi chat ke kode booking | Minimal 25% dari chat relevan | Rasio `BookingRecord` baru vs total sesi percakapan |
| Akurasi harga & status unit | 100% sesuai data admin | Tidak ada booking masuk untuk unit `full` / `maintenance` |
| Penghematan komisi OTA | 15% sampai 22% per booking | Akumulasi `totalSavings` pada dashboard `/admin` |

---

## 3. Pengguna & Skenario Utama

1. **Calon Tamu (Guest):** Mengirim pesan via tombol WhatsApp di `/demo-hotel-villa` (sudah membawa prefill unit & tanggal) atau mengirim chat bebas ke nomor WhatsApp properti.
2. **Resepsionis / Owner (`/demo-hotel-villa/admin`):** Melihat booking baru masuk dengan status `pending`, mengecek catatan khusus tamu, mengonfirmasi pembayaran DP, dan mengubah status ke `confirmed` atau `checked_in`.

---

## 4. Alur Kerja End-to-End

```mermaid
flowchart TD
  G["Tamu Chat WhatsApp"] --> W["Webhook WA (/api/wa-webhook)"]
  W --> AI["AI Orchestrator + Guardrail"]
  AI -->|"Tanya info / fasilitas"| FAQ["Jawab dari Config & Unit Properti"]
  AI -->|"Cek tanggal & unit"| ToolAvail["Tool: checkAvailability(checkIn, checkOut, guests)"]
  ToolAvail -->|"Unit tersedia"| Quote["Hitung Direct Rate & Hemat OTA"]
  ToolAvail -->|"Unit penuh"| Alt["Tawarkan unit lain yang statusnya available"]
  Quote -->|"Tamu setuju pesan"| Create["Tool: createBooking() -> Kode AER-xxx (pending)"]
  Create --> Admin["Masuk ke Panel /admin + Notif WA/Telegram Staf"]
  AI -->|"Negosiasi harga / komplain / DP"| Handoff["Eskalasi ke Resepsionis (AI Pause)"]
```

---

## 5. Ruang Lingkup Fitur

### A. Fase 1 - MVP (Wajib Ada)
1. **Deteksi Konteks Prefill & Chat Bebas**
   - Jika pesan berasal dari form `/demo-hotel-villa`, AI langsung mengenali unit, tanggal, jumlah tamu, dan mengonfirmasi ulang ringkasannya tanpa mengulang pertanyaan dari nol.
   - Jika chat bebas (misal *"Malam, tanggal 24-27 Des ada villa kosong untuk 4 orang?"*), AI memandu pengumpulan data minimal: `checkIn`, `checkOut`, `guests`, `unitId`, `guestName`.
2. **Cek Ketersediaan & Kalkulasi Tarif Real-Time**
   - Membaca data `units` dari sumber tunggal (`availability === "available"`).
   - Menghitung otomatis `nights`, `totalDirect = directRate * nights`, dan `totalSavings = (otaRate - directRate) * nights`.
3. **Pembuatan Reservasi Otomatis (`pending`)**
   - Setelah tamu konfirmasi nama lengkap, sistem membuat `BookingRecord` baru dengan kode unik (misal `AER-105`), nomor WA pengirim, catatan khusus, dan status `pending`.
   - Mengirim pesan balasan ke tamu berisi kode booking + instruksi langkah konfirmasi berikutnya (misal menunggu verifikasi DP oleh admin).
4. **Human Handoff (Eskalasi ke Staf)**
   - AI otomatis berhenti membalas sesi tersebut (`ai_paused = true`) dan mengirim notifikasi ke admin jika tamu:
     - Meminta diskon tambahan di luar tarif sistem,
     - Mengirim bukti transfer / menanyakan nomor rekening DP,
     - Mengajukan komplain atau permintaan kompleks di luar FAQ.

### B. Fase 2 - Pengembangan Lanjutan
1. **Follow-up Otomatis:** Pengingat H-1 jika booking `pending` belum dikonfirmasi.
2. **Multi-Bahasa Otomatis:** Menjawab otomatis dalam Bahasa Inggris jika tamu memulai chat dalam Bahasa Inggris (penting untuk area Lombok & Bali).
3. **Payment Link / Invoice Ringkas:** Mengirim ringkasan tagihan DP resmi setelah admin klik `Confirmed`.

---

## 6. Guardrail AI (Anti-Halusinasi & Tone)

1. **Sumber Kebenaran Tunggal:** AI dilarang menebak harga, kapasitas, atau promo. Semua angka wajib berasal dari hasil tool call database unit.
2. **Unit Tidak Tersedia:** Jika `availability` bernilai `"full"` atau `"maintenance"`, AI wajib menyatakan unit tidak tersedia dan merekomendasikan unit lain yang berstatus `"available"`.
3. **Gaya Bahasa Alami:** Singkat, sopan, langsung ke inti, tanpa bahasa kaku seperti robot, dan tanpa karakter em-dash/en-dash dalam teks Bahasa Indonesia.
4. **Privasi:** Tidak menampilkan data tamu lain atau isi catatan reservasi milik tamu lain di dalam balasan.

---

## 7. Spesifikasi Teknis & Integrasi dengan `demo-hotel-villa`

### 1. Kontrak Tool AI (Function Calling)
AI hanya berinteraksi dengan sistem melalui 4 fungsi terdefinisi:
- `get_property_info()`: Mengambil `brand`, `location`, `checkInTime`, `checkOutTime`, dan `PROPERTY_AMENITIES`.
- `list_available_units(min_guests?: number)`: Mengembalikan unit dengan `availability === "available"`, `directRate`, `otaRate`, `capacity`, `area`.
- `calculate_quote(unit_id: string, check_in: string, check_out: string)`: Mengembalikan `nights`, `totalDirect`, `totalSavings`.
- `create_booking(payload)`: Menyimpan `BookingRecord` baru dengan `status: "pending"` dan mengembalikan `code`.

### 2. Upgrade Penyimpanan dari Mode Demo ke Production
- Pada mode demo saat ini ([hotelVillaStore.ts](file:///d:/projects/GustiCahya/src/app/demo-hotel-villa/hotelVillaStore.ts)), data disimpan di `localStorage` browser agar berjalan tanpa database eksternal di Vercel.
- Untuk mengaktifkan **WhatsApp AI AutoBooking** di production nyata (karena webhook WhatsApp berjalan di sisi server), store perlu dihubungkan ke database server ringan (misal Supabase Postgres, Turso SQLite, atau Upstash Redis) agar webhook `/api/demo-hotel-villa/wa-webhook` dan dashboard `/demo-hotel-villa/admin` membaca serta menulis ke state yang sama.

### 3. Provider WhatsApp yang Didukung
- **Opsi Resmi (Disarankan untuk skala stabil):** WhatsApp Cloud API (Meta) langsung ke Next.js Route Handler.
- **Opsi Cepat Lokal Indonesia:** Gateway pihak ketiga (seperti Fonnte atau Wablas) dengan verifikasi token webhook dan nomor admin.

---

## 8. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| Double booking di tanggal yang sama | Tamu kecewa | Status awal dari AI selalu `pending` sampai resepsionis klik `Confirmed` di `/admin` |
| Tamu spam atau chat berulang | Biaya token AI naik | Rate limit per nomor WA (maks 20 pesan/jam) dan cache FAQ statis |
| AI menjawab di luar topik | Mengganggu citra properti | System prompt ketat membatasi topik hanya seputar reservasi & fasilitas properti |
