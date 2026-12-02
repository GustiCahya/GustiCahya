export type PoliId = "poli-umum" | "poli-gigi" | "laboratorium";

export interface ServiceItem {
  id: PoliId;
  name: string;
  shortLabel: string;
  summary: string;
  details: string[];
  visitNote: string;
  hours: string;
}

export interface DoctorItem {
  id: string;
  initials: string;
  name: string;
  role: string;
  poliId: PoliId;
  poliLabel: string;
  sipNote: string;
  scheduleSummary: string;
}

export interface ScheduleRow {
  id: string;
  day: string;
  poliId: PoliId;
  poliLabel: string;
  doctorName: string;
  hours: string;
  notes: string;
}

export const CLINIC_CONFIG = {
  name: "Klinik Sehat Bersama",
  demoMarker: "Template Demo Website Klinik",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  addressPlaceholder: "[Contoh Alamat: Jl. Kesehatan No. 18, Kecamatan Contoh, Kota Anda]",
  emailPlaceholder: "admin@klinik-contoh.id",
  mapsHref: "https://maps.google.com/?q=Klinik+Kesehatan",
} as const;

export const SERVICES: ServiceItem[] = [
  {
    id: "poli-umum",
    name: "Poli Umum",
    shortLabel: "Umum",
    summary:
      "Pemeriksaan keluhan harian, konsultasi dokter umum, kontrol tekanan darah, serta penerbitan surat keterangan sehat sesuai hasil pemeriksaan.",
    details: [
      "Konsultasi keluhan demam, batuk, flu, gangguan pencernaan, dan nyeri otot",
      "Pemantauan tekanan darah dan gula darah sewaktu untuk pasien kontrol rutin",
      "Perawatan luka ringan dan ganti perban terjadwal",
      "Pemeriksaan kesehatan dasar untuk kebutuhan kerja atau sekolah",
    ],
    visitNote:
      "Pasien datang dapat mendaftar langsung di meja resepsionis atau kirim jadwal kedatangan via WhatsApp.",
    hours: "Senin - Sabtu, 08.00 - 20.00 WIB",
  },
  {
    id: "poli-gigi",
    name: "Poli Gigi",
    shortLabel: "Gigi",
    summary:
      "Perawatan kesehatan gigi dan mulut untuk dewasa maupun anak, dengan penjadwalan kursi perawatan agar waktu tunggu lebih terkendali.",
    details: [
      "Pembersihan karang gigi (scaling) dan pemeriksaan rutin setiap enam bulan",
      "Penambalan gigi berlubang serta penanganan nyeri gigi akut",
      "Pencabutan gigi bermasalah sesuai indikasi klinis dokter gigi",
      "Konsultasi perawatan gigi anak dan edukasi kebersihan mulut",
    ],
    visitNote:
      "Disarankan memilih jam kedatangan lewat form atau WhatsApp agar jadwal tindakan tidak bentrok.",
    hours: "Senin - Sabtu, 09.00 - 18.00 WIB",
  },
  {
    id: "laboratorium",
    name: "Laboratorium Sederhana",
    shortLabel: "Lab",
    summary:
      "Pemeriksaan penunjang darah dan urine dasar untuk mendukung diagnosis dokter pada kunjungan yang sama.",
    details: [
      "Cek darah rutin, gula darah puasa, kolesterol total, dan asam urat",
      "Pemeriksaan urine lengkap sesuai pengantar dokter",
      "Pengambilan sampel dilakukan pagi hingga sore hari sebelum jam tutup lab",
      "Hasil pemeriksaan dapat diambil langsung atau dikirimkan sesuai prosedur klinik",
    ],
    visitNote:
      "Untuk pemeriksaan gula darah puasa atau profil lemak, pasien dianjurkan berpuasa 8 hingga 10 jam sebelum pengambilan sampel.",
    hours: "Senin - Sabtu, 08.00 - 16.00 WIB",
  },
];

export const DOCTORS: DoctorItem[] = [
  {
    id: "dr-ar",
    initials: "AR",
    name: "dr. Arif Rahman [Contoh Profil]",
    role: "Dokter Umum",
    poliId: "poli-umum",
    poliLabel: "Poli Umum",
    sipNote: "[No. SIP Resmi Klinik]",
    scheduleSummary: "Senin - Jumat, 08.00 - 14.00 WIB",
  },
  {
    id: "drg-sn",
    initials: "SN",
    name: "drg. Sinta Nirmala [Contoh Profil]",
    role: "Dokter Gigi",
    poliId: "poli-gigi",
    poliLabel: "Poli Gigi",
    sipNote: "[No. SIP Resmi Klinik]",
    scheduleSummary: "Senin - Sabtu, 09.00 - 17.00 WIB",
  },
  {
    id: "dr-bw",
    initials: "BW",
    name: "dr. Bagus Wijaya [Contoh Profil]",
    role: "Dokter Umum & Penanggung Jawab Lab",
    poliId: "laboratorium",
    poliLabel: "Poli Umum & Lab",
    sipNote: "[No. SIP Resmi Klinik]",
    scheduleSummary: "Senin - Sabtu, 14.00 - 20.00 WIB",
  },
];

export const SCHEDULES: ScheduleRow[] = [
  {
    id: "sch-1",
    day: "Senin - Jumat",
    poliId: "poli-umum",
    poliLabel: "Poli Umum",
    doctorName: "dr. Arif Rahman [Contoh]",
    hours: "08.00 - 14.00 WIB",
    notes: "Sesi pagi hingga siang",
  },
  {
    id: "sch-2",
    day: "Senin - Sabtu",
    poliId: "poli-umum",
    poliLabel: "Poli Umum",
    doctorName: "dr. Bagus Wijaya [Contoh]",
    hours: "14.00 - 20.00 WIB",
    notes: "Sesi sore hingga malam",
  },
  {
    id: "sch-3",
    day: "Senin - Sabtu",
    poliId: "poli-gigi",
    poliLabel: "Poli Gigi",
    doctorName: "drg. Sinta Nirmala [Contoh]",
    hours: "09.00 - 17.00 WIB",
    notes: "Perlu konfirmasi slot tindakan",
  },
  {
    id: "sch-4",
    day: "Senin - Sabtu",
    poliId: "laboratorium",
    poliLabel: "Laboratorium",
    doctorName: "Tim Analis & dr. Bagus Wijaya [Contoh]",
    hours: "08.00 - 16.00 WIB",
    notes: "Pengambilan sampel puasa disarankan pukul 08.00 - 10.00",
  },
];

export const OPERATING_HOURS = [
  { day: "Senin - Jumat", hours: "08.00 - 20.00 WIB" },
  { day: "Sabtu", hours: "08.00 - 18.00 WIB" },
  { day: "Minggu & Hari Libur", hours: "Tutup (kecuali perjanjian khusus)" },
];

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${CLINIC_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
