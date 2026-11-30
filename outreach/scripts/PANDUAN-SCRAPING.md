# Panduan Scraping Lead Klinik via Google Maps

Panduan manual ini tidak butuh API key dan bisa langsung dijalankan hari ini.

---

## Cara Tercepat: Google Maps Manual + Export ke CSV

### Langkah 1: Buka Google Maps

1. Buka [maps.google.com](https://maps.google.com)
2. Ketik: `klinik [nama kota]` atau `dokter praktek [nama kota]`
   - Contoh: `klinik Jakarta Selatan`, `klinik Surabaya`, `praktek dokter Bandung`
3. Scroll hasil pencarian di panel kiri - klik satu per satu atau buka di tab baru.

### Langkah 2: Filter Prospek Prioritas

Klinik masuk ke list kalau:
- **Kolom website kosong** di profil Google Maps (tidak ada link)
- **Atau** ada link website tapi kamu coba buka dan error/tidak bisa akses
- Punya **nomor telepon** (artinya masih aktif operasional)
- Rating minimal 3.5 bintang dan ada ulasan (artinya bisnis aktif)

### Langkah 3: Isi CSV

Buka `leads/klinik-prospects.csv` dan isi kolom berikut per baris:

| Kolom | Isi |
|---|---|
| `name` | Nama klinik / praktek |
| `city` | Kota |
| `phone` | Nomor telepon dari Maps |
| `website_status` | `none` (tidak ada) / `broken` (error) / `ok` |
| `website_url` | URL kalau ada (isi kosong kalau tidak ada) |
| `maps_url` | Copy link dari "Share" di Maps |
| `has_wa` | `1` kalau nomor bisa WA, `0` kalau tidak tahu |
| `lead_score` | Isi manual 1-10 (tidak ada website + ada WA = 8-10) |
| `outreach_status` | Isi `pending` |

### Langkah 4: Enrich Otomatis (Opsional)

Setelah CSV terisi, jalankan skrip untuk auto-cek website mana yang broken:

```bash
cd outreach/scripts
pip install -r requirements.txt
python scraper.py --enrich-only
```

---

## Target per Sesi (1-2 jam)

| Sesi | Kota Target | Jumlah Lead |
|---|---|---|
| Sesi 1 | Jakarta Selatan / Timur | 20 |
| Sesi 2 | Surabaya / Sidoarjo | 15 |
| Sesi 3 | Bandung | 15 |
| **Total** | | **50 lead** |

---

## Cara Pakai API Key (Opsional, Lebih Cepat)

Kalau mau otomatis tanpa manual:

1. Buka [Google Cloud Console](https://console.cloud.google.com)
2. Aktifkan **Places API**
3. Buat API key → copy
4. Jalankan:

```bash
python scraper.py --city "Jakarta Selatan" --limit 50 --api-key YOUR_KEY_HERE
```

Google kasih kredit gratis $200/bulan, cukup untuk ribuan request.
