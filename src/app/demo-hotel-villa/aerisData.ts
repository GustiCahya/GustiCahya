export type VillaCategory = "all" | "villa" | "penthouse" | "pavilion";

export interface ResidenceUnit {
  id: string;
  category: Exclude<VillaCategory, "all">;
  categoryLabel: string;
  name: string;
  tagline: string;
  capacity: string;
  area: string;
  directRate: number;
  otaRate: number;
  imageUrl: string;
  imageAlt: string;
  highlights: string[];
}

export interface PropertyAmenity {
  id: string;
  title: string;
  detail: string;
}

export const HOTEL_VILLA_CONFIG = {
  brand: "AERIS Sky Homes",
  location: "Lombok & Bali Coastal Collection",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  checkInTime: "14:00 WITA",
  checkOutTime: "12:00 WITA",
} as const;

export const RESIDENCE_UNITS: ResidenceUnit[] = [
  {
    id: "hilltop-ridge-villa",
    category: "villa",
    categoryLabel: "Hilltop Villa",
    name: "Hilltop Ridge Pool Villa",
    tagline: "Private 2-bedroom estate menghadap lembah dan kebun zaitun dengan kolam renang pribadi.",
    capacity: "4 Tamu",
    area: "280 m2",
    directRate: 4200000,
    otaRate: 5100000,
    imageUrl:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103243_ad090375-a654-4851-83b4-b26b90eb27a9.c20bc1fa80f64f1ad336ecccdf5310128a82e4bb437c0e94f17d511bcc4e274f.png&w=1024&q=80",
    imageAlt: "Hilltop Ridge Pool Villa dikelilingi taman dan pemandangan lembah saat golden hour",
    highlights: ["Private heated pool", "Sarapan untuk 4 orang", "Gratis antar-jemput bandara"],
  },
  {
    id: "sky-penthouse-52",
    category: "penthouse",
    categoryLabel: "Sky Penthouse",
    name: "Sky Penthouse Suite",
    tagline: "Penthouse kaca dengan akses langsung ke rooftop infinity pool, sky lounge, dan ruang makan.",
    capacity: "2 Tamu",
    area: "195 m2",
    directRate: 3450000,
    otaRate: 4150000,
    imageUrl:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103409_1673393f-ca7b-43a8-9cc5-d94b67b36524.f72ce73207e157336b216f5620f437129ee5502d0bc4f8f82c28ac20f49ba471.png&w=1024&q=80",
    imageAlt: "Rooftop infinity pool menghadap pavilion kaca Sky Penthouse saat senja",
    highlights: ["Akses rooftop infinity pool", "Late check-out s/d 14:00", "Welcome minibar gratis"],
  },
  {
    id: "overwater-pavilion",
    category: "pavilion",
    categoryLabel: "Ocean Pavilion",
    name: "Over-Water Glass Pavilion",
    tagline: "Paviliun kaca tepi laut dengan dermaga kayu pribadi dan akses langsung ke perairan tenang.",
    capacity: "2 Tamu",
    area: "160 m2",
    directRate: 3850000,
    otaRate: 4600000,
    imageUrl:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103446_39e5a1bc-2fa3-48d5-aca2-a97e1a815f3c.c4e94cc146d2bd7587499732b90e3a48c6e6bf4eda81f4b94c1fbc11d1091133.png&w=1024&q=80",
    imageAlt: "Pemandangan laut terbuka saat matahari terbenam dari paviliun tepi air",
    highlights: ["Private sunset deck", "Floating breakfast pilihan", "Kayak & alat snorkeling"],
  },
  {
    id: "courtyard-garden-villa",
    category: "villa",
    categoryLabel: "Hilltop Villa",
    name: "Courtyard Garden Residence",
    tagline: "Villa batu kapur dengan kolam refleksi di tengah taman melati dan ruang keluarga luas.",
    capacity: "6 Tamu",
    area: "340 m2",
    directRate: 5400000,
    otaRate: 6450000,
    imageUrl:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103401_c60a4fd1-b56c-4e70-b4ec-8f8d10eb5e78.6ba8af55c6b59d1142294bddb1b26efc7ab3b08b08db4339f8a65038553bf88e.png&w=1024&q=80",
    imageAlt: "Interior ruang santai luas dengan sofa krem dan jendela panorama",
    highlights: ["3 kamar tidur en-suite", "Dapur & ruang makan privat", "Butler layanan harian"],
  },
];

export const HERO_IMAGE_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103415_609887b7-dde0-4583-a14b-ba58b7be63c7.449711641320bf42bdb79b0f42f47568b22911a3dcf154028de8af86e34eb3ae.png&w=1024&q=80";

export const PROPERTY_AMENITIES: PropertyAmenity[] = [
  {
    id: "pool",
    title: "Rooftop & Private Infinity Pool",
    detail: "Kolam air hangat dengan pemandangan senja yang langsung tersambung ke lounge tamu.",
  },
  {
    id: "dining",
    title: "In-Villa Dining & Private Chef",
    detail: "Sarapan harian termasuk dalam paket direct booking, plus layanan makan malam privat.",
  },
  {
    id: "transfer",
    title: "Antar-Jemput Bandara",
    detail: "Penjemputan terjadwal langsung dari bandara untuk pemesanan minimal 2 malam.",
  },
  {
    id: "concierge",
    title: "Concierge WhatsApp 24 Jam",
    detail: "Konfirmasi ketersediaan unit, permintaan dekorasi, dan sewa kendaraan dalam satu chat.",
  },
];

export const DIRECT_VS_OTA_ROWS = [
  {
    label: "Potongan Komisi Platform",
    direct: "0% (masuk penuh ke properti)",
    ota: "15% sampai 22% per booking",
  },
  {
    label: "Harga untuk Tamu",
    direct: "Lebih hemat + bonus sarapan & late check-out",
    ota: "Harga markup menutup komisi",
  },
  {
    label: "Kecepatan Konfirmasi",
    direct: "Langsung ke WhatsApp tim reservasi",
    ota: "Menunggu sinkronisasi channel manager",
  },
  {
    label: "Peluang Repeat & Upsell",
    direct: "Kontak tamu tersimpan untuk promo musiman",
    ota: "Kontak tamu sering disamarkan platform",
  },
] as const;

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function buildHotelWhatsAppUrl(message: string): string {
  return `https://wa.me/${HOTEL_VILLA_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
