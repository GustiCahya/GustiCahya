"""
Klinik Cold Outreach Worker (Sellbird Framework + Humanizer)
------------------------------------------------------------
Berjalan 24/7 di VPS sebagai systemd service:
1. Memuat lead terverifikasi dari klinik-email-prospects.csv ke SQLite.
2. Mengirim email plain-text bertahap (maks MAX_DAILY_SENDS/hari) di jam kerja WIB.
3. Memakai struktur Sellbird (Observation -> Angle -> Frictionless CTA) + demo link.
4. Memantau balasan di inbox IMAP dan mengirim notifikasi ke Telegram admin.
"""

from __future__ import annotations

import argparse
import csv
import email
import html
import imaplib
import logging
import mimetypes
import smtplib
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from email.header import decode_header
from email.message import EmailMessage
from email.utils import formataddr, parseaddr
from pathlib import Path
from urllib.parse import quote_plus

import dns.resolver
import httpx

from config import Config

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("klinik_outreach")

WIB = timezone(timedelta(hours=7))

NICHE_ORDER = ("klinik", "hotel-villa", "kontraktor", "law-firm")

NICHE_PROFILES: dict[str, dict[str, str]] = {
    "klinik": {
        "label": "Klinik",
        "demo_url": "https://gusticahya.com/demo-klinik",
        "subject_tpl": "Contoh website pendaftaran pasien untuk {name}",
        "offer_line": "Saya baru saja menyiapkan contoh website khusus klinik dengan info poli, jadwal praktik dokter, dan form pendaftaran yang langsung terhubung ke WhatsApp admin klinik:",
        "no_web_obs": "belum ada website resmi yang mudah dibuka pasien dari HP.",
        "wa_angle": "Ini contoh tampilan website klinik dengan info poli, jadwal dokter, dan form daftar langsung ke WhatsApp",
    },
    "hotel-villa": {
        "label": "Hotel & Villa",
        "demo_url": "https://gusticahya.com/demo-hotel-villa",
        "subject_tpl": "Contoh website direct booking untuk {name}",
        "offer_line": "Saya baru saja menyiapkan contoh website khusus hotel dan villa dengan galeri kamar, info fasilitas, dan form reservasi langsung ke WhatsApp tanpa potongan komisi OTA:",
        "no_web_obs": "belum ada website resmi yang praktis untuk tamu melihat kamar dan langsung booking.",
        "wa_angle": "Ini contoh tampilan website hotel dan villa dengan galeri kamar dan form reservasi langsung ke WhatsApp",
    },
    "kontraktor": {
        "label": "Kontraktor & Interior",
        "demo_url": "https://gusticahya.com/demo-interior-renovasi",
        "subject_tpl": "Contoh website portofolio proyek untuk {name}",
        "offer_line": "Saya baru saja menyiapkan contoh website khusus kontraktor dan jasa interior dengan galeri portofolio proyek, daftar layanan, dan form konsultasi RAB langsung ke WhatsApp:",
        "no_web_obs": "belum ada website resmi untuk menampilkan portofolio proyek ke calon klien.",
        "wa_angle": "Ini contoh tampilan website kontraktor dan interior dengan portofolio proyek dan form konsultasi langsung ke WhatsApp",
    },
    "law-firm": {
        "label": "Law Firm",
        "demo_url": "https://gusticahya.com/demo-notaris-hukum",
        "subject_tpl": "Contoh website profil firma hukum untuk {name}",
        "offer_line": "Saya baru saja menyiapkan contoh website khusus kantor hukum dan notaris dengan profil praktisi, bidang layanan, dan form jadwal konsultasi langsung ke WhatsApp:",
        "no_web_obs": "belum ada website resmi yang ringkas untuk calon klien mencari layanan hukum dan membuat janji.",
        "wa_angle": "Ini contoh tampilan website kantor hukum dengan profil layanan dan form konsultasi langsung ke WhatsApp",
    },
}


def infer_region_tier(city: str, raw_tier: str = "") -> str:
    tier = raw_tier.strip()
    if tier in ("1_lombok", "2_bali", "3_indonesia"):
        return tier
    c = city.lower()
    if any(k in c for k in ("lombok", "mataram", "senggigi", "mandalika", "kuta lombok")):
        return "1_lombok"
    if any(k in c for k in ("bali", "denpasar", "badung", "gianyar", "ubud", "canggu", "seminyak", "sanur", "jimbaran", "tabanan", "buleleng")):
        return "2_bali"
    return "3_indonesia"


def init_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS prospects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            city TEXT,
            email TEXT UNIQUE NOT NULL,
            phone TEXT,
            wa_url TEXT,
            website_status TEXT,
            website_url TEXT,
            signal TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            sent_at TEXT,
            follow_up_sent_at TEXT,
            replied_at TEXT,
            last_error TEXT
        )
        """
    )
    for col_def in (
        "phone TEXT",
        "wa_url TEXT",
        "niche TEXT NOT NULL DEFAULT 'klinik'",
        "region_tier TEXT NOT NULL DEFAULT '3_indonesia'",
        "mx_verified INTEGER NOT NULL DEFAULT 1",
        "follow_up_sent_at TEXT",
    ):
        try:
            conn.execute(f"ALTER TABLE prospects ADD COLUMN {col_def}")
        except sqlite3.OperationalError:
            pass
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS send_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prospect_email TEXT NOT NULL,
            niche TEXT NOT NULL DEFAULT 'klinik',
            sent_date TEXT NOT NULL,
            subject TEXT NOT NULL,
            is_followup INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """
    )
    for col_def in (
        "niche TEXT NOT NULL DEFAULT 'klinik'",
        "is_followup INTEGER NOT NULL DEFAULT 0",
    ):
        try:
            conn.execute(f"ALTER TABLE send_log ADD COLUMN {col_def}")
        except sqlite3.OperationalError:
            pass
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS reminder_log (
            reminder_key TEXT PRIMARY KEY,
            sent_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def sync_csv_to_db(conn: sqlite3.Connection, csv_path: Path, niche: str = "klinik") -> int:
    if not csv_path.exists():
        logger.warning(f"CSV tidak ditemukan: {csv_path}")
        return 0
    added = 0
    with open(csv_path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            em = (row.get("email") or "").strip().lower()
            if not em or "@" not in em:
                continue
            city = (row.get("city") or "").strip()
            region_tier = infer_region_tier(city, row.get("region_tier") or "")
            raw_mx = str(row.get("mx_verified", "1")).strip().lower()
            mx_verified = 0 if raw_mx in ("0", "false", "no") else 1
            phone = (row.get("phone") or "").strip()
            wa_url = (row.get("wa_url") or "").strip()
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO prospects
                (name, niche, region_tier, city, email, phone, wa_url, website_status, website_url, signal, mx_verified)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    (row.get("name") or "").strip(),
                    niche,
                    region_tier,
                    city,
                    em,
                    phone,
                    wa_url,
                    (row.get("website_status") or "none").strip(),
                    (row.get("website_url") or "").strip(),
                    (row.get("signal") or "").strip(),
                    mx_verified,
                ),
            )
            if cur.rowcount > 0:
                added += 1
            elif phone or wa_url:
                conn.execute(
                    """
                    UPDATE prospects
                    SET phone = COALESCE(NULLIF(phone, ''), ?),
                        wa_url = COALESCE(NULLIF(wa_url, ''), ?)
                    WHERE email = ?
                    """,
                    (phone, wa_url, em),
                )
    conn.commit()
    if added:
        logger.info(f"Sinkronisasi CSV [{niche}]: {added} prospek baru ditambahkan.")
    return added


def sync_all_niches(conn: sqlite3.Connection) -> int:
    total_added = 0
    for niche, csv_path in Config.NICHE_CSVS.items():
        total_added += sync_csv_to_db(conn, csv_path, niche=niche)
    return total_added


def notify_telegram(
    text: str,
    parse_mode: str | None = None,
    reply_markup: dict | None = None,
) -> None:
    if not (Config.TELEGRAM_BOT_TOKEN and Config.TELEGRAM_ADMIN_CHAT_ID):
        return
    try:
        url = f"https://api.telegram.org/bot{Config.TELEGRAM_BOT_TOKEN}/sendMessage"
        payload: dict = {"chat_id": Config.TELEGRAM_ADMIN_CHAT_ID, "text": text}
        if parse_mode:
            payload["parse_mode"] = parse_mode
        if reply_markup:
            payload["reply_markup"] = reply_markup
        httpx.post(url, json=payload, timeout=10)
    except Exception as exc:
        logger.warning(f"Gagal kirim notif Telegram: {exc}")


def check_mx_valid(email_addr: str) -> bool:
    domain = email_addr.split("@", 1)[1].strip()
    try:
        return len(dns.resolver.resolve(domain, "MX")) > 0
    except Exception:
        return False


def is_office_hours_wib(now_wib: datetime | None = None) -> bool:
    now = now_wib or datetime.now(WIB)
    if now.weekday() == 6:  # Minggu libur
        return False
    return 8 <= now.hour < 17


def count_sent_today(conn: sqlite3.Connection) -> int:
    today = datetime.now(WIB).strftime("%Y-%m-%d")
    row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM send_log WHERE sent_date = ?", (today,)
    ).fetchone()
    return int(row["cnt"]) if row else 0


def _get_niche_profile(row: sqlite3.Row | dict) -> dict[str, str]:
    niche = (row["niche"] if "niche" in row.keys() else "klinik") or "klinik"
    return NICHE_PROFILES.get(niche, NICHE_PROFILES["klinik"])


def compose_sellbird_email(prospect: sqlite3.Row) -> tuple[str, str]:
    """
    Menyusun email plain-text mengikuti framework Sellbird + Humanizer:
    - Tanpa em dash, tanpa buzzword AI.
    - Observation (sinyal nyata) -> Angle (demo web sesuai niche) -> Frictionless CTA.
    """
    profile = _get_niche_profile(prospect)
    name = prospect["name"]
    city = prospect["city"] or "area Anda"
    signal = prospect["signal"] or "belum ada website resmi yang praktis untuk calon klien"
    web_status = prospect["website_status"]

    if web_status == "none":
        observation = f"Saya sempat mencari info {name} di {city} dan melihat {profile['no_web_obs']}"
    elif web_status == "broken":
        observation = f"Saya sempat mencoba membuka website {name} ({prospect['website_url']}), namun halaman tersebut sedang tidak bisa diakses."
    else:
        observation = f"Saya sempat melihat profil online {name} di {city} dan mencatat {signal}."

    niche = (prospect["niche"] if "niche" in prospect.keys() else "klinik") or "klinik"
    subject = profile["subject_tpl"].format(name=name)
    if niche == "hotel-villa":
        body = (
            f"Halo tim {name},\n\n"
            f"Salam kenal, saya Gusti Cahya, software engineer berbasis di Lombok. {observation}\n\n"
            f"{profile['offer_line']}\n"
            f"{profile['demo_url']}\n\n"
            f"Selain membantu mengalihkan tamu agar tidak terus terpotong komisi OTA 15% sampai 20%, sistem ini juga bisa dihubungkan dengan satu kalender pusat OTA dan WhatsApp AI multi-bahasa (Inggris, Mandarin, Indonesia) dengan opsi alih ke staf kapan saja.\n\n"
            f"Kalau Bapak/Ibu berkenan, silakan balas email ini atau WhatsApp saya di 0817-777-480 jika ingin lihat contoh penyesuaiannya atau ngobrol singkat 15 menit via Zoom.\n\n"
            f"Terima kasih,\n"
            f"Gusti Cahya\n"
            f"https://gusticahya.com"
        )
    else:
        body = (
            f"Halo tim {name},\n\n"
            f"Salam kenal, saya Gusti Cahya, software engineer. {observation}\n\n"
            f"{profile['offer_line']}\n"
            f"{profile['demo_url']}\n\n"
            f"Karena memakai modul yang sudah siap, penyesuaian dengan data dan foto {name} biasanya selesai dalam 3 sampai 5 hari kerja (paket mulai Rp3 juta).\n\n"
            f"Kalau Bapak/Ibu berkenan, silakan balas email ini atau WhatsApp saya di 0817-777-480 jika ingin saya buatkan draft tampilannya.\n\n"
            f"Terima kasih,\n"
            f"Gusti Cahya\n"
            f"https://gusticahya.com"
        )
    # Guardrail humanizer: pastikan nol em-dash / en-dash
    body = body.replace("\u2014", "-").replace("\u2013", "-")
    subject = subject.replace("\u2014", "-").replace("\u2013", "-")
    return subject, body


def compose_followup_email(prospect: sqlite3.Row) -> tuple[str, str]:
    """Menyusun 1x follow-up H+4 yang singkat dan sopan (tanpa em dash)."""
    profile = _get_niche_profile(prospect)
    name = prospect["name"]
    niche = (prospect["niche"] if "niche" in prospect.keys() else "klinik") or "klinik"
    base_subject = profile["subject_tpl"].format(name=name)
    subject = f"Re: {base_subject}"
    extra = (
        "jika sedang fokus mengurangi komisi OTA atau merapikan sinkronisasi kalender dan balasan WhatsApp tamu,"
        if niche == "hotel-villa"
        else "jika sedang mempertimbangkan pembaruan website,"
    )
    body = (
        f"Halo tim {name},\n\n"
        f"Izin follow-up singkat dari email saya beberapa hari lalu terkait contoh website direct booking untuk {name}: {profile['demo_url']}\n\n"
        f"Barangkali pesan sebelumnya sempat tenggelam, {extra} silakan balas email ini atau WhatsApp saya di 0817-777-480 untuk diskusi singkat.\n\n"
        f"Jika saat ini belum menjadi prioritas, tidak masalah sama sekali.\n\n"
        f"Terima kasih,\n"
        f"Gusti Cahya\n"
        f"https://gusticahya.com"
    )
    return subject.replace("\u2014", "-").replace("\u2013", "-"), body.replace("\u2014", "-").replace("\u2013", "-")


def compose_wa_outreach(prospect: sqlite3.Row) -> str:
    """Pesan outreach WhatsApp singkat mengikuti prinsip Humanizer (tanpa em dash)."""
    profile = _get_niche_profile(prospect)
    name = prospect["name"]
    city = prospect["city"] or "area Anda"
    web_status = prospect["website_status"]

    if web_status == "none":
        obs = f"Saya sempat cari info {name} di {city} dan lihat {profile['no_web_obs']}"
    elif web_status == "broken":
        obs = f"Saya sempat coba buka website {name}, sepertinya sedang bermasalah saat diakses."
    else:
        obs = f"Saya sempat lihat profil {name} di {city} dan menyiapkan contoh alur website yang lebih ringkas."

    msg = (
        f"Halo tim {name}, salam kenal saya Gusti Cahya, software engineer. {obs}\n\n"
        f"{profile['wa_angle']}: {profile['demo_url']}\n\n"
        f"Jika berkenan, boleh saya kirimkan rincian penyesuaiannya untuk {name}?"
    )
    return msg.replace("\u2014", "-").replace("\u2013", "-")


def build_outreach_report(
    prospect: sqlite3.Row,
    subject: str,
    sent_today: int,
    total_sent: int,
) -> tuple[str, dict | None]:
    """Format laporan Telegram dengan one-tap copy (<code>) dan link Open to WhatsApp."""
    profile = _get_niche_profile(prospect)
    tier = (prospect["region_tier"] if "region_tier" in prospect.keys() else "-") or "-"
    name = prospect["name"]
    city = prospect["city"] or "-"
    email_addr = prospect["email"]
    wa_url = (prospect["wa_url"] or "").strip() if "wa_url" in prospect.keys() else ""
    wa_msg = compose_wa_outreach(prospect)

    if wa_url:
        wa_prefill = f"{wa_url}?text={quote_plus(wa_msg)}"
        wa_line = f"WhatsApp: {html.escape(wa_url)}"
        markup = {"inline_keyboard": [[{"text": "Open to WhatsApp", "url": wa_prefill}]]}
    else:
        wa_line = "WhatsApp: <code>Belum tersedia di sumber</code>"
        markup = None

    text = (
        f"Outreach Terkirim ({sent_today}/{Config.MAX_DAILY_SENDS} hari ini)\n"
        f"Niche: <code>{html.escape(profile['label'])}</code> | Tier: <code>{html.escape(tier)}</code>\n"
        f"Nama: <code>{html.escape(name)}</code>\n"
        f"Kota: <code>{html.escape(city)}</code>\n"
        f"Email: <code>{html.escape(email_addr)}</code>\n"
        f"Subjek: <code>{html.escape(subject)}</code>\n"
        f"Total terkirim: <code>{total_sent}</code>\n"
        f"{wa_line}\n\n"
        f"Pesan Outreach WA:\n<code>{html.escape(wa_msg)}</code>"
    )
    return text, markup


def build_outreach_email_message(
    to_addr: str,
    subject: str,
    body: str,
    attachment_path: Path | None = None,
) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = formataddr((Config.SMTP_FROM_NAME, Config.SMTP_FROM_EMAIL))
    msg["To"] = to_addr
    msg["Subject"] = subject
    msg["Reply-To"] = Config.SMTP_FROM_EMAIL
    msg.set_content(body, subtype="plain", charset="utf-8")

    if attachment_path:
        if attachment_path.is_file():
            mime_type, _ = mimetypes.guess_type(str(attachment_path))
            maintype, subtype = (mime_type or "application/octet-stream").split("/", 1)
            msg.add_attachment(
                attachment_path.read_bytes(),
                maintype=maintype,
                subtype=subtype,
                filename=attachment_path.name,
            )
        else:
            logger.warning(f"Banner lampiran tidak ditemukan: {attachment_path}")

    return msg


def send_email_smtp(
    to_addr: str,
    subject: str,
    body: str,
    dry_run: bool = False,
    attachment_path: Path | None = Config.BANNER_PATH,
) -> None:
    if dry_run:
        has_banner = bool(attachment_path and attachment_path.is_file())
        logger.info(f"[DRY-RUN] Akan kirim ke {to_addr} | Subject: {subject} | Banner: {has_banner}")
        return

    msg = build_outreach_email_message(to_addr, subject, body, attachment_path=attachment_path)

    with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT, timeout=20) as server:
        server.ehlo()
        server.starttls()
        server.ehlo()
        server.login(Config.SMTP_USER, Config.SMTP_PASS)
        server.send_message(msg)


def poll_imap_replies(conn: sqlite3.Connection) -> None:
    if not (Config.IMAP_USER and Config.IMAP_PASS):
        return
    try:
        with imaplib.IMAP4_SSL(Config.IMAP_HOST, Config.IMAP_PORT) as mail:
            mail.login(Config.IMAP_USER, Config.IMAP_PASS)
            mail.select("INBOX")
            status, messages = mail.search(None, "UNSEEN")
            if status != "OK" or not messages[0]:
                return

            prospect_rows = conn.execute("SELECT email, name, niche FROM prospects").fetchall()
            prospect_map = {r["email"].lower(): (r["name"], r["niche"] or "klinik") for r in prospect_rows}

            for num in messages[0].split():
                _, data = mail.fetch(num, "(RFC822.HEADER)")
                if not data or not data[0]:
                    continue
                msg = email.message_from_bytes(data[0][1])
                _, from_email = parseaddr(msg.get("From", ""))
                from_email = from_email.lower().strip()
                if from_email in prospect_map:
                    prospect_name, prospect_niche = prospect_map[from_email]
                    raw_subj = msg.get("Subject", "")
                    decoded = decode_header(raw_subj)
                    subj = "".join(
                        part.decode(enc or "utf-8", errors="ignore") if isinstance(part, bytes) else part
                        for part, enc in decoded
                    )
                    now_iso = datetime.now(WIB).isoformat()
                    new_status = "opted_out" if "berhenti" in subj.lower() else "replied"
                    conn.execute(
                        "UPDATE prospects SET status = ?, replied_at = ? WHERE email = ?",
                        (new_status, now_iso, from_email),
                    )
                    conn.commit()
                    notice = (
                        f"Balasan outreach [{prospect_niche}] masuk!\n"
                        f"Nama: {prospect_name}\n"
                        f"Email: {from_email}\n"
                        f"Subjek: {subj}"
                    )
                    logger.info(notice)
                    notify_telegram(notice)
    except Exception as exc:
        logger.warning(f"IMAP poll warning: {exc}")


def pick_next_prospect(conn: sqlite3.Connection) -> sqlite3.Row | None:
    """Pilih prospek berikutnya: rotasi seimbang 4 niche, prioritas 1_lombok -> 2_bali -> 3_indonesia."""
    today = datetime.now(WIB).strftime("%Y-%m-%d")
    counts = {n: 0 for n in NICHE_ORDER}
    for r in conn.execute(
        "SELECT niche, COUNT(*) AS cnt FROM send_log WHERE sent_date = ? GROUP BY niche",
        (today,),
    ).fetchall():
        n = r["niche"] or "klinik"
        counts[n] = int(r["cnt"])

    ordered_niches = sorted(NICHE_ORDER, key=lambda n: (counts.get(n, 0), NICHE_ORDER.index(n)))
    for niche in ordered_niches:
        row = conn.execute(
            """
            SELECT * FROM prospects
            WHERE status = 'pending' AND mx_verified = 1 AND niche = ?
            ORDER BY region_tier ASC, id ASC
            LIMIT 1
            """,
            (niche,),
        ).fetchone()
        if row:
            return row
    return None


SCHEDULED_REMINDERS = (
    (
        "date_2027_01_05",
        "2027-01-05",
        "Pengingat Outreach (5 Jan 2027): Stok prospek Hotel & Villa, Kontraktor, dan Law Firm mendekati habis (~9-14 Jan 2027). Waktunya tambah data outreach baru agar rotasi 4 niche tetap jalan.",
    ),
    (
        "date_2027_02_19",
        "2027-02-19",
        "Pengingat Outreach (19 Feb 2027): Total antrean semua niche mendekati habis (~25 Feb 2027). Waktunya tambah data outreach baru agar pengiriman tidak berhenti.",
    ),
)


def check_reminders(conn: sqlite3.Connection, now_wib: datetime | None = None) -> list[str]:
    """Kirim pengingat satu kali ke Telegram sesuai tanggal target atau saat stok niche <= 16."""
    now = now_wib or datetime.now(WIB)
    if not is_office_hours_wib(now):
        return []

    today = now.strftime("%Y-%m-%d")
    sent_keys = {
        r["reminder_key"]
        for r in conn.execute("SELECT reminder_key FROM reminder_log").fetchall()
    }
    fired: list[str] = []

    def _emit(key: str, text: str) -> None:
        if key in sent_keys:
            return
        conn.execute(
            "INSERT OR IGNORE INTO reminder_log (reminder_key, sent_at) VALUES (?, ?)",
            (key, now.isoformat()),
        )
        conn.commit()
        sent_keys.add(key)
        fired.append(key)
        logger.info(f"Mengirim pengingat Telegram [{key}]: {text}")
        notify_telegram(text)

    for key, target_date, msg in SCHEDULED_REMINDERS:
        if today >= target_date:
            _emit(key, msg)

    for r in conn.execute(
        "SELECT niche, COUNT(*) AS cnt FROM prospects WHERE status = 'pending' AND mx_verified = 1 GROUP BY niche"
    ).fetchall():
        niche = r["niche"] or "klinik"
        cnt = int(r["cnt"])
        if 0 < cnt <= 16:
            _emit(
                f"low_stock_{niche}",
                f"Stok prospek [{niche}] tinggal {cnt} email lagi. Siapkan data tambahan jika ingin rotasi niche ini tetap aktif.",
            )

    return fired


FOLLOWUP_ORDER = ("hotel-villa", "kontraktor", "law-firm", "klinik")


def pick_next_followup(
    conn: sqlite3.Connection,
    now_wib: datetime | None = None,
    max_daily_followups: int = 4,
) -> sqlite3.Row | None:
    """Pilih maksimal 1x follow-up H+4 untuk prospek 'sent' yang belum membalas."""
    now = now_wib or datetime.now(WIB)
    today = now.strftime("%Y-%m-%d")
    fu_today = conn.execute(
        "SELECT COUNT(*) AS cnt FROM send_log WHERE sent_date = ? AND is_followup = 1",
        (today,),
    ).fetchone()
    if fu_today and int(fu_today["cnt"]) >= max_daily_followups:
        return None

    cutoff = (now - timedelta(days=4)).isoformat()
    for niche in FOLLOWUP_ORDER:
        row = conn.execute(
            """
            SELECT * FROM prospects
            WHERE status = 'sent'
              AND follow_up_sent_at IS NULL
              AND sent_at IS NOT NULL
              AND sent_at <= ?
              AND mx_verified = 1
              AND niche = ?
            ORDER BY region_tier ASC, sent_at ASC
            LIMIT 1
            """,
            (cutoff, niche),
        ).fetchone()
        if row:
            return row
    return None


def process_next_prospect(conn: sqlite3.Connection, dry_run: bool = False) -> bool:
    if not dry_run and not is_office_hours_wib():
        return False

    sent_today = count_sent_today(conn)
    if sent_today >= Config.MAX_DAILY_SENDS:
        logger.info(f"Batas harian tercapai ({sent_today}/{Config.MAX_DAILY_SENDS}).")
        return False

    is_followup = False
    row = pick_next_followup(conn)
    if row:
        is_followup = True
    else:
        row = pick_next_prospect(conn)
    if not row:
        return False

    to_addr = row["email"]
    if not check_mx_valid(to_addr):
        conn.execute(
            "UPDATE prospects SET status = 'invalid_mx', last_error = 'No MX record' WHERE id = ?",
            (row["id"],),
        )
        conn.commit()
        return True

    subject, body = compose_followup_email(row) if is_followup else compose_sellbird_email(row)
    try:
        send_email_smtp(to_addr, subject, body, dry_run=dry_run)
        if not dry_run:
            now_wib = datetime.now(WIB)
            if is_followup:
                conn.execute(
                    "UPDATE prospects SET follow_up_sent_at = ?, last_error = NULL WHERE id = ?",
                    (now_wib.isoformat(), row["id"]),
                )
            else:
                conn.execute(
                    "UPDATE prospects SET status = 'sent', sent_at = ?, last_error = NULL WHERE id = ?",
                    (now_wib.isoformat(), row["id"]),
                )
            row_niche = (row["niche"] if "niche" in row.keys() else "klinik") or "klinik"
            conn.execute(
                "INSERT INTO send_log (prospect_email, niche, sent_date, subject, is_followup, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    to_addr,
                    row_niche,
                    now_wib.strftime("%Y-%m-%d"),
                    subject,
                    1 if is_followup else 0,
                    now_wib.isoformat(),
                ),
            )
            conn.commit()
            total_sent = conn.execute(
                "SELECT COUNT(*) AS cnt FROM prospects WHERE status = 'sent'"
            ).fetchone()["cnt"]
            logger.info(
                f"Terkirim ke {row['name']} ({to_addr}) [{sent_today + 1}/{Config.MAX_DAILY_SENDS}]"
            )
            report_text, report_markup = build_outreach_report(
                row, subject, sent_today + 1, total_sent
            )
            notify_telegram(report_text, parse_mode="HTML", reply_markup=report_markup)
        return True
    except Exception as exc:
        err_msg = str(exc)[:300]
        conn.execute(
            "UPDATE prospects SET status = 'error', last_error = ? WHERE id = ?",
            (err_msg, row["id"]),
        )
        conn.commit()
        logger.error(f"Gagal kirim ke {to_addr}: {err_msg}")
        notify_telegram(f"Gagal kirim outreach ke {row['name']} ({to_addr}): {err_msg}")
        return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Klinik Outreach 24/7 Worker")
    parser.add_argument("--dry-run", action="store_true", help="Simulasi tanpa kirim email nyata")
    parser.add_argument("--once", action="store_true", help="Proses 1 prospek lalu keluar")
    parser.add_argument("--test-smtp", action="store_true", help="Uji login SMTP & IMAP lalu keluar")
    args = parser.parse_args()

    dry_run = args.dry_run or Config.DRY_RUN
    conn = init_db(Config.DB_PATH)
    sync_all_niches(conn)

    if args.test_smtp:
        with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT, timeout=15) as s:
            s.ehlo()
            s.starttls()
            s.ehlo()
            s.login(Config.SMTP_USER, Config.SMTP_PASS)
        with imaplib.IMAP4_SSL(Config.IMAP_HOST, Config.IMAP_PORT) as m:
            m.login(Config.IMAP_USER, Config.IMAP_PASS)
        print("SMTP_OK & IMAP_OK")
        return

    if args.once:
        process_next_prospect(conn, dry_run=dry_run)
        return

    logger.info(
        f"Klinik Outreach Engine aktif (dry_run={dry_run}, max_daily={Config.MAX_DAILY_SENDS}, "
        f"interval={Config.SEND_INTERVAL_MINUTES}m)"
    )
    notify_telegram("Klinik Outreach Engine aktif di VPS (Sellbird + SMTP Gmail).")

    last_send_ts = 0.0
    while True:
        sync_all_niches(conn)
        poll_imap_replies(conn)
        check_reminders(conn)

        now_ts = time.time()
        if now_ts - last_send_ts >= Config.SEND_INTERVAL_MINUTES * 60:
            did_attempt = process_next_prospect(conn, dry_run=dry_run)
            if did_attempt:
                last_send_ts = time.time()

        time.sleep(Config.POLL_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
