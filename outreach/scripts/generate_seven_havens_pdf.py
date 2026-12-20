"""
Generator PDF 'Pilihan Tampilan Website - Seven Havens Luxury Residence'
------------------------------------------------------------------------
1. Menjalankan server produksi Next.js di port 3010 (bebas ikon DevTools 'N').
2. Mengambil screenshot desktop (1440x900) dan mobile (390x844) dari
   http://127.0.0.1:3010/demo-hotel-villa/seven-havens?theme={tropis,minimalis,klasik}.
3. Merender PDF A4 landscape 6 halaman ke:
   src/app/demo-hotel-villa/docs/seven-havens-pilihan-tampilan.pdf
"""

from __future__ import annotations

import base64
import html
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
OUT_PDF = ROOT_DIR / "src" / "app" / "demo-hotel-villa" / "docs" / "seven-havens-pilihan-tampilan.pdf"
HERO_IMG = ROOT_DIR / "public" / "projects" / "seven-havens" / "hero.jpg"
PORT = 3010
BASE_URL = f"http://127.0.0.1:{PORT}/demo-hotel-villa/seven-havens"

THEMES = [
    {
        "id": "tropis",
        "num": "Pilihan 1",
        "name": "Tropis Hangat",
        "atmosphere": "Menyambut tamu dengan suasana alam Selong Belanak yang hangat, akrab, dan membumi lewat perpaduan hijau daun dan krem pasir.",
        "fit": "Ideal jika ingin menonjolkan keramahan resor pesisir Lombok yang menyatu dengan perbukitan.",
        "fonts": "Cormorant (Heading) + Montserrat (Body)",
        "palette": [
            ("Krem Pasir", "#F7F3EA"),
            ("Tanah Hangat", "#EAE3D2"),
            ("Hijau Daun", "#1E4631"),
            ("Terakota", "#9C522B"),
            ("Tinta Gelap", "#1D1B16"),
        ],
    },
    {
        "id": "minimalis",
        "num": "Pilihan 2",
        "name": "Modern Minimalis",
        "atmosphere": "Memberi panggung utama pada foto kamar dan panorama teluk lewat latar putih bersih, abu hangat, dan ruang kosong yang lapang.",
        "fit": "Ideal jika ingin tampil rapi, modern, dan cepat meyakinkan tamu internasional yang fokus pada visual properti.",
        "fonts": "Space Grotesk (Heading) + Archivo (Body)",
        "palette": [
            ("Putih Bersih", "#FFFFFF"),
            ("Abu Hangat", "#F2F1ED"),
            ("Arang", "#18181B"),
            ("Biru Teluk", "#1F4E5F"),
            ("Garis Halus", "#E2E0D8"),
        ],
    },
    {
        "id": "klasik",
        "num": "Pilihan 3",
        "name": "Klasik Mewah",
        "atmosphere": "Membangun kesan privat dan eksklusif dengan latar gelap obsidian, aksen emas champagne, serta tipografi serif berkarakter.",
        "fit": "Ideal jika ingin memperkuat posisi harga premium dan pengalaman menginap privat kelas atas.",
        "fonts": "Bodoni Moda (Heading) + Jost (Body)",
        "palette": [
            ("Obsidian", "#0E0D0B"),
            ("Permukaan", "#181613"),
            ("Emas Champagne", "#D4AF6A"),
            ("Emas Terang", "#E7CFA0"),
            ("Gading", "#F5F1E8"),
        ],
    },
]


def wait_for_server(url: str, timeout_sec: int = 35) -> bool:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=3) as r:
                if r.status < 500:
                    return True
        except Exception:
            pass
        time.sleep(0.5)
    return False


def to_data_uri(img_bytes: bytes, mime: str = "image/jpeg") -> str:
    b64 = base64.b64encode(img_bytes).decode("ascii")
    return f"data:{mime};base64,{b64}"


def capture_screenshots() -> dict[str, dict[str, str]]:
    shots: dict[str, dict[str, str]] = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for theme in THEMES:
            tid = theme["id"]
            target_url = f"{BASE_URL}?theme={tid}"

            ctx_d = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5)
            page_d = ctx_d.new_page()
            page_d.goto(target_url, wait_until="networkidle", timeout=30000)
            page_d.evaluate("() => document.fonts.ready")
            page_d.wait_for_function(
                "() => Array.from(document.images).every(img => img.complete && img.naturalWidth > 0)"
            )
            page_d.wait_for_timeout(400)
            desktop_bytes = page_d.screenshot(type="jpeg", quality=88, full_page=False)
            ctx_d.close()

            ctx_m = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
            )
            page_m = ctx_m.new_page()
            page_m.goto(target_url, wait_until="networkidle", timeout=30000)
            page_m.evaluate("() => document.fonts.ready")
            page_m.wait_for_function(
                "() => Array.from(document.images).every(img => img.complete && img.naturalWidth > 0)"
            )
            page_m.wait_for_timeout(400)
            mobile_bytes = page_m.screenshot(type="jpeg", quality=88, full_page=False)
            ctx_m.close()

            shots[tid] = {
                "desktop": to_data_uri(desktop_bytes),
                "mobile": to_data_uri(mobile_bytes),
            }
            print(f"Captured {tid}: desktop={len(desktop_bytes)}B, mobile={len(mobile_bytes)}B")

        browser.close()
    return shots


def render_swatches(palette: list[tuple[str, str]]) -> str:
    items = []
    for label, hex_code in palette:
        items.append(
            f'<div class="swatch-item">'
            f'<span class="swatch-dot" style="background:{hex_code};"></span>'
            f'<span class="swatch-meta"><strong>{html.escape(hex_code)}</strong><small>{html.escape(label)}</small></span>'
            f"</div>"
        )
    return "".join(items)


def build_pdf_html(shots: dict[str, dict[str, str]]) -> str:
    hero_uri = to_data_uri(HERO_IMG.read_bytes()) if HERO_IMG.exists() else ""

    summary_cards = []
    for t in THEMES:
        thumb = shots[t["id"]]["desktop"]
        summary_cards.append(
            f"""
            <article class="summary-card">
              <div class="summary-thumb-wrap">
                <img src="{thumb}" alt="Pratinjau {html.escape(t['name'])}" class="summary-thumb" />
              </div>
              <div class="summary-body">
                <span class="pill">{html.escape(t['num'])}</span>
                <h3>{html.escape(t['name'])}</h3>
                <p class="atmosphere">{html.escape(t['atmosphere'])}</p>
                <p class="font-line"><strong>Tipografi:</strong> {html.escape(t['fonts'])}</p>
                <div class="swatch-grid">{render_swatches(t['palette'])}</div>
              </div>
            </article>
            """
        )

    detail_pages = []
    for idx, t in enumerate(THEMES, start=3):
        d_uri = shots[t["id"]]["desktop"]
        m_uri = shots[t["id"]]["mobile"]
        detail_pages.append(
            f"""
            <section class="pdf-page">
              <header class="page-head">
                <div>
                  <span class="pill">{html.escape(t['num'])}</span>
                  <h2>{html.escape(t['name'])}</h2>
                </div>
                <div class="head-right">
                  <p class="head-desc">{html.escape(t['atmosphere'])}</p>
                  <p class="head-fit">{html.escape(t['fit'])}</p>
                </div>
              </header>

              <div class="detail-grid">
                <div class="detail-left">
                  <div class="browser-frame">
                    <div class="browser-bar">
                      <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                      <span class="url-pill">sevenhavens.gusticahya.com | {html.escape(t['name'])} (Desktop 1440x900)</span>
                    </div>
                    <img src="{d_uri}" alt="Desktop {html.escape(t['name'])}" class="desktop-img" />
                  </div>
                  <div class="spec-strip">
                    <div class="spec-fonts">
                      <span class="spec-label">Pasangan Font</span>
                      <strong>{html.escape(t['fonts'])}</strong>
                    </div>
                    <div class="swatch-row">{render_swatches(t['palette'])}</div>
                  </div>
                </div>

                <div class="detail-right">
                  <div class="phone-frame">
                    <div class="phone-notch">Tampilan Mobile 390x844</div>
                    <img src="{m_uri}" alt="Mobile {html.escape(t['name'])}" class="mobile-img" />
                  </div>
                </div>
              </div>

              <footer class="page-foot">
                <span>Draft konsep - bukan desain final</span>
                <span>Seven Havens Luxury Residence | Halaman {idx} / 6</span>
              </footer>
            </section>
            """
        )

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Pilihan Tampilan Website - Seven Havens Luxury Residence</title>
<style>
  @page {{
    size: A4 landscape;
    margin: 0;
  }}
  * {{
    box-sizing: border-box;
  }}
  html,
  body {{
    margin: 0;
    padding: 0;
    width: 100%;
    font-family: "Segoe UI", Arial, sans-serif;
    color: #1A1916;
    background: #FAF8F4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .pdf-page {{
    width: 100%;
    height: 210mm;
    padding: 12mm 16mm 15mm;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    background: #FAF8F4;
    display: flex;
    flex-direction: column;
  }}
  .pdf-page:last-child {{
    page-break-after: auto;
  }}
  .cover-page {{
    background: #16302B;
    color: #F7F3EA;
    justify-content: center;
    box-shadow: 0 0 0 4mm #16302B;
  }}
  .cover-grid {{
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 12mm;
    align-items: center;
    height: 162mm;
  }}
  .cover-badge {{
    display: inline-block;
    padding: 2mm 4.5mm;
    border: 1px solid rgba(212, 175, 106, 0.72);
    border-radius: 999px;
    color: #E7CFA0;
    font-size: 9.5pt;
    font-weight: 600;
    letter-spacing: 0.04em;
    margin-bottom: 5.5mm;
  }}
  .cover-title {{
    font-family: Georgia, serif;
    font-size: 27pt;
    line-height: 1.16;
    margin: 0 0 5mm;
    color: #FFFFFF;
  }}
  .cover-sub {{
    font-size: 11.5pt;
    line-height: 1.55;
    color: #E2DBD0;
    margin: 0 0 8.5mm;
  }}
  .cover-meta {{
    border-top: 1px solid rgba(247, 243, 234, 0.24);
    padding-top: 5mm;
    font-size: 10.2pt;
    line-height: 1.65;
    color: #F7F3EA;
  }}
  .cover-photo-wrap {{
    border-radius: 4mm;
    overflow: hidden;
    border: 1px solid rgba(212, 175, 106, 0.45);
    height: 128mm;
    background: #0E211E;
    box-shadow: 0 6mm 16mm rgba(0, 0, 0, 0.28);
  }}
  .cover-photo {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }}
  .cover-page .page-foot {{
    color: rgba(247, 243, 234, 0.76);
    border-top-color: rgba(247, 243, 234, 0.2);
  }}
  .page-head {{
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 8mm;
    border-bottom: 1px solid #DCD4C5;
    padding-bottom: 3mm;
    margin-bottom: 4.5mm;
  }}
  .page-head h2 {{
    font-family: Georgia, serif;
    font-size: 18pt;
    margin: 1mm 0 0;
    color: #16302B;
  }}
  .head-right {{
    max-width: 168mm;
    text-align: right;
  }}
  .head-desc {{
    margin: 0;
    font-size: 9.2pt;
    line-height: 1.38;
    color: #3F3B34;
  }}
  .head-fit {{
    margin: 1mm 0 0;
    font-size: 8.3pt;
    line-height: 1.35;
    color: #9C522B;
    font-weight: 600;
  }}
  .pill {{
    display: inline-block;
    padding: 0.9mm 3.2mm;
    border-radius: 999px;
    background: #16302B;
    color: #FFFFFF;
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.03em;
  }}
  .summary-grid {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6mm;
    flex: 1;
    align-items: stretch;
  }}
  .summary-card {{
    background: #FFFFFF;
    border: 1px solid #DCD4C5;
    border-radius: 3mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }}
  .summary-thumb-wrap {{
    height: 53mm;
    background: #EFE9DD;
    border-bottom: 1px solid #DCD4C5;
    overflow: hidden;
  }}
  .summary-thumb {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    display: block;
  }}
  .summary-body {{
    padding: 4mm 4.5mm;
    display: flex;
    flex-direction: column;
    gap: 2.2mm;
    flex: 1;
  }}
  .summary-body h3 {{
    font-family: Georgia, serif;
    font-size: 13pt;
    margin: 0.5mm 0 0;
    color: #16302B;
  }}
  .atmosphere {{
    margin: 0;
    font-size: 8.5pt;
    line-height: 1.42;
    color: #3F3B34;
  }}
  .font-line {{
    margin: 0;
    font-size: 8.2pt;
    color: #524D44;
  }}
  .swatch-grid {{
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.8mm 2.5mm;
    margin-top: auto;
    padding-top: 2.2mm;
    border-top: 1px solid #EFE9DD;
  }}
  .swatch-item {{
    display: flex;
    align-items: center;
    gap: 1.8mm;
  }}
  .swatch-dot {{
    width: 5mm;
    height: 5mm;
    border-radius: 1mm;
    border: 1px solid rgba(26, 25, 22, 0.25);
    flex-shrink: 0;
  }}
  .swatch-meta {{
    display: flex;
    flex-direction: column;
    line-height: 1.15;
  }}
  .swatch-meta strong {{
    font-size: 7.5pt;
    color: #1A1916;
  }}
  .swatch-meta small {{
    font-size: 6.8pt;
    color: #524D44;
  }}
  .detail-grid {{
    display: grid;
    grid-template-columns: 186mm 73mm;
    gap: 6mm;
    flex: 1;
    align-items: start;
  }}
  .detail-left {{
    display: flex;
    flex-direction: column;
    gap: 3.8mm;
  }}
  .browser-frame {{
    background: #FFFFFF;
    border: 1px solid #CFC7B8;
    border-radius: 3mm;
    overflow: hidden;
    box-shadow: 0 3mm 8mm rgba(22, 48, 43, 0.08);
  }}
  .browser-bar {{
    background: #EFE9DD;
    padding: 1.6mm 3mm;
    display: flex;
    align-items: center;
    gap: 1.5mm;
    border-bottom: 1px solid #DCD4C5;
  }}
  .dot {{
    width: 2.1mm;
    height: 2.1mm;
    border-radius: 50%;
    background: #B9B0A0;
    display: inline-block;
  }}
  .url-pill {{
    margin-left: 2mm;
    font-size: 7.4pt;
    color: #524D44;
  }}
  .desktop-img {{
    width: 100%;
    height: 111mm;
    object-fit: cover;
    object-position: top;
    display: block;
  }}
  .spec-strip {{
    background: #FFFFFF;
    border: 1px solid #DCD4C5;
    border-radius: 2.5mm;
    padding: 2.8mm 4mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4mm;
  }}
  .spec-fonts {{
    display: flex;
    flex-direction: column;
    gap: 0.5mm;
    min-width: 62mm;
  }}
  .spec-label {{
    font-size: 7pt;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #524D44;
  }}
  .spec-fonts strong {{
    font-size: 8.4pt;
    color: #16302B;
  }}
  .swatch-row {{
    display: flex;
    flex-wrap: wrap;
    gap: 2.6mm;
  }}
  .detail-right {{
    display: flex;
    justify-content: center;
  }}
  .phone-frame {{
    width: 68mm;
    background: #1A1916;
    border-radius: 6mm;
    padding: 2.4mm;
    box-shadow: 0 4mm 10mm rgba(0, 0, 0, 0.14);
  }}
  .phone-notch {{
    text-align: center;
    color: #DCD4C5;
    font-size: 7pt;
    padding-bottom: 1.4mm;
  }}
  .mobile-img {{
    width: 100%;
    height: 135mm;
    object-fit: cover;
    object-position: top;
    border-radius: 3.8mm;
    display: block;
  }}
  .rec-box {{
    background: #FFFFFF;
    border: 2px dashed #9C522B;
    border-radius: 3.5mm;
    padding: 12mm 10mm;
    margin: 4mm 0 6mm;
    text-align: center;
  }}
  .rec-placeholder {{
    font-family: Georgia, serif;
    font-size: 16pt;
    font-weight: 700;
    color: #9C522B;
    margin: 0 0 3mm;
  }}
  .rec-sub {{
    margin: 0;
    font-size: 10pt;
    color: #524D44;
  }}
  .note-banner {{
    background: #EAE3D2;
    border-left: 4px solid #16302B;
    padding: 4mm 5mm;
    border-radius: 2mm;
    font-size: 10.5pt;
    font-weight: 600;
    color: #16302B;
    margin-bottom: 6mm;
  }}
  .steps-row {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5mm;
  }}
  .step-card {{
    background: #FFFFFF;
    border: 1px solid #DCD4C5;
    border-radius: 2.5mm;
    padding: 4mm;
  }}
  .step-card h4 {{
    margin: 0 0 1.5mm;
    font-size: 10pt;
    color: #16302B;
  }}
  .step-card p {{
    margin: 0;
    font-size: 8.8pt;
    line-height: 1.45;
    color: #524D44;
  }}
  .page-foot {{
    position: absolute;
    left: 16mm;
    right: 16mm;
    bottom: 7mm;
    padding-top: 2.5mm;
    border-top: 1px solid #DCD4C5;
    display: flex;
    justify-content: space-between;
    font-size: 8pt;
    color: #524D44;
  }}
</style>
</head>
<body>
  <section class="pdf-page cover-page">
    <div class="cover-grid">
      <div>
        <span class="cover-badge">Draft konsep awal</span>
        <h1 class="cover-title">Pilihan Tampilan Website - Seven Havens Luxury Residence</h1>
        <p class="cover-sub">
          Tiga arah visual yang disiapkan agar Seven Havens tampil meyakinkan di mata tamu langsung
          dan mendorong reservasi tanpa potongan komisi OTA. Struktur halaman, galeri kamar, info fasilitas,
          dan alur WhatsApp tetap sama di seluruh pilihan.
        </p>
        <div class="cover-meta">
          <div><strong>Disusun oleh:</strong> Gusti Cahya</div>
          <div><strong>Portofolio:</strong> gusticahya.com</div>
          <div><strong>Properti:</strong> Seven Havens Luxury Residence (Selong Belanak, Lombok Tengah)</div>
        </div>
      </div>
      <div class="cover-photo-wrap">
        <img src="{hero_uri}" alt="Seven Havens Luxury Residence Selong Belanak" class="cover-photo" />
      </div>
    </div>
    <footer class="page-foot">
      <span>Draft konsep - bukan desain final</span>
      <span>Halaman 1 / 6</span>
    </footer>
  </section>

  <section class="pdf-page">
    <header class="page-head">
      <div>
        <span class="pill">Ringkasan Perbandingan</span>
        <h2>Tiga Pilihan Gaya Visual</h2>
      </div>
      <div class="head-right">
        <p class="head-desc">
          Seluruh pilihan memakai tata letak dan fitur direct booking yang identik; perbedaannya hanya pada warna, tipografi, dan suasana.
        </p>
      </div>
    </header>
    <div class="summary-grid">
      {"".join(summary_cards)}
    </div>
    <footer class="page-foot">
      <span>Draft konsep - bukan desain final</span>
      <span>Seven Havens Luxury Residence | Halaman 2 / 6</span>
    </footer>
  </section>

  {"".join(detail_pages)}

  <section class="pdf-page">
    <header class="page-head">
      <div>
        <span class="pill">Langkah Berikutnya</span>
        <h2>Rekomendasi kami</h2>
      </div>
      <div class="head-right">
        <p class="head-desc">Seven Havens Luxury Residence - Selong Belanak, Lombok Tengah</p>
      </div>
    </header>

    <div class="rec-box">
      <p class="rec-placeholder">[ISI REKOMENDASI DI SINI]</p>
      <p class="rec-sub">
        Diisi setelah sesi wawancara bersama tim Seven Havens untuk mengunci arah visual yang paling tepat sasaran.
      </p>
    </div>

    <div class="note-banner">
      Ini titik awal; detail disesuaikan setelah kesepakatan.
    </div>

    <div class="steps-row">
      <div class="step-card">
        <h4>1. Pilih Arah Visual</h4>
        <p>Menentukan satu gaya warna dan tipografi yang paling pas dengan karakter tamu Seven Havens.</p>
      </div>
      <div class="step-card">
        <h4>2. Masuk Konten Resmi</h4>
        <p>Mengganti materi demo dengan foto resmi terbaru, daftar unit lengkap, dan tarif direct booking.</p>
      </div>
      <div class="step-card">
        <h4>3. Tayang &amp; Terima Reservasi</h4>
        <p>Website siap online dengan alur cek ketersediaan yang langsung masuk ke WhatsApp reservasi.</p>
      </div>
    </div>

    <footer class="page-foot">
      <span>Draft konsep - bukan desain final</span>
      <span>Seven Havens Luxury Residence | Halaman 6 / 6</span>
    </footer>
  </section>
</body>
</html>
"""


def main() -> None:
    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    print(f"Menjalankan server produksi Next.js di port {PORT}...")
    server_proc = subprocess.Popen(
        ["npm.cmd", "run", "start", "--", "-p", str(PORT)],
        cwd=str(ROOT_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        if not wait_for_server(BASE_URL, timeout_sec=35):
            raise RuntimeError(f"Server Next.js gagal merespons di {BASE_URL}")

        shots = capture_screenshots()
        pdf_html = build_pdf_html(shots)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            page.set_content(pdf_html, wait_until="load")
            page.pdf(
                path=str(OUT_PDF),
                format="A4",
                landscape=True,
                print_background=True,
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
            )
            browser.close()
        size_bytes = OUT_PDF.stat().st_size
        print(f"PDF_CREATED: {OUT_PDF} | size={size_bytes} bytes ({size_bytes / 1024 / 1024:.2f} MB)")
        if size_bytes > 5 * 1024 * 1024:
            print("WARNING: PDF exceeds 5 MB limit!", file=sys.stderr)
            sys.exit(1)
    finally:
        server_proc.terminate()
        try:
            server_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server_proc.kill()


if __name__ == "__main__":
    main()
