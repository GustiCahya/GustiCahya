export type VillaCategory = "all" | "villa" | "penthouse" | "pavilion";
export type UnitAvailability = "available" | "full" | "maintenance";
export type BookingStatus = "pending" | "confirmed" | "checked_in" | "cancelled";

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
  availability: UnitAvailability;
  imageUrl: string;
  imageAlt: string;
  highlights: string[];
}

export interface HotelVillaConfig {
  brand: string;
  location: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  checkInTime: string;
  checkOutTime: string;
}

export interface BookingRecord {
  id: string;
  code: string;
  unitId: string;
  unitName: string;
  guestName: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalDirect: number;
  totalSavings: number;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface HotelVillaStoreData {
  config: HotelVillaConfig;
  units: ResidenceUnit[];
  bookings: BookingRecord[];
}

export interface PropertyAmenity {
  id: string;
  title: string;
  detail: string;
}

export const HOTEL_VILLA_CONFIG: HotelVillaConfig = {
  brand: "AERIS Sky Homes",
  location: "Lombok & Bali Coastal Collection",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  checkInTime: "14:00 WITA",
  checkOutTime: "12:00 WITA",
};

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
    availability: "available",
    imageUrl:
      "https://images.pexels.com/photos/8143671/pexels-photo-8143671.jpeg?auto=compress&cs=tinysrgb&w=1200",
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
    availability: "available",
    imageUrl:
      "https://images.pexels.com/photos/28054849/pexels-photo-28054849.jpeg?auto=compress&cs=tinysrgb&w=1200",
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
    availability: "available",
    imageUrl:
      "https://images.pexels.com/photos/30037392/pexels-photo-30037392.jpeg?auto=compress&cs=tinysrgb&w=1200",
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
    availability: "available",
    imageUrl:
      "https://images.pexels.com/photos/12715585/pexels-photo-12715585.jpeg?auto=compress&cs=tinysrgb&w=1200",
    imageAlt: "Interior ruang santai luas dengan sofa krem dan jendela panorama",
    highlights: ["3 kamar tidur en-suite", "Dapur & ruang makan privat", "Butler layanan harian"],
  },
];

export const HERO_IMAGE_URL =
  "https://images.pexels.com/photos/2259226/pexels-photo-2259226.jpeg?auto=compress&cs=tinysrgb&w=1400";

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

export const INITIAL_BOOKINGS: BookingRecord[] = [
  {
    id: "seed-bk-101",
    code: "AER-101",
    unitId: "hilltop-ridge-villa",
    unitName: "Hilltop Ridge Pool Villa",
    guestName: "Raka Mahendra",
    guestPhone: "081238901122",
    checkIn: "2026-12-24",
    checkOut: "2026-12-27",
    nights: 3,
    guests: 4,
    totalDirect: 12600000,
    totalSavings: 2700000,
    notes: "Mohon siapkan antar-jemput bandara pukul 13:00 WITA.",
    status: "confirmed",
    createdAt: "2026-12-19T09:15:00.000Z",
  },
  {
    id: "seed-bk-102",
    code: "AER-102",
    unitId: "overwater-pavilion",
    unitName: "Over-Water Glass Pavilion",
    guestName: "Nadia Putri",
    guestPhone: "081907654321",
    checkIn: "2026-12-28",
    checkOut: "2026-12-30",
    nights: 2,
    guests: 2,
    totalDirect: 7700000,
    totalSavings: 1500000,
    notes: "Request floating breakfast untuk hari kedua.",
    status: "pending",
    createdAt: "2026-12-20T04:40:00.000Z",
  },
];

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function buildHotelWhatsAppUrl(
  message: string,
  whatsappNumber: string = HOTEL_VILLA_CONFIG.whatsappNumber
): string {
  const digits = whatsappNumber.replace(/\D/g, "") || HOTEL_VILLA_CONFIG.whatsappNumber;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
