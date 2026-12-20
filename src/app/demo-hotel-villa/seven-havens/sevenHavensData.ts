export type VillaCategory = "all" | "villa" | "penthouse" | "pavilion";
export type SevenHavensThemeId = "tropis" | "minimalis" | "klasik";

export interface ThemeSpec {
  id: SevenHavensThemeId;
  name: string;
  atmosphere: string;
  fontHeading: string;
  fontBody: string;
  palette: {
    label: string;
    hex: string;
  }[];
  cssVars: Record<string, string>;
}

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

export const SEVEN_HAVENS_CONFIG = {
  brand: "Seven Havens Luxury Residence",
  location: "Selong Belanak, Lombok Tengah",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  checkInTime: "14:00 WITA",
  checkOutTime: "12:00 WITA",
} as const;

export const SEVEN_HAVENS_THEMES: Record<SevenHavensThemeId, ThemeSpec> = {
  tropis: {
    id: "tropis",
    name: "Tropis Hangat",
    atmosphere:
      "Nuansa alam pesisir Lombok Tengah yang hangat, membumi, dan ramah dengan sentuhan hijau daun serta krem pasir.",
    fontHeading: "Cormorant",
    fontBody: "Montserrat",
    palette: [
      { label: "Krem Pasir", hex: "#F7F3EA" },
      { label: "Tanah Hangat", hex: "#EAE3D2" },
      { label: "Hijau Daun", hex: "#1E4631" },
      { label: "Terakota", hex: "#9C522B" },
      { label: "Tinta Gelap", hex: "#1D1B16" },
    ],
    cssVars: {
      "--bg-canvas": "#F7F3EA",
      "--bg-surface": "#FFFFFF",
      "--bg-sand": "#EAE3D2",
      "--bg-sage": "#E1EBE3",
      "--brand": "#1E4631",
      "--brand-hover": "#143122",
      "--on-brand": "#FFFFFF",
      "--accent": "#9C522B",
      "--ink": "#1D1B16",
      "--ink-muted": "#575145",
      "--border-subtle": "#D6CDBA",
      "--border-control": "#6D6557",
      "--header-bg": "rgba(247, 243, 234, 0.94)",
      "--tag-bg": "rgba(30, 70, 49, 0.92)",
      "--tag-ink": "#FFFFFF",
      "--font-heading": "var(--font-tropis-heading), Georgia, serif",
      "--font-body": "var(--font-tropis-body), system-ui, sans-serif",
    },
  },
  minimalis: {
    id: "minimalis",
    name: "Modern Minimalis",
    atmosphere:
      "Tampilan bersih dan arsitektural dengan dominasi putih, abu hangat, serta ruang kosong lapang yang menonjolkan foto properti.",
    fontHeading: "Space Grotesk",
    fontBody: "Archivo",
    palette: [
      { label: "Putih Bersih", hex: "#FFFFFF" },
      { label: "Abu Hangat", hex: "#F2F1ED" },
      { label: "Arang", hex: "#18181B" },
      { label: "Biru Teluk", hex: "#1F4E5F" },
      { label: "Garis Halus", hex: "#E2E0D8" },
    ],
    cssVars: {
      "--bg-canvas": "#FFFFFF",
      "--bg-surface": "#FAFAF8",
      "--bg-sand": "#F2F1ED",
      "--bg-sage": "#EAF1F3",
      "--brand": "#1F4E5F",
      "--brand-hover": "#163946",
      "--on-brand": "#FFFFFF",
      "--accent": "#1F4E5F",
      "--ink": "#18181B",
      "--ink-muted": "#52525B",
      "--border-subtle": "#E2E0D8",
      "--border-control": "#71717A",
      "--header-bg": "rgba(255, 255, 255, 0.94)",
      "--tag-bg": "rgba(24, 24, 27, 0.88)",
      "--tag-ink": "#FFFFFF",
      "--font-heading": "var(--font-min-heading), system-ui, sans-serif",
      "--font-body": "var(--font-min-body), system-ui, sans-serif",
    },
  },
  klasik: {
    id: "klasik",
    name: "Klasik Mewah",
    atmosphere:
      "Atmosfer eksklusif bernuansa gelap dengan aksen emas champagne dan tipografi serif elegan untuk segmen tamu premium.",
    fontHeading: "Bodoni Moda",
    fontBody: "Jost",
    palette: [
      { label: "Obsidian Hangat", hex: "#0E0D0B" },
      { label: "Permukaan Gelap", hex: "#181613" },
      { label: "Emas Champagne", hex: "#D4AF6A" },
      { label: "Emas Terang", hex: "#E7CFA0" },
      { label: "Gading", hex: "#F5F1E8" },
    ],
    cssVars: {
      "--bg-canvas": "#0E0D0B",
      "--bg-surface": "#181613",
      "--bg-sand": "#141210",
      "--bg-sage": "#231E16",
      "--brand": "#D4AF6A",
      "--brand-hover": "#E2C285",
      "--on-brand": "#0E0D0B",
      "--accent": "#E7CFA0",
      "--ink": "#F5F1E8",
      "--ink-muted": "#C2B9A7",
      "--border-subtle": "#2E2A23",
      "--border-control": "#786C56",
      "--header-bg": "rgba(14, 13, 11, 0.92)",
      "--tag-bg": "rgba(212, 175, 106, 0.95)",
      "--tag-ink": "#0E0D0B",
      "--font-heading": "var(--font-klasik-heading), Georgia, serif",
      "--font-body": "var(--font-klasik-body), system-ui, sans-serif",
    },
  },
};

export const SEVEN_HAVENS_HERO_IMAGE = "/projects/seven-havens/hero.jpg";

export const SEVEN_HAVENS_UNITS: ResidenceUnit[] = [
  {
    id: "hilltop-ridge-villa",
    category: "villa",
    categoryLabel: "Hilltop Villa",
    name: "Hilltop Ridge Pool Villa",
    tagline:
      "Villa privat menghadap perbukitan Selong Belanak dengan kolam renang pribadi dan teras senja.",
    capacity: "4 Tamu",
    area: "280 m2",
    directRate: 4200000,
    otaRate: 5100000,
    imageUrl: "/projects/seven-havens/unit-1.jpg",
    imageAlt: "Seven Havens Luxury Residence unit villa dengan pemandangan perbukitan Lombok",
    highlights: ["Private infinity pool", "Sarapan untuk 4 orang", "Gratis antar-jemput bandara"],
  },
  {
    id: "sky-penthouse-suite",
    category: "penthouse",
    categoryLabel: "Sky Suite",
    name: "Ocean Horizon Suite",
    tagline:
      "Suite panorama dengan akses langsung ke kolam infinity, ruang santai terbuka, dan balkon pribadi.",
    capacity: "2 Tamu",
    area: "195 m2",
    directRate: 3450000,
    otaRate: 4150000,
    imageUrl: "/projects/seven-havens/unit-2.jpg",
    imageAlt: "Seven Havens Luxury Residence suite menghadap teluk Selong Belanak",
    highlights: ["Pemandangan teluk 180 derajat", "Late check-out s/d 14:00", "Welcome drink gratis"],
  },
  {
    id: "bay-view-pavilion",
    category: "pavilion",
    categoryLabel: "Bay Pavilion",
    name: "Selong Belanak Pavilion",
    tagline:
      "Paviliun tenang di tepi tebing dengan dek kayu privat untuk menikmati matahari terbenam.",
    capacity: "2 Tamu",
    area: "160 m2",
    directRate: 3850000,
    otaRate: 4600000,
    imageUrl: "/projects/seven-havens/unit-3.jpg",
    imageAlt: "Seven Havens Luxury Residence area kolam dan paviliun",
    highlights: ["Private sunset deck", "Sarapan mengapung pilihan", "Akses pantai cepat"],
  },
  {
    id: "garden-sanctuary-residence",
    category: "villa",
    categoryLabel: "Hilltop Villa",
    name: "Sanctuary Family Residence",
    tagline:
      "Residensi luas dengan ruang keluarga terbuka, taman tropis, dan privasi penuh untuk rombongan.",
    capacity: "6 Tamu",
    area: "340 m2",
    directRate: 5400000,
    otaRate: 6450000,
    imageUrl: "/projects/seven-havens/unit-4.jpg",
    imageAlt: "Seven Havens Luxury Residence ruang santai dan residensi keluarga",
    highlights: ["3 kamar tidur en-suite", "Dapur & ruang makan privat", "Layanan staf harian"],
  },
];

export const PROPERTY_AMENITIES = [
  {
    id: "pool",
    title: "Infinity Pool Panorama Teluk",
    detail: "Kolam infinity menghadap teluk Selong Belanak yang langsung tersambung ke lounge tamu.",
  },
  {
    id: "dining",
    title: "In-Villa Dining & Private Chef",
    detail: "Sarapan harian termasuk dalam paket direct booking, plus layanan makan malam privat.",
  },
  {
    id: "transfer",
    title: "Antar-Jemput Bandara",
    detail: "Penjemputan terjadwal dari Bandara Internasional Lombok untuk minimal 2 malam.",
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
  return `https://wa.me/${SEVEN_HAVENS_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
