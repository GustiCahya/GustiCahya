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
        {
            "name": "Gili Air Villas",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Air)",
            "email": "hello@giliairvillas.com",
            "phone": "",
            "website_url": "https://giliairvillas.com",
            "signal": "Halaman direct booking villa Gili Air membantu mengurangi potongan komisi OTA",
        },
        {
            "name": "Meno House Gili Meno",
            "region_tier": "1_lombok",
            "city": "Lombok Utara (Gili Meno)",
            "email": "info@menohousegili.com",
            "phone": "628113977890",
            "website_url": "https://menohousegili.com",
            "signal": "Alur reservasi suite tepi pantai langsung ke WhatsApp admin mempercepat konfirmasi",
        },
        {
            "name": "Cocotinos Sekotong Lombok",
            "region_tier": "1_lombok",
            "city": "Lombok Barat (Sekotong)",
            "email": "info.desk@cocotinos-sekotong.com",
            "phone": "6281907972401",
            "website_url": "https://cocotinos-sekotong.com",
            "signal": "Paket menginap & diving direct via WA mendorong tamu pesan tanpa OTA",
        },
        {
            "name": "Maza Mandalika",
            "region_tier": "1_lombok",
            "city": "Lombok Tengah (Mandalika)",
            "email": "stay@mazamandalika.com",
            "phone": "628136600034",
            "website_url": "https://mazamandalika.com",
            "signal": "Tampilan direct booking WA cocok untuk tamu sirkuit & liburan Kuta Mandalika",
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
        {
            "name": "The Ubud Village Resort and Spa",
            "region_tier": "2_bali",
            "city": "Gianyar (Ubud)",
            "email": "reservation@theubudvillage.com",
            "phone": "",
            "website_url": "https://theubudvillage.com",
            "signal": "Penawaran direct rate dengan benefit tambahan menarik tamu memesan via WA",
        },
        {
            "name": "Avalon Ubud Villas Resort and Spa",
            "region_tier": "2_bali",
            "city": "Gianyar (Ubud)",
            "email": "reservations@avalon.villas",
            "phone": "",
            "website_url": "https://avalon.villas",
            "signal": "Halaman ringkas reservasi direct WA melengkapi kanal OTA",
        },
        {
            "name": "Ubud Villas Bali",
            "region_tier": "2_bali",
            "city": "Gianyar (Ubud)",
            "email": "info@ubud-villas.com",
            "phone": "",
            "website_url": "https://ubud-villas.com",
            "signal": "Cek ketersediaan cepat ke WhatsApp membantu konversi tamu villa Ubud",
        },
        {
            "name": "Canggu Reserve Villa",
            "region_tier": "2_bali",
            "city": "Badung (Canggu)",
            "email": "canggureserve@inivie.com",
            "phone": "",
            "website_url": "https://inivie.com",
            "signal": "Direct booking WA memudahkan tamu jangka menengah di Canggu",
        },
        {
            "name": "Turtle Villas Canggu",
            "region_tier": "2_bali",
            "city": "Badung (Canggu)",
            "email": "reservation@manaramanagement.com",
            "phone": "",
            "website_url": "https://turtlevillasbali.com",
            "signal": "Tampilan direct booking WA menekan komisi OTA per reservasi",
        },
        {
            "name": "Uluwatu Surf Villas",
            "region_tier": "2_bali",
            "city": "Badung (Uluwatu)",
            "email": "reservations@uluwatusurfvillas.com",
            "phone": "",
            "website_url": "https://uluwatusurfvillas.com",
            "signal": "Alur reservasi privat ke WhatsApp cocok untuk tamu grup & retreat Uluwatu",
        },
        {
            "name": "Puri Uluwatu Villas",
            "region_tier": "2_bali",
            "city": "Badung (Uluwatu)",
            "email": "booking@puriuluwatu.com",
            "phone": "",
            "website_url": "https://puriuluwatu.com",
            "signal": "Halaman direct rate WhatsApp mempermudah konfirmasi tanggal menginap",
        },
        {
            "name": "Villa Akashia Uluwatu",
            "region_tier": "2_bali",
            "city": "Badung (Uluwatu)",
            "email": "reservations@villaakashiauluwatu.com",
            "phone": "",
            "website_url": "https://villaakashiauluwatu.com",
            "signal": "Formulir cek ketersediaan langsung ke WhatsApp tim reservasi",
        },
        {
            "name": "Sagara Villas and Suites Sanur",
            "region_tier": "2_bali",
            "city": "Denpasar (Sanur)",
            "email": "reservation@sagaravillassanur.com",
            "phone": "",
            "website_url": "https://sagaravillassanur.com",
            "signal": "Direct booking WA membantu konversi tamu keluarga di Sanur",
        },
        {
            "name": "Sanora Villa Sanur",
            "region_tier": "2_bali",
            "city": "Denpasar (Sanur)",
            "email": "info@sanorasanur.com",
            "phone": "",
            "website_url": "https://inivie.com",
            "signal": "Perbandingan harga direct vs OTA mendorong tamu booking langsung via WA",
        },
        {
            "name": "Apel Villa Sanur",
            "region_tier": "2_bali",
            "city": "Denpasar (Sanur)",
            "email": "info@apelvillasanur.com",
            "phone": "",
            "website_url": "https://apelvillasanur.com",
            "signal": "Website ringkas dengan booking WhatsApp mengurangi komisi pihak ketiga",
        },
        {
            "name": "Villas Roc-Azur Nusa Penida",
            "region_tier": "2_bali",
            "city": "Klungkung (Nusa Penida)",
            "email": "villasrocazur@gmail.com",
            "phone": "",
            "website_url": "https://villasrocazurnusapenida.com",
            "signal": "Halaman direct booking WA memudahkan tamu pulau tanpa perantara OTA",
        },
        {
            "name": "Shambala Villas Nusa Lembongan",
            "region_tier": "2_bali",
            "city": "Klungkung (Nusa Lembongan)",
            "email": "shambalavillabali@gmail.com",
            "phone": "",
            "website_url": "https://theshambalavillas.com",
            "signal": "Penawaran tarif direct + paket penyeberangan langsung ke WhatsApp",
        },
        {
            "name": "Villa Bagus Lembongan",
            "region_tier": "2_bali",
            "city": "Klungkung (Nusa Lembongan)",
            "email": "villabaguslembongan@gmail.com",
            "phone": "",
            "website_url": "https://villabaguslembongan.com",
            "signal": "Direct booking WA membantu mengurangi potongan komisi OTA per malam",
        },
        {
            "name": "The Nicho's Bungalows & Villas",
            "region_tier": "2_bali",
            "city": "Klungkung (Nusa Lembongan)",
            "email": "thenichosbv@gmail.com",
            "phone": "",
            "website_url": "https://thenichosbv.biz.id",
            "signal": "Cek ketersediaan langsung ke WhatsApp mempercepat konfirmasi tamu",
        },
        {
            "name": "Villa Jepun Lovina",
            "region_tier": "2_bali",
            "city": "Buleleng (Lovina)",
            "email": "gemapropertymanagment@gmail.com",
            "phone": "",
            "website_url": "https://villajepunlovina.com",
            "signal": "Formulir direct stay via WA cocok untuk tamu menginap keluarga di Bali Utara",
        },
        {
            "name": "Dream Catcher Villas Lovina",
            "region_tier": "2_bali",
            "city": "Buleleng (Lovina)",
            "email": "dreamcatcherlovina@gmail.com",
            "phone": "",
            "website_url": "https://dreamcatchervillas.com",
            "signal": "Perbandingan harga direct vs OTA mendorong tamu pesan langsung via WA",
        },
        {
            "name": "Dolphin Villa Lovina",
            "region_tier": "2_bali",
            "city": "Buleleng (Lovina)",
            "email": "dolphinvillalovina@gmail.com",
            "phone": "",
            "website_url": "https://villadolphinlovina.com",
            "signal": "Alur reservasi cepat ke WhatsApp mempermudah paket menginap & wisata laut",
        },
        {
            "name": "Villa Adi Amed",
            "region_tier": "2_bali",
            "city": "Karangasem (Amed)",
            "email": "villaadiamed@gmail.com",
            "phone": "",
            "website_url": "https://villaadiamed.com",
            "signal": "Direct booking WhatsApp menjaga margin sewa villa di kawasan Amed",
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
        {
            "name": "The Spa Villa Bintan",
            "region_tier": "3_indonesia",
            "city": "Bintan",
            "email": "reservation@bintanspavilla.com",
            "phone": "",
            "website_url": "https://bintanspavilla.com",
            "signal": "Direct booking WA membantu paket menginap & spa tanpa potongan komisi OTA",
        },
        {
            "name": "Pantai Indah Lagoi Bintan",
            "region_tier": "3_indonesia",
            "city": "Bintan",
            "email": "reservation@pantaiindahlagoibintan.com",
            "phone": "",
            "website_url": "https://pantaiindahlagoibintan.com",
            "signal": "Formulir cek tanggal langsung ke WhatsApp tim reservasi",
        },
        {
            "name": "deBintan Villa",
            "region_tier": "3_indonesia",
            "city": "Bintan",
            "email": "Reservation@debintan.com",
            "phone": "",
            "website_url": "https://debintan.com",
            "signal": "Penawaran direct stay via WA menekan ketergantungan pada OTA",
        },
        {
            "name": "The Batu Hotel & Villas",
            "region_tier": "3_indonesia",
            "city": "Batu (Malang)",
            "email": "rsv@thebatuvillas.com",
            "phone": "",
            "website_url": "https://thebatuvillas.com",
            "signal": "Direct booking WhatsApp memudahkan reservasi keluarga & rombongan di Batu",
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
        {
            "name": "Kantor Advokat RAM Mataram",
            "region_tier": "1_lombok",
            "city": "Mataram",
            "email": "kantoradvokat.ram@gmail.com",
            "phone": "",
            "website_url": "https://kantorpengacara-ram.com",
            "signal": "Alur pra-konsultasi perkara & jadwal WhatsApp membantu penyaringan klien awal",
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
        {
            "name": "Kantor Notaris & PPAT A. A. Pratistana Ayusta Indra",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "ayustaindra20@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Checklist dokumen akta & jadwal konsultasi terstruktur mempermudah klien",
        },
        {
            "name": "Kantor Notaris & PPAT Agus Deddy Suprapta",
            "region_tier": "2_bali",
            "city": "Badung",
            "email": "deddynoppat27@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Belum memiliki website resmi; halaman profil notaris + jadwal WA sangat relevan",
        },
        {
            "name": "Gede Adi & Partners",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "advocate.gede.adi@gmail.com",
            "phone": "",
            "website_url": "https://palingbali.com",
            "signal": "Tampilan firma hukum dengan slot jadwal konsultasi langsung ke WhatsApp",
        },
        {
            "name": "KARABI Law Firm",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "karabilawfirm@gmail.com",
            "phone": "",
            "website_url": "https://karabilawfirm.com",
            "signal": "Struktur layanan & verifikasi legalitas meningkatkan kepercayaan klien bisnis",
        },
        {
            "name": "I Putu Agus Putra Sumardana & Partners",
            "region_tier": "2_bali",
            "city": "Denpasar Barat",
            "email": "agusputra.lawyer@gmail.com",
            "phone": "",
            "website_url": "https://pengacaradibali.id",
            "signal": "Formulir ringkasan perkara di muka mempercepat jadwal pertemuan klien",
        },
        {
            "name": "Kantor Hukum Ida Bagus Adi Mahardika & Rekan",
            "region_tier": "2_bali",
            "city": "Denpasar Timur",
            "email": "idabagusadi68@gmail.com",
            "phone": "",
            "website_url": "https://pengacaradvokatbali.com",
            "signal": "Alur pengajuan jadwal konsultasi tatap muka/video call terhubung ke WhatsApp",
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
        {
            "name": "Aulia Firdaus Law Firm",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "auliafirdauslawfirm88@gmail.com",
            "phone": "",
            "website_url": "https://auliafirdauslawfirm.com",
            "signal": "Alur jadwal konsultasi & ringkasan perkara via WA mempercepat layanan klien",
        },
        {
            "name": "Law Firm Teguh Syuhada Lubis (TSL)",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "lawfirmteguhsyuhadalubis@gmail.com",
            "phone": "",
            "website_url": "https://lawfirmtsl.com",
            "signal": "Tampilan profil hukum formal membantu membangun kepercayaan klien bisnis",
        },
        {
            "name": "Kantor Hukum Ganda Putra Marbun & Rekan",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "gandaputramarbun@gmail.com",
            "phone": "",
            "website_url": "https://kantorhukum-gandaputramarbun.com",
            "signal": "Checklist kelengkapan dokumen mempermudah persiapan pertemuan awal",
        },
        {
            "name": "Tommy Sinulingga Law Firm",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "tommysinulinggalawfirm@gmail.com",
            "phone": "",
            "website_url": "https://tommysinulingga.com",
            "signal": "Jadwal konsultasi terstruktur mengurangi tanya jawab awal yang berulang",
        },
        {
            "name": "Kantor Hukum MAHESA Semarang",
            "region_tier": "3_indonesia",
            "city": "Semarang",
            "email": "lawfirmmahesa@gmail.com",
            "phone": "",
            "website_url": "https://mahesalawfirm.com",
            "signal": "Website profesional & penjadwalan WA membantu konversi klien baru",
        },
        {
            "name": "Putut Harioga & Partners",
            "region_tier": "3_indonesia",
            "city": "Semarang",
            "email": "putut.harioga@gmail.com",
            "phone": "",
            "website_url": "https://phnpartners.com",
            "signal": "Penjadwalan konsultasi hukum & verifikasi perkara terstruktur",
        },
        {
            "name": "Kantor Notaris & PPAT Fatmawaty Noor, S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Makassar",
            "email": "fatmanoor91976@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Belum memiliki website mandiri; checklist berkas & jadwal WA relevan untuk klien",
        },
        {
            "name": "Kantor Notaris Andi Asrul Sukma, S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Makassar",
            "email": "notaris.andiasrulsukma@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Website notaris dengan daftar warkah & penjadwalan tatap muka via WA",
        },
        {
            "name": "Legal Panrita Indonesia",
            "region_tier": "3_indonesia",
            "city": "Makassar",
            "email": "legalpanrita@gmail.com",
            "phone": "",
            "website_url": "https://legalpanrita.com",
            "signal": "Alur pra-konsultasi hukum bisnis terhubung langsung ke WhatsApp sekretariat",
        },
        {
            "name": "ASDM Associates Balikpapan",
            "region_tier": "3_indonesia",
            "city": "Balikpapan",
            "email": "saridamayantilawoffice@gmail.com",
            "phone": "",
            "website_url": "https://saridamayantiassociates.com",
            "signal": "Slot jadwal konsultasi & verifikasi dokumen cocok untuk klien korporasi Kaltim",
        },
        {
            "name": "Kantor Notaris Indah Retno Widayati, S.H.",
            "region_tier": "3_indonesia",
            "city": "Pekanbaru",
            "email": "indahretnopku.notaris@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Website resmi notaris dengan checklist warkah & jadwal konsultasi WA",
        },
        {
            "name": "Kantor Notaris M. Fiqri Purnama, S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Pekanbaru",
            "email": "notaris.fiqri@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Belum memiliki website mandiri; alur cek syarat akta & booking WA relevan",
        },
        {
            "name": "Kantor Notaris Sabar Jujur Kade P. Lubis, S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Pekanbaru",
            "email": "notarislubis@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Halaman profil notaris & jadwal konsultasi terjadwal ke WhatsApp",
        },
        {
            "name": "Kantor Notaris Juli Cristie, S.H., S.E., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Batam",
            "email": "julicristietobing@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Website notaris & PPAT memudahkan klien bisnis Batam menyiapkan dokumen awal",
        },
        {
            "name": "Kantor Notaris Hendy Bkry Agustino, S.E., S.H., M.Kn.",
            "region_tier": "3_indonesia",
            "city": "Batam",
            "email": "notarishendybkry@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Checklist dokumen akta & penjadwalan tatap muka via WhatsApp",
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
            "city": "Lombok Barat (Labuapi)",
            "email": "ausindo.nusakonstruksi@gmail.com",
            "phone": "628128882130",
            "website_url": "https://ausindonusakonstruksi.com",
            "signal": "Layanan design & build bangunan baru/interior dengan brief RAB ke WhatsApp",
        },
        {
            "name": "Papan Construction & Architect",
            "region_tier": "1_lombok",
            "city": "Lombok Barat",
            "email": "contact@papanconstruction.com",
            "phone": "6287855585500",
            "website_url": "https://papanconstruction.com",
            "signal": "Kontraktor rumah & villa di Lombok dengan kebutuhan portofolio & brief RAB WA",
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
        {
            "name": "PT Bali Jaya Contractors",
            "region_tier": "2_bali",
            "city": "Gianyar",
            "email": "balijayacontractors@gmail.com",
            "phone": "",
            "website_url": "https://balijayacontractors.com",
            "signal": "Portofolio bangun villa & form brief RAB via WA membantu proyek di Bali",
        },
        {
            "name": "Dewata Bina Cipta",
            "region_tier": "2_bali",
            "city": "Bali",
            "email": "dbcproject27@gmail.com",
            "phone": "",
            "website_url": "https://dewatabinacipta.com",
            "signal": "Katalog pekerjaan sipil & interior terhubung ke form survei WhatsApp",
        },
        {
            "name": "PT Mega Mesari Group",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "megamesarigroup@gmail.com",
            "phone": "",
            "website_url": "https://megamesarigroup.com",
            "signal": "Transparansi spesifikasi material mempercepat konversi klien renovasi",
        },
        {
            "name": "Bali Satya Constructions",
            "region_tier": "2_bali",
            "city": "Badung (Jimbaran)",
            "email": "balisatyaconstructions@gmail.com",
            "phone": "",
            "website_url": "https://balisatyaconstructions.com",
            "signal": "Formulir permintaan survei ukur & estimasi RAB langsung ke WhatsApp",
        },
        {
            "name": "Pratama Build & Construction",
            "region_tier": "2_bali",
            "city": "Tabanan",
            "email": "pratamabuildconstructions@gmail.com",
            "phone": "",
            "website_url": "https://pratamabuild.id",
            "signal": "Halaman portofolio villa & hunian dilengkapi brief m2 ke WhatsApp",
        },
        {
            "name": "Swaha General Contractor Bali",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "swahageneralcontractor@gmail.com",
            "phone": "",
            "website_url": "https://swahageneralcontractorbali.com",
            "signal": "Alur brief proyek terstruktur membantu tim estimator sebelum survei lapangan",
        },
        {
            "name": "YCK Bali",
            "region_tier": "2_bali",
            "city": "Denpasar",
            "email": "yckbali@gmail.com",
            "phone": "",
            "website_url": "https://yckbali.com",
            "signal": "Showcase proyek & tombol konsultasi RAB via WhatsApp",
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
        {
            "name": "Endymion Construction",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "endymionconstruction@gmail.com",
            "phone": "",
            "website_url": "https://endymionconstruction.com",
            "signal": "Portofolio interior & konstruksi terhubung ke brief RAB WhatsApp",
        },
        {
            "name": "Diorama Construction",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "dioramaconstruction@gmail.com",
            "phone": "",
            "website_url": "https://dioramaconstruction.co.id",
            "signal": "Katalog pekerjaan & permintaan survei langsung ke WhatsApp admin",
        },
        {
            "name": "Banamitra Kontraktor",
            "region_tier": "3_indonesia",
            "city": "Medan",
            "email": "banamitra.service@gmail.com",
            "phone": "",
            "website_url": "https://banamitra.com",
            "signal": "Alur pra-RAB membantu penyaringan proyek renovasi & interior Medan",
        },
        {
            "name": "Rusifa Design",
            "region_tier": "3_indonesia",
            "city": "Makassar",
            "email": "rusifadesign@gmail.com",
            "phone": "",
            "website_url": "https://rusifa.com",
            "signal": "Portofolio desain interior & arsitektur dengan formulir brief WA",
        },
        {
            "name": "PT Alpha Omega Bersaudara",
            "region_tier": "3_indonesia",
            "city": "Semarang",
            "email": "alphaomegabersaudara@gmail.com",
            "phone": "",
            "website_url": "",
            "signal": "Kontraktor bangunan & gedung; landing page portofolio + brief RAB WA",
        },
        {
            "name": "PT Jogosawa Prima Group",
            "region_tier": "3_indonesia",
            "city": "Semarang",
            "email": "jogosawaprimagroup@gmail.com",
            "phone": "",
            "website_url": "https://jogosawa.co.id",
            "signal": "Katalog tipe pekerjaan rumah & permintaan estimasi RAB via WhatsApp",
        },
        {
            "name": "Bangun Desain 8",
            "region_tier": "3_indonesia",
            "city": "Yogyakarta",
            "email": "bangun.desain8@gmail.com",
            "phone": "",
            "website_url": "https://jasainteriorjogja.com",
            "signal": "Halaman portofolio interior & konstruksi terhubung ke form survei WA",
        },
        {
            "name": "Dealin Interior",
            "region_tier": "3_indonesia",
            "city": "Yogyakarta",
            "email": "dealininterior@gmail.com",
            "phone": "",
            "website_url": "https://interiorjogja.com",
            "signal": "Perbandingan spesifikasi material & brief ukuran m2 ke WhatsApp",
        },
        {
            "name": "Metom Design",
            "region_tier": "3_indonesia",
            "city": "Malang",
            "email": "metomdesign@gmail.com",
            "phone": "",
            "website_url": "https://metom.id",
            "signal": "Portofolio interior & form permintaan estimasi RAB via WhatsApp",
        },
        {
            "name": "Dewape Design & Build",
            "region_tier": "3_indonesia",
            "city": "Malang",
            "email": "dewapedesign@gmail.com",
            "phone": "",
            "website_url": "https://dewape.co",
            "signal": "Alur pra-RAB & pilihan kelas finishing mempercepat konsultasi klien",
        },
        {
            "name": "Gamma Interior Malang",
            "region_tier": "3_indonesia",
            "city": "Malang",
            "email": "gammainterior.cv@gmail.com",
            "phone": "",
            "website_url": "https://gammainterior.co.id",
            "signal": "Katalog dekorasi & formulir survei ukur langsung ke WhatsApp",
        },
        {
            "name": "PT Gada Mas Selaras",
            "region_tier": "3_indonesia",
            "city": "Tangerang",
            "email": "gadamasselaras@gmail.com",
            "phone": "",
            "website_url": "https://gadamasselaras.co.id",
            "signal": "Portofolio kontraktor sipil & interior terhubung ke form brief RAB WA",
        },
        {
            "name": "Micasa Living",
            "region_tier": "3_indonesia",
            "city": "Tangerang Selatan",
            "email": "micasaliving.official@gmail.com",
            "phone": "",
            "website_url": "https://micasaliving-interior.com",
            "signal": "Showcase proyek & simulasi kebutuhan ruang langsung masuk ke WhatsApp",
        },
        {
            "name": "Kyler Interior",
            "region_tier": "3_indonesia",
            "city": "Tangerang",
            "email": "kylerinterior@gmail.com",
            "phone": "",
            "website_url": "https://kylerinterior.com",
            "signal": "Halaman spesifikasi material & form survei lokasi via WhatsApp",
        },
        {
            "name": "Rekaruang Interior",
            "region_tier": "3_indonesia",
            "city": "Tangerang",
            "email": "cs.rekaruang@gmail.com",
            "phone": "",
            "website_url": "https://rekaruang.id",
            "signal": "Alur brief m2 & ruang kerja mempermudah tim estimator menyiapkan RAB",
        },
        {
            "name": "Tukangkayu.com",
            "region_tier": "3_indonesia",
            "city": "Tangerang Selatan",
            "email": "tukangkayucom@gmail.com",
            "phone": "",
            "website_url": "https://tukangkayu.com",
            "signal": "Katalog custom furniture & permintaan survei langsung ke WhatsApp",
        },
        {
            "name": "Wong Construction",
            "region_tier": "3_indonesia",
            "city": "Tangerang",
            "email": "wongconstructionid@gmail.com",
            "phone": "",
            "website_url": "https://wong-construction.id",
            "signal": "Portofolio bangun baru & renovasi dilengkapi form brief RAB WA",
        },
        {
            "name": "Terradekor (PT Opulent Interior)",
            "region_tier": "3_indonesia",
            "city": "Tangerang",
            "email": "ptopulentinteriors@gmail.com",
            "phone": "",
            "website_url": "https://terradekor.com",
            "signal": "Showcase interior komersial & tombol konsultasi survei via WhatsApp",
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
