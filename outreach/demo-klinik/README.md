# Demo Klinik - Template Website Klinik

Template website profil klinik menggunakan Next.js App Router dan Tailwind CSS, disiapkan sebagai demo outreach untuk klinik dan praktek dokter.

## Menjalankan Secara Lokal

```bash
cd outreach/demo-klinik
npm run dev
```

Buka `http://localhost:3000`.

## Build Produksi

```bash
cd outreach/demo-klinik
npm run build
npm run start
```

## Kustomisasi untuk Klien

Ubah data klinik, daftar layanan, jadwal praktik, profil dokter, alamat, dan nomor WhatsApp pada:
- `app/data/clinicData.ts`
- Ganti gambar placeholder `public/klinik-facade.svg` (atau ganti `src` di `app/components/ClinicSite.tsx`) dengan foto gedung atau ruang tunggu klinik asli klien.
