"use client";

import { useEffect, useRef, useState } from "react";
import {
  CLINIC_CONFIG,
  DOCTORS,
  OPERATING_HOURS,
  SCHEDULES,
  SERVICES,
  buildWhatsAppUrl,
  type PoliId,
} from "../data/clinicData";

type FilterOption = "semua" | PoliId;

export default function ClinicSite() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeServiceId, setActiveServiceId] = useState<PoliId>("poli-umum");
  const [scheduleFilter, setScheduleFilter] = useState<FilterOption>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Form pendaftaran state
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
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1A2421]">
      {/* Banner penanda jujur bahwa ini adalah template demo */}
      <div className="bg-[#0F4C45] text-[#FAF8F4] text-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium">
            {CLINIC_CONFIG.demoMarker}: Seluruh profil dokter dan alamat di halaman ini adalah contoh placeholder.
          </p>
          <a
            href="#daftar"
            className="underline underline-offset-4 font-semibold hover:text-[#E6EFEA] min-h-[44px] inline-flex items-center"
          >
            Coba alur pendaftaran
          </a>
        </div>
      </div>

      {/* Header & Navigasi */}
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 border-b border-[#D8D4CA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
          <a
            href="#main-content"
            className="font-serif text-lg sm:text-xl font-bold text-[#1A2421] min-h-[44px] inline-flex items-center"
          >
            {CLINIC_CONFIG.name}
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <a
              href="#layanan"
              className="text-[#1A2421] hover:text-[#0F4C45] min-h-[44px] inline-flex items-center"
            >
              Layanan
            </a>
            <a
              href="#dokter"
              className="text-[#1A2421] hover:text-[#0F4C45] min-h-[44px] inline-flex items-center"
            >
              Dokter
            </a>
            <a
              href="#jadwal"
              className="text-[#1A2421] hover:text-[#0F4C45] min-h-[44px] inline-flex items-center"
            >
              Jadwal Praktik
            </a>
            <a
              href="#lokasi"
              className="text-[#1A2421] hover:text-[#0F4C45] min-h-[44px] inline-flex items-center"
            >
              Lokasi & Jam Buka
            </a>
            <a
              href="#daftar"
              className="bg-[#0F4C45] hover:bg-[#0A3833] text-white px-4 py-2.5 rounded-md font-semibold min-h-[44px] inline-flex items-center transition-colors"
            >
              Daftar Kunjungan
            </a>
          </nav>

          {/* Tombol menu mobile berlabel jelas (bukan ikon polos) */}
          <button
            ref={menuButtonRef}
            type="button"
            className="md:hidden inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-md border border-[#6D7B76] bg-white text-[#1A2421] text-sm font-semibold hover:bg-[#F1EFE9]"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <span>{mobileMenuOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        {/* Drawer Navigasi Mobile */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Navigasi mobile"
            className="md:hidden border-t border-[#D8D4CA] bg-white px-4 py-4 shadow-md"
          >
            <ul className="flex flex-col gap-2 text-base font-medium">
              <li>
                <a
                  href="#layanan"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 min-h-[44px] rounded-md hover:bg-[#F1EFE9]"
                >
                  Layanan Poli
                </a>
              </li>
              <li>
                <a
                  href="#dokter"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 min-h-[44px] rounded-md hover:bg-[#F1EFE9]"
                >
                  Tim Dokter
                </a>
              </li>
              <li>
                <a
                  href="#jadwal"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 min-h-[44px] rounded-md hover:bg-[#F1EFE9]"
                >
                  Jadwal Praktik
                </a>
              </li>
              <li>
                <a
                  href="#lokasi"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 min-h-[44px] rounded-md hover:bg-[#F1EFE9]"
                >
                  Lokasi & Jam Buka
                </a>
              </li>
              <li className="pt-2">
                <a
                  href="#daftar"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center bg-[#0F4C45] hover:bg-[#0A3833] text-white px-4 py-3 min-h-[44px] rounded-md font-semibold"
                >
                  Daftar Kunjungan via WhatsApp
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {/* Bagian 1: Hero Asimetris */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 min-w-0">
              <p className="text-sm font-semibold text-[#9A3412] mb-3">
                Praktek Dokter Umum, Poli Gigi & Pemeriksaan Lab
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-[#1A2421] mb-5">
                Pemeriksaan keluarga yang rapi, jadwal dokter jelas, dan pendaftaran langsung lewat WhatsApp.
              </h1>
              <p className="text-base sm:text-lg text-[#475551] mb-7 max-w-xl">
                Calon pasien bisa mengecek layanan yang tersedia, melihat jam praktik dokter hari ini, lalu mengirim rencana kunjungan tanpa harus menunggu balasan telepon yang lama.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center bg-[#0F4C45] hover:bg-[#0A3833] text-white font-semibold px-6 py-3.5 min-h-[44px] rounded-md transition-colors"
                >
                  Hubungi Admin via WhatsApp
                </a>
                <a
                  href="#jadwal"
                  className="inline-flex items-center justify-center border border-[#6D7B76] bg-white hover:bg-[#F1EFE9] text-[#1A2421] font-semibold px-6 py-3.5 min-h-[44px] rounded-md transition-colors"
                >
                  Cek Jadwal Praktik
                </a>
              </div>

              {/* Strip Jam Buka Ringkas di Hero */}
              <div className="mt-8 pt-6 border-t border-[#D8D4CA] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="block font-semibold text-[#1A2421]">
                    Jam Operasional
                  </span>
                  <span className="text-[#475551]">
                    Senin - Jumat: 08.00 - 20.00 WIB
                  </span>
                </div>
                <div>
                  <span className="block font-semibold text-[#1A2421]">
                    Nomor Pendaftaran (Demo)
                  </span>
                  <span className="text-[#475551]">
                    WhatsApp {CLINIC_CONFIG.whatsappDisplay}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <div className="rounded-lg border border-[#D8D4CA] bg-white p-3 sm:p-4 shadow-sm">
                <img
                  src="/klinik-facade.svg"
                  width={640}
                  height={440}
                  fetchPriority="high"
                  alt="Ilustrasi placeholder tampak depan gedung Klinik Sehat Bersama"
                  className="w-full h-auto rounded-md block"
                />
                <p className="mt-3 text-xs text-[#475551]">
                  Catatan untuk pemilik klinik: area gambar di atas disiapkan untuk foto gedung atau ruang tunggu klinik Anda.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bagian 2: Layanan Medis (Panel Interaktif Split, bukan 3 kartu identik) */}
        <section
          id="layanan"
          className="bg-[#F1EFE9] border-y border-[#D8D4CA] py-14 md:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8 md:mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1A2421] mb-3">
                Layanan poli yang bisa dipilih pasien
              </h2>
              <p className="text-[#475551]">
                Pilih salah satu poli di bawah untuk membaca cakupan pemeriksaan dan catatan sebelum datang.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Daftar Tab Layanan */}
              <div
                role="tablist"
                aria-label="Daftar layanan poli klinik"
                className="lg:col-span-4 flex flex-col gap-3 min-w-0"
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
                      className={`text-left px-5 py-4 min-h-[44px] rounded-lg border transition-colors ${
                        isActive
                          ? "bg-[#0F4C45] text-white border-[#0F4C45]"
                          : "bg-white text-[#1A2421] border-[#D8D4CA] hover:bg-[#E6EFEA]"
                      }`}
                    >
                      <span className="block font-semibold text-base">
                        {service.name}
                      </span>
                      <span
                        className={`block text-xs mt-1 ${
                          isActive ? "text-[#E6EFEA]" : "text-[#475551]"
                        }`}
                      >
                        {service.hours}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Panel Detail Layanan Terpilih */}
              <div
                role="tabpanel"
                id={`panel-${activeService.id}`}
                aria-labelledby={`tab-${activeService.id}`}
                className="lg:col-span-8 bg-white border border-[#D8D4CA] rounded-lg p-6 sm:p-8 min-w-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-5 border-b border-[#D8D4CA]">
                  <h3 className="text-xl sm:text-2xl font-bold text-[#1A2421]">
                    {activeService.name}
                  </h3>
                  <span className="text-sm font-medium text-[#0F4C45] bg-[#E6EFEA] px-3 py-1 rounded-md">
                    {activeService.hours}
                  </span>
                </div>

                <p className="text-[#1A2421] mb-5">{activeService.summary}</p>

                <h4 className="text-sm font-semibold text-[#475551] mb-3">
                  Pemeriksaan yang dilayani:
                </h4>
                <ul className="space-y-2.5 mb-6 text-[#1A2421]">
                  {activeService.details.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0F4C45] shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-sm text-[#475551] bg-[#FAF8F4] border border-[#D8D4CA] rounded-md p-4 mb-6">
                  {activeService.visitNote}
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => handlePoliSelectForForm(activeService.id)}
                    className="inline-flex items-center justify-center bg-[#0F4C45] hover:bg-[#0A3833] text-white font-semibold px-5 py-3 min-h-[44px] rounded-md transition-colors"
                  >
                    Daftar ke {activeService.name}
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      `Halo admin ${CLINIC_CONFIG.name}, saya ingin tanya jadwal ${activeService.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center border border-[#6D7B76] bg-white hover:bg-[#F1EFE9] text-[#1A2421] font-semibold px-5 py-3 min-h-[44px] rounded-md transition-colors"
                  >
                    Tanya {activeService.shortLabel} via WA
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bagian 3: Tim Dokter & Filter Jadwal Praktik */}
        <section id="dokter" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1A2421] mb-2">
                Tim dokter dan jadwal praktik
              </h2>
              <p className="text-[#475551]">
                Saring berdasarkan poli atau cari nama dokter untuk melihat jam praktik yang sesuai.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshSchedule}
              disabled={scheduleLoading}
              className="self-start md:self-auto border border-[#6D7B76] bg-white hover:bg-[#F1EFE9] text-[#1A2421] text-sm font-semibold px-4 py-2.5 min-h-[44px] rounded-md transition-colors"
            >
              {scheduleLoading ? "Memperbarui jadwal..." : "Perbarui Tampilan Jadwal"}
            </button>
          </div>

          {/* Kontrol Filter & Pencarian */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 p-4 bg-white border border-[#D8D4CA] rounded-lg">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter poli">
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
                    className={`px-4 py-2 min-h-[44px] rounded-md text-sm font-semibold transition-colors ${
                      selected
                        ? "bg-[#0F4C45] text-white"
                        : "bg-[#FAF8F4] text-[#1A2421] border border-[#D8D4CA] hover:bg-[#E6EFEA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="w-full lg:w-72">
              <label htmlFor="schedule-search" className="sr-only">
                Cari nama dokter atau poli
              </label>
              <input
                id="schedule-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari dokter atau hari praktik..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md border border-[#6D7B76] bg-white text-[#1A2421] placeholder:text-[#475551]"
              />
            </div>
          </div>

          {/* State Error / Loading / Empty / Data */}
          {scheduleError ? (
            <div
              role="alert"
              className="p-6 rounded-lg border border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]"
            >
              <p className="font-semibold mb-2">Gagal memuat jadwal praktik.</p>
              <p className="text-sm mb-4">{scheduleError}</p>
              <button
                type="button"
                onClick={handleRefreshSchedule}
                className="px-4 py-2.5 min-h-[44px] rounded-md bg-[#B91C1C] text-white text-sm font-semibold"
              >
                Coba Lagi
              </button>
            </div>
          ) : scheduleLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="p-8 rounded-lg border border-[#D8D4CA] bg-white text-center text-[#475551]"
            >
              Memeriksa susunan jadwal dokter dan poli...
            </div>
          ) : filteredDoctors.length === 0 && filteredSchedules.length === 0 ? (
            <div className="p-8 rounded-lg border border-[#D8D4CA] bg-white text-center">
              <p className="font-semibold text-[#1A2421] mb-2">
                Tidak ada dokter atau jadwal yang cocok dengan &quot;{searchQuery}&quot;.
              </p>
              <p className="text-sm text-[#475551] mb-4">
                Hapus kata kunci pencarian atau pilih Semua Poli untuk melihat seluruh jadwal klinik.
              </p>
              <button
                type="button"
                onClick={handleResetScheduleFilter}
                className="px-5 py-2.5 min-h-[44px] rounded-md bg-[#0F4C45] hover:bg-[#0A3833] text-white text-sm font-semibold"
              >
                Tampilkan Semua Jadwal
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Daftar Dokter (Avatar inisial jujur per R-23) */}
              {filteredDoctors.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDoctors.map((doc) => (
                    <article
                      key={doc.id}
                      className="bg-white border border-[#D8D4CA] rounded-lg p-6 flex flex-col justify-between min-w-0"
                    >
                      <div>
                        <div className="flex items-center gap-4 mb-4">
                          <div
                            aria-hidden="true"
                            className="w-12 h-12 rounded-md bg-[#E6EFEA] border border-[#0F4C45] text-[#0F4C45] font-bold flex items-center justify-center shrink-0"
                          >
                            {doc.initials}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-serif text-lg font-bold text-[#1A2421] break-words">
                              {doc.name}
                            </h3>
                            <p className="text-sm text-[#475551]">{doc.role}</p>
                          </div>
                        </div>

                        <dl className="text-sm space-y-2 border-t border-[#D8D4CA] pt-4">
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#475551]">Unit Poli</dt>
                            <dd className="font-medium text-[#1A2421]">
                              {doc.poliLabel}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#475551]">Izin Praktik</dt>
                            <dd className="font-medium text-[#1A2421]">
                              {doc.sipNote}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#475551]">Jam Praktik</dt>
                            <dd className="font-medium text-[#1A2421] mt-0.5">
                              {doc.scheduleSummary}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Jadwal Praktik: Tabel Desktop + Kartu Mobile */}
              <div id="jadwal" className="scroll-mt-24">
                <h3 className="text-xl font-bold text-[#1A2421] mb-4">
                  Rincian jam layanan per poli
                </h3>

                {/* Tampilan Desktop */}
                <div className="hidden md:block bg-white border border-[#D8D4CA] rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-[#F1EFE9] border-b border-[#D8D4CA] text-[#1A2421]">
                      <tr>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Poli / Unit
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Dokter / Petugas
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Hari
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Jam Layanan
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Catatan
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8D4CA]">
                      {filteredSchedules.map((row) => (
                        <tr key={row.id} className="hover:bg-[#FAF8F4]">
                          <td className="px-5 py-4 font-semibold text-[#0F4C45]">
                            {row.poliLabel}
                          </td>
                          <td className="px-5 py-4 text-[#1A2421]">
                            {row.doctorName}
                          </td>
                          <td className="px-5 py-4 text-[#1A2421]">{row.day}</td>
                          <td className="px-5 py-4 font-medium text-[#1A2421]">
                            {row.hours}
                          </td>
                          <td className="px-5 py-4 text-[#475551]">
                            {row.notes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tampilan Mobile Stack (zero horizontal overflow) */}
                <div className="md:hidden space-y-3">
                  {filteredSchedules.map((row) => (
                    <div
                      key={row.id}
                      className="bg-white border border-[#D8D4CA] rounded-lg p-4 space-y-1.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F4C45]">
                          {row.poliLabel}
                        </span>
                        <span className="font-medium text-[#1A2421]">
                          {row.hours}
                        </span>
                      </div>
                      <p className="font-medium text-[#1A2421]">
                        {row.doctorName}
                      </p>
                      <p className="text-[#475551]">
                        {row.day} ({row.notes})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Bagian 4: Form Pendaftaran Pasien (Mengirim Ringkasan ke WhatsApp) */}
        <section
          id="daftar"
          className="bg-[#E6EFEA] border-y border-[#D8D4CA] py-14 md:py-20 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 min-w-0">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1A2421] mb-3">
                Daftar kunjungan lebih cepat lewat formulir ini
              </h2>
              <p className="text-[#1A2421] mb-5">
                Isi data dasar rencana kunjungan Anda. Data akan langsung dirangkum menjadi format pesan WhatsApp siap kirim ke admin pendaftaran klinik.
              </p>
              <div className="bg-white border border-[#D8D4CA] rounded-lg p-5 text-sm space-y-2">
                <p className="font-semibold text-[#0F4C45]">
                  Alur setelah formulir diisi:
                </p>
                <p className="text-[#475551]">
                  1. Anda mengecek kembali ringkasan jadwal poli dan tanggal.
                </p>
                <p className="text-[#475551]">
                  2. Klik tombol kirim untuk membuka WhatsApp admin klinik ({CLINIC_CONFIG.whatsappDisplay}).
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 min-w-0 bg-white border border-[#D8D4CA] rounded-lg p-6 sm:p-8 shadow-sm">
              {preparedWaUrl && preparedSummary ? (
                <div className="space-y-5" role="status" aria-live="polite">
                  <div>
                    <h3 className="text-xl font-bold text-[#0F4C45] mb-1">
                      Ringkasan pendaftaran siap dikirim
                    </h3>
                    <p className="text-sm text-[#475551]">
                      Klik tombol di bawah untuk membuka WhatsApp dengan isi pesan ini.
                    </p>
                  </div>

                  <pre className="whitespace-pre-wrap text-sm bg-[#FAF8F4] border border-[#D8D4CA] rounded-md p-4 text-[#1A2421] font-sans">
                    {preparedSummary}
                  </pre>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href={preparedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center bg-[#0F4C45] hover:bg-[#0A3833] text-white font-semibold px-5 py-3 min-h-[44px] rounded-md transition-colors"
                    >
                      Buka WhatsApp Sekarang
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setPreparedWaUrl(null);
                        setPreparedSummary(null);
                      }}
                      className="inline-flex items-center justify-center border border-[#6D7B76] bg-white hover:bg-[#F1EFE9] text-[#1A2421] font-semibold px-5 py-3 min-h-[44px] rounded-md transition-colors"
                    >
                      Ubah Data Pendaftaran
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} noValidate className="space-y-5">
                  {formError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-md border border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C] text-sm font-medium"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="patient-name"
                        className="block text-sm font-semibold text-[#1A2421] mb-1.5"
                      >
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
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#6D7B76] bg-white text-[#1A2421] placeholder:text-[#475551]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="patient-phone"
                        className="block text-sm font-semibold text-[#1A2421] mb-1.5"
                      >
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
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#6D7B76] bg-white text-[#1A2421] placeholder:text-[#475551]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="patient-poli"
                        className="block text-sm font-semibold text-[#1A2421] mb-1.5"
                      >
                        Pilih Poli Tujuan
                      </label>
                      <select
                        id="patient-poli"
                        name="patientPoli"
                        value={selectedPoli}
                        onChange={(e) =>
                          setSelectedPoli(e.target.value as PoliId)
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#6D7B76] bg-white text-[#1A2421]"
                      >
                        {SERVICES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="patient-date"
                        className="block text-sm font-semibold text-[#1A2421] mb-1.5"
                      >
                        Tanggal Rencana Kunjungan
                      </label>
                      <input
                        id="patient-date"
                        name="visitDate"
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#6D7B76] bg-white text-[#1A2421]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="patient-notes"
                      className="block text-sm font-semibold text-[#1A2421] mb-1.5"
                    >
                      Keluhan Singkat atau Keperluan (Opsional)
                    </label>
                    <textarea
                      id="patient-notes"
                      name="complaint"
                      rows={3}
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="Tuliskan keluhan singkat atau jenis pemeriksaan yang dibutuhkan..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#6D7B76] bg-white text-[#1A2421] placeholder:text-[#475551]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center bg-[#0F4C45] hover:bg-[#0A3833] text-white font-semibold px-6 py-3.5 min-h-[44px] rounded-md transition-colors"
                  >
                    {isSubmitting
                      ? "Menyiapkan pesan WhatsApp..."
                      : "Siapkan Pesan Pendaftaran"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Bagian 5: Lokasi & Jam Operasional */}
        <section id="lokasi" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="bg-white border border-[#D8D4CA] rounded-lg p-6 sm:p-8 min-w-0">
              <h2 className="text-2xl font-bold text-[#1A2421] mb-4">
                Lokasi dan kontak klinik
              </h2>
              <p className="text-[#1A2421] font-medium mb-2">
                {CLINIC_CONFIG.name}
              </p>
              <p className="text-[#475551] mb-5">
                {CLINIC_CONFIG.addressPlaceholder}
              </p>
              <dl className="space-y-2 text-sm mb-6">
                <div>
                  <dt className="inline font-semibold text-[#1A2421]">
                    WhatsApp Admin:{" "}
                  </dt>
                  <dd className="inline text-[#475551]">
                    {CLINIC_CONFIG.whatsappDisplay}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-[#1A2421]">
                    Email:{" "}
                  </dt>
                  <dd className="inline text-[#475551]">
                    {CLINIC_CONFIG.emailPlaceholder}
                  </dd>
                </div>
              </dl>
              <a
                href={CLINIC_CONFIG.mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center border border-[#6D7B76] bg-[#FAF8F4] hover:bg-[#F1EFE9] text-[#1A2421] font-semibold px-5 py-3 min-h-[44px] rounded-md transition-colors"
              >
                Buka Petunjuk Arah Google Maps
              </a>
            </div>

            <div className="bg-white border border-[#D8D4CA] rounded-lg p-6 sm:p-8 min-w-0">
              <h2 className="text-2xl font-bold text-[#1A2421] mb-4">
                Jam operasional klinik
              </h2>
              <dl className="divide-y divide-[#D8D4CA] text-sm">
                {OPERATING_HOURS.map((item) => (
                  <div
                    key={item.day}
                    className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1"
                  >
                    <dt className="font-semibold text-[#1A2421]">{item.day}</dt>
                    <dd className="text-[#475551]">{item.hours}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-[#475551]">
                Untuk kasus gawat darurat di luar jam operasional klinik, silakan langsung menuju IGD rumah sakit terdekat.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer 2-kolom ringkas sesuai konten yang ada */}
      <footer className="bg-[#1A2421] text-[#FAF8F4] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between gap-8">
          <div className="max-w-md">
            <p className="font-serif text-lg font-bold mb-2">
              {CLINIC_CONFIG.name}
            </p>
            <p className="text-sm text-[#D8D4CA]">
              Halaman ini adalah contoh website company profile klinik untuk kebutuhan presentasi dan penyesuaian dengan data klinik asli.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <a
              href="#layanan"
              className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Layanan
            </a>
            <a
              href="#dokter"
              className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Tim Dokter
            </a>
            <a
              href="#jadwal"
              className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Jadwal
            </a>
            <a
              href="#daftar"
              className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Daftar Kunjungan
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
