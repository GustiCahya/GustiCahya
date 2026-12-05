"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  DIRECT_VS_OTA_ROWS,
  HERO_IMAGE_URL,
  HOTEL_VILLA_CONFIG,
  PROPERTY_AMENITIES,
  RESIDENCE_UNITS,
  buildHotelWhatsAppUrl,
  formatRupiah,
  type VillaCategory,
} from "./aerisData";
import styles from "./demo-hotel-villa.module.css";

const CATEGORY_OPTIONS: { id: VillaCategory; label: string }[] = [
  { id: "all", label: "Semua Unit" },
  { id: "villa", label: "Hilltop Villa" },
  { id: "penthouse", label: "Sky Penthouse" },
  { id: "pavilion", label: "Ocean Pavilion" },
];

export default function DemoHotelVillaPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<VillaCategory>("all");

  const [selectedUnitId, setSelectedUnitId] = useState(RESIDENCE_UNITS[0].id);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [preparedSummary, setPreparedSummary] = useState<string | null>(null);
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);

  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const visibleUnits =
    categoryFilter === "all"
      ? RESIDENCE_UNITS
      : RESIDENCE_UNITS.filter((unit) => unit.category === categoryFilter);

  const selectedUnit =
    RESIDENCE_UNITS.find((u) => u.id === selectedUnitId) ?? RESIDENCE_UNITS[0];

  function computeNights(): number {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
    return diffDays > 0 ? diffDays : 0;
  }

  function handleSelectUnit(unitId: string) {
    setSelectedUnitId(unitId);
    setPreparedSummary(null);
    setPreparedWaUrl(null);
    document.getElementById("reservasi")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!guestName.trim() || !guestPhone.trim()) {
      setFormError("Mohon lengkapi nama tamu dan nomor WhatsApp aktif.");
      return;
    }

    const nights = computeNights();
    if (checkIn && checkOut && nights <= 0) {
      setFormError("Tanggal check-out harus setelah tanggal check-in.");
      return;
    }

    const activeNights = nights > 0 ? nights : 1;
    const totalDirect = selectedUnit.directRate * activeNights;
    const totalSavings =
      (selectedUnit.otaRate - selectedUnit.directRate) * activeNights;

    const message = [
      `Halo tim reservasi ${HOTEL_VILLA_CONFIG.brand},`,
      `Saya ingin cek ketersediaan direct booking:`,
      `- Unit: ${selectedUnit.name}`,
      `- Check-in: ${checkIn || "Fleksibel"} | Check-out: ${checkOut || "Fleksibel"} (${activeNights} malam)`,
      `- Jumlah tamu: ${guests} orang`,
      `- Nama tamu: ${guestName.trim()}`,
      `- WhatsApp: ${guestPhone.trim()}`,
      notes.trim() ? `- Catatan: ${notes.trim()}` : null,
      `Estimasi Direct Rate: ${formatRupiah(totalDirect)} (hemat ${formatRupiah(totalSavings)} dibanding OTA).`,
    ]
      .filter(Boolean)
      .join("\n");

    setPreparedSummary(message);
    setPreparedWaUrl(buildHotelWhatsAppUrl(message));
  }

  const quickWaUrl = buildHotelWhatsAppUrl(
    `Halo tim reservasi ${HOTEL_VILLA_CONFIG.brand}, saya ingin menanyakan ketersediaan kamar dan harga direct booking.`
  );

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Langsung ke konten utama
      </a>

      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <a href="#top" className={styles.brandLink}>
            <span className={styles.brandMark} aria-hidden="true">
              A
            </span>
            <span>
              <span className={styles.brandName}>{HOTEL_VILLA_CONFIG.brand}</span>
              <span className={styles.brandSub}>{HOTEL_VILLA_CONFIG.location}</span>
            </span>
          </a>

          <nav className={styles.navDesktop} aria-label="Navigasi utama">
            <a href="#koleksi" className={styles.navLink}>
              Koleksi Villa
            </a>
            <a href="#direct-benefit" className={styles.navLink}>
              Direct vs OTA
            </a>
            <a href="#reservasi" className={styles.navLink}>
              Cek Ketersediaan
            </a>
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnPrimary}
            >
              Booking via WhatsApp
            </a>
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            className={styles.menuButton}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-hotel"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? "Tutup" : "Menu"}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-hotel"
            className={styles.mobileDrawer}
            aria-label="Navigasi mobile"
          >
            <a
              href="#koleksi"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Koleksi Villa
            </a>
            <a
              href="#direct-benefit"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Keunggulan Direct Booking
            </a>
            <a
              href="#reservasi"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Cek Ketersediaan
            </a>
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnPrimary}
            >
              Booking via WhatsApp
            </a>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section id="top" className={styles.heroSection}>
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div>
              <span className={styles.eyebrow}>
                Direct Booking Hotel &amp; Villa • 0% Komisi OTA
              </span>
              <h1 className={styles.heroTitle}>
                Pesan Langsung Villa &amp; Suite dengan Harga Terbaik Tanpa Potongan OTA.
              </h1>
              <p className={styles.heroLead}>
                Tamu mendapatkan harga lebih hemat lengkap dengan sarapan harian dan
                konfirmasi cepat, sementara properti menerima reservasi langsung ke
                WhatsApp tanpa potongan komisi pihak ketiga.
              </p>

              <div className={styles.heroActions}>
                <a href="#reservasi" className={styles.btnPrimary}>
                  Cek Ketersediaan &amp; Tarif
                </a>
                <a href="#koleksi" className={styles.btnSecondary}>
                  Lihat Koleksi Unit
                </a>
              </div>

              <div className={styles.heroMetrics}>
                <div>
                  <span className={styles.metricValue}>15-18%</span>
                  <span className={styles.metricLabel}>Lebih hemat dari OTA</span>
                </div>
                <div>
                  <span className={styles.metricValue}>&lt; 10 Mnt</span>
                  <span className={styles.metricLabel}>Respons WhatsApp reservasi</span>
                </div>
                <div>
                  <span className={styles.metricValue}>0%</span>
                  <span className={styles.metricLabel}>Komisi per booking</span>
                </div>
              </div>
            </div>

            <div className={styles.heroMediaCard}>
              <img
                src={HERO_IMAGE_URL}
                alt="Pemandangan rooftop infinity pool dan private villa AERIS Sky Homes saat golden hour"
                className={styles.heroImage}
              />
              <div className={styles.heroMediaCaption}>
                <div>
                  <span className={styles.captionTitle}>
                    Best Direct Rate Guarantee
                  </span>
                  <span className={styles.captionSub}>
                    Termasuk sarapan harian &amp; antar-jemput bandara
                  </span>
                </div>
                <span className={styles.captionBadge}>Konfirmasi Instan</span>
              </div>
            </div>
          </div>
        </section>

        <section id="koleksi" className={`${styles.section} ${styles.sectionSand}`}>
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Pilihan Suite &amp; Private Villa</h2>
                <p className={styles.sectionLead}>
                  Bandingkan tarif direct booking di website resmi terhadap harga rata-rata
                  platform OTA, lalu pilih unit untuk langsung reservasi via WhatsApp.
                </p>
              </div>

              <div className={styles.filterGroup} role="group" aria-label="Filter tipe unit">
                {CATEGORY_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`${styles.filterTab} ${
                      categoryFilter === option.id ? styles.filterTabActive : ""
                    }`}
                    onClick={() => setCategoryFilter(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.unitGrid}>
              {visibleUnits.map((unit) => {
                const savings = unit.otaRate - unit.directRate;
                return (
                  <article key={unit.id} className={styles.unitCard}>
                    <div className={styles.unitImageWrap}>
                      <img
                        src={unit.imageUrl}
                        alt={unit.imageAlt}
                        className={styles.unitImage}
                      />
                      <span className={styles.unitCategoryTag}>{unit.categoryLabel}</span>
                    </div>

                    <div className={styles.unitBody}>
                      <div className={styles.unitMeta}>
                        <span>{unit.capacity}</span>
                        <span>•</span>
                        <span>{unit.area}</span>
                      </div>
                      <h3 className={styles.unitTitle}>{unit.name}</h3>
                      <p className={styles.unitTagline}>{unit.tagline}</p>

                      <ul className={styles.highlightList}>
                        {unit.highlights.map((item) => (
                          <li key={item} className={styles.highlightItem}>
                            {item}
                          </li>
                        ))}
                      </ul>

                      <div className={styles.unitFooter}>
                        <div>
                          <span className={styles.rateOta}>
                            OTA: {formatRupiah(unit.otaRate)}/malam
                          </span>
                          <span className={styles.rateDirect}>
                            {formatRupiah(unit.directRate)} / malam
                          </span>
                          <span className={styles.rateNote}>
                            Hemat {formatRupiah(savings)} per malam
                          </span>
                        </div>

                        <button
                          type="button"
                          className={styles.btnPrimary}
                          onClick={() => handleSelectUnit(unit.id)}
                        >
                          Pilih Unit Ini
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="direct-benefit" className={styles.section}>
          <div className={`${styles.container} ${styles.twoColGrid}`}>
            <div>
              <h2 className={styles.sectionTitle}>
                Direct Booking vs Platform OTA
              </h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.5rem" }}>
                Website hotel dan villa bukan sekadar profil digital, melainkan jalur
                reservasi utama agar margin kamar tetap utuh dan komunikasi tamu lebih cepat.
              </p>

              <div className={styles.tableWrap}>
                <table className={styles.compareTable}>
                  <thead>
                    <tr>
                      <th>Aspek</th>
                      <th>Website Direct WA</th>
                      <th>Platform OTA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DIRECT_VS_OTA_ROWS.map((row) => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        <td className={styles.compareDirectCell}>{row.direct}</td>
                        <td>{row.ota}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 className={styles.sectionTitle}>Fasilitas &amp; Layanan Tamu</h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.5rem" }}>
                Setiap pemesanan langsung otomatis terhubung dengan tim concierge kami.
              </p>
              <div className={styles.amenityGrid}>
                {PROPERTY_AMENITIES.map((amenity) => (
                  <div key={amenity.id} className={styles.amenityCard}>
                    <h3 className={styles.amenityTitle}>{amenity.title}</h3>
                    <p className={styles.amenityDetail}>{amenity.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="reservasi" className={`${styles.section} ${styles.sectionSand}`}>
          <div className={styles.container}>
            <div className={styles.bookingCard}>
              <h2 className={styles.sectionTitle}>Cek Ketersediaan &amp; Direct Booking</h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.5rem" }}>
                Isi rencana menginap Anda di bawah ini. Sistem akan menyiapkan ringkasan
                tarif direct booking beserta estimasi penghematan untuk langsung dikirim
                ke WhatsApp reservasi.
              </p>

              <form onSubmit={handleBookingSubmit} noValidate>
                <div className={styles.formGrid}>
                  <div className={styles.fieldFull}>
                    <label htmlFor="unit-select" className={styles.fieldLabel}>
                      Pilihan Villa / Suite
                    </label>
                    <select
                      id="unit-select"
                      className={styles.select}
                      value={selectedUnitId}
                      onChange={(e) => setSelectedUnitId(e.target.value)}
                    >
                      {RESIDENCE_UNITS.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name} ({formatRupiah(unit.directRate)}/malam)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="checkin-date" className={styles.fieldLabel}>
                      Tanggal Check-in
                    </label>
                    <input
                      id="checkin-date"
                      type="date"
                      className={styles.input}
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="checkout-date" className={styles.fieldLabel}>
                      Tanggal Check-out
                    </label>
                    <input
                      id="checkout-date"
                      type="date"
                      className={styles.input}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="guest-name" className={styles.fieldLabel}>
                      Nama Lengkap *
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      placeholder="Contoh: Ibu Rina Hartono"
                      className={styles.input}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="guest-phone" className={styles.fieldLabel}>
                      Nomor WhatsApp *
                    </label>
                    <input
                      id="guest-phone"
                      type="tel"
                      placeholder="0812-xxxx-xxxx"
                      className={styles.input}
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="guest-count" className={styles.fieldLabel}>
                      Jumlah Tamu
                    </label>
                    <select
                      id="guest-count"
                      className={styles.select}
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                    >
                      <option value="1">1 Tamu</option>
                      <option value="2">2 Tamu</option>
                      <option value="4">3 - 4 Tamu</option>
                      <option value="6">5 - 6 Tamu</option>
                    </select>
                  </div>

                  <div className={styles.fieldFull}>
                    <label htmlFor="booking-notes" className={styles.fieldLabel}>
                      Permintaan Tambahan (Opsional)
                    </label>
                    <textarea
                      id="booking-notes"
                      className={styles.textarea}
                      placeholder="Contoh: Butuh penjemputan bandara, extra bed, atau setup makan malam senja."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                {formError && <p className={styles.errorText}>{formError}</p>}

                <div style={{ marginTop: "1.25rem", display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                  <button type="submit" className={styles.btnPrimary}>
                    Siapkan Pesan Reservasi WA
                  </button>
                  <a
                    href={quickWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondary}
                  >
                    Chat Admin Langsung
                  </a>
                </div>
              </form>

              {preparedSummary && preparedWaUrl && (
                <div className={styles.summaryBox} role="status">
                  <p className={styles.summaryTitle}>
                    Ringkasan Reservasi Siap Dikirim
                  </p>
                  <p className={styles.summaryText}>{preparedSummary}</p>
                  <a
                    href={preparedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnPrimary}
                  >
                    Buka WhatsApp Reservasi Sekarang
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <div>
            <p className={styles.footerBrand}>{HOTEL_VILLA_CONFIG.brand}</p>
            <p className={styles.footerMeta}>
              Check-in {HOTEL_VILLA_CONFIG.checkInTime} | Check-out{" "}
              {HOTEL_VILLA_CONFIG.checkOutTime} | WhatsApp{" "}
              {HOTEL_VILLA_CONFIG.whatsappDisplay}
            </p>
          </div>

          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
            <span className={styles.footerMeta}>
              Demo Website Hotel &amp; Villa oleh Gusti Cahya
            </span>
            <Link href="/" className={styles.footerLink}>
              Kembali ke Portofolio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
