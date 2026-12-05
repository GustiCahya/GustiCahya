"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import BlueprintVisual from "./BlueprintVisual";
import {
  EXECUTION_STEPS,
  FINISH_GRADES,
  PROJECT_TYPOLOGIES,
  STUDIO_CONFIG,
  WORK_SCOPES,
  buildContractorWhatsAppUrl,
  type FinishGradeId,
  type ProjectCategory,
  type ProjectTypology,
  type WorkTypologyId,
} from "./contractorData";
import styles from "./demo-interior-renovasi.module.css";

const FILTER_OPTIONS: { id: ProjectCategory; label: string }[] = [
  { id: "semua", label: "Semua Tipologi" },
  { id: "renovasi-rumah", label: "Renovasi Rumah" },
  { id: "interior-custom", label: "Interior & Kabinet" },
  { id: "komersial-kantor", label: "Komersial & Kantor" },
];

export default function DemoInteriorRenovasiPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroShowcaseId, setHeroShowcaseId] = useState<string>(
    PROJECT_TYPOLOGIES[0].id
  );
  const [categoryFilter, setCategoryFilter] =
    useState<ProjectCategory>("semua");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(false);

  const [selectedGradeId, setSelectedGradeId] =
    useState<FinishGradeId>("menengah");

  const [rabTypology, setRabTypology] =
    useState<WorkTypologyId>("renovasi-rumah");
  const [rabLocation, setRabLocation] = useState("");
  const [rabArea, setRabArea] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "scope-sipil",
    "scope-finishing",
  ]);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [targetTimeline, setTargetTimeline] = useState("1 - 2 bulan ke depan");
  const [extraNote, setExtraNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [briefCode, setBriefCode] = useState<string | null>(null);
  const [preparedBrief, setPreparedBrief] = useState<string | null>(null);
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const heroTypology =
    PROJECT_TYPOLOGIES.find((t) => t.id === heroShowcaseId) ??
    PROJECT_TYPOLOGIES[0];

  const activeGrade =
    FINISH_GRADES.find((g) => g.id === selectedGradeId) ?? FINISH_GRADES[1];

  const normalizedSearch = catalogSearch.trim().toLowerCase();
  const filteredTypologies = PROJECT_TYPOLOGIES.filter((item) => {
    const matchesCat =
      categoryFilter === "semua" || item.category === categoryFilter;
    const matchesQuery =
      !normalizedSearch ||
      item.title.toLowerCase().includes(normalizedSearch) ||
      item.summary.toLowerCase().includes(normalizedSearch) ||
      item.scopePoints.some((p) => p.toLowerCase().includes(normalizedSearch)) ||
      item.swatches.some((s) =>
        `${s.name} ${s.spec}`.toLowerCase().includes(normalizedSearch)
      );
    return matchesCat && matchesQuery;
  });

  function handleRefreshCatalog() {
    setCatalogLoading(true);
    window.setTimeout(() => {
      setCatalogLoading(false);
    }, 300);
  }

  function handleResetCatalogFilter() {
    setCategoryFilter("semua");
    setCatalogSearch("");
  }

  function handleSelectReferenceForRab(project: ProjectTypology) {
    setRabTypology(project.category);
    setSelectedScopes([...project.defaultScopes]);
    const el = document.getElementById("minta-rab");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  function toggleWorkScope(scopeId: string) {
    setSelectedScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((id) => id !== scopeId)
        : [...prev, scopeId]
    );
  }

  function handleRabSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = clientName.trim();
    const trimmedPhone = clientPhone.trim();
    const trimmedLocation = rabLocation.trim();
    const parsedArea = Number(rabArea);

    if (!trimmedName) {
      setFormError("Mohon isi nama lengkap pemohon atau pemilik properti.");
      return;
    }
    if (!trimmedPhone || trimmedPhone.length < 8) {
      setFormError("Mohon isi nomor WhatsApp aktif untuk pengiriman estimasi RAB.");
      return;
    }
    if (!trimmedLocation) {
      setFormError("Mohon isi kota atau area lokasi proyek.");
      return;
    }
    if (!rabArea || Number.isNaN(parsedArea) || parsedArea <= 0) {
      setFormError("Mohon masukkan perkiraan luas area pengerjaan (angka m2 lebih dari 0).");
      return;
    }
    if (selectedScopes.length === 0) {
      setFormError("Pilih minimal satu lingkup pekerjaan untuk estimasi RAB.");
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const refCode = `RAB-${Math.round(parsedArea)}M2`;
      const scopeLabels = WORK_SCOPES.filter((s) =>
        selectedScopes.includes(s.id)
      ).map((s) => `  - ${s.label}`);
      const typologyLabel =
        FILTER_OPTIONS.find((f) => f.id === rabTypology)?.label ?? rabTypology;

      const msg = [
        `Halo Tim ${STUDIO_CONFIG.brandName},`,
        `Saya ingin mengajukan Permintaan Survei & Estimasi RAB (${refCode}):`,
        "",
        `- Pemohon: ${trimmedName} (${trimmedPhone})`,
        `- Jenis Proyek: ${typologyLabel}`,
        `- Lokasi Proyek: ${trimmedLocation}`,
        `- Perkiraan Luas: ${parsedArea} m2`,
        `- Kelas Finishing: ${activeGrade.label}`,
        `- Target Mulai: ${targetTimeline}`,
        `- Lingkup Pekerjaan:`,
        ...scopeLabels,
        extraNote.trim() ? `- Catatan Kondisi / Kebutuhan: ${extraNote.trim()}` : null,
        "",
        "Mohon info jadwal survei ukur dan estimasi penyusunan RAB. Terima kasih.",
      ]
        .filter(Boolean)
        .join("\n");

      setBriefCode(refCode);
      setPreparedBrief(msg);
      setPreparedWaUrl(buildContractorWhatsAppUrl(msg));
      setSubmitting(false);
    }, 320);
  }

  async function handleCopyBrief() {
    if (!preparedBrief) return;
    try {
      await navigator.clipboard.writeText(preparedBrief);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 1800);
    } catch {
      setCopiedBrief(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#top" className={styles.brandLink}>
            <span className={styles.brandName}>{STUDIO_CONFIG.brandName}</span>
            <span className={styles.brandSub}>{STUDIO_CONFIG.brandTagline}</span>
          </a>

          <nav className={styles.navDesktop} aria-label="Navigasi utama">
            <a href="#proyek" className={styles.navLink}>
              Portofolio Proyek
            </a>
            <a href="#spesifikasi" className={styles.navLink}>
              Spesifikasi Material
            </a>
            <a href="#minta-rab" className={styles.navLink}>
              Permintaan RAB
            </a>
          </nav>

          <div className={styles.navActions}>
            <Link href="/#work" className={styles.btnBackPortfolio}>
              Kembali ke Portfolio
            </Link>
            <a href="#minta-rab" className={styles.btnHeaderPrimary}>
              Ajukan Survei &amp; RAB
            </a>
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            className={styles.mobileMenuToggle}
            aria-expanded={mobileMenuOpen}
            aria-controls="contractor-mobile-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? "Tutup" : "Menu"}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="contractor-mobile-drawer"
            className={styles.mobileDrawer}
            aria-label="Menu seluler"
          >
            <a
              href="#proyek"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Portofolio Proyek
            </a>
            <a
              href="#spesifikasi"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Spesifikasi Material
            </a>
            <a
              href="#minta-rab"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Ajukan Survei &amp; RAB
            </a>
            <Link
              href="/#work"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Kembali ke Portfolio
            </Link>
          </nav>
        )}
      </header>

      <main id="top">
        {/* Asymmetric Hero with Interactive Architectural Preview */}
        <section className={styles.heroSection}>
          <div className={styles.container}>
            <div className={styles.heroGrid}>
              <div>
                <p className={styles.eyebrow}>{STUDIO_CONFIG.demoMarker}</p>
                <h1 className={styles.heroTitle}>
                  Dari gambar kerja sampai serah terima tanpa tebak-tebakan biaya.
                </h1>
                <p className={styles.heroLead}>
                  Website membantu kontraktor bangunan dan studio interior
                  memamerkan portofolio tipologi pekerjaan, menjelaskan kelas
                  material dengan transparan, dan menerima brief RAB siap hitung
                  langsung ke WhatsApp.
                </p>

                <div className={styles.heroActions}>
                  <a href="#minta-rab" className={styles.btnPrimary}>
                    Minta Estimasi RAB via WA
                  </a>
                  <a href="#proyek" className={styles.btnSecondary}>
                    Lihat Katalog Pekerjaan
                  </a>
                </div>

                <p className={styles.honestScopeNote}>
                  Contoh skematik arsitektur dan daftar lingkup kerja di halaman
                  ini dapat diganti foto proyek asli, profil workshop, dan daftar
                  harga satuan Anda.
                </p>
              </div>

              <aside
                className={styles.heroSpecBox}
                aria-label="Pratinjau skematik dan material"
              >
                <div className={styles.heroSpecHeader}>
                  <span className={styles.heroSpecLabel}>
                    PRATINJAU TIPOLOGI KONSTRUKSI
                  </span>
                  <div className={styles.filterTabRow}>
                    {PROJECT_TYPOLOGIES.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHeroShowcaseId(item.id)}
                        className={
                          item.id === heroTypology.id
                            ? styles.tabBtnActive
                            : styles.tabBtn
                        }
                      >
                        0{idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <BlueprintVisual
                  typology={heroTypology.category}
                  title={heroTypology.title}
                />

                <h2 className={styles.heroSpecTitle}>{heroTypology.title}</h2>
                <p className={styles.heroSpecDesc}>{heroTypology.summary}</p>

                <div className={styles.swatchRow}>
                  {heroTypology.swatches.map((sw) => (
                    <div key={sw.name} className={styles.swatchItem}>
                      <span
                        className={styles.swatchColor}
                        style={{ backgroundColor: sw.hex }}
                        aria-hidden="true"
                      />
                      <span className={styles.swatchName}>{sw.name}</span>
                      <span className={styles.swatchSpec}>{sw.spec}</span>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Project Typology Portfolio with Filter & Search */}
        <section id="proyek" className={styles.portfolioSection}>
          <div className={styles.container}>
            <div className={styles.sectionTopBar}>
              <div>
                <p className={styles.eyebrow}>REFERENSI LINGKUP &amp; PORTOFOLIO</p>
                <h2 className={styles.sectionTitle}>
                  Katalog Pekerjaan Sipil, Renovasi &amp; Interior
                </h2>
                <p className={styles.sectionLead}>
                  Pilih salah satu kategori atau cari item pekerjaan. Klik{" "}
                  <strong>Jadikan Referensi RAB</strong> untuk mengisi form
                  survei di bawah secara otomatis.
                </p>
              </div>
            </div>

            <div className={styles.filterControlBar}>
              <div
                className={styles.filterTabRow}
                role="tablist"
                aria-label="Filter kategori proyek"
              >
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === opt.id}
                    onClick={() => setCategoryFilter(opt.id)}
                    className={
                      categoryFilter === opt.id
                        ? styles.tabBtnActive
                        : styles.tabBtn
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className={styles.searchBox}>
                <label htmlFor="catalog-search" className={styles.fieldLabel}>
                  Cari
                </label>
                <input
                  id="catalog-search"
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Mis. kitchen set, pipa, akta gedung, granit..."
                  className={styles.inputControl}
                />
                <button
                  type="button"
                  onClick={handleRefreshCatalog}
                  className={styles.btnSecondary}
                >
                  Segarkan
                </button>
              </div>
            </div>

            {catalogLoading ? (
              <div className={styles.stateBox} role="status">
                Memuat ulang katalog tipologi proyek dan spesifikasi material...
              </div>
            ) : filteredTypologies.length === 0 ? (
              <div className={styles.stateBox} role="status">
                Tidak ada proyek yang cocok dengan filter{" "}
                <strong>&ldquo;{catalogSearch}&rdquo;</strong>.
                <div style={{ marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={handleResetCatalogFilter}
                    className={styles.btnSecondary}
                  >
                    Tampilkan Semua Tipologi
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.typologyList}>
                {filteredTypologies.map((item) => (
                  <article key={item.id} className={styles.typologyRowCard}>
                    <BlueprintVisual
                      typology={item.category}
                      title={item.title}
                    />

                    <div className={styles.typologyRowMeta}>
                      <span className={styles.typologyCode}>
                        {item.code} · {item.categoryLabel}
                      </span>
                      <h3 className={styles.typologyTitle}>{item.title}</h3>
                      <p className={styles.typologySummary}>{item.summary}</p>

                      <ul className={styles.bulletList}>
                        {item.scopePoints.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>

                      <div className={styles.typologyActions}>
                        <button
                          type="button"
                          onClick={() => handleSelectReferenceForRab(item)}
                          className={styles.btnPrimary}
                        >
                          Jadikan Referensi RAB
                        </button>
                        <a href="#spesifikasi" className={styles.btnSecondary}>
                          Bandingkan Kelas Finishing
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Material Finish Grade Comparator & Work Process */}
        <section id="spesifikasi" className={styles.specBand}>
          <div className={styles.container}>
            <p className={styles.specEyebrow}>STANDAR PENGERJAAN &amp; MATERIAL</p>
            <h2 className={styles.specTitle}>
              Transparansi Spesifikasi Sebelum Menghitung RAB
            </h2>
            <p className={styles.specLead}>
              Bandingkan perbedaan kelas material tanpa angka per meter
              sembarangan, lalu lihat bagaimana alur survei hingga serah terima
              dijalankan secara tertib.
            </p>

            <div className={styles.specGrid}>
              <div className={styles.gradeCard}>
                <div
                  className={styles.gradeTabRow}
                  role="tablist"
                  aria-label="Pilihan kelas finishing material"
                >
                  {FINISH_GRADES.map((grade) => (
                    <button
                      key={grade.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedGradeId === grade.id}
                      onClick={() => setSelectedGradeId(grade.id)}
                      className={
                        selectedGradeId === grade.id
                          ? styles.gradeTabActive
                          : styles.gradeTab
                      }
                    >
                      {grade.label}
                    </button>
                  ))}
                </div>

                <h3 className={styles.gradeHeading}>{activeGrade.label}</h3>
                <p className={styles.gradeTarget}>{activeGrade.targetUse}</p>

                <div className={styles.gradeSpecBlock}>
                  <span className={styles.gradeSpecLabel}>
                    Kabinet &amp; Pekerjaan Kayu
                  </span>
                  <span className={styles.gradeSpecText}>
                    {activeGrade.cabinetrySpec}
                  </span>
                </div>

                <div className={styles.gradeSpecBlock}>
                  <span className={styles.gradeSpecLabel}>
                    Dinding, Lantai &amp; Plafon
                  </span>
                  <span className={styles.gradeSpecText}>
                    {activeGrade.wallFloorSpec}
                  </span>
                </div>

                <div className={styles.gradeSpecBlock}>
                  <span className={styles.gradeSpecLabel}>
                    Pencahayaan &amp; Kelistrikan
                  </span>
                  <span className={styles.gradeSpecText}>
                    {activeGrade.lightingHardware}
                  </span>
                </div>
              </div>

              <div className={styles.stepList}>
                {EXECUTION_STEPS.map((st) => (
                  <div key={st.num} className={styles.stepRow}>
                    <span className={styles.stepNum}>{st.num}</span>
                    <div>
                      <h3 className={styles.stepTitle}>{st.title}</h3>
                      <p className={styles.stepDesc}>{st.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pre-RAB Survey Request Form via WhatsApp */}
        <section id="minta-rab" className={styles.rabSection}>
          <div className={styles.container}>
            <div className={styles.rabGrid}>
              <div className={styles.rabCard}>
                <p className={styles.eyebrow}>FORMULIR SURVEI &amp; RAB</p>
                <h2 className={styles.sectionTitle}>
                  Kirim Brief Proyek untuk Estimasi RAB via WA
                </h2>
                <p className={styles.sectionLead}>
                  Isi perkiraan luas, lokasi, dan lingkup kerja agar tim estimator
                  bisa menyiapkan agenda survei ukur yang relevan.
                </p>

                <form
                  onSubmit={handleRabSubmit}
                  className={styles.formStack}
                  noValidate
                >
                  <div className={styles.formTwoCols}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="rab-name" className={styles.fieldLabel}>
                        Nama Pemohon
                      </label>
                      <input
                        id="rab-name"
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Mis. Raka Pratama"
                        className={styles.inputControl}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="rab-phone" className={styles.fieldLabel}>
                        Nomor WhatsApp Aktif
                      </label>
                      <input
                        id="rab-phone"
                        type="tel"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="Mis. 0812-xxxx-xxxx"
                        className={styles.inputControl}
                      />
                    </div>
                  </div>

                  <div className={styles.formTwoCols}>
                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="rab-typology"
                        className={styles.fieldLabel}
                      >
                        Jenis Proyek
                      </label>
                      <select
                        id="rab-typology"
                        value={rabTypology}
                        onChange={(e) =>
                          setRabTypology(e.target.value as WorkTypologyId)
                        }
                        className={styles.inputControl}
                      >
                        <option value="renovasi-rumah">Renovasi Rumah</option>
                        <option value="interior-custom">
                          Interior &amp; Kabinet Custom
                        </option>
                        <option value="komersial-kantor">
                          Fit-Out Kafe / Ritel / Kantor
                        </option>
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="rab-grade" className={styles.fieldLabel}>
                        Kelas Material Pilihan
                      </label>
                      <select
                        id="rab-grade"
                        value={selectedGradeId}
                        onChange={(e) =>
                          setSelectedGradeId(e.target.value as FinishGradeId)
                        }
                        className={styles.inputControl}
                      >
                        {FINISH_GRADES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.formTwoCols}>
                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="rab-location"
                        className={styles.fieldLabel}
                      >
                        Kota / Area Lokasi
                      </label>
                      <input
                        id="rab-location"
                        type="text"
                        value={rabLocation}
                        onChange={(e) => setRabLocation(e.target.value)}
                        placeholder="Mis. Kemang, Jakarta Selatan"
                        className={styles.inputControl}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="rab-area" className={styles.fieldLabel}>
                        Perkiraan Luas Area (m2)
                      </label>
                      <input
                        id="rab-area"
                        type="number"
                        min={1}
                        step={1}
                        value={rabArea}
                        onChange={(e) => setRabArea(e.target.value)}
                        placeholder="Mis. 85"
                        className={styles.inputControl}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>
                      Lingkup Pekerjaan yang Dibutuhkan
                    </span>
                    <div className={styles.scopeCheckGrid}>
                      {WORK_SCOPES.map((sc) => {
                        const checked = selectedScopes.includes(sc.id);
                        return (
                          <div
                            key={sc.id}
                            className={`${styles.scopeCheckItem} ${
                              checked ? styles.scopeCheckActive : ""
                            }`}
                          >
                            <input
                              id={sc.id}
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleWorkScope(sc.id)}
                              className={styles.checkboxControl}
                            />
                            <label
                              htmlFor={sc.id}
                              className={styles.scopeLabelText}
                            >
                              {sc.label}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.formTwoCols}>
                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="rab-timeline"
                        className={styles.fieldLabel}
                      >
                        Rencana Mulai Pengerjaan
                      </label>
                      <select
                        id="rab-timeline"
                        value={targetTimeline}
                        onChange={(e) => setTargetTimeline(e.target.value)}
                        className={styles.inputControl}
                      >
                        <option value="Segera (bulan ini)">
                          Segera (bulan ini)
                        </option>
                        <option value="1 - 2 bulan ke depan">
                          1 - 2 bulan ke depan
                        </option>
                        <option value="Masih tahap studi kelayakan">
                          Masih tahap studi kelayakan
                        </option>
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="rab-note" className={styles.fieldLabel}>
                        Catatan Kondisi Awal (Opsional)
                      </label>
                      <input
                        id="rab-note"
                        type="text"
                        value={extraNote}
                        onChange={(e) => setExtraNote(e.target.value)}
                        placeholder="Mis. rumah kosong, perlu bongkar dapur..."
                        className={styles.inputControl}
                      />
                    </div>
                  </div>

                  {formError && (
                    <p role="alert" className={styles.alertError}>
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className={styles.btnPrimary}
                  >
                    {submitting
                      ? "Menyusun Ringkasan Brief..."
                      : "Siapkan Brief RAB & Kirim via WhatsApp"}
                  </button>
                </form>

                {preparedWaUrl && preparedBrief && briefCode && (
                  <div className={styles.briefResult} role="status">
                    <div className={styles.briefTop}>
                      <span className={styles.briefCode}>
                        Ringkasan Brief Siap ({briefCode})
                      </span>
                      <span className={styles.typologyCode}>
                        {selectedScopes.length} item lingkup dipilih
                      </span>
                    </div>
                    <pre className={styles.briefPre}>{preparedBrief}</pre>
                    <div className={styles.briefActions}>
                      <a
                        href={preparedWaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.btnWhatsApp}
                      >
                        Kirim ke WhatsApp Estimator
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyBrief}
                        className={styles.btnSecondary}
                      >
                        {copiedBrief ? "Tersalin" : "Salin Teks Brief"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <aside className={styles.asideColumn}>
                <div className={styles.asideCard}>
                  <p className={styles.eyebrow}>INFORMASI WORKSHOP CONTOH</p>
                  <h3 className={styles.asideTitle}>{STUDIO_CONFIG.brandName}</h3>
                  <p className={styles.asideText}>
                    {STUDIO_CONFIG.workshopPlaceholder}
                  </p>
                  <ul className={styles.asideList}>
                    <li>
                      <strong>Area Layanan:</strong>{" "}
                      {STUDIO_CONFIG.coveragePlaceholder}
                    </li>
                    <li>
                      <strong>Jam Konsultasi:</strong>{" "}
                      {STUDIO_CONFIG.hoursDisplay}
                    </li>
                    <li>
                      <strong>WhatsApp Estimator (Demo):</strong>{" "}
                      {STUDIO_CONFIG.whatsappDisplay}
                    </li>
                  </ul>
                </div>

                <div className={styles.ownerCard}>
                  <p className={styles.eyebrow}>
                    UNTUK PENGELOLA KONTRAKTOR &amp; STUDIO INTERIOR
                  </p>
                  <h3 className={styles.asideTitle}>
                    Ingin Website Portofolio + Brief RAB WA Seperti Ini?
                  </h3>
                  <p className={styles.asideText}>
                    Demo ini dibuat oleh Gusti Cahya agar calon klien jasa
                    interior atau kontraktor datang membawa ukuran m2, lokasi,
                    dan kelas material yang jelas saat menghubungi tim Anda.
                  </p>
                  <a
                    href={buildContractorWhatsAppUrl(
                      "Halo Gusti Cahya, saya tertarik dibuatkan website Kontraktor / Jasa Interior dengan portofolio proyek dan form permintaan RAB via WhatsApp seperti demo Karya Ruang Studio."
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.btnPrimary}
                  >
                    Diskusi Pembuatan Website (WA)
                  </a>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <strong>{STUDIO_CONFIG.brandName}</strong> |{" "}
            {STUDIO_CONFIG.demoMarker} buatan Gusti Cahya. Foto proyek asli,
            spesifikasi material, dan alur RAB WA disesuaikan penuh untuk bisnis
            Anda.
          </div>
          <div className={styles.footerLinks}>
            <a href="#proyek" className={styles.footerLink}>
              Portofolio Proyek
            </a>
            <a href="#minta-rab" className={styles.footerLink}>
              Permintaan RAB
            </a>
            <Link href="/#work" className={styles.footerLink}>
              Kembali ke Portfolio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
