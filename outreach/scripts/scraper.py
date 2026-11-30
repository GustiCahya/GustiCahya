"""
Google Maps Klinik Scraper
--------------------------
Menggunakan Google Maps Places API atau Selenium untuk mencari klinik/dokter
yang tidak memiliki website atau websitenya broken.

Cara pakai:
  pip install -r requirements.txt
  python scraper.py --query "klinik" --city "Jakarta" --limit 50

Output: ../leads/klinik-prospects.csv
"""

import csv
import time
import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

# --- Cek dependency ---
try:
    import requests
except ImportError:
    sys.exit("Install dulu: pip install requests")

OUTPUT_PATH = Path(__file__).parent.parent / "leads" / "klinik-prospects.csv"
FIELDNAMES = [
    "name", "category", "city", "province", "phone",
    "website_status", "website_url", "instagram", "maps_url",
    "has_wa", "lead_score", "outreach_status", "outreach_date", "response", "notes"
]

# -----------------------------------------------------------------------
# OPSI 1: Google Maps Places API (butuh API key - paling akurat)
# Daftar di: https://console.cloud.google.com → Places API
# -----------------------------------------------------------------------
def search_places_api(query: str, city: str, api_key: str, limit: int = 50) -> list[dict]:
    results = []
    url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
    page_token = None

    while len(results) < limit:
        params = {
            "query": f"{query} {city}",
            "key": api_key,
            "type": "health",
        }
        if page_token:
            params["pagetoken"] = page_token
            time.sleep(2)  # wajib tunggu sebelum pakai next_page_token

        resp = requests.get(url, params=params, timeout=10)
        data = resp.json()

        for place in data.get("results", []):
            website = place.get("website", "")
            phone = place.get("formatted_phone_number", "")
            maps_url = f"https://www.google.com/maps/place/?q=place_id:{place['place_id']}"

            website_status = "none" if not website else check_website(website)
            has_wa = "1" if re.search(r"wa\.me|whatsapp", website or "", re.I) else (
                "1" if re.search(r"08\d{8,11}|62\d{9,12}", phone) else "0"
            )
            lead_score = score_lead(website_status, phone, has_wa)

            results.append({
                "name": place.get("name", ""),
                "category": "Klinik",
                "city": city,
                "province": "",
                "phone": phone,
                "website_status": website_status,
                "website_url": website,
                "instagram": "",
                "maps_url": maps_url,
                "has_wa": has_wa,
                "lead_score": lead_score,
                "outreach_status": "pending",
                "outreach_date": "",
                "response": "",
                "notes": ""
            })

        page_token = data.get("next_page_token")
        if not page_token or len(results) >= limit:
            break

    return results[:limit]


# -----------------------------------------------------------------------
# OPSI 2: Tanpa API key - manual scrape via browser export
# Export dari Google Maps → "Share or embed map" → tidak bisa batch.
# Gunakan opsi 1 atau isi CSV manual dari Maps lalu jalankan:
#   python scraper.py --enrich-only
# -----------------------------------------------------------------------


def check_website(url: str) -> str:
    """Cek apakah website aktif. Return: 'ok', 'broken', atau 'none'."""
    if not url:
        return "none"
    try:
        if not url.startswith("http"):
            url = "https://" + url
        r = requests.head(url, timeout=5, allow_redirects=True)
        return "ok" if r.status_code < 400 else "broken"
    except Exception:
        return "broken"


def score_lead(website_status: str, phone: str, has_wa: str) -> int:
    """
    Skor prospek 1-10. Skor tinggi = prioritas outreach lebih awal.
    - Website none/broken + punya nomor WA = skor tertinggi
    """
    score = 5
    if website_status in ("none", "broken"):
        score += 3
    if has_wa == "1":
        score += 2
    if not phone:
        score -= 3
    return max(1, min(10, score))


def save_csv(leads: list[dict], path: Path):
    existing = set()
    if path.exists():
        with open(path, newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            existing = {row["name"] for row in reader if row["name"]}

    new_leads = [l for l in leads if l["name"] not in existing]
    mode = "a" if path.exists() else "w"
    with open(path, mode, newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        if mode == "w":
            writer.writeheader()
        writer.writerows(new_leads)

    print(f"Ditambahkan {len(new_leads)} lead baru. Total file: {path}")
    return new_leads


def main():
    parser = argparse.ArgumentParser(description="Google Maps Klinik Lead Scraper")
    parser.add_argument("--query", default="klinik dokter praktek", help="Kata kunci pencarian")
    parser.add_argument("--city", required=True, help="Nama kota target, misal: Jakarta, Surabaya")
    parser.add_argument("--limit", type=int, default=50, help="Jumlah maksimum lead")
    parser.add_argument("--api-key", default="", help="Google Places API key (opsional)")
    parser.add_argument("--enrich-only", action="store_true", help="Hanya cek website dari CSV yang sudah ada")
    args = parser.parse_args()

    if args.enrich_only:
        # Enrich leads yang website_status-nya masih kosong
        if not OUTPUT_PATH.exists():
            sys.exit("File leads belum ada. Jalankan tanpa --enrich-only dulu.")
        rows = []
        with open(OUTPUT_PATH, newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        for row in rows:
            if row.get("website_url") and row.get("website_status") in ("", None):
                row["website_status"] = check_website(row["website_url"])
                row["lead_score"] = str(score_lead(row["website_status"], row.get("phone", ""), row.get("has_wa", "0")))
        with open(OUTPUT_PATH, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
            writer.writeheader()
            writer.writerows(rows)
        print(f"Enrich selesai: {OUTPUT_PATH}")
        return

    if not args.api_key:
        print(
            "\n[!] Tidak ada API key. Jalankan tanpa API key menggunakan --enrich-only setelah mengisi CSV secara manual.\n"
            "    Atau dapatkan Google Places API key gratis (200 USD kredit/bulan) di:\n"
            "    https://console.cloud.google.com/apis/library/places-backend.googleapis.com\n"
        )
        return

    print(f"Mencari '{args.query}' di {args.city} ...")
    leads = search_places_api(args.query, args.city, args.api_key, args.limit)
    # Urutkan: skor tertinggi dulu
    leads.sort(key=lambda x: -int(x.get("lead_score", 0)))
    new_leads = save_csv(leads, OUTPUT_PATH)
    print(f"\nTop 5 lead terbaik:")
    for l in new_leads[:5]:
        print(f"  [{l['lead_score']}/10] {l['name']} | {l['phone']} | website: {l['website_status']}")


if __name__ == "__main__":
    main()
