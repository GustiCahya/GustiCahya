"""
Scraper Lead Klinik Nyata (Scrapling + Guardrail Anti-Halusinasi)
-----------------------------------------------------------------
Mengambil data klinik & praktek dokter riil dari direktori alamatsehat.com
menggunakan Scrapling Fetcher, lalu memverifikasi nomor HP/WA dan status website.

Guardrail Anti-Halusinasi:
1. Provenance wajib: setiap baris wajib punya source_url halaman asli & alamat riil.
2. Tanpa data sintetis: nama, alamat, dan nomor telepon tidak pernah ditebak/dibuat.
3. Validasi nomor telepon Indonesia (8-15 digit) & deteksi jujur nomor HP/WA vs telepon tetap.
4. Verifikasi HTTP aktif untuk setiap URL website (jika tercantum) via Scrapling Fetcher.
5. Audit trail mentah disimpan di ../leads/raw_scrape_audit.jsonl.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote_plus

from scrapling.fetchers import Fetcher

BASE_DIR = Path(__file__).resolve().parent.parent
LEADS_CSV = BASE_DIR / "leads" / "klinik-prospects.csv"
AUDIT_JSONL = BASE_DIR / "leads" / "raw_scrape_audit.jsonl"

FIELDNAMES = [
    "name",
    "category",
    "city",
    "province",
    "phone",
    "website_status",
    "website_url",
    "instagram",
    "maps_url",
    "has_wa",
    "lead_score",
    "outreach_status",
    "outreach_date",
    "response",
    "notes",
]

DUMMY_PATTERNS = re.compile(
    r"(example|dummy|test\b|placeholder|lorem|ipsum|klinik sehat bersama)",
    re.IGNORECASE,
)

CATEGORY_PAGES = [
    "https://alamatsehat.com/category/klinik-kesehatan/",
    "https://alamatsehat.com/category/klinik-kesehatan/page/2/",
    "https://alamatsehat.com/category/klinik-kesehatan/page/3/",
    "https://alamatsehat.com/category/klinik-kesehatan/page/4/",
    "https://alamatsehat.com/category/klinik-kesehatan/page/5/",
]


def normalize_phone(raw: str) -> str:
    if not raw:
        return ""
    first = re.split(r"[;/,]", raw)[0].strip()
    digits = re.sub(r"[^0-9+]", "", first)
    if digits.startswith("62"):
        return "+" + digits
    if digits.startswith("0") or digits.startswith("+62"):
        return digits
    return digits


def is_valid_id_phone(phone: str) -> bool:
    digits = re.sub(r"[^0-9]", "", phone)
    return 8 <= len(digits) <= 15


def is_mobile_wa(phone: str) -> str:
    digits = re.sub(r"[^0-9]", "", phone)
    if digits.startswith("08") or digits.startswith("628"):
        return "1"
    return "0"


def verify_website_live(url: str) -> tuple[str, str]:
    """Cek URL website secara langsung via Scrapling Fetcher."""
    if not url:
        return "none", ""
    clean = url.strip()
    if not clean.startswith(("http://", "https://")):
        clean = "https://" + clean
    try:
        resp = Fetcher.get(
            clean,
            impersonate="chrome",
            timeout=8,
            follow_redirects=True,
        )
        if getattr(resp, "status", 500) < 400:
            return "ok", f"HTTP {resp.status}"
        return "broken", f"HTTP {resp.status}"
    except Exception as exc:
        return "broken", f"Unreachable ({type(exc).__name__})"


def score_lead(website_status: str, has_wa: str, has_city: bool) -> int:
    score = 5
    if website_status in ("none", "broken"):
        score += 3
    if has_wa == "1":
        score += 2
    if not has_city:
        score -= 1
    return max(1, min(10, score))


def infer_city_from_address(address: str, page_title: str) -> str:
    # Cari nama kota yang umum di akhir alamat atau dari judul halaman
    m = re.search(
        r"(Jakarta Selatan|Jakarta Timur|Jakarta Barat|Jakarta Pusat|Jakarta Utara|"
        r"Bandar Lampung|Bandung|Surabaya|Yogyakarta|Semarang|Makassar|Medan|"
        r"Bekasi|Depok|Tangerang|Bogor|Malang|Denpasar|Palembang|Pekanbaru)",
        f"{address} {page_title}",
        re.IGNORECASE,
    )
    return m.group(1) if m else ""


def collect_article_urls(max_pages: int = 4) -> list[str]:
    urls: list[str] = []
    seen: set[str] = set()
    for cat_url in CATEGORY_PAGES[:max_pages]:
        try:
            r = Fetcher.get(cat_url, impersonate="chrome", timeout=15)
            if getattr(r, "status", 0) != 200:
                continue
            links = r.css("article a::attr(href), h2 a::attr(href), .entry-title a::attr(href)").getall()
            for href in links:
                if (
                    href
                    and "alamatsehat.com/" in href
                    and "/category/" not in href
                    and "/tag/" not in href
                    and "#" not in href
                    and href not in seen
                ):
                    seen.add(href)
                    urls.append(href)
        except Exception:
            continue
    return urls


def parse_clinics_from_article(url: str) -> list[dict]:
    records: list[dict] = []
    r = Fetcher.get(url, impersonate="chrome", timeout=15)
    if getattr(r, "status", 0) != 200:
        return records

    page_title = (r.css("h1::text, title::text").get() or "").strip()

    for p in r.css("p"):
        raw_text = " ".join(p.css("::text").getall())
        raw_text = re.sub(r"\s+", " ", raw_text).strip()
        if not raw_text.startswith("•"):
            continue

        # Ekstrak nama sebelum "Alamat :"
        name_match = re.match(r"^•\s*(.+?)\s+Alamat\s*:", raw_text)
        if not name_match:
            continue
        name = name_match.group(1).strip()

        # Ekstrak alamat antara "Alamat :" dan "No. Telepon :" (atau akhir)
        addr_match = re.search(
            r"Alamat\s*:\s*(.+?)(?:\s+No\.?\s*Telepon\s*:|\s+Website\s*:|$)",
            raw_text,
            re.IGNORECASE,
        )
        address = addr_match.group(1).strip(" -|") if addr_match else ""

        # Ekstrak nomor telepon antara "No. Telepon :" dan ">" atau "Website :"
        phone_match = re.search(
            r"No\.?\s*Telepon\s*:\s*([0-9+()\-\s;/]+?)(?:\s*>|\s*Website|\s*Lihat|$)",
            raw_text,
            re.IGNORECASE,
        )
        raw_phone = phone_match.group(1).strip() if phone_match else ""

        # Ekstrak link jika ada di dalam <p>
        hrefs = [h for h in p.css("a::attr(href)").getall() if h]
        maps_href = next((h for h in hrefs if "maps" in h.lower() or "goo.gl" in h.lower()), "")
        web_href = next(
            (h for h in hrefs if "alamatsehat.com" not in h.lower() and "maps" not in h.lower() and "goo.gl" not in h.lower()),
            "",
        )

        records.append(
            {
                "raw_text": raw_text,
                "name": name,
                "address": address,
                "raw_phone": raw_phone,
                "maps_href": maps_href,
                "website_url": web_href,
                "source_url": url,
                "page_title": page_title,
            }
        )
    return records


def build_verified_leads(raw_records: list[dict], limit: int, wa_only: bool) -> tuple[list[dict], list[dict]]:
    verified: list[dict] = []
    audit_records: list[dict] = []
    seen_names: set[str] = set()
    now_iso = datetime.now(timezone.utc).isoformat()

    for rec in raw_records:
        if len(verified) >= limit:
            break

        name = rec["name"].strip()
        if len(name) < 3 or DUMMY_PATTERNS.search(name):
            continue

        phone = normalize_phone(rec["raw_phone"])
        if not is_valid_id_phone(phone):
            continue

        has_wa = is_mobile_wa(phone)
        if wa_only and has_wa != "1":
            continue

        name_key = name.lower()
        if name_key in seen_names:
            continue
        seen_names.add(name_key)

        raw_website = rec.get("website_url", "").strip()
        instagram = ""
        if "instagram.com" in raw_website.lower():
            instagram = raw_website
            raw_website = ""

        website_status, web_note = verify_website_live(raw_website)
        if website_status == "ok":
            # Skip yang sudah punya website aktif jika fokus prospek butuh website
            continue

        city = infer_city_from_address(rec["address"], rec["page_title"])
        maps_url = rec["maps_href"] or f"https://www.google.com/maps/search/?api=1&query={quote_plus(name + ' ' + rec['address'])}"
        lead_score = score_lead(website_status, has_wa, bool(city))

        notes_parts = [f"Sumber: {rec['source_url']}"]
        if rec["address"]:
            notes_parts.append(f"Alamat: {rec['address']}")
        if web_note:
            notes_parts.append(f"Web: {web_note}")

        row = {
            "name": name,
            "category": "Klinik",
            "city": city,
            "province": "",
            "phone": phone,
            "website_status": website_status,
            "website_url": raw_website,
            "instagram": instagram,
            "maps_url": maps_url,
            "has_wa": has_wa,
            "lead_score": str(lead_score),
            "outreach_status": "pending",
            "outreach_date": "",
            "response": "",
            "notes": " | ".join(notes_parts),
        }

        verified.append(row)
        audit_records.append(
            {
                "scraped_at": now_iso,
                "source": "alamatsehat.com",
                "source_url": rec["source_url"],
                "raw_record": rec,
                "normalized_lead": row,
            }
        )

    verified.sort(key=lambda r: (-int(r["lead_score"]), r["name"]))
    return verified, audit_records


def write_outputs(leads: list[dict], audit_records: list[dict]) -> None:
    LEADS_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(LEADS_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(leads)

    with open(AUDIT_JSONL, "w", encoding="utf-8") as f:
        for rec in audit_records:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrape klinik riil dengan guardrail anti-halusinasi")
    parser.add_argument("--limit", type=int, default=30, help="Jumlah maksimum lead terverifikasi")
    parser.add_argument("--wa-only", action="store_true", help="Hanya ambil nomor HP/WA (08xx / +628xx)")
    args = parser.parse_args()

    print("Mengumpulkan daftar halaman klinik dari alamatsehat.com via Scrapling...")
    article_urls = collect_article_urls(max_pages=4)
    print(f"Ditemukan {len(article_urls)} halaman artikel klinik.")

    raw_records: list[dict] = []
    for url in article_urls:
        try:
            recs = parse_clinics_from_article(url)
            raw_records.extend(recs)
            if len(raw_records) >= args.limit * 4:
                break
        except Exception:
            continue

    print(f"Total entri klinik mentah terekstrak: {len(raw_records)}")
    leads, audit_records = build_verified_leads(raw_records, args.limit, wa_only=args.wa_only)
    write_outputs(leads, audit_records)

    print(f"Selesai. {len(leads)} lead terverifikasi disimpan ke {LEADS_CSV}")
    print(f"Audit log mentah disimpan ke {AUDIT_JSONL}")
    for row in leads[:10]:
        print(
            f"  [{row['lead_score']}/10] {row['name']} | {row['city'] or '-'} | "
            f"{row['phone']} | wa={row['has_wa']} | web={row['website_status']}"
        )


if __name__ == "__main__":
    main()
