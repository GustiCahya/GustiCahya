export type PracticeId =
  | "badan-usaha"
  | "pertanahan-ppat"
  | "kontrak-korporasi"
  | "sengketa-waris";

export interface RequiredDocument {
  id: string;
  label: string;
  note: string;
}

export interface PracticeArea {
  id: PracticeId;
  code: string;
  title: string;
  shortTitle: string;
  summary: string;
  sessionEstimate: string;
  deliverables: string[];
  documents: RequiredDocument[];
}

export interface ConsultationSlot {
  id: string;
  time: string;
  sessionNote: string;
  available: boolean;
}

export const NOTARY_CONFIG = {
  firmName: "Pradana & Rekan",
  firmSubtitle: "Kantor Notaris, PPAT & Konsultan Hukum",
  demoMarker: "Template Demo Website Kantor Notaris & Law Firm",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  addressPlaceholder:
    "[Contoh Alamat: Jl. Jend. Sudirman Kav. 24, Lantai 8, Kota Anda]",
  hoursWeekday: "Senin - Jumat, 09:00 - 17:00 WIB",
  hoursSaturday: "Sabtu, 09:00 - 13:00 WIB (khusus jadwal terkonfirmasi)",
  skPlaceholder: "[Slot SK Pengangkatan Notaris & Wilayah Jabatan PPAT]",
  associationPlaceholder: "[Slot Nomor Induk Anggota INI / IPPAT / PERADI]",
  npwpPlaceholder: "[Slot Profil Rekanan Bank & Instansi Terdaftar]",
} as const;

export const PRACTICE_AREAS: PracticeArea[] = [
  {
    id: "badan-usaha",
    code: "01",
    title: "Pendirian & Perubahan Badan Usaha",
    shortTitle: "Badan Usaha & OSS",
    summary:
      "Penyusunan akta pendirian, perubahan anggaran dasar, RUPS, pengesahan SK AHU Kemenkumham, serta penyesuaian KBLI untuk perizinan OSS RBA.",
    sessionEstimate: "45 menit telaah struktur",
    deliverables: [
      "Pengecekan nama perseroan dan struktur kepemilikan saham",
      "Draf akta pendirian atau perubahan anggaran dasar (PT, CV, Yayasan)",
      "Pengurusan pengesahan SK Kemenkumham dan NIB OSS",
    ],
    documents: [
      {
        id: "doc-ktp-pendiri",
        label: "KTP & NPWP seluruh pendiri serta pengurus",
        note: "Pastikan status NPWP aktif dan sesuai KTP terbaru.",
      },
      {
        id: "doc-nama-pt",
        label: "Minimal 3 opsi nama perusahaan & kode KBLI utama",
        note: "Untuk perseroan memakai 3 suku kata bahasa Indonesia.",
      },
      {
        id: "doc-domisili",
        label: "Alamat domisili usaha & status sewa/kepemilikan",
        note: "Sertakan surat pernyataan kesesuaian zonasi usaha jika ada.",
      },
      {
        id: "doc-komposisi",
        label: "Susunan modal dasar, modal disetor, dan porsi saham",
        note: "Digunakan untuk menentukan hak suara dan dividen.",
      },
    ],
  },
  {
    id: "pertanahan-ppat",
    code: "02",
    title: "Pertanahan & Pembuatan Akta PPAT",
    shortTitle: "Pertanahan & PPAT",
    summary:
      "Pemeriksaan keabsahan sertifikat di BPN, Akta Jual Beli (AJB), Akta Hibah, Pembagian Hak Bersama, APHT perbankan, hingga proses balik nama dan roya.",
    sessionEstimate: "60 menit verifikasi warkah",
    deliverables: [
      "Pengecekan sertifikat dan status blokir/sita di Kantor Pertanahan",
      "Perhitungan estimasi pajak BPHTB dan PPh final bersama klien",
      "Penandatanganan AJB/APHT dan pengawalan balik nama sertifikat",
    ],
    documents: [
      {
        id: "doc-shm-asli",
        label: "Sertifikat tanah asli (SHM / HGB) & riwayat pemilikan",
        note: "Wajib diperlihatkan fisik aslinya saat sesi tatap muka.",
      },
      {
        id: "doc-pbb-stts",
        label: "SPPT PBB tahun berjalan beserta bukti lunas (STTS)",
        note: "Minimal pelunasan 5 tahun terakhir tanpa tunggakan.",
      },
      {
        id: "doc-ktp-pihak",
        label: "KTP, KK, dan Akta Nikah penjual & pembeli",
        note: "Termasuk surat persetujuan pasangan atau ahli waris jika relevan.",
      },
      {
        id: "doc-pajak",
        label: "NPWP penjual & pembeli untuk validasi pajak (SSP/SSB)",
        note: "Diperlukan sebelum penjadwalan tanda tangan akta.",
      },
    ],
  },
  {
    id: "kontrak-korporasi",
    code: "03",
    title: "Kontrak Komersial & Kepatuhan Bisnis",
    shortTitle: "Kontrak & Legal Audit",
    summary:
      "Perancangan dan peninjauan perjanjian kerja sama vendor, perjanjian pemegang saham, sewa komersial, serta pemeriksaan kepatuhan hukum harian perusahaan.",
    sessionEstimate: "45 menit bedah klausul",
    deliverables: [
      "Identifikasi risiko wanprestasi, penalti, dan termin pembayaran",
      "Penyelarasan klausul penyelesaian sengketa dan yurisdiksi",
      "Draf final kontrak dalam bahasa Indonesia atau dwibahasa",
    ],
    documents: [
      {
        id: "doc-legalitas-mitra",
        label: "Akta terakhir & NIB kedua belah pihak yang berkontrak",
        note: "Untuk memverifikasi kewenangan direksi penanda tangan.",
      },
      {
        id: "doc-draf-awal",
        label: "Draf perjanjian existing atau poin kesepakatan komersial",
        note: "Kirimkan ringkasan ruang lingkup, nilai, dan jangka waktu.",
      },
      {
        id: "doc-skema-bayar",
        label: "Skema termin pembayaran & syarat serah terima pekerjaan",
        note: "Menentukan titik krusial pengaman hak dan kewajiban.",
      },
    ],
  },
  {
    id: "sengketa-waris",
    code: "04",
    title: "Hukum Keluarga, Waris & Mediasi",
    shortTitle: "Waris & Mediasi",
    summary:
      "Pembuatan Akta Keterangan Hak Waris, perjanjian pra-nikah/pisah harta, serta pendampingan konsultatif penyelesaian sengketa perdata di luar maupun dalam pengadilan.",
    sessionEstimate: "60 menit konsultasi privat",
    deliverables: [
      "Pemetaan kedudukan hukum ahli waris dan daftar aset tercatat",
      "Draf kesepakatan damai / mediasi tertulis atau keterangan waris",
      "Rekomendasi langkah hukum bertahap beserta estimasi jangka waktu",
    ],
    documents: [
      {
        id: "doc-akta-kematian",
        label: "Akta Kematian & Kartu Keluarga terakhir pewaris",
        note: "Diperlukan untuk verifikasi riwayat keluarga resmi.",
      },
      {
        id: "doc-hubungan-waris",
        label: "KTP, Akta Lahir, dan Akta Nikah seluruh ahli waris",
        note: "Menentukan pembagian hak sesuai hukum yang berlaku.",
      },
      {
        id: "doc-kronologi",
        label: "Ringkasan kronologi permasalahan atau daftar aset terkait",
        note: "Membantu advokat menyiapkan opini awal sebelum pertemuan.",
      },
    ],
  },
];

export const WORKFLOW_LEDGER = [
  {
    step: "01",
    title: "Pra-Seleksi Materi & Berkas",
    detail:
      "Klien memilih topik perkara dan memeriksa daftar berkas wajib sebelum datang, mengurangi pertemuan ulang akibat dokumen kurang.",
  },
  {
    step: "02",
    title: "Pemilihan Slot Jam Pasti",
    detail:
      "Konsultasi tidak menumpuk di chat acak; calon klien langsung memilih mode pertemuan (kantor atau video) dan slot waktu yang tersedia.",
  },
  {
    step: "03",
    title: "Ringkasan Terkirim ke WhatsApp",
    detail:
      "Sekretaris kantor menerima tiket jadwal berisi nama, layanan, tanggal, jam, serta daftar berkas yang sudah siap diverifikasi.",
  },
  {
    step: "04",
    title: "Pertemuan Fokus & Penandatanganan",
    detail:
      "Tim notaris, PPAT, atau advokat sudah membaca ringkasan perkara sejak awal sehingga sesi pertemuan langsung membahas substansi akta.",
  },
];

export const TIME_SLOTS: ConsultationSlot[] = [
  { id: "slot-0930", time: "09:30 WIB", sessionNote: "Sesi Pagi I", available: true },
  { id: "slot-1100", time: "11:00 WIB", sessionNote: "Sesi Pagi II", available: true },
  { id: "slot-1330", time: "13:30 WIB", sessionNote: "Sesi Siang", available: true },
  { id: "slot-1530", time: "15:30 WIB", sessionNote: "Sesi Sore", available: false },
];

export function buildLegalWhatsAppUrl(message: string): string {
  return `https://wa.me/${NOTARY_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
