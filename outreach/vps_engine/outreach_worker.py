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
            replied_at TEXT,
            last_error TEXT
        )
        """
    )
    for col_def in ("phone TEXT", "wa_url TEXT"):
        try:
            conn.execute(f"ALTER TABLE prospects ADD COLUMN {col_def}")
        except sqlite3.OperationalError:
            pass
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


def sync_csv_to_db(conn: sqlite3.Connection, csv_path: Path) -> int:
    if not csv_path.exists():
        logger.warning(f"CSV tidak ditemukan: {csv_path}")
        return 0
    added = 0
    with open(csv_path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            em = (row.get("email") or "").strip().lower()
            if not em or "@" not in em:
                continue
            phone = (row.get("phone") or "").strip()
            wa_url = (row.get("wa_url") or "").strip()
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO prospects (name, city, email, phone, wa_url, website_status, website_url, signal)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    (row.get("name") or "").strip(),
                    (row.get("city") or "").strip(),
                    em,
                    phone,
                    wa_url,
                    (row.get("website_status") or "none").strip(),
                    (row.get("website_url") or "").strip(),
                    (row.get("signal") or "").strip(),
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
        logger.info(f"Sinkronisasi CSV: {added} prospek baru ditambahkan.")
    return added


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


def compose_sellbird_email(prospect: sqlite3.Row) -> tuple[str, str]:
    """
    Menyusun email plain-text mengikuti framework Sellbird + Humanizer:
    - Tanpa em dash, tanpa buzzword AI.
    - Observation (sinyal nyata) -> Angle (demo web klinik) -> Frictionless CTA.
    """
    name = prospect["name"]
    city = prospect["city"] or "area Anda"
    signal = prospect["signal"] or "belum ada website resmi yang praktis untuk pasien"
    web_status = prospect["website_status"]

    if web_status == "none":
        observation = f"Saya sempat mencari info {name} di {city} dan melihat belum ada website resmi yang mudah dibuka pasien dari HP."
    elif web_status == "broken":
        observation = f"Saya sempat mencoba membuka website {name} ({prospect['website_url']}), namun halaman tersebut sedang tidak bisa diakses."
    else:
        observation = f"Saya sempat melihat profil online {name} di {city} dan mencatat {signal}."

    subject = f"Contoh website pendaftaran pasien untuk {name}"
    body = (
        f"Halo tim {name},\n\n"
        f"Salam kenal, saya Gusti Cahya, developer web dari Indonesia. {observation}\n\n"
        f"Saya baru saja menyiapkan contoh website khusus klinik dengan info poli, jadwal praktik dokter, dan form pendaftaran yang langsung terhubung ke WhatsApp admin klinik:\n"
        f"{Config.DEMO_URL}\n\n"
        f"Saya juga melampirkan gambar pratinjau tampilannya di email ini sebagai gambaran cepat.\n\n"
        f"Karena memakai modul yang sudah siap, penyesuaian dengan data dan foto {name} biasanya selesai dalam 3 sampai 5 hari kerja (paket mulai Rp3 juta).\n\n"
        f"Kalau Bapak/Ibu berkenan, silakan balas email ini atau WhatsApp saya di 0817-777-480 jika ingin saya buatkan draft tampilannya.\n\n"
        f"Terima kasih,\n"
        f"Gusti Cahya\n"
        f"https://gusticahya.com\n\n"
        f"---\n"
        f"Jika saat ini belum membutuhkan atau tidak ingin menerima pesan lanjutan, balas 'berhenti' agar saya tidak mengirim email lagi."
    )
    # Guardrail humanizer: pastikan nol em-dash / en-dash
    body = body.replace("\u2014", "-").replace("\u2013", "-")
    subject = subject.replace("\u2014", "-").replace("\u2013", "-")
    return subject, body


def compose_wa_outreach(prospect: sqlite3.Row) -> str:
    """Pesan outreach WhatsApp singkat mengikuti prinsip Humanizer (tanpa em dash)."""
    name = prospect["name"]
    city = prospect["city"] or "area Anda"
    web_status = prospect["website_status"]

    if web_status == "none":
        obs = f"Saya sempat cari info {name} di {city} dan lihat belum ada website resminya untuk info jadwal dokter dan pendaftaran."
    elif web_status == "broken":
        obs = f"Saya sempat coba buka website {name}, sepertinya sedang bermasalah saat diakses."
    else:
        obs = f"Saya sempat lihat profil {name} di {city} dan menyiapkan contoh alur website klinik yang lebih ringkas untuk pasien."

    msg = (
        f"Halo tim {name}, salam kenal saya Gusti Cahya, developer web. {obs}\n\n"
        f"Ini contoh tampilan website klinik dengan info poli, jadwal dokter, dan form daftar langsung ke WhatsApp: {Config.DEMO_URL}\n\n"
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
        f"Klinik: <code>{html.escape(name)}</code>\n"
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

            prospect_rows = conn.execute("SELECT email, name FROM prospects").fetchall()
            prospect_map = {r["email"].lower(): r["name"] for r in prospect_rows}

            for num in messages[0].split():
                _, data = mail.fetch(num, "(RFC822.HEADER)")
                if not data or not data[0]:
                    continue
                msg = email.message_from_bytes(data[0][1])
                _, from_email = parseaddr(msg.get("From", ""))
                from_email = from_email.lower().strip()
                if from_email in prospect_map:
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
                        f"Balasan outreach klinik masuk!\n"
                        f"Klinik: {prospect_map[from_email]}\n"
                        f"Email: {from_email}\n"
                        f"Subjek: {subj}"
                    )
                    logger.info(notice)
                    notify_telegram(notice)
    except Exception as exc:
        logger.warning(f"IMAP poll warning: {exc}")


def process_next_prospect(conn: sqlite3.Connection, dry_run: bool = False) -> bool:
    if not dry_run and not is_office_hours_wib():
        return False

    sent_today = count_sent_today(conn)
    if sent_today >= Config.MAX_DAILY_SENDS:
        logger.info(f"Batas harian tercapai ({sent_today}/{Config.MAX_DAILY_SENDS}).")
        return False

    row = conn.execute(
        "SELECT * FROM prospects WHERE status = 'pending' ORDER BY id ASC LIMIT 1"
    ).fetchone()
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

    subject, body = compose_sellbird_email(row)
    try:
        send_email_smtp(to_addr, subject, body, dry_run=dry_run)
        if not dry_run:
            now_wib = datetime.now(WIB)
            conn.execute(
                "UPDATE prospects SET status = 'sent', sent_at = ?, last_error = NULL WHERE id = ?",
                (now_wib.isoformat(), row["id"]),
            )
            conn.execute(
                "INSERT INTO send_log (prospect_email, sent_date, subject, created_at) VALUES (?, ?, ?, ?)",
                (to_addr, now_wib.strftime("%Y-%m-%d"), subject, now_wib.isoformat()),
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
    sync_csv_to_db(conn, Config.LEADS_CSV)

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
        sync_csv_to_db(conn, Config.LEADS_CSV)
        poll_imap_replies(conn)

        now_ts = time.time()
        if now_ts - last_send_ts >= Config.SEND_INTERVAL_MINUTES * 60:
            did_attempt = process_next_prospect(conn, dry_run=dry_run)
            if did_attempt:
                last_send_ts = time.time()

        time.sleep(Config.POLL_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
