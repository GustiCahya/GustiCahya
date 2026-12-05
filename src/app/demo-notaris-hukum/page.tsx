"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  NOTARY_CONFIG,
  PRACTICE_AREAS,
  TIME_SLOTS,
  WORKFLOW_LEDGER,
  buildLegalWhatsAppUrl,
  type PracticeId,
} from "./legalData";
import styles from "./demo-notaris-hukum.module.css";

type MeetingMode = "Tatap Muka di Kantor" | "Video Call Terjadwal";

export default function DemoNotarisHukumPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePracticeId, setActivePracticeId] =
    useState<PracticeId>("badan-usaha");
  const [checkedDocIds, setCheckedDocIds] = useState<string[]>([
    "doc-ktp-pendiri",
  ]);
  const [docSearch, setDocSearch] = useState("");
  const [docLoading, setDocLoading] = useState(false);

  const [meetingMode, setMeetingMode] = useState<MeetingMode>(
    "Tatap Muka di Kantor"
  );
  const [selectedSlotId, setSelectedSlotId] = useState<string>("slot-0930");
  const [consultDate, setConsultDate] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [matterNote, setMatterNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [preparedSummary, setPreparedSummary] = useState<string | null>(null);
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);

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

  const activePractice =
    PRACTICE_AREAS.find((p) => p.id === activePracticeId) ?? PRACTICE_AREAS[0];

  const normalizedQuery = docSearch.trim().toLowerCase();
  const visibleDocs = activePractice.documents.filter((doc) => {
    if (!normalizedQuery) return true;
    return (
      doc.label.toLowerCase().includes(normalizedQuery) ||
      doc.note.toLowerCase().includes(normalizedQuery)
    );
  });

  const checkedInActive = activePractice.documents.filter((doc) =>
    checkedDocIds.includes(doc.id)
  );

  function handleSelectPractice(id: PracticeId) {
    setActivePracticeId(id);
    setDocSearch("");
    setDocLoading(true);
    window.setTimeout(() => {
      setDocLoading(false);
    }, 220);
  }

  function toggleDoc(docId: string) {
    setCheckedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((item) => item !== docId)
        : [...prev, docId]
    );
  }

  function handleRefreshDocs() {
    setDocLoading(true);
    window.setTimeout(() => {
      setDocLoading(false);
    }, 320);
  }

  function handleResetDocSearch() {
    setDocSearch("");
  }

  function handleBookingSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = clientName.trim();
    const trimmedPhone = clientPhone.trim();
    const chosenSlot = TIME_SLOTS.find((s) => s.id === selectedSlotId);

    if (!trimmedName) {
      setFormError("Mohon isi nama lengkap pemohon atau perwakilan badan usaha.");
      return;
    }
    if (!trimmedPhone || trimmedPhone.length < 8) {
      setFormError("Mohon isi nomor WhatsApp aktif yang dapat dihubungi.");
      return;
    }
    if (!consultDate) {
      setFormError("Mohon pilih tanggal rencana konsultasi.");
      return;
    }
    if (!chosenSlot || !chosenSlot.available) {
      setFormError("Mohon pilih slot jam konsultasi yang masih tersedia.");
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const code = `REG-${activePractice.code}-${consultDate.replace(/-/g, "").slice(-4)}`;
      const readyLabels = checkedInActive.map((d) => `  [Siap] ${d.label}`);
      const pendingLabels = activePractice.documents
        .filter((d) => !checkedDocIds.includes(d.id))
        .map((d) => `  [Menyusul] ${d.label}`);

      const msg = [
        `Halo Sekretaris ${NOTARY_CONFIG.firmName},`,
        `Saya mengajukan jadwal konsultasi terstruktur (${code}):`,
        "",
        `- Pemohon: ${trimmedName} (${trimmedPhone})`,
        `- Bidang Layanan: ${activePractice.title}`,
        `- Metode: ${meetingMode}`,
        `- Jadwal: ${consultDate}, pukul ${chosenSlot.time}`,
        `- Status Berkas (${checkedInActive.length}/${activePractice.documents.length} siap):`,
        ...readyLabels,
        ...pendingLabels,
        matterNote.trim() ? `- Ringkasan Perkara: ${matterNote.trim()}` : null,
        "",
        "Mohon konfirmasi kesesuaian slot jadwal tersebut. Terima kasih.",
      ]
        .filter(Boolean)
        .join("\n");

      setTicketCode(code);
      setPreparedSummary(msg);
      setPreparedWaUrl(buildLegalWhatsAppUrl(msg));
      setSubmitting(false);
    }, 320);
  }

  async function handleCopyTicket() {
    if (!preparedSummary) return;
    try {
      await navigator.clipboard.writeText(preparedSummary);
      setCopiedTicket(true);
      window.setTimeout(() => setCopiedTicket(false), 1800);
    } catch {
      setCopiedTicket(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#top" className={styles.brandLink}>
            <span className={styles.brandName}>{NOTARY_CONFIG.firmName}</span>
            <span className={styles.brandSub}>{NOTARY_CONFIG.firmSubtitle}</span>
          </a>

          <nav className={styles.navDesktop} aria-label="Navigasi utama">
            <a href="#layanan" className={styles.navLink}>
              Layanan &amp; Berkas
            </a>
            <a href="#alur-kerja" className={styles.navLink}>
              Kredibilitas &amp; Alur
            </a>
            <a href="#konsultasi" className={styles.navLink}>
              Jadwal Konsultasi
            </a>
          </nav>

          <div className={styles.navActions}>
            <Link href="/#work" className={styles.btnBackPortfolio}>
              Kembali ke Portfolio
            </Link>
            <a href="#konsultasi" className={styles.btnHeaderPrimary}>
              Jadwalkan Konsultasi
            </a>
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            className={styles.mobileMenuToggle}
            aria-expanded={mobileMenuOpen}
            aria-controls="legal-mobile-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? "Tutup" : "Menu"}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="legal-mobile-drawer"
            className={styles.mobileDrawer}
            aria-label="Menu seluler"
          >
            <a
              href="#layanan"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Layanan &amp; Berkas
            </a>
            <a
              href="#alur-kerja"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Kredibilitas &amp; Alur
            </a>
            <a
              href="#konsultasi"
              className={styles.mobileDrawerLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Jadwalkan Konsultasi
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
        {/* Asymmetric Hero with Live Intake Dossier */}
        <section className={styles.heroSection}>
          <div className={styles.container}>
            <div className={styles.heroGrid}>
              <div>
                <p className={styles.demoBannerNote}>
                  {NOTARY_CONFIG.demoMarker}
                </p>
                <h1 className={styles.heroHeading}>
                  Kepastian akta dan nasihat hukum dimulai dari jadwal yang tertib.
                </h1>
                <p className={styles.heroLead}>
                  Website resmi membantu kantor notaris, PPAT, dan firma hukum
                  menyaring kebutuhan perkara, memeriksa kelengkapan warkah di
                  muka, dan mengarahkan klien memilih jam konsultasi pasti.
                </p>

                <div className={styles.heroActions}>
                  <a href="#konsultasi" className={styles.btnPrimary}>
                    Ajukan Jadwal Konsultasi
                  </a>
                  <a href="#layanan" className={styles.btnSecondary}>
                    Cek Daftar Berkas Wajib
                  </a>
                </div>

                <p className={styles.heroMetaNote}>
                  Seluruh teks contoh, slot SK pengangkatan, dan alamat di halaman
                  ini dapat disesuaikan dengan legalitas resmi kantor Anda.
                </p>
              </div>

              <aside
                className={styles.dossierCard}
                aria-label="Pratinjau ringkas kebutuhan perkara"
              >
                <div className={styles.dossierSwitchRow}>
                  {PRACTICE_AREAS.map((area) => (
                    <button
                      key={area.id}
                      type="button"
                      className={
                        area.id === activePracticeId
                          ? styles.chipActive
                          : styles.chipIdle
                      }
                      onClick={() => handleSelectPractice(area.id)}
                    >
                      {area.shortTitle}
                    </button>
                  ))}
                </div>

                <div className={styles.dossierHeader}>
                  <span className={styles.dossierTag}>
                    BIDANG {activePractice.code}
                  </span>
                  <span className={styles.dossierEstimate}>
                    {activePractice.sessionEstimate}
                  </span>
                </div>

                <h2 className={styles.dossierTitle}>{activePractice.title}</h2>
                <p className={styles.dossierSummary}>{activePractice.summary}</p>

                <p className={styles.dossierListHeading}>Cakupan Pekerjaan</p>
                <ul className={styles.dossierList}>
                  {activePractice.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <div className={styles.dossierFooter}>
                  <span className={styles.dossierReadiness}>
                    Berkas awal siap: {checkedInActive.length} dari{" "}
                    {activePractice.documents.length}
                  </span>
                  <a href="#konsultasi" className={styles.stateBtnSmall}>
                    Pilih Slot Waktu
                  </a>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Interactive Scope & Required Document Checklist */}
        <section id="layanan" className={styles.ledgerSection}>
          <div className={styles.container}>
            <div className={styles.sectionTopRow}>
              <div>
                <p className={styles.sectionEyebrow}>
                  PRA-SELEKSI KELENGKAPAN DOKUMEN
                </p>
                <h2 className={styles.sectionHeading}>
                  Pilih Layanan &amp; Centang Berkas yang Sudah Siap
                </h2>
                <p className={styles.sectionLead}>
                  Hasil centang Anda otomatis masuk ke formulir pengajuan jadwal
                  agar tim notaris atau advokat dapat memberi evaluasi awal lebih
                  cepat.
                </p>
              </div>

              <div className={styles.searchControlWrap}>
                <label htmlFor="doc-search" className={styles.fieldLabel}>
                  Cari syarat berkas
                </label>
                <div className={styles.searchRow}>
                  <input
                    id="doc-search"
                    type="search"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Mis. KTP, PBB, NIB, akta..."
                    className={styles.inputControl}
                  />
                  <button
                    type="button"
                    onClick={handleRefreshDocs}
                    className={styles.stateBtnSmall}
                  >
                    Muat Ulang
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.ledgerGrid}>
              <div
                className={styles.practiceTabsRail}
                role="tablist"
                aria-label="Bidang praktik hukum dan kenotariatan"
              >
                {PRACTICE_AREAS.map((area) => {
                  const selected = area.id === activePracticeId;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleSelectPractice(area.id)}
                      className={
                        selected
                          ? styles.practiceTabBtnActive
                          : styles.practiceTabBtn
                      }
                    >
                      <span className={styles.practiceCode}>
                        BIDANG {area.code} · {area.sessionEstimate}
                      </span>
                      <span className={styles.practiceTabTitle}>
                        {area.title}
                      </span>
                      <span className={styles.practiceTabSub}>
                        {area.documents.length} syarat dokumen utama
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.checklistPanel} role="tabpanel">
                <div className={styles.checklistPanelTop}>
                  <h3 className={styles.checklistTitle}>
                    Daftar Warkah: {activePractice.shortTitle}
                  </h3>
                  <span className={styles.dossierReadiness}>
                    {checkedInActive.length}/{activePractice.documents.length}{" "}
                    berkas dicentang
                  </span>
                </div>

                {docLoading ? (
                  <div className={styles.loadingBanner} role="status">
                    Memuat daftar kelengkapan berkas {activePractice.shortTitle}
                    ...
                  </div>
                ) : visibleDocs.length === 0 ? (
                  <div className={styles.emptyBanner} role="status">
                    Tidak ada syarat dokumen yang cocok dengan kata kunci{" "}
                    <strong>&ldquo;{docSearch}&rdquo;</strong> pada layanan ini.
                    <div className={styles.emptyActions}>
                      <button
                        type="button"
                        onClick={handleResetDocSearch}
                        className={styles.stateBtnSmall}
                      >
                        Tampilkan Semua Syarat
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.checklistStack}>
                    {visibleDocs.map((doc) => {
                      const isChecked = checkedDocIds.includes(doc.id);
                      return (
                        <div
                          key={doc.id}
                          className={`${styles.docCheckRow} ${
                            isChecked ? styles.docCheckRowChecked : ""
                          }`}
                        >
                          <input
                            id={doc.id}
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleDoc(doc.id)}
                            className={styles.docCheckbox}
                          />
                          <label htmlFor={doc.id} className={styles.docLabelWrap}>
                            <span className={styles.docLabelText}>
                              {doc.label}
                            </span>
                            <span className={styles.docNoteText}>
                              {doc.note}
                            </span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Credibility & Workflow Contrast Band */}
        <section id="alur-kerja" className={styles.credibilityBand}>
          <div className={styles.container}>
            <p className={styles.credibilityEyebrow}>
              TATA KELOLA KREDIBILITAS &amp; PENERIMAAN KLIEN
            </p>
            <h2 className={styles.credibilityHeading}>
              Alur Konsultasi Terstruktur Tanpa Chat Berulang
            </h2>
            <p className={styles.credibilityLead}>
              Dirancang agar calon klien melihat profesionalitas kantor sejak
              halaman pertama, sekaligus memastikan sekretariat menerima data
              perkara yang utuh sebelum menjadwalkan pertemuan.
            </p>

            <div className={styles.credibilityGrid}>
              <div className={styles.workflowList}>
                {WORKFLOW_LEDGER.map((row) => (
                  <div key={row.step} className={styles.workflowRow}>
                    <span className={styles.workflowStepNum}>{row.step}</span>
                    <div>
                      <h3 className={styles.workflowRowTitle}>{row.title}</h3>
                      <p className={styles.workflowRowDesc}>{row.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <aside
                className={styles.credentialCard}
                aria-label="Slot verifikasi legalitas kantor"
              >
                <h3 className={styles.credentialTitle}>
                  Struktur Verifikasi Resmi
                </h3>
                <p className={styles.credentialDesc}>
                  Tempat khusus untuk menampilkan nomor surat keputusan dan
                  keanggotaan profesi asli agar klien yakin sebelum bertemu.
                </p>

                <div className={styles.credentialSlot}>
                  <span className={styles.credentialSlotLabel}>
                    Surat Keputusan Jabatan
                  </span>
                  <span className={styles.credentialSlotValue}>
                    {NOTARY_CONFIG.skPlaceholder}
                  </span>
                </div>

                <div className={styles.credentialSlot}>
                  <span className={styles.credentialSlotLabel}>
                    Keanggotaan Organisasi Profesi
                  </span>
                  <span className={styles.credentialSlotValue}>
                    {NOTARY_CONFIG.associationPlaceholder}
                  </span>
                </div>

                <div className={styles.credentialSlot}>
                  <span className={styles.credentialSlotLabel}>
                    Kemitraan Lembaga Keuangan
                  </span>
                  <span className={styles.credentialSlotValue}>
                    {NOTARY_CONFIG.npwpPlaceholder}
                  </span>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Scheduled Consultation Booking & Chambers Info */}
        <section id="konsultasi" className={styles.bookingSection}>
          <div className={styles.container}>
            <div className={styles.bookingGrid}>
              <div className={styles.bookingCard}>
                <p className={styles.sectionEyebrow}>
                  PENJADWALAN KONSULTASI RESMI
                </p>
                <h2 className={styles.sectionHeading}>
                  Ajukan Jadwal Pertemuan
                </h2>
                <p className={styles.sectionLead}>
                  Pilih metode pertemuan, tanggal, dan jam yang diinginkan untuk
                  menghasilkan ringkasan pengajuan jadwal ke WhatsApp sekretariat.
                </p>

                <form
                  onSubmit={handleBookingSubmit}
                  className={styles.formStack}
                  style={{ marginTop: "20px" }}
                  noValidate
                >
                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="consult-practice"
                      className={styles.fieldLabel}
                    >
                      Bidang Layanan
                    </label>
                    <select
                      id="consult-practice"
                      value={activePracticeId}
                      onChange={(e) =>
                        handleSelectPractice(e.target.value as PracticeId)
                      }
                      className={styles.inputControl}
                    >
                      {PRACTICE_AREAS.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.code} · {area.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Metode Pertemuan</span>
                    <div className={styles.modeRow}>
                      {(
                        [
                          "Tatap Muka di Kantor",
                          "Video Call Terjadwal",
                        ] as MeetingMode[]
                      ).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={meetingMode === mode}
                          onClick={() => setMeetingMode(mode)}
                          className={
                            meetingMode === mode
                              ? styles.slotBtnSelected
                              : styles.slotBtn
                          }
                        >
                          <span className={styles.slotTime}>{mode}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.formGridTwo}>
                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="client-name"
                        className={styles.fieldLabel}
                      >
                        Nama Pemohon / Perusahaan
                      </label>
                      <input
                        id="client-name"
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Mis. Hendra Wijaya / PT Maju Jaya"
                        className={styles.inputControl}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="client-phone"
                        className={styles.fieldLabel}
                      >
                        Nomor WhatsApp Aktif
                      </label>
                      <input
                        id="client-phone"
                        type="tel"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="Mis. 0812-xxxx-xxxx"
                        className={styles.inputControl}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="consult-date" className={styles.fieldLabel}>
                      Tanggal Rencana Konsultasi
                    </label>
                    <input
                      id="consult-date"
                      type="date"
                      value={consultDate}
                      onChange={(e) => setConsultDate(e.target.value)}
                      className={styles.inputControl}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>
                      Pilihan Slot Waktu (WIB)
                    </span>
                    <div className={styles.slotsGrid}>
                      {TIME_SLOTS.map((slot) => {
                        const selected = selectedSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={!slot.available}
                            aria-pressed={selected}
                            onClick={() => setSelectedSlotId(slot.id)}
                            className={
                              selected ? styles.slotBtnSelected : styles.slotBtn
                            }
                          >
                            <span className={styles.slotTime}>{slot.time}</span>
                            <span className={styles.slotMeta}>
                              {slot.available
                                ? `${slot.sessionNote} (Tersedia)`
                                : `${slot.sessionNote} (Penuh)`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="matter-note" className={styles.fieldLabel}>
                      Ringkasan Singkat Kebutuhan (Opsional)
                    </label>
                    <textarea
                      id="matter-note"
                      rows={3}
                      value={matterNote}
                      onChange={(e) => setMatterNote(e.target.value)}
                      placeholder="Contoh: Pendirian PT dengan 2 pemegang saham, atau balik nama SHM di Jakarta Selatan..."
                      className={styles.inputControl}
                    />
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
                      ? "Menyiapkan Tiket Jadwal..."
                      : "Buat Tiket & Kirim ke WhatsApp Sekretariat"}
                  </button>
                </form>

                {preparedWaUrl && preparedSummary && ticketCode && (
                  <div className={styles.ticketResult} role="status">
                    <div className={styles.ticketHeader}>
                      <span className={styles.ticketBadge}>
                        Tiket Jadwal Siap ({ticketCode})
                      </span>
                      <span className={styles.dossierReadiness}>
                        {checkedInActive.length}/{activePractice.documents.length}{" "}
                        berkas siap
                      </span>
                    </div>
                    <pre className={styles.ticketPre}>{preparedSummary}</pre>
                    <div className={styles.ticketActions}>
                      <a
                        href={preparedWaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.btnWhatsApp}
                      >
                        Kirim via WhatsApp Sekretariat
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyTicket}
                        className={styles.btnSecondary}
                      >
                        {copiedTicket ? "Tersalin" : "Salin Ringkasan"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <aside className={styles.officeAside}>
                <div className={styles.officeCard}>
                  <p className={styles.sectionEyebrow}>INFORMASI KANTOR CONTOH</p>
                  <h3 className={styles.asideTitle}>{NOTARY_CONFIG.firmName}</h3>
                  <p className={styles.asideBody}>
                    {NOTARY_CONFIG.addressPlaceholder}
                  </p>
                  <ul className={styles.asideDetailList}>
                    <li>
                      <strong>Jam Layanan:</strong> {NOTARY_CONFIG.hoursWeekday}
                    </li>
                    <li>
                      <strong>Akhir Pekan:</strong>{" "}
                      {NOTARY_CONFIG.hoursSaturday}
                    </li>
                    <li>
                      <strong>WhatsApp Sekretariat (Demo):</strong>{" "}
                      {NOTARY_CONFIG.whatsappDisplay}
                    </li>
                  </ul>
                </div>

                <div className={styles.ownerOfferCard}>
                  <p className={styles.sectionEyebrow}>
                    UNTUK PENGELOLA KANTOR HUKUM &amp; NOTARIS
                  </p>
                  <h3 className={styles.asideTitle}>
                    Ingin Sistem Jadwal &amp; Kredibilitas Seperti Ini?
                  </h3>
                  <p className={styles.asideBody}>
                    Seluruh halaman ini adalah demo fungsional buatan Gusti
                    Cahya. Profil partner, nomor SK resmi, daftar biaya/layanan,
                    dan alur konfirmasi WhatsApp atau Google Calendar bisa
                    disesuaikan penuh untuk kantor Anda.
                  </p>
                  <a
                    href={buildLegalWhatsAppUrl(
                      "Halo Gusti Cahya, saya tertarik dibuatkan website Kantor Notaris / Law Firm dengan alur konsultasi terjadwal seperti demo Pradana & Rekan."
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
            <strong>{NOTARY_CONFIG.firmName}</strong> |{" "}
            {NOTARY_CONFIG.demoMarker} buatan Gusti Cahya. Nama, alamat contoh,
            dan jadwal dapat disesuaikan untuk firma hukum maupun kantor notaris
            Anda.
          </div>
          <div className={styles.footerLinks}>
            <a href="#layanan" className={styles.footerLink}>
              Layanan &amp; Berkas
            </a>
            <a href="#konsultasi" className={styles.footerLink}>
              Jadwal Konsultasi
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
