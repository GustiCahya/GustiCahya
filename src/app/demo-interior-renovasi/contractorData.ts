export type ProjectCategory =
  | "semua"
  | "renovasi-rumah"
  | "interior-custom"
  | "komersial-kantor";

export type WorkTypologyId =
  | "renovasi-rumah"
  | "interior-custom"
  | "komersial-kantor";

export type FinishGradeId = "fungsional" | "menengah" | "premium";

export interface SwatchItem {
  name: string;
  hex: string;
  spec: string;
}

export interface ProjectTypology {
  id: string;
  code: string;
  category: WorkTypologyId;
  categoryLabel: string;
  title: string;
  summary: string;
  scopePoints: string[];
  deliverables: string[];
  swatches: SwatchItem[];
  defaultScopes: string[];
}

export interface FinishGrade {
  id: FinishGradeId;
  label: string;
  targetUse: string;
  cabinetrySpec: string;
  wallFloorSpec: string;
  lightingHardware: string;
}

export const STUDIO_CONFIG = {
  brandName: "Karya Ruang Studio",
  brandTagline: "Kontraktor Renovasi, Sipil & Interior Custom",
  demoMarker: "Template Demo Website Kontraktor & Jasa Interior",
  whatsappNumber: "62817777480",
  whatsappDisplay: "0817-777-480",
  workshopPlaceholder:
    "[Contoh Workshop & Kantor: Kawasan Industri / Ruko Niaga Blok C-12, Kota Anda]",
  coveragePlaceholder: "[Contoh Area Survei Gratis: Jabodetabek / Kota Anda]",
  hoursDisplay: "Senin - Sabtu, 08:30 - 17:30 WIB",
} as const;

export const PROJECT_TYPOLOGIES: ProjectTypology[] = [
  {
    id: "case-townhouse",
    code: "TIPOLOGI 01",
    category: "renovasi-rumah",
    categoryLabel: "Renovasi Rumah",
    title: "Renovasi Struktur Ringan & Fasad Hunian",
    summary:
      "Penataan ulang tata ruang lantai dasar agar pencahayaan alami masuk lebih dalam, perbaikan atap bocor, jalur pipa baru, serta pelapisan fasad tahan cuaca.",
    scopePoints: [
      "Bongkar sekat non-struktural & perkuatan balok bukaan lebar",
      "Peremajaan jaringan instalasi air bersih, kotor, dan MCB listrik",
      "Finishing lantai homogen, plafon gypsum water-resistant, dan cat eksterior",
    ],
    deliverables: [
      "Gambar kerja denah bongkar-pasang & titik MEP",
      "RAB per item pekerjaan beserta spesifikasi merek material",
    ],
    swatches: [
      { name: "Travertine Matte", hex: "#E5DFD3", spec: "Granit 60x120" },
      { name: "Terracotta Brick", hex: "#A44A28", spec: "Roster & aksen fasad" },
      { name: "Charcoal Steel", hex: "#262320", spec: "Kusen aluminium" },
    ],
    defaultScopes: ["scope-sipil", "scope-mep", "scope-finishing"],
  },
  {
    id: "case-kitchen-living",
    code: "TIPOLOGI 02",
    category: "interior-custom",
    categoryLabel: "Interior & Furnitur Custom",
    title: "Interior Residence & Kabinet Custom Presisi",
    summary:
      "Produksi kitchen set, wardrobe, dan panel dinding di workshop sendiri sehingga pemasangan di lokasi berlangsung ringkas tanpa debu gergaji berkepanjangan.",
    scopePoints: [
      "Pengukuran laser ruangan sesudah pekerjaan sipil dasar selesai",
      "Rangka multipleks meranti pilihan dengan edging rapi & engsel soft-close",
      "Top table granit/solid surface serta jalur lampu LED kabinet tersembunyi",
    ],
    deliverables: [
      "Visualisasi 3D sudut utama + gambar elevasi detail kabinet",
      "Jadwal produksi workshop dan checklist serah terima unit",
    ],
    swatches: [
      { name: "Warm White Oak", hex: "#C8A67D", spec: "HPL urat kayu" },
      { name: "Off-White Matte", hex: "#F0ECE4", spec: "Duco / HPL solid" },
      { name: "Brushed Bronze", hex: "#8A6238", spec: "Handle & list trim" },
    ],
    defaultScopes: ["scope-furnitur", "scope-desain", "scope-finishing"],
  },
  {
    id: "case-commercial-fitout",
    code: "TIPOLOGI 03",
    category: "komersial-kantor",
    categoryLabel: "Komersial & Kantor",
    title: "Fit-Out Kafe, Ritel & Ruang Kantor",
    summary:
      "Pengerjaan ruang usaha yang mengejar tenggat buka toko tanpa mengorbankan akustik ruangan, beban listrik dapur/server, maupun alur sirkulasi pelanggan.",
    scopePoints: [
      "Partisi kedap suara untuk ruang rapat dan area kasir/bar custom",
      "Penambahan daya listrik, titik stop kontak meja, dan ventilasi exhaust",
      "Material lantai tahan lalu-lintas tinggi serta penandaan area usaha",
    ],
    deliverables: [
      "Jadwal kerja mingguan terikat tenggat pembukaan lokasi",
      "Koordinasi izin fitting-out dengan pengelola gedung atau ruko",
    ],
    swatches: [
      { name: "Exposed Concrete", hex: "#B5AFA6", spec: "Acian poles coating" },
      { name: "Walnut Timber", hex: "#6F4E37", spec: "Kisi-kisi plafon" },
      { name: "Obsidian Iron", hex: "#1B1917", spec: "Rangka meja baja" },
    ],
    defaultScopes: ["scope-mep", "scope-furnitur", "scope-desain"],
  },
];

export const FINISH_GRADES: FinishGrade[] = [
  {
    id: "fungsional",
    label: "Standar Fungsional",
    targetUse: "Cocok untuk perbaikan cepat, rumah sewa, atau kantor rintisan.",
    cabinetrySpec:
      "Multipleks standar finishing HPL solid tahan gores dengan hardware standar teruji.",
    wallFloorSpec:
      "Cat interior standar cuci, keramik/granit ukuran umum, plafon gypsum rangka hollow galvanis.",
    lightingHardware:
      "Pencahayaan downlight LED merata dan stop kontak standar SNI.",
  },
  {
    id: "menengah",
    label: "Menengah Custom",
    targetUse: "Pilihan seimbang untuk hunian pribadi maupun kafe/butik.",
    cabinetrySpec:
      "Multipleks penuh anti-lembap pada area basah, finishing kombinasi HPL tekstur & duco, rel laci slow-motion.",
    wallFloorSpec:
      "Homogeneous tile ukuran besar, aksen panel kisi WPC/kayu olahan, cat tahan noda.",
    lightingHardware:
      "Kombinasi general lighting, warm ambient strip LED tersembunyi, dan aksesoris kelistrikan seri arsitektural.",
  },
  {
    id: "premium",
    label: "Premium & Batu Alam",
    targetUse: "Untuk properti flagship, vila hospitality, atau residensial utama.",
    cabinetrySpec:
      "Veneer kayu asli / PVC board full untuk area dapur basah, top table sintered stone / marmer alam, fitting Eropa.",
    wallFloorSpec:
      "Pelapis dinding batu alam / microcement mulus, kusen aluminium sistem kedap suara & multi-point lock.",
    lightingHardware:
      "Skenario dimming per zona ruang, magnetic track light, serta tata suara atau kontrol terintegrasi.",
  },
];

export const WORK_SCOPES = [
  { id: "scope-sipil", label: "Bongkar & Pekerjaan Sipil / Struktur" },
  { id: "scope-finishing", label: "Lantai, Plafon & Pengecatan" },
  { id: "scope-mep", label: "Listrik, Pipa Air & Titik AC (MEP)" },
  { id: "scope-furnitur", label: "Furnitur Custom & Kitchen Set" },
  { id: "scope-desain", label: "Pembuatan Gambar 3D & Gambar Kerja" },
] as const;

export const EXECUTION_STEPS = [
  {
    num: "01",
    title: "Brief Kebutuhan & Estimasi Awal",
    detail:
      "Klien mengirim lokasi, perkiraan luas m2, dan daftar lingkup kerja lewat halaman ini tanpa harus menjelaskan ulang dari awal di WhatsApp.",
  },
  {
    num: "02",
    title: "Survei Lapangan & Ukur Aktual",
    detail:
      "Tim lapangan mengecek kondisi eksisting, kelembapan dinding, panel listrik, dan akses material sebelum menyusun angka RAB.",
  },
  {
    num: "03",
    title: "Rincian RAB Transparan & Kontrak",
    detail:
      "Penawaran dipecah per item volume (m1/m2/unit) dengan merek material tertulis jelas sebelum pekerjaan dimulai.",
  },
  {
    num: "04",
    title: "Eksekusi Bertahap & Serah Terima",
    detail:
      "Laporan foto progres dikirim berkala sesuai termin kerja hingga pemeriksaan daftar periksa akhir (checklist defect) bersama klien.",
  },
];

export function buildContractorWhatsAppUrl(message: string): string {
  return `https://wa.me/${STUDIO_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
