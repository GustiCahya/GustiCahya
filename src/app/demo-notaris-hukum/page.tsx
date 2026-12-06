"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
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

  const [meetingMode, setMeetingMode] = useState<MeetingMode>(
    "Tatap Muka di Kantor"
  );
  const [selectedSlotId, setSelectedSlotId] = useState<string>("slot-0930");
  const [consultDate, setConsultDate] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [matterNote, setMatterNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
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
  }

  function toggleDoc(docId: string) {
    setCheckedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((item) => item !== docId)
        : [...prev, docId]
    );
  }

  function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCopiedTicket(false);

    if (!clientName.trim() || !clientPhone.trim()) {
      setFormError("Mohon lengkapi nama pemohon dan nomor WhatsApp aktif.");
      return;
    }

    const slot =
      TIME_SLOTS.find((s) => s.id === selectedSlotId) ?? TIME_SLOTS[0];
    const phoneDigits = clientPhone.replace(/\D/g, "");
    const generatedCode = `REG-${phoneDigits.slice(-4).padStart(4, "0")}`;
    const docListText =
      checkedInActive.length > 0
        ? checkedInActive.map((d) => d.label).join(", ")
        : "Belum dicek / konsultasi awal berkas";

    const message = [
      `Halo Sekretariat ${NOTARY_CONFIG.firmName},`,
      `Pengajuan jadwal konsultasi (${generatedCode}):`,
      `- Bidang: ${activePractice.title}`,
      `- Metode: ${meetingMode}`,
      `- Tanggal & Jam: ${consultDate || "Menyesuaikan jadwal terdekat"} pukul ${slot.time}`,
      `- Pemohon: ${clientName.trim()} (${clientPhone.trim()})`,
      `- Berkas siap: ${docListText}`,
      matterNote.trim() ? `- Ringkasan perkara: ${matterNote.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    setTicketCode(generatedCode);
    setPreparedSummary(message);
    setPreparedWaUrl(buildLegalWhatsAppUrl(message));
  }

  async function handleCopySummary() {
    if (!preparedSummary) return;
    await navigator.clipboard.writeText(preparedSummary);
    setCopiedTicket(true);
  }

  const quickWaUrl = buildLegalWhatsAppUrl(
    `Halo Sekretariat ${NOTARY_CONFIG.firmName}, saya ingin menjadwalkan konsultasi hukum / kenotariatan.`
  );

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Langsung ke konten utama
      </a>

      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.mastheadTop}>
            <a href="#top" className={styles.brandBlock}>
              <span className={styles.brandTitle}>{NOTARY_CONFIG.firmName}</span>
              <span className={styles.brandSub}>{NOTARY_CONFIG.firmSubtitle}</span>
            </a>

            <div className={styles.mastheadMeta}>
              <div>{NOTARY_CONFIG.hoursWeekday}</div>
              <div>Sekretariat WA: {NOTARY_CONFIG.whatsappDisplay}</div>
            </div>

            <button
              ref={menuBtnRef}
              type="button"
              className={styles.menuButton}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-legal"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? "Tutup" : "Menu"}
            </button>
          </div>

          <div className={styles.mastheadNavBar}>
            <nav className={styles.navDesktop} aria-label="Navigasi utama">
              <a href="#layanan" className={styles.navLink}>
                Layanan &amp; Kelengkapan Warkah
              </a>
              <a href="#alur-kerja" className={styles.navLink}>
                Alur Pembuatan Akta
              </a>
              <a href="#konsultasi" className={styles.navLink}>
                Penjadwalan Konsultasi
              </a>
            </nav>

            <div className={styles.navActionsDesktop}>
              <Link href="/" className={styles.btnGhostLight}>
                Kembali ke Portfolio
              </Link>
              <a href="#konsultasi" className={styles.btnBrass}>
                Jadwalkan Pertemuan
              </a>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-legal"
            className={styles.mobileDrawer}
            aria-label="Navigasi mobile"
          >
            <a
              href="#layanan"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Layanan &amp; Warkah
            </a>
            <a
              href="#alur-kerja"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Alur Pembuatan Akta
            </a>
            <a
              href="#konsultasi"
              className={styles.mobileNavLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              Jadwalkan Konsultasi
            </a>
            <Link href="/" className={styles.mobileNavLink}>
              Kembali ke Portfolio
            </Link>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section id="top" className={styles.heroSection}>
          <div className={styles.container}>
            <div className={styles.heroStatement}>
              <h1 className={styles.heroHeading}>
                Kepastian akta dan nasihat hukum dimulai dari jadwal yang tertib.
              </h1>
              <p className={styles.heroLead}>
                Klien memeriksa daftar warkah wajib di muka sebelum bertemu notaris atau
                konsultan hukum, sehingga penandatanganan akta dan telaah kontrak berjalan
                tepat waktu.
              </p>

              <div className={styles.heroActions}>
                <a href="#konsultasi" className={styles.btnPrimaryLight}>
                  Ajukan Jadwal Konsultasi
                </a>
                <a
                  href={quickWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSecondaryLight}
                >
                  Hubungi Sekretariat WA
                </a>
              </div>
            </div>
          </div>

          <div
            className={styles.practiceIndexStrip}
            role="tablist"
            aria-label="Pilih bidang layanan hukum dan kenotariatan"
          >
            {PRACTICE_AREAS.map((area) => {
              const isActive = area.id === activePracticeId;
              return (
                <button
                  key={area.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectPractice(area.id)}
                  className={`${styles.indexTab} ${
                    isActive ? styles.indexTabActive : ""
                  }`}
                >
                  <span className={styles.indexCode}>BIDANG {area.code}</span>
                  <span className={styles.indexTitle}>{area.shortTitle}</span>
                  <span className={styles.indexEstimate}>{area.sessionEstimate}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section id="layanan" className={styles.section}>
          <div className={`${styles.container} ${styles.dossierGrid}`}>
            <div>
              <h2 className={styles.sectionHeading}>{activePractice.title}</h2>
              <p className={styles.sectionLead}>{activePractice.summary}</p>

              <ul className={styles.deliverableList}>
                {activePractice.deliverables.map((item) => (
                  <li key={item} className={styles.deliverableItem}>
                    {item}
                  </li>
                ))}
              </ul>

              <a href="#konsultasi" className={styles.btnPrimaryDark}>
                Lanjutkan dengan Bidang Ini
              </a>
            </div>

            <div className={styles.checklistPanel}>
              <div className={styles.checklistHeader}>
                <h3 className={styles.checklistTitle}>
                  Daftar Kelengkapan Warkah ({checkedInActive.length}/
                  {activePractice.documents.length})
                </h3>
              </div>

              <input
                type="search"
                aria-label="Cari dokumen syarat"
                placeholder="Cari syarat berkas..."
                className={styles.searchInput}
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
              />

              {visibleDocs.map((doc) => {
                const checked = checkedDocIds.includes(doc.id);
                return (
                  <label key={doc.id} className={styles.docRow}>
                    <input
                      type="checkbox"
                      className={styles.docCheckbox}
                      checked={checked}
                      onChange={() => toggleDoc(doc.id)}
                    />
                    <span>
                      <span className={styles.docLabel}>{doc.label}</span>
                      <span className={styles.docNote}>{doc.note}</span>
                    </span>
                  </label>
                );
              })}

              <div className={styles.checklistFooter}>
                <span>
                  Berkas tercentang otomatis masuk ke ringkasan pengajuan jadwal.
                </span>
                <a href="#konsultasi" className={styles.btnSecondaryDark}>
                  Bawa ke Jadwal
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="alur-kerja" className={styles.workflowBand}>
          <div className={styles.container}>
            <h2 className={styles.sectionHeading}>
              Alur Konsultasi Terstruktur Tanpa Chat Berulang
            </h2>
            <p className={styles.sectionLead}>
              Setiap calon klien melalui tahapan verifikasi berkas yang rapi sebelum
              sekretariat mengonfirmasi jam pertemuan.
            </p>

            <div className={styles.workflowGrid}>
              {WORKFLOW_LEDGER.map((row) => (
                <div key={row.step} className={styles.workflowStep}>
                  <span className={styles.stepNum}>{row.step}</span>
                  <h3 className={styles.stepTitle}>{row.title}</h3>
                  <p className={styles.stepDetail}>{row.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="konsultasi" className={styles.section}>
          <div className={`${styles.container} ${styles.bookingGrid}`}>
            <div className={styles.bookingPanel}>
              <h2 className={styles.sectionHeading}>Ajukan Jadwal Pertemuan</h2>
              <p className={styles.sectionLead}>
                Pilih metode konsultasi, slot waktu, serta isi data pemohon untuk
                menghasilkan tiket pengajuan jadwal ke WhatsApp sekretariat.
              </p>

              <form onSubmit={handleBookingSubmit} noValidate>
                <div className={styles.modeGroup} role="group" aria-label="Metode pertemuan">
                  {(
                    ["Tatap Muka di Kantor", "Video Call Terjadwal"] as MeetingMode[]
                  ).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setMeetingMode(mode)}
                      className={`${styles.modeBtn} ${
                        meetingMode === mode ? styles.modeBtnActive : ""
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <label className={styles.fieldLabel}>Pilih Slot Waktu Tersedia</label>
                <div className={styles.slotGrid}>
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`${styles.slotBtn} ${
                        selectedSlotId === slot.id ? styles.slotBtnActive : ""
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>

                <div className={styles.formTwoCols}>
                  <div>
                    <label htmlFor="consult-date" className={styles.fieldLabel}>
                      Tanggal Rencana
                    </label>
                    <input
                      id="consult-date"
                      type="date"
                      className={styles.input}
                      value={consultDate}
                      onChange={(e) => setConsultDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="client-name" className={styles.fieldLabel}>
                      Nama Pemohon / Perusahaan *
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      placeholder="Contoh: PT Maju Sejahtera / Bpk. Hendra"
                      className={styles.input}
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ marginBottom: "14px" }}>
                  <label htmlFor="client-phone" className={styles.fieldLabel}>
                    Nomor WhatsApp *
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    placeholder="0812-xxxx-xxxx"
                    className={styles.input}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <label htmlFor="matter-note" className={styles.fieldLabel}>
                    Ringkasan Keperluan Akta / Perkara (Opsional)
                  </label>
                  <textarea
                    id="matter-note"
                    className={styles.textarea}
                    placeholder="Contoh: Pendirian PT dengan 2 pemegang saham, atau balik nama sertifikat SHM."
                    value={matterNote}
                    onChange={(e) => setMatterNote(e.target.value)}
                  />
                </div>

                {formError && <p className={styles.errorText}>{formError}</p>}

                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  <button type="submit" className={styles.btnPrimaryDark}>
                    Buat Tiket Konsultasi WA
                  </button>
                  <a
                    href={quickWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondaryDark}
                  >
                    Chat Sekretariat Langsung
                  </a>
                </div>
              </form>

              {preparedSummary && preparedWaUrl && ticketCode && (
                <div className={styles.summaryBox} role="status">
                  <div className={styles.summaryHeader}>
                    <strong>Ringkasan Pengajuan Jadwal</strong>
                    <span className={styles.ticketTag}>{ticketCode}</span>
                  </div>
                  <p className={styles.summaryText}>{preparedSummary}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    <a
                      href={preparedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnPrimaryDark}
                    >
                      Kirim ke WhatsApp Sekretariat
                    </a>
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className={styles.btnSecondaryDark}
                    >
                      {copiedTicket ? "Tersalin" : "Salin Ringkasan"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <aside className={styles.credentialLedger} aria-label="Verifikasi legalitas kantor">
              <h3 className={styles.credentialTitle}>Verifikasi Legalitas Kantor</h3>
              <p className={styles.credentialLead}>
                Slot terstruktur untuk nomor SK pengangkatan, keanggotaan profesi, dan
                alamat resmi kantor Anda.
              </p>

              <div className={styles.credentialItem}>
                <span className={styles.credentialLabel}>SK Pengangkatan</span>
                <span className={styles.credentialValue}>
                  {NOTARY_CONFIG.skPlaceholder}
                </span>
              </div>

              <div className={styles.credentialItem}>
                <span className={styles.credentialLabel}>Organisasi Profesi</span>
                <span className={styles.credentialValue}>
                  {NOTARY_CONFIG.associationPlaceholder}
                </span>
              </div>

              <div className={styles.credentialItem}>
                <span className={styles.credentialLabel}>Kemitraan Lembaga</span>
                <span className={styles.credentialValue}>
                  {NOTARY_CONFIG.npwpPlaceholder}
                </span>
              </div>

              <div className={styles.credentialItem}>
                <span className={styles.credentialLabel}>Alamat Kantor Contoh</span>
                <span className={styles.credentialValue}>
                  {NOTARY_CONFIG.addressPlaceholder}
                </span>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <span>
            {NOTARY_CONFIG.firmName} | {NOTARY_CONFIG.hoursSaturday}
          </span>
          <span>
            Demo Website Kantor Notaris &amp; Law Firm oleh Gusti Cahya |{" "}
            <Link href="/" className={styles.footerLink}>
              Kembali ke Portfolio
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
