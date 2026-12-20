"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  DIRECT_VS_OTA_ROWS,
  HERO_IMAGE_URL,
  PROPERTY_AMENITIES,
  buildHotelWhatsAppUrl,
  formatRupiah,
  type VillaCategory,
} from "./aerisData";
import {
  addBooking,
  getSeedStore,
  getStore,
  subscribeStore,
} from "./hotelVillaStore";
import styles from "./demo-hotel-villa.module.css";

const CATEGORY_OPTIONS: { id: VillaCategory; label: string }[] = [
  { id: "all", label: "Semua Unit" },
  { id: "villa", label: "Hilltop Villa" },
  { id: "penthouse", label: "Sky Penthouse" },
  { id: "pavilion", label: "Ocean Pavilion" },
];

export default function DemoHotelVillaPage() {
  const store = useSyncExternalStore(subscribeStore, getStore, getSeedStore);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<VillaCategory>("all");

  const [selectedUnitId, setSelectedUnitId] = useState(store.units[0].id);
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

  const units = store.units;
  const config = store.config;

  const visibleUnits =
    categoryFilter === "all"
      ? units
      : units.filter((unit) => unit.category === categoryFilter);

  const selectedUnit =
    units.find((u) => u.id === selectedUnitId) ??
    units.find((u) => u.availability === "available") ??
    units[0];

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

  function handleHeroBarSubmit(e: FormEvent) {
    e.preventDefault();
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

    if (selectedUnit.availability !== "available") {
      setFormError("Unit yang dipilih sedang penuh atau dalam perawatan. Silakan pilih unit lain.");
      return;
    }

    const activeNights = nights > 0 ? nights : 1;
    const totalDirect = selectedUnit.directRate * activeNights;
    const totalSavings =
      (selectedUnit.otaRate - selectedUnit.directRate) * activeNights;

    const { created } = addBooking({
      unitId: selectedUnit.id,
      unitName: selectedUnit.name,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      checkIn: checkIn || "Fleksibel",
      checkOut: checkOut || "Fleksibel",
      nights: activeNights,
      guests: Number(guests) || 2,
      totalDirect,
      totalSavings,
      notes: notes.trim(),
    });

    const message = [
      `Halo tim reservasi ${config.brand},`,
      `Saya ingin cek ketersediaan direct booking (Kode: ${created.code}):`,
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
    setPreparedWaUrl(buildHotelWhatsAppUrl(message, config.whatsappNumber));
  }

  const quickWaUrl = buildHotelWhatsAppUrl(
    `Halo tim reservasi ${config.brand}, saya ingin menanyakan ketersediaan kamar dan harga direct booking.`,
    config.whatsappNumber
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
              <span className={styles.brandName}>{config.brand}</span>
              <span className={styles.brandSub}>{config.location}</span>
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
            <Link href="/demo-hotel-villa/admin" className={styles.navLink}>
              Panel Admin
            </Link>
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
              Direct vs OTA
            </a>
            <a
              href="#reservasi"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Cek Ketersediaan
            </a>
            <Link
              href="/demo-hotel-villa/admin"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Panel Admin
            </Link>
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
        <section id="top" className={styles.heroBleed}>
          <img
            src={HERO_IMAGE_URL}
            alt="Rooftop infinity pool dan private villa AERIS Sky Homes saat senja"
            className={styles.heroBgImage}
          />
          <div className={styles.heroScrim} aria-hidden="true" />

          <div className={styles.heroOverlayContent}>
            <div className={styles.container}>
              <h1 className={styles.heroTitle}>
                Pesan Langsung Villa &amp; Suite Tanpa Potongan Komisi OTA.
              </h1>
              <p className={styles.heroLead}>
                Tarif lebih hemat 15-18% lengkap dengan sarapan harian dan antar-jemput
                bandara, langsung terhubung ke meja reservasi WhatsApp properti.
              </p>

              <form onSubmit={handleHeroBarSubmit} className={styles.bookingBar}>
                <div>
                  <label htmlFor="hero-unit" className={styles.barLabel}>
                    Pilihan Unit
                  </label>
                  <select
                    id="hero-unit"
                    className={styles.barSelect}
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                  >
                    {units.map((unit) => (
                      <option
                        key={unit.id}
                        value={unit.id}
                        disabled={unit.availability !== "available"}
                      >
                        {unit.name} ({formatRupiah(unit.directRate)}/mlm)
                        {unit.availability !== "available" ? " [Penuh]" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="hero-checkin" className={styles.barLabel}>
                    Check-in
                  </label>
                  <input
                    id="hero-checkin"
                    type="date"
                    className={styles.barInput}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="hero-checkout" className={styles.barLabel}>
                    Check-out
                  </label>
                  <input
                    id="hero-checkout"
                    type="date"
                    className={styles.barInput}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="hero-guests" className={styles.barLabel}>
                    Tamu
                  </label>
                  <select
                    id="hero-guests"
                    className={styles.barSelect}
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                  >
                    <option value="1">1 Tamu</option>
                    <option value="2">2 Tamu</option>
                    <option value="4">3 - 4 Tamu</option>
                    <option value="6">5 - 6 Tamu</option>
                  </select>
                </div>

                <button type="submit" className={styles.btnPrimary}>
                  Cek Tarif Direct
                </button>
              </form>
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
                  platform OTA, lalu pilih unit untuk melanjutkan ke reservasi WhatsApp.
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
              {visibleUnits.map((unit, index) => {
                const savings = unit.otaRate - unit.directRate;
                const isFeatured = index === 0 && categoryFilter === "all";
                return (
                  <article
                    key={unit.id}
                    className={`${styles.unitCard} ${
                      isFeatured ? styles.unitCardFeatured : ""
                    }`}
                  >
                    <div className={styles.unitImageWrap}>
                      <img
                        src={unit.imageUrl}
                        alt={unit.imageAlt}
                        className={styles.unitImage}
                      />
                      <span className={styles.unitCategoryTag}>{unit.categoryLabel}</span>
                      {unit.availability !== "available" && (
                        <span className={styles.unitStatusTag}>
                          {unit.availability === "full" ? "Penuh" : "Maintenance"}
                        </span>
                      )}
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
                          disabled={unit.availability !== "available"}
                          onClick={() => handleSelectUnit(unit.id)}
                        >
                          {unit.availability === "available"
                            ? "Pilih Unit Ini"
                            : "Tidak Tersedia"}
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
              <h2 className={styles.sectionTitle}>Direct Booking vs Platform OTA</h2>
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
              <p className={styles.sectionLead} style={{ marginBottom: "1.25rem" }}>
                Setiap pemesanan langsung otomatis terhubung dengan tim concierge kami.
              </p>
              <div className={styles.amenityList}>
                {PROPERTY_AMENITIES.map((amenity) => (
                  <div key={amenity.id} className={styles.amenityRow}>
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
                Lengkapi detail kontak Anda. Sistem akan menghitung estimasi tarif direct
                booking dan penghematan untuk langsung dikirim ke WhatsApp reservasi.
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
                      {units.map((unit) => (
                        <option
                          key={unit.id}
                          value={unit.id}
                          disabled={unit.availability !== "available"}
                        >
                          {unit.name} ({formatRupiah(unit.directRate)}/malam)
                          {unit.availability !== "available" ? " [Tidak Tersedia]" : ""}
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
                  <p className={styles.summaryTitle}>Ringkasan Reservasi Siap Dikirim</p>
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
            <p className={styles.footerBrand}>{config.brand}</p>
            <p className={styles.footerMeta}>
              Check-in {config.checkInTime} | Check-out {config.checkOutTime} | WhatsApp{" "}
              {config.whatsappDisplay}
            </p>
          </div>

          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
            <span className={styles.footerMeta}>
              Demo Website Hotel &amp; Villa oleh Gusti Cahya
            </span>
            <Link href="/demo-hotel-villa/admin" className={styles.footerLink}>
              Panel Admin Demo
            </Link>
            <Link href="/" className={styles.footerLink}>
              Kembali ke Portofolio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
