"""
Verifikasi & Bangun CSV Lead Klinik Ber-Email (Guardrail Anti-Halusinasi)
------------------------------------------------------------------------
Setiap entri berasal dari hasil penelusuran sumber publik nyata, lalu
diverifikasi langsung via Scrapling Fetcher (status website & sinyal)
serta pengecekan DNS MX domain email sebelum masuk ke CSV outreach.
"""

from __future__ import annotations

import csv
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import dns.resolver
from scrapling.fetchers import Fetcher

BASE_DIR = Path(__file__).resolve().parent.parent
OUT_CSV = BASE_DIR / "leads" / "klinik-email-prospects.csv"
AUDIT_JSONL = BASE_DIR / "leads" / "raw_email_audit.jsonl"

# Data kandidat riil hasil search_web (masing-masing punya nama, kota, email, dan domain/URL sumber)
CANDIDATES = [
    {"name": "Klinik Pratama Dr. Abdul Radjak Tegalan", "city": "Jakarta Timur", "email": "kliniktegalan45@gmail.com", "website_url": "https://klinikabdulradjak.com"},
    {"name": "Klinik Pratama Kiara", "city": "Jakarta Selatan", "email": "sahabatklinik62@gmail.com", "website_url": "https://klinik24jam.com"},
    {"name": "Klinik Pratama Jakarta Sehat", "city": "Jakarta Pusat", "email": "klinikpratama.jakartasehat@gmail.com", "website_url": "https://klinikpratamajakartasehat.com"},
    {"name": "Klinik Pratama Green Care", "city": "Bandung", "email": "klinikpratamagreencare@gmail.com", "website_url": "https://greencare.id"},
    {"name": "Klinik Pratama Daarut Tauhiid", "city": "Bandung", "email": "fo.pst.dt@gmail.com", "website_url": "https://pesantrendt.id"},
    {"name": "Klinik Pratama Imayu", "city": "Bandung Barat", "email": "imayuclearskin@gmail.com", "website_url": "https://imayuclinic.com"},
    {"name": "Klinik Pratama RUMATKITA Surabaya", "city": "Surabaya", "email": "adm.rumatkita@gmail.com", "website_url": "https://rumatkita.co.id"},
    {"name": "Klinik Pratama Usada Buana", "city": "Surabaya", "email": "usadabuanaklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Medika Pradhana", "city": "Surabaya", "email": "kritiksaran.medikapradhana@gmail.com", "website_url": "https://klinikmedikapradhana.co.id"},
    {"name": "Klinik Pratama Satria Gadingan", "city": "Yogyakarta", "email": "kliniksatriagdn2@gmail.com", "website_url": "https://klinikpratamasatriagadingan.web.id"},
    {"name": "Klinik Pratama Charu", "city": "Yogyakarta", "email": "charu.klinik@gmail.com", "website_url": ""},
    {"name": "Nirmala Dental", "city": "Depok", "email": "klinikgiginirmaladepok@gmail.com", "website_url": "https://nirmaladental.com"},
    {"name": "Klinik Tirta Amerta", "city": "Sumenep", "email": "tirtaamerta4@gmail.com", "website_url": "https://kliniktirtaamerta.com"},
    {"name": "GAIA Dental Clinic", "city": "Padang", "email": "gaiadentalclinic.id@gmail.com", "website_url": "https://gaiadentalclinic.id"},
    {"name": "Kirari Dental Care", "city": "Bandung", "email": "kiraridentalcare@gmail.com", "website_url": "https://kiraridentalcare.com"},
    {"name": "Q-Smile Dental Care", "city": "Tanjungpinang", "email": "cvqsmiledental@gmail.com", "website_url": "https://qsmiledental.com"},
    {"name": "Klinik Sehat Plus BSD", "city": "Tangerang Selatan", "email": "sehatplus.medicalclinic@gmail.com", "website_url": "https://sehatplusbsd.com"},
]


def check_mx(email: str) -> bool:
    domain = email.split("@", 1)[1].strip()
    try:
        answers = dns.resolver.resolve(domain, "MX")
        return len(answers) > 0
    except Exception:
        return False


def inspect_site(url: str) -> tuple[str, str]:
    """Cek status website riil & sinyal kebutuhan web via Scrapling Fetcher."""
    if not url:
        return "none", "Belum memiliki website resmi atau domain sendiri"
    try:
        r = Fetcher.get(url, impersonate="chrome", timeout=10, follow_redirects=True)
        status = getattr(r, "status", 0)
        if status >= 400 or status == 0:
            return "broken", f"Website {url} merespons HTTP {status}"
        html = (r.text or "") if hasattr(r, "text") else ""
        if not html and getattr(r, "body", None):
            html = r.body.decode("utf-8", errors="ignore")
        low = html.lower()
        signals = []
        if "wa.me" not in low and "whatsapp" not in low:
            signals.append("belum ada tombol pendaftaran WhatsApp langsung")
        if "viewport" not in low:
            signals.append("belum optimal untuk layar HP (tanpa meta viewport)")
        if not signals:
            signals.append("tampilan web bisa disederhanakan untuk alur pendaftaran pasien")
        return "ok", "; ".join(signals)
    except Exception as exc:
        return "broken", f"Website {url} tidak dapat diakses ({type(exc).__name__})"


def main() -> None:
    rows = []
    audit = []
    now_iso = datetime.now(timezone.utc).isoformat()

    for c in CANDIDATES:
        email = c["email"].strip().lower()
        if not re.match(r"^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$", email):
            continue
        mx_ok = check_mx(email)
        if not mx_ok:
            print(f"[SKIP MX] {c['name']} ({email})")
            continue

        web_status, signal = inspect_site(c["website_url"])
        row = {
            "name": c["name"],
            "city": c["city"],
            "email": email,
            "website_status": web_status,
            "website_url": c["website_url"],
            "signal": signal,
            "mx_verified": "1",
        }
        rows.append(row)
        audit.append({"verified_at": now_iso, "row": row})
        print(f"[OK] {c['name']} | {email} | web={web_status} | {signal}")

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["name", "city", "email", "website_status", "website_url", "signal", "mx_verified"],
        )
        writer.writeheader()
        writer.writerows(rows)

    with open(AUDIT_JSONL, "w", encoding="utf-8") as f:
        for item in audit:
            f.write(json.dumps(item, ensure_ascii=False) + "\n")

    print(f"\nTotal {len(rows)} lead klinik ber-email terverifikasi disimpan ke {OUT_CSV}")


if __name__ == "__main__":
    main()
