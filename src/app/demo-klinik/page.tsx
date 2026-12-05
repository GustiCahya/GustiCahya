"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CLINIC_CONFIG,
  DOCTORS,
  OPERATING_HOURS,
  SCHEDULES,
  SERVICES,
  buildWhatsAppUrl,
  type PoliId,
} from "./clinicData";
import styles from "./demo-klinik.module.css";

type FilterOption = "semua" | PoliId;

export default function DemoKlinikPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeServiceId, setActiveServiceId] = useState<PoliId>("poli-umum");
  const [scheduleFilter, setScheduleFilter] = useState<FilterOption>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [selectedPoli, setSelectedPoli] = useState<PoliId>("poli-umum");
  const [visitDate, setVisitDate] = useState("");
  const [complaint, setComplaint] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);
  const [preparedSummary, setPreparedSummary] = useState<string | null>(null);

  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const activeService =
    SERVICES.find((s) => s.id === activeServiceId) ?? SERVICES[0];
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDoctors = DOCTORS.filter((doc) => {
    const matchesPoli =
      scheduleFilter === "semua" || doc.poliId === scheduleFilter;
    const matchesQuery =
      !normalizedQuery ||
      doc.name.toLowerCase().includes(normalizedQuery) ||
      doc.role.toLowerCase().includes(normalizedQuery) ||
      doc.poliLabel.toLowerCase().includes(normalizedQuery);
    return matchesPoli && matchesQuery;
  });

  const filteredSchedules = SCHEDULES.filter((row) => {
    const matchesPoli =
      scheduleFilter === "semua" || row.poliId === scheduleFilter;
    const matchesQuery =
      !normalizedQuery ||
      row.doctorName.toLowerCase().includes(normalizedQuery) ||
      row.poliLabel.toLowerCase().includes(normalizedQuery) ||
      row.day.toLowerCase().includes(normalizedQuery);
    return matchesPoli && matchesQuery;
  });

  function handleRefreshSchedule() {
    setScheduleError(null);
    setScheduleLoading(true);
    window.setTimeout(() => {
      setScheduleLoading(false);
    }, 350);
  }

  function handleResetScheduleFilter() {
    setScheduleFilter("semua");
    setSearchQuery("");
    setScheduleError(null);
  }

  function handlePoliSelectForForm(poliId: PoliId) {
    setSelectedPoli(poliId);
    const formEl = document.getElementById("daftar");
    formEl?.scrollIntoView({ behavior: "smooth" });
  }

  function handleBookingSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = patientName.trim();
    const trimmedPhone = patientPhone.trim().replace(/\s+/g, "");

    if (trimmedName.length < 2) {
      setFormError("Nama pasien wajib diisi minimal 2 huruf.");
      return;
    }

    if (!/^[0-9+]{9,15}$/.test(trimmedPhone)) {
      setFormError(
        "Nomor WhatsApp harus berupa 9 sampai 15 digit angka (contoh: 081234567890)."
      );
      return;
    }

    if (!visitDate) {
      setFormError("Pilih tanggal rencana kunjungan terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    const poliName =
      SERVICES.find((s) => s.id === selectedPoli)?.name ?? "Poli Umum";
    const summaryText = [
      `Halo admin ${CLINIC_CONFIG.name}, saya ingin mendaftar kunjungan:`,
      `Nama: ${trimmedName}`,
      `No. WhatsApp: ${trimmedPhone}`,
      `Poli tujuan: ${poliName}`,
      `Tanggal rencana: ${visitDate}`,
      complaint.trim() ? `Keluhan singkat: ${complaint.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    window.setTimeout(() => {
      setPreparedSummary(summaryText);
      setPreparedWaUrl(buildWhatsAppUrl(summaryText));
      setIsSubmitting(false);
    }, 250);
  }

  const directWaUrl = buildWhatsAppUrl(
    `Halo admin ${CLINIC_CONFIG.name}, saya ingin menanyakan jadwal praktik dan pendaftaran pasien.`
  );

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Lewati ke konten utama
      </a>

      <div className={styles.demoBanner}>
        <div className={`${styles.container} ${styles.demoBannerInner}`}>
          <p>
            {CLINIC_CONFIG.demoMarker}: Seluruh profil dokter dan alamat di halaman ini adalah contoh placeholder.
          </p>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <a href="#daftar" className={styles.demoBannerLink}>
              Coba alur pendaftaran
            </a>
            <Link href="/" className={styles.demoBannerLink}>
              Kembali ke portofolio
            </Link>
          </div>
        </div>
      </div>

      <div className={styles.clinicStatusBar}>
        <div className={`${styles.container} ${styles.clinicStatusInner}`}>
          <span>Praktek Dokter Umum, Poli Gigi &amp; Laboratorium</span>
          <span>Senin - Jumat 08.00 - 20.00 WIB | WA {CLINIC_CONFIG.whatsappDisplay}</span>
        </div>
      </div>

      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <a href="#main-content" className={styles.brandTitle}>
            {CLINIC_CONFIG.name}
          </a>

          <nav aria-label="Navigasi utama" className={styles.desktopNav}>
            <a href="#layanan" className={styles.navLink}>
              Layanan
            </a>
            <a href="#dokter" className={styles.navLink}>
              Dokter
            </a>
            <a href="#jadwal" className={styles.navLink}>
              Jadwal Praktik
            </a>
            <a href="#lokasi" className={styles.navLink}>
              Lokasi &amp; Jam Buka
            </a>
            <a href="#daftar" className={styles.btnPrimary}>
              Daftar Kunjungan
            </a>
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            className={styles.mobileMenuBtn}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <span>{mobileMenuOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Navigasi mobile"
            className={styles.mobileDrawer}
          >
            <ul className={styles.mobileDrawerList}>
              <li>
                <a
                  href="#layanan"
                  onClick={() => setMobileMenuOpen(false)}
                  className={styles.mobileDrawerLink}
                >
                  Layanan Poli
                </a>
              </li>
              <li>
                <a
                  href="#dokter"
                  onClick={() => setMobileMenuOpen(false)}
                  className={styles.mobileDrawerLink}
                >
                  Tim Dokter
                </a>
              </li>
              <li>
                <a
                  href="#jadwal"
                  onClick={() => setMobileMenuOpen(false)}
                  className={styles.mobileDrawerLink}
                >
                  Jadwal Praktik
                </a>
              </li>
              <li>
                <a
                  href="#lokasi"
                  onClick={() => setMobileMenuOpen(false)}
                  className={styles.mobileDrawerLink}
                >
                  Lokasi &amp; Jam Buka
                </a>
              </li>
              <li style={{ paddingTop: "0.5rem" }}>
                <a
                  href="#daftar"
                  onClick={() => setMobileMenuOpen(false)}
                  className={styles.btnPrimary}
                  style={{ width: "100%" }}
                >
                  Daftar Kunjungan via WhatsApp
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        <section className={styles.heroSection}>
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div style={{ minWidth: 0 }}>
              <h1 className={styles.heroTitle}>
                Pemeriksaan keluarga yang rapi, jadwal dokter jelas, dan pendaftaran langsung lewat WhatsApp.
              </h1>
              <p className={styles.heroLead}>
                Calon pasien bisa mengecek layanan yang tersedia, melihat jam praktik dokter hari ini, lalu mengirim rencana kunjungan tanpa harus menunggu balasan telepon yang lama.
              </p>

              <div className={styles.heroActions}>
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnPrimary}
                >
                  Hubungi Admin via WhatsApp
                </a>
                <a href="#jadwal" className={styles.btnSecondary}>
                  Cek Jadwal Praktik
                </a>
              </div>

              <div className={styles.heroMeta}>
                <div>
                  <span style={{ display: "block", fontWeight: 600 }}>
                    Jam Operasional
                  </span>
                  <span style={{ color: "var(--ink-muted)" }}>
                    Senin - Jumat: 08.00 - 20.00 WIB
                  </span>
                </div>
                <div>
                  <span style={{ display: "block", fontWeight: 600 }}>
                    Nomor Pendaftaran (Demo)
                  </span>
                  <span style={{ color: "var(--ink-muted)" }}>
                    WhatsApp {CLINIC_CONFIG.whatsappDisplay}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ minWidth: 0 }}>
              <div className={styles.heroCard}>
                <img
                  src="/klinik-facade.svg"
                  width={640}
                  height={440}
                  fetchPriority="high"
                  alt="Ilustrasi placeholder tampak depan gedung Klinik Sehat Bersama"
                  className={styles.heroImg}
                />
                <p className={styles.heroImgNote}>
                  Catatan untuk pemilik klinik: area gambar di atas disiapkan untuk foto gedung atau ruang tunggu klinik Anda.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="layanan" className={styles.sandSection}>
          <div className={styles.container}>
            <div>
              <h2 className={styles.sectionTitle}>
                Layanan poli yang bisa dipilih pasien
              </h2>
              <p className={styles.sectionLead}>
                Pilih salah satu poli di bawah untuk membaca cakupan pemeriksaan dan catatan sebelum datang.
              </p>
            </div>

            <div className={styles.servicesGrid}>
              <div
                role="tablist"
                aria-label="Daftar layanan poli klinik"
                className={styles.tabList}
              >
                {SERVICES.map((service) => {
                  const isActive = service.id === activeService.id;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      role="tab"
                      id={`tab-${service.id}`}
                      aria-selected={isActive}
                      aria-controls={`panel-${service.id}`}
                      onClick={() => setActiveServiceId(service.id)}
                      className={`${styles.tabBtn} ${
                        isActive ? styles.tabBtnActive : ""
                      }`}
                    >
                      <span className={styles.tabTitle}>{service.name}</span>
                      <span className={styles.tabSub}>{service.hours}</span>
                    </button>
                  );
                })}
              </div>

              <div
                role="tabpanel"
                id={`panel-${activeService.id}`}
                aria-labelledby={`tab-${activeService.id}`}
                className={styles.tabPanel}
              >
                <div className={styles.tabPanelHeader}>
                  <h3 style={{ fontSize: "1.35rem", fontWeight: 700 }}>
                    {activeService.name}
                  </h3>
                  <span className={styles.hoursTag}>{activeService.hours}</span>
                </div>

                <p style={{ marginBottom: "1.25rem" }}>{activeService.summary}</p>

                <h4
                  style={{
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    color: "var(--ink-muted)",
                  }}
                >
                  Pemeriksaan yang dilayani:
                </h4>
                <ul className={styles.detailList}>
                  {activeService.details.map((item, idx) => (
                    <li key={idx} className={styles.detailItem}>
                      <span aria-hidden="true" className={styles.bulletDot} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <p className={styles.noteBox}>{activeService.visitNote}</p>

                <div className={styles.heroActions}>
                  <button
                    type="button"
                    onClick={() => handlePoliSelectForForm(activeService.id)}
                    className={styles.btnPrimary}
                  >
                    Daftar ke {activeService.name}
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      `Halo admin ${CLINIC_CONFIG.name}, saya ingin tanya jadwal ${activeService.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondary}
                  >
                    Tanya {activeService.shortLabel} via WA
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="dokter" className={styles.plainSection}>
          <div className={styles.container}>
            <div className={styles.sectionHeaderRow}>
              <div>
                <h2 className={styles.sectionTitle}>
                  Tim dokter dan jadwal praktik
                </h2>
                <p className={styles.sectionLead}>
                  Saring berdasarkan poli atau cari nama dokter untuk melihat jam praktik yang sesuai.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshSchedule}
                disabled={scheduleLoading}
                className={styles.btnSecondary}
              >
                {scheduleLoading
                  ? "Memperbarui jadwal..."
                  : "Perbarui Tampilan Jadwal"}
              </button>
            </div>

            <div className={styles.filterBar}>
              <div
                className={styles.filterGroup}
                role="group"
                aria-label="Filter poli"
              >
                {(
                  [
                    { id: "semua", label: "Semua Poli" },
                    { id: "poli-umum", label: "Poli Umum" },
                    { id: "poli-gigi", label: "Poli Gigi" },
                    { id: "laboratorium", label: "Laboratorium" },
                  ] as const
                ).map((opt) => {
                  const selected = scheduleFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setScheduleFilter(opt.id)}
                      className={`${styles.filterBtn} ${
                        selected ? styles.filterBtnActive : ""
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className={styles.searchWrap}>
                <label
                  htmlFor="schedule-search"
                  style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                  }}
                >
                  Cari nama dokter atau poli
                </label>
                <input
                  id="schedule-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari dokter atau hari praktik..."
                  className={styles.input}
                />
              </div>
            </div>

            {scheduleError ? (
              <div role="alert" className={styles.alertError}>
                <p style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
                  Gagal memuat jadwal praktik.
                </p>
                <p style={{ marginBottom: "1rem" }}>{scheduleError}</p>
                <button
                  type="button"
                  onClick={handleRefreshSchedule}
                  className={styles.btnPrimary}
                >
                  Coba Lagi
                </button>
              </div>
            ) : scheduleLoading ? (
              <div
                role="status"
                aria-live="polite"
                className={styles.stateBox}
                style={{ color: "var(--ink-muted)" }}
              >
                Memeriksa susunan jadwal dokter dan poli...
              </div>
            ) : filteredDoctors.length === 0 &&
              filteredSchedules.length === 0 ? (
              <div className={styles.stateBox}>
                <p style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
                  Tidak ada dokter atau jadwal yang cocok dengan &quot;
                  {searchQuery}&quot;.
                </p>
                <p
                  style={{
                    fontSize: "0.9rem",
                    color: "var(--ink-muted)",
                    marginBottom: "1rem",
                  }}
                >
                  Hapus kata kunci pencarian atau pilih Semua Poli untuk melihat seluruh jadwal klinik.
                </p>
                <button
                  type="button"
                  onClick={handleResetScheduleFilter}
                  className={styles.btnPrimary}
                >
                  Tampilkan Semua Jadwal
                </button>
              </div>
            ) : (
              <div>
                {filteredDoctors.length > 0 && (
                  <div className={styles.doctorsGrid}>
                    {filteredDoctors.map((doc) => (
                      <article key={doc.id} className={styles.doctorCard}>
                        <div className={styles.doctorTop}>
                          <div
                            aria-hidden="true"
                            className={styles.avatarInitials}
                          >
                            {doc.initials}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <h3
                              style={{
                                fontSize: "1.1rem",
                                fontWeight: 700,
                                overflowWrap: "break-word",
                              }}
                            >
                              {doc.name}
                            </h3>
                            <p
                              style={{
                                fontSize: "0.875rem",
                                color: "var(--ink-muted)",
                              }}
                            >
                              {doc.role}
                            </p>
                          </div>
                        </div>

                        <dl className={styles.doctorMeta}>
                          <div className={styles.doctorMetaRow}>
                            <dt style={{ color: "var(--ink-muted)" }}>
                              Unit Poli
                            </dt>
                            <dd style={{ fontWeight: 600 }}>{doc.poliLabel}</dd>
                          </div>
                          <div className={styles.doctorMetaRow}>
                            <dt style={{ color: "var(--ink-muted)" }}>
                              Izin Praktik
                            </dt>
                            <dd style={{ fontWeight: 600 }}>{doc.sipNote}</dd>
                          </div>
                          <div>
                            <dt style={{ color: "var(--ink-muted)" }}>
                              Jam Praktik
                            </dt>
                            <dd
                              style={{ fontWeight: 600, marginTop: "0.15rem" }}
                            >
                              {doc.scheduleSummary}
                            </dd>
                          </div>
                        </dl>
                      </article>
                    ))}
                  </div>
                )}

                <div id="jadwal" style={{ scrollMarginTop: "6rem" }}>
                  <h3
                    style={{
                      fontSize: "1.35rem",
                      fontWeight: 700,
                      marginBottom: "1rem",
                    }}
                  >
                    Rincian jam layanan per poli
                  </h3>

                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th scope="col">Poli / Unit</th>
                          <th scope="col">Dokter / Petugas</th>
                          <th scope="col">Hari</th>
                          <th scope="col">Jam Layanan</th>
                          <th scope="col">Catatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSchedules.map((row) => (
                          <tr key={row.id}>
                            <td
                              style={{
                                fontWeight: 600,
                                color: "var(--brand)",
                              }}
                            >
                              {row.poliLabel}
                            </td>
                            <td>{row.doctorName}</td>
                            <td>{row.day}</td>
                            <td style={{ fontWeight: 600 }}>{row.hours}</td>
                            <td style={{ color: "var(--ink-muted)" }}>
                              {row.notes}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className={styles.mobileScheduleList}>
                    {filteredSchedules.map((row) => (
                      <div key={row.id} className={styles.mobileScheduleCard}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "0.5rem",
                            marginBottom: "0.35rem",
                          }}
                        >
                          <span
                            style={{ fontWeight: 600, color: "var(--brand)" }}
                          >
                            {row.poliLabel}
                          </span>
                          <span style={{ fontWeight: 600 }}>{row.hours}</span>
                        </div>
                        <p style={{ fontWeight: 500 }}>{row.doctorName}</p>
                        <p style={{ color: "var(--ink-muted)" }}>
                          {row.day} ({row.notes})
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section
          id="daftar"
          className={styles.sageSection}
          style={{ scrollMarginTop: "5rem" }}
        >
          <div className={`${styles.container} ${styles.formSectionGrid}`}>
            <div>
              <h2 className={styles.sectionTitle}>
                Daftar kunjungan lebih cepat lewat formulir ini
              </h2>
              <p style={{ marginBottom: "1.25rem" }}>
                Isi data dasar rencana kunjungan Anda. Data akan langsung dirangkum menjadi format pesan WhatsApp siap kirim ke admin pendaftaran klinik.
              </p>
              <div
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  padding: "1.25rem",
                  fontSize: "0.875rem",
                }}
              >
                <p
                  style={{
                    fontWeight: 600,
                    color: "var(--brand)",
                    marginBottom: "0.5rem",
                  }}
                >
                  Alur setelah formulir diisi:
                </p>
                <p style={{ color: "var(--ink-muted)", marginBottom: "0.35rem" }}>
                  1. Anda mengecek kembali ringkasan jadwal poli dan tanggal.
                </p>
                <p style={{ color: "var(--ink-muted)" }}>
                  2. Klik tombol kirim untuk membuka WhatsApp admin klinik ({CLINIC_CONFIG.whatsappDisplay}).
                </p>
              </div>
            </div>

            <div className={styles.formCard}>
              {preparedWaUrl && preparedSummary ? (
                <div role="status" aria-live="polite">
                  <h3
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "var(--brand)",
                      marginBottom: "0.35rem",
                    }}
                  >
                    Ringkasan pendaftaran siap dikirim
                  </h3>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--ink-muted)",
                      marginBottom: "1rem",
                    }}
                  >
                    Klik tombol di bawah untuk membuka WhatsApp dengan isi pesan ini.
                  </p>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      fontSize: "0.875rem",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "6px",
                      padding: "1rem",
                      marginBottom: "1.25rem",
                      fontFamily: "inherit",
                    }}
                  >
                    {preparedSummary}
                  </pre>
                  <div className={styles.heroActions}>
                    <a
                      href={preparedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnPrimary}
                    >
                      Buka WhatsApp Sekarang
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setPreparedWaUrl(null);
                        setPreparedSummary(null);
                      }}
                      className={styles.btnSecondary}
                    >
                      Ubah Data Pendaftaran
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleBookingSubmit}
                  noValidate
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1.25rem",
                  }}
                >
                  {formError && (
                    <div role="alert" className={styles.alertError}>
                      {formError}
                    </div>
                  )}

                  <div className={styles.formGrid2}>
                    <div>
                      <label htmlFor="patient-name" className={styles.label}>
                        Nama Lengkap Pasien
                      </label>
                      <input
                        id="patient-name"
                        name="patientName"
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Nama lengkap Anda"
                        className={styles.input}
                      />
                    </div>
                    <div>
                      <label htmlFor="patient-phone" className={styles.label}>
                        Nomor WhatsApp Aktif
                      </label>
                      <input
                        id="patient-phone"
                        name="patientPhone"
                        type="tel"
                        required
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className={styles.input}
                      />
                    </div>
                  </div>

                  <div className={styles.formGrid2}>
                    <div>
                      <label htmlFor="patient-poli" className={styles.label}>
                        Pilih Poli Tujuan
                      </label>
                      <select
                        id="patient-poli"
                        name="patientPoli"
                        value={selectedPoli}
                        onChange={(e) =>
                          setSelectedPoli(e.target.value as PoliId)
                        }
                        className={styles.input}
                      >
                        {SERVICES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="patient-date" className={styles.label}>
                        Tanggal Rencana Kunjungan
                      </label>
                      <input
                        id="patient-date"
                        name="visitDate"
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className={styles.input}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="patient-notes" className={styles.label}>
                      Keluhan Singkat atau Keperluan (Opsional)
                    </label>
                    <textarea
                      id="patient-notes"
                      name="complaint"
                      rows={3}
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="Tuliskan keluhan singkat atau jenis pemeriksaan yang dibutuhkan..."
                      className={styles.input}
                      style={{ minHeight: "88px" }}
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={styles.btnPrimary}
                    >
                      {isSubmitting
                        ? "Menyiapkan pesan WhatsApp..."
                        : "Siapkan Pesan Pendaftaran"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        <section id="lokasi" className={styles.plainSection}>
          <div className={`${styles.container} ${styles.locationGrid}`}>
            <div className={styles.locationCard}>
              <h2 className={styles.sectionTitle} style={{ fontSize: "1.5rem" }}>
                Lokasi dan kontak klinik
              </h2>
              <p style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
                {CLINIC_CONFIG.name}
              </p>
              <p style={{ color: "var(--ink-muted)", marginBottom: "1.25rem" }}>
                {CLINIC_CONFIG.addressPlaceholder}
              </p>
              <dl
                style={{
                  fontSize: "0.875rem",
                  marginBottom: "1.5rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                <div>
                  <dt style={{ display: "inline", fontWeight: 600 }}>
                    WhatsApp Admin:{" "}
                  </dt>
                  <dd
                    style={{ display: "inline", color: "var(--ink-muted)" }}
                  >
                    {CLINIC_CONFIG.whatsappDisplay}
                  </dd>
                </div>
                <div>
                  <dt style={{ display: "inline", fontWeight: 600 }}>
                    Email:{" "}
                  </dt>
                  <dd
                    style={{ display: "inline", color: "var(--ink-muted)" }}
                  >
                    {CLINIC_CONFIG.emailPlaceholder}
                  </dd>
                </div>
              </dl>
              <a
                href={CLINIC_CONFIG.mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnSecondary}
              >
                Buka Petunjuk Arah Google Maps
              </a>
            </div>

            <div className={styles.locationCard}>
              <h2 className={styles.sectionTitle} style={{ fontSize: "1.5rem" }}>
                Jam operasional klinik
              </h2>
              <dl>
                {OPERATING_HOURS.map((item) => (
                  <div key={item.day} className={styles.hoursRow}>
                    <dt style={{ fontWeight: 600 }}>{item.day}</dt>
                    <dd style={{ color: "var(--ink-muted)" }}>{item.hours}</dd>
                  </div>
                ))}
              </dl>
              <p
                style={{
                  marginTop: "1rem",
                  fontSize: "0.8rem",
                  color: "var(--ink-muted)",
                }}
              >
                Untuk kasus gawat darurat di luar jam operasional klinik, silakan langsung menuju IGD rumah sakit terdekat.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <div style={{ maxWidth: "28rem" }}>
            <p
              style={{
                fontFamily: "var(--font-clinic-serif), Georgia, serif",
                fontSize: "1.15rem",
                fontWeight: 700,
                marginBottom: "0.5rem",
              }}
            >
              {CLINIC_CONFIG.name}
            </p>
            <p style={{ fontSize: "0.875rem", color: "#D8D4CA" }}>
              Halaman ini adalah contoh website company profile klinik untuk kebutuhan presentasi dan penyesuaian dengan data klinik asli.
            </p>
          </div>

          <div className={styles.footerLinks}>
            <a href="#layanan" className={styles.footerLink}>
              Layanan
            </a>
            <a href="#dokter" className={styles.footerLink}>
              Tim Dokter
            </a>
            <a href="#jadwal" className={styles.footerLink}>
              Jadwal
            </a>
            <a href="#daftar" className={styles.footerLink}>
              Daftar Kunjungan
            </a>
            <Link href="/" className={styles.footerLink}>
              Portofolio Gusti Cahya
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
