"""
Sellbird Multi-Niche Database Builder (Data Collection Only)
----------------------------------------------------------
Membangun database outreach terpisah untuk 3 niche:
1. hotel-villa  -> outreach/leads/hotel-villa/
2. law-firm     -> outreach/leads/law-firm/
3. kontraktor   -> outreach/leads/kontraktor/

Urutan prioritas wilayah: 1_lombok -> 2_bali -> 3_indonesia.
Hanya mengumpulkan, memverifikasi domain MX & status website, dan menyimpan
ke CSV + SQLite tanpa mengirim email apa pun.
"""

from __future__ import annotations

import csv
import json
import sqlite3
import subprocess
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
LEADS_ROOT = BASE_DIR / "leads"

CSV_FIELDS = [
    "name",
    "region_tier",
    "city",
    "email",
    "phone",
    "wa_url",
    "website_status",
    "website_url",
    "signal",
    "mx_verified",
]

# Data prospek terkurasi dari sumber publik (urutan: 1_lombok -> 2_bali -> 3_indonesia)
NICHE_PROSPECTS: dict[str, list[dict[str, str]]] = {
    "hotel-villa": [
        # 1_lombok
        {
            "name": "The Lombok Lodge Boutique Hotel",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gondang)",
            "email": "reservation@thelomboklodge.com",
            "phone": "6285100622926",
            "website_url": "https://thelomboklodgevillas.com",
            "signal": "Direct booking WA dapat menambah konversi reservasi tanpa potongan komisi OTA",
        },
        {
            "name": "Rajavilla Lombok Resort",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Senggigi)",
            "email": "reservation@rajavillalombok.com",
            "phone": "623706198999",
            "website_url": "https://rajavillalombok.com",
            "signal": "Alur cek ketersediaan & tarif direct via WA bisa mempermudah tamu langsung",
        },
        {
            "name": "Nour Villas Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Tengah (Areguling)",
            "email": "ptlomboknourvillas@gmail.com",
            "phone": "",
            "website_url": "https://nourvillaslombok.com",
            "signal": "Tampilan direct booking WA dapat membantu konversi tamu villa privat",
        },
        {
            "name": "NAMU Private Villas",
            "region_tier": "1_lombok",
            "city": "Lombok Tengah (Kuta)",
            "email": "namulombok@gmail.com",
            "phone": "6282322040141",
            "website_url": "https://namulombok.com",
            "signal": "Perbandingan tarif direct vs OTA memudahkan tamu memilih pesan langsung via WA",
        },
        {
            "name": "Kuara Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Tengah (Kuta)",
            "email": "info@kuaralombok.com",
            "phone": "",
            "website_url": "https://kuaralombok.com",
            "signal": "Halaman ringkas reservasi langsung mempercepat inquiry tamu ke WhatsApp",
        },
        {
            "name": "Villa Kuta Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Tengah (Kuta)",
            "email": "booking@villa-kuta-lombok.com",
            "phone": "",
            "website_url": "https://villa-kuta-lombok.com",
            "signal": "Integrasi cek tanggal & WhatsApp admin mengurangi ketergantungan ke OTA",
        },
        {
            "name": "Kuno Villas Gili Trawangan",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Trawangan)",
            "email": "kunovillas@gmail.com",
            "phone": "",
            "website_url": "https://kunovillas.com",
            "signal": "Halaman direct booking WA khusus villa Gili meningkatkan margin kamar",
        },
        {
            "name": "Gili Eco Villas",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Trawangan)",
            "email": "reservation@giliecovillas.com",
            "phone": "",
            "website_url": "https://pphotels.com",
            "signal": "Paket direct stay + transfer langsung via WA mempermudah tamu pulau",
        },
        {
            "name": "Hotel Vila Ombak",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Trawangan)",
            "email": "info@vilaombak.com",
            "phone": "",
            "website_url": "https://vilaombak.com",
            "signal": "Landing page promo direct booking melengkapi kanal OTA yang sudah berjalan",
        },
        {
            "name": "Kelapa Villas Gili Trawangan",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Trawangan)",
            "email": "info@kelapavillas.com",
            "phone": "",
            "website_url": "https://kelapavillas.com",
            "signal": "Pemesanan langsung via WhatsApp mempercepat konfirmasi villa privat",
        },
        {
            "name": "The Gili Beach Resort",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Trawangan)",
            "email": "booking@thegilibeachresort.com",
            "phone": "",
            "website_url": "https://thegilibeachresort.com",
            "signal": "Formulir cek ketersediaan terhubung ke WhatsApp reservasi properti",
        },
        {
            "name": "Holiday Resort Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Mangsit)",
            "email": "reservation@holidayresortlombok.com",
            "phone": "",
            "website_url": "https://holidayresortlombok.com",
            "signal": "Penawaran direct rate dengan bonus sarapan menarik tamu untuk pesan langsung",
        },
        {
            "name": "Qunci Villas Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Senggigi)",
            "email": "stay@quncivillas.com",
            "phone": "",
            "website_url": "https://quncivillas.com",
            "signal": "Halaman ringkas penawaran direct stay terhubung langsung ke WhatsApp",
        },
        {
            "name": "Lombok Senggigi Hotel",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Senggigi)",
            "email": "lomboksenggigihotel@gmail.com",
            "phone": "",
            "website_url": "https://senggigilombokhotel.com",
            "signal": "Website mobile-friendly dengan booking WhatsApp memudahkan tamu lokal & turis",
        },
        # 2_bali
        {
            "name": "Nyuh Bali Villas",
            "region_tier": "2_bali",
            "city": "Badung (Seminyak)",
            "email": "reservation@nyuhbalivillas.com",
            "phone": "",
            "website_url": "https://nyuhbalivillas.com",
            "signal": "Alur direct booking WhatsApp menekan biaya komisi platform OTA",
        },
        {
            "name": "Mayaloka Villas Seminyak",
            "region_tier": "2_bali",
            "city": "Badung (Seminyak)",
            "email": "booking@mayalokabali.com",
            "phone": "",
            "website_url": "https://mydirectstay.com",
            "signal": "Simulasi hemat tarif direct vs OTA mendorong tamu reservasi langsung",
        },
        {
            "name": "bvilla Seminyak",
            "region_tier": "2_bali",
            "city": "Badung (Seminyak)",
            "email": "res@bvilla.com",
            "phone": "",
            "website_url": "https://bvilla.com",
            "signal": "Formulir reservasi cepat ke WhatsApp concierge memudahkan tamu grup/keluarga",
        },
        {
            "name": "Villa Seriska Seminyak",
            "region_tier": "2_bali",
            "city": "Badung (Seminyak)",
            "email": "reservations@seriska.com",
            "phone": "",
            "website_url": "https://seriskaseminyak.com",
            "signal": "Pemesanan langsung via WhatsApp memperkuat margin sewa villa harian",
        },
        # 3_indonesia
        {
            "name": "Pavilla Labuan Bajo",
            "region_tier": "3_indonesia",
            "city": "Labuan Bajo",
            "email": "pavillabajo@gmail.com",
            "phone": "",
            "website_url": "https://pavillalabuanbajo.com",
            "signal": "Direct booking WhatsApp membantu paket menginap & wisata Labuan Bajo",
        },
        {
            "name": "Bayview Gardens Hotel & Private Pool Villas",
            "region_tier": "3_indonesia",
            "city": "Labuan Bajo",
            "email": "bayviewgardens@gmail.com",
            "phone": "",
            "website_url": "https://bayview-gardens.com",
            "signal": "Menampilkan keunggulan tarif direct dibanding harga OTA secara jelas",
        },
        {
            "name": "SUWATU Private Villa & Resto",
            "region_tier": "3_indonesia",
            "city": "Yogyakarta (Sleman)",
            "email": "suwatubymilandbay@gmail.com",
            "phone": "",
            "website_url": "https://suwatu.id",
            "signal": "Alur reservasi villa & dining langsung via WhatsApp mempercepat konfirmasi",
        },
        {
            "name": "Villa Amethyst Dago Pakar",
            "region_tier": "3_indonesia",
            "city": "Bandung",
            "email": "andriyantoazzain@gmail.com",
            "phone": "",
            "website_url": "https://sewa-villa.com",
            "signal": "Halaman khusus villa dengan cek tanggal & WA admin mempermudah tamu akhir pekan",
        },
    ],
    "law-firm": [
        # 1_lombok
        {
            "name": "ANF Law Firm",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "syamsuljahidin877@gmail.com",
            "phone": "6281296861426",
            "website_url": "https://anflawfirm.com",
            "signal": "Penjadwalan konsultasi & checklist dokumen awal memfilter pertanyaan berulang",
        },
        {
            "name": "Mukmin & Partners Law Firm",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "mukminbolo@gmail.com",
            "phone": "6282340336296",
            "website_url": "https://mukminpartners.com",
            "signal": "Tampilan profil praktik yang rapi membangun kepercayaan klien sejak kunjungan pertama",
        },
        {
            "name": "Emil Siain, SH & Rekan",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "noersiain@gmail.com",
            "phone": "628123921181",
            "website_url": "https://lawyerlombok.com",
            "signal": "Alur pengajuan jadwal tatap muka / video call terhubung langsung ke WhatsApp",
        },
        {
            "name": "Alhabsyi & Partners Law Firm",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Bajur)",
            "email": "alhabsyipartners@gmail.com",
            "phone": "6287852014844",
            "website_url": "https://alhabsyiandpartners.com",
            "signal": "Daftar bidang hukum & persiapan berkas awal mempercepat telaah perkara",
        },
        {
            "name": "Sambo Law Firm",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "arsambo10@gmail.com",
            "phone": "",
            "website_url": "https://sambolawfirm.com",
            "signal": "Website kredibilitas firma dengan alur konsultasi terjadwal via WhatsApp",
        },
        {
            "name": "Mahayudin & Partners (Lombok Lawyer)",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "mahayudinu@gmail.com",
            "phone": "628175000121",
            "website_url": "https://lomboklawyer.com",
            "signal": "Formulir ringkasan perkara di muka memudahkan tim hukum menyiapkan sesi konsultasi",
        },
        {
            "name": "Top Lawyers Indonesia Mataram",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "toplawyersindonesia@gmail.com",
            "phone": "",
            "website_url": "https://toplawyersindonesia.com",
            "signal": "Tampilan formal & slot konsultasi pasti cocok untuk klien bisnis di Lombok",
        },
        {
            "name": "Kantor Notaris & PPAT Afipuddin, S.H., M.Kn.",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Gerung)",
            "email": "afiptm.officials@gmail.com",
            "phone": "6282234800200",
            "website_url": "",
            "signal": "Belum memiliki website resmi; checklist warkah akta & jadwal WA sangat membantu klien",
        },
        # 2_bali
        {
            "name": "Har Law Firm",
            "region_tier": "2_bali",
            "city": "Badung (Kuta)",
            "email": "harandrekanconsultant@gmail.com",
            "phone": "",
            "website_url": "https://balilegals.id",
            "signal": "Checklist dokumen legalitas usaha & jadwal konsultasi mempercepat onboarding klien",
        },
        {
            "name": "Kolindo Law Firm",
            "region_tier": "2_bali",
            "city": "Denpasar (Sanur)",
            "email": "kolindo.lawfirm@gmail.com",
            "phone": "",
            "website_url": "https://kolindolawfirm.com",
            "signal": "Alur reservasi sesi konsultasi langsung ke WhatsApp sekretariat kantor",
        },
        {
            "name": "MY Legal Partnership",
            "region_tier": "2_bali",
            "city": "Gianyar / Denpasar",
            "email": "mylegalpartnership@gmail.com",
            "phone": "",
            "website_url": "https://mylegalpartnership.co.id",
            "signal": "Struktur verifikasi & layanan perizinan bisnis rapi dalam satu halaman",
        },
        {
            "name": "Kantor Notaris & PPAT Evi Susanti Panjaitan, SH",
            "region_tier": "2_bali",
            "city": "Badung (Kuta)",
            "email": "evispanjaitan@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Belum memakai website resmi mandiri untuk cek kelengkapan warkah PPAT",
        },
        # 3_indonesia
        {
            "name": "Misael Law and Partners",
            "region_tier": "3_indonesia",
            "city": "Jakarta Pusat",
            "email": "misaelandpartners@gmail.com",
            "phone": "",
            "website_url": "https://misaelandpartners.com",
            "signal": "Penjadwalan konsultasi hukum korporasi & pemeriksaan berkas terstruktur",
        },
        {
            "name": "Golant Law Firm",
            "region_tier": "3_indonesia",
            "city": "Jakarta Barat",
            "email": "golantlawfirm@gmail.com",
            "phone": "",
            "website_url": "https://golantlawfirm.com",
            "signal": "Tampilan profesional memperkuat konversi klien korporat ke jadwal konsultasi",
        },
        {
            "name": "Sri Rahayu & Partners Law Firm",
            "region_tier": "3_indonesia",
            "city": "Surabaya",
            "email": "ayurerahayu@gmail.com",
            "phone": "",
            "website_url": "https://srirahayulawfirm.com",
            "signal": "Checklist dokumen & slot konsultasi WA membantu penyaringan perkara awal",
        },
        {
            "name": "Kantor Notaris & PPAT Afifah Audah, S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Surabaya",
            "email": "afifa.audah@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Website khusus notaris & PPAT memudahkan klien cek syarat akta sebelum datang",
        },
        {
            "name": "Benny Wullur & Associates",
            "region_tier": "3_indonesia",
            "city": "Bandung",
            "email": "bennywullurlawfirm@gmail.com",
            "phone": "",
            "website_url": "https://bw-lawfirm.com",
            "signal": "Alur pra-konsultasi hukum terstruktur menghemat waktu sekretariat",
        },
        {
            "name": "LHS & Partners Law Firm",
            "region_tier": "3_indonesia",
            "city": "Yogyakarta",
            "email": "lhs.lawfirm2@gmail.com",
            "phone": "",
            "website_url": "https://lhs-lawfirm.com",
            "signal": "Formulir jadwal tatap muka & video call langsung terhubung ke WhatsApp",
        },
    ],
    "kontraktor": [
        # 1_lombok
        {
            "name": "Lika Pratama Interior",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "likapratamainterior@gmail.com",
            "phone": "6287860595134",
            "website_url": "",
            "signal": "Belum memiliki website portofolio resmi; form brief m2 & RAB WA sangat relevan",
        },
        {
            "name": "Skye Architect & Interior",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "",
            "phone": "",
            "website_url": "https://skye-architect.com",
            "signal": "Portofolio tipologi villa & form permintaan survei lokasi via WhatsApp (perlu enrich email)",
        },
        {
            "name": "PT Aulia Nusantara Sejahtera",
            "region_tier": "1_lombok",
            "city": "Lombok / Mataram",
            "email": "",
            "phone": "",
            "website_url": "https://ptaulianusantarasejahtera.com",
            "signal": "Kontraktor umum & renovasi dengan kebutuhan tampilan RAB & katalog proyek (perlu enrich email)",
        },
        {
            "name": "Ausindo Nusa Konstruksi",
            "region_tier": "1_lombok",
            "city": "Lombok",
            "email": "",
            "phone": "",
            "website_url": "https://ausindonusakonstruksi.com",
            "signal": "Layanan design & build bangunan baru/interior di Lombok (perlu enrich email)",
        },
        {
            "name": "Papan Construction & Architect",
            "region_tier": "1_lombok",
            "city": "Lombok",
            "email": "",
            "phone": "",
            "website_url": "https://papanconstruction.com",
            "signal": "Kontraktor rumah & villa di Lombok (perlu enrich email)",
        },
        # 2_bali
        {
            "name": "Jade Interior Design",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "interiorjade@gmail.com",
            "phone": "6282244149009",
            "website_url": "",
            "signal": "Mengandalkan direktori Arsitag; website portofolio + brief RAB WA meningkatkan kepercayaan klien villa",
        },
        {
            "name": "JDI.ID / Jasa Desain Interior",
            "region_tier": "2_bali",
            "city": "Bali & Jakarta",
            "email": "JasaDesainInterior.id@gmail.com",
            "phone": "6281388888097",
            "website_url": "https://jasadesaininterior.id",
            "signal": "Halaman pembanding spesifikasi finishing & brief ukuran m2 ke WhatsApp",
        },
        # 3_indonesia
        {
            "name": "Sun Karya Indonesia",
            "region_tier": "3_indonesia",
            "city": "Jakarta",
            "email": "sunkaryaindonesia@gmail.com",
            "phone": "",
            "website_url": "https://sunkaryaindonesia.com",
            "signal": "Katalog proyek kantor/komersial dengan form permintaan survei & RAB via WA",
        },
        {
            "name": "Bintoro Interior",
            "region_tier": "3_indonesia",
            "city": "Jakarta",
            "email": "marketing@bintorointerior.co.id",
            "phone": "6282120203040",
            "website_url": "https://bintorointerior.co.id",
            "signal": "Alur pra-RAB membantu tim estimator menyaring brief proyek yang sudah jelas",
        },
        {
            "name": "THN Interior",
            "region_tier": "3_indonesia",
            "city": "Jakarta",
            "email": "info@thninterior.com",
            "phone": "6283806038268",
            "website_url": "https://thninterior.com",
            "signal": "Portofolio interior & arsitektur terhubung langsung ke form survei WhatsApp",
        },
        {
            "name": "LiteHouse Interior",
            "region_tier": "3_indonesia",
            "city": "Surabaya",
            "email": "litehouseinterior@gmail.com",
            "phone": "",
            "website_url": "https://litehouseid.com",
            "signal": "Transparansi kelas material & portofolio proyek memperkuat konversi klien",
        },
        {
            "name": "PT Asmuin Jaya Interior",
            "region_tier": "3_indonesia",
            "city": "Surabaya",
            "email": "asmuinjayagroup@gmail.com",
            "phone": "",
            "website_url": "https://kontraktorinteriorsurabaya.com",
            "signal": "Formulir permintaan survei ukur & estimasi RAB langsung masuk ke WhatsApp",
        },
        {
            "name": "Intora Interior Works",
            "region_tier": "3_indonesia",
            "city": "Surabaya",
            "email": "intora.interiorworks@gmail.com",
            "phone": "",
            "website_url": "https://intorainterior.com",
            "signal": "Menampilkan katalog pekerjaan renovasi & interior custom yang terstruktur",
        },
        {
            "name": "Griya Karya Solusi",
            "region_tier": "3_indonesia",
            "city": "Sidoarjo / Surabaya",
            "email": "grahakaryasolusi448@gmail.com",
            "phone": "",
            "website_url": "https://kontraktorsurabaya.id",
            "signal": "Alur brief m2 & lingkup pekerjaan mempermudah tim estimator menyiapkan penawaran",
        },
        {
            "name": "Inova Interior",
            "region_tier": "3_indonesia",
            "city": "Bandung",
            "email": "inovainteriorsales@gmail.com",
            "phone": "",
            "website_url": "https://kontraktorinteriorbandung.com",
            "signal": "Katalog proyek & form konsultasi WhatsApp mempercepat prospek masuk",
        },
        {
            "name": "Houselook Indonesia",
            "region_tier": "3_indonesia",
            "city": "Bandung",
            "email": "houselookindonesia@gmail.com",
            "phone": "",
            "website_url": "https://houselook.co.id",
            "signal": "Halaman spesifikasi finishing membantu calon klien memahami kisaran pekerjaan",
        },
    ],
}


def check_website_status(url: str) -> str:
    if not url:
        return "none"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; SellbirdAudit/1.0)"},
        method="HEAD",
    )
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            return "ok" if resp.status < 400 else "broken"
    except urllib.error.HTTPError as err:
        return "ok" if err.code in (403, 405) else "broken"
    except Exception:
        return "broken"


def check_mx_record(email_addr: str, cache: dict[str, int]) -> int:
    if not email_addr or "@" not in email_addr:
        return 0
    domain = email_addr.split("@", 1)[1].strip().lower()
    if domain in cache:
        return cache[domain]
    try:
        out = subprocess.check_output(
            ["nslookup", "-type=mx", domain],
            stderr=subprocess.STDOUT,
            text=True,
            timeout=5,
        )
        ok = 1 if ("mail exchanger" in out.lower() or "mx preference" in out.lower()) else 0
    except Exception:
        ok = 0
    cache[domain] = ok
    return ok


def init_niche_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS prospects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            region_tier TEXT NOT NULL,
            city TEXT,
            email TEXT,
            phone TEXT,
            wa_url TEXT,
            website_status TEXT,
            website_url TEXT,
            signal TEXT,
            mx_verified INTEGER DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'pending',
            sent_at TEXT,
            replied_at TEXT,
            last_error TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS send_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prospect_email TEXT NOT NULL,
            sent_date TEXT NOT NULL,
            subject TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def main() -> None:
    mx_cache: dict[str, int] = {}
    now_iso = datetime.now(timezone.utc).isoformat()

    for niche, items in NICHE_PROSPECTS.items():
        niche_dir = LEADS_ROOT / niche
        niche_dir.mkdir(parents=True, exist_ok=True)
        csv_path = niche_dir / f"{niche}-prospects.csv"
        db_path = niche_dir / f"{niche}.db"
        audit_path = niche_dir / f"{niche}-audit.jsonl"

        rows: list[dict[str, str | int]] = []
        for item in items:
            phone = item.get("phone", "").strip()
            wa_url = f"https://wa.me/{phone}" if phone else ""
            website_url = item.get("website_url", "").strip()
            website_status = check_website_status(website_url)
            email_addr = item.get("email", "").strip()
            mx_ok = check_mx_record(email_addr, mx_cache)

            row: dict[str, str | int] = {
                "name": item["name"].strip(),
                "region_tier": item["region_tier"],
                "city": item["city"].strip(),
                "email": email_addr,
                "phone": phone,
                "wa_url": wa_url,
                "website_status": website_status,
                "website_url": website_url,
                "signal": item["signal"].strip(),
                "mx_verified": mx_ok,
            }
            rows.append(row)

        with open(csv_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
            writer.writeheader()
            writer.writerows(rows)

        with open(audit_path, "w", encoding="utf-8") as f:
            for row in rows:
                f.write(
                    json.dumps(
                        {"niche": niche, "checked_at": now_iso, **row},
                        ensure_ascii=False,
                    )
                    + "\n"
                )

        if db_path.exists():
            db_path.unlink()
        conn = init_niche_db(db_path)
        for row in rows:
            conn.execute(
                """
                INSERT INTO prospects
                (name, region_tier, city, email, phone, wa_url, website_status, website_url, signal, mx_verified, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
                """,
                (
                    row["name"],
                    row["region_tier"],
                    row["city"],
                    row["email"],
                    row["phone"],
                    row["wa_url"],
                    row["website_status"],
                    row["website_url"],
                    row["signal"],
                    row["mx_verified"],
                    now_iso,
                ),
            )
        conn.commit()

        by_tier: dict[str, int] = {}
        with_email = 0
        for row in rows:
            tier = str(row["region_tier"])
            by_tier[tier] = by_tier.get(tier, 0) + 1
            if row["email"]:
                with_email += 1
        conn.close()
        print(
            f"[{niche}] total={len(rows)} | email={with_email} | tiers={by_tier} -> {csv_path.name} & {db_path.name}"
        )


if __name__ == "__main__":
    main()
