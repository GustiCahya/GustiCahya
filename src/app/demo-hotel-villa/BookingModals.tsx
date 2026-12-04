"use client";

import { useEffect, useRef, useState } from "react";
import {
  CHAPTERS,
  HOTEL_VILLA_CONFIG,
  PICTURES,
  buildHotelWhatsAppUrl,
  getPictureUrl,
  type AerisChapter,
} from "./aerisData";
import styles from "./demo-hotel-villa.module.css";

export type ActiveModal = null | "booking" | "residences" | "contact";

interface BookingModalsProps {
  activeModal: ActiveModal;
  currentChapter: AerisChapter;
  currentPicIndex: number;
  paused: boolean;
  onTogglePause: () => void;
  onJumpToIndex: (index: number) => void;
  onSwitchModal: (modal: ActiveModal) => void;
  onClose: () => void;
}

export default function BookingModals({
  activeModal,
  currentChapter,
  currentPicIndex,
  paused,
  onTogglePause,
  onJumpToIndex,
  onSwitchModal,
  onClose,
}: BookingModalsProps) {
  const [pickedChapterId, setPickedChapterId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);
  const [preparedSummary, setPreparedSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [contactTrack, setContactTrack] = useState<"guest" | "owner">("owner");
  const [ownerName, setOwnerName] = useState("");
  const [propertyName, setPropertyName] = useState("");
  const [ownerWaUrl, setOwnerWaUrl] = useState<string | null>(null);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setFormError(null);
        setOwnerError(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const selectedChapterId = pickedChapterId ?? currentChapter.id;
  const chosenChapter =
    CHAPTERS.find((c) => c.id === selectedChapterId) ?? CHAPTERS[0];

  function handleBookingSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedGuest = guestName.trim();
    if (!trimmedGuest) {
      setFormError("Please enter your name so the concierge can greet you.");
      return;
    }
    if (!checkIn || !checkOut) {
      setFormError("Please select both check-in and check-out dates.");
      return;
    }
    if (checkOut <= checkIn) {
      setFormError("Check-out date must be after the check-in date.");
      return;
    }

    const msg = [
      `Halo ${HOTEL_VILLA_CONFIG.brand} ${HOTEL_VILLA_CONFIG.subBrand} Concierge,`,
      "",
      `Saya ingin melakukan Direct Reservation (tanpa komisi OTA):`,
      `- Tamu: ${trimmedGuest}`,
      `- Residence: ${chosenChapter.residenceName} (${chosenChapter.label})`,
      `- Check-in: ${checkIn}`,
      `- Check-out: ${checkOut}`,
      `- Jumlah Tamu: ${guests} orang`,
      notes.trim() ? `- Catatan: ${notes.trim()}` : null,
      "",
      "Mohon konfirmasi ketersediaan & direct rate. Terima kasih.",
    ]
      .filter(Boolean)
      .join("\n");

    setPreparedSummary(msg);
    setPreparedWaUrl(buildHotelWhatsAppUrl(msg));
  }

  function handleOwnerSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOwnerError(null);
    if (!ownerName.trim() || !propertyName.trim()) {
      setOwnerError(
        "Please enter your name and hotel or villa property name."
      );
      return;
    }
    const msg = [
      "Halo Gusti Cahya,",
      `Saya ${ownerName.trim()} dari ${propertyName.trim()}.`,
      "Saya tertarik dibuatkan website showcase Hotel & Villa dengan alur Direct Booking WhatsApp (bebas komisi OTA) seperti demo AERIS Sky Homes.",
      "Bisa diskusi estimasi waktu dan biayanya?",
    ].join("\n");
    setOwnerWaUrl(buildHotelWhatsAppUrl(msg));
  }

  async function handleCopySummary() {
    if (!preparedSummary) return;
    try {
      await navigator.clipboard.writeText(preparedSummary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={styles.modalPanel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="aeris-modal-title"
      >
        <div className={styles.modalHeader}>
          <div>
            <p className={styles.modalEyebrow}>
              {activeModal === "booking" && "DIRECT WHATSAPP RESERVATION"}
              {activeModal === "residences" && "THE 33-PHOTO ARCHITECTURAL RING"}
              {activeModal === "contact" && "CONCIERGE & HOSPITALITY DEMO"}
            </p>
            <h2 id="aeris-modal-title" className={styles.modalTitle}>
              {activeModal === "booking" && "Find Your Sky Residence"}
              {activeModal === "residences" && "Global Residences & Stops"}
              {activeModal === "contact" && "Direct Inquiry via WhatsApp"}
            </h2>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Close dialog"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {activeModal === "booking" && (
          <div className={styles.modalBody}>
            <p className={styles.modalLead}>
              Book straight with the property team via WhatsApp so every inquiry
              arrives directly without OTA marketplace commissions.
            </p>

            <form onSubmit={handleBookingSubmit} className={styles.formStack} noValidate>
              <div className={styles.fieldGroup}>
                <label htmlFor="res-chapter" className={styles.fieldLabel}>
                  Preferred Residence
                </label>
                <select
                  id="res-chapter"
                  value={selectedChapterId}
                  onChange={(e) => setPickedChapterId(e.target.value)}
                  className={styles.fieldInput}
                >
                  {CHAPTERS.map((chap) => (
                    <option key={chap.id} value={chap.id}>
                      {chap.label} · {chap.residenceName}
                    </option>
                  ))}
                </select>
                <p className={styles.fieldHint}>{chosenChapter.residenceNote}</p>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="guest-name" className={styles.fieldLabel}>
                  Guest Full Name
                </label>
                <input
                  id="guest-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Nadia Pratama"
                  className={styles.fieldInput}
                  autoComplete="name"
                />
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="check-in" className={styles.fieldLabel}>
                    Check-in
                  </label>
                  <input
                    id="check-in"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className={styles.fieldInput}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label htmlFor="check-out" className={styles.fieldLabel}>
                    Check-out
                  </label>
                  <input
                    id="check-out"
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className={styles.fieldInput}
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="guest-count" className={styles.fieldLabel}>
                  Guests
                </label>
                <select
                  id="guest-count"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className={styles.fieldInput}
                >
                  {["1", "2", "3", "4", "5", "6"].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === "1" ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="booking-notes" className={styles.fieldLabel}>
                  Arrival Transfer or Requests (Optional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Airport pickup, late evening check-in, private dining..."
                  className={styles.fieldInput}
                />
              </div>

              {formError && (
                <p role="alert" className={styles.errorBox}>
                  Error: {formError}
                </p>
              )}

              <button type="submit" className={styles.primaryBtn}>
                Prepare Direct WhatsApp Request
              </button>
            </form>

            {preparedWaUrl && preparedSummary && (
              <div className={styles.resultBox} role="status">
                <p className={styles.resultHeading}>
                  Ready for WhatsApp Concierge
                </p>
                <pre className={styles.summaryPre}>{preparedSummary}</pre>
                <div className={styles.resultActions}>
                  <a
                    href={preparedWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.waBtn}
                  >
                    Open in WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className={styles.secondaryBtn}
                  >
                    {copied ? "Copied" : "Copy Text"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeModal === "residences" && (
          <div className={styles.modalBody}>
            <div className={styles.controlsBar}>
              <p className={styles.modalLeadCompact}>
                Click any scene to jump the continuous dive to that viewpoint.
              </p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={onTogglePause}
              >
                {paused ? "Resume Drift (Space)" : "Pause Drift (Space)"}
              </button>
            </div>

            <div className={styles.chapterJumpRow}>
              {CHAPTERS.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => {
                    onJumpToIndex(chap.startIndex);
                    onClose();
                  }}
                  className={
                    chap.id === currentChapter.id
                      ? styles.chapterBtnActive
                      : styles.chapterBtn
                  }
                >
                  {chap.label}
                </button>
              ))}
            </div>

            <div className={styles.stopsGrid}>
              {PICTURES.map((pic, idx) => {
                const isActive = idx === currentPicIndex;
                return (
                  <button
                    key={pic.index}
                    type="button"
                    onClick={() => {
                      onJumpToIndex(idx);
                      onClose();
                    }}
                    className={
                      isActive ? styles.stopCardActive : styles.stopCard
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getPictureUrl(idx, 512)}
                      alt={pic.title}
                      width={72}
                      height={56}
                      className={styles.stopThumb}
                    />
                    <div className={styles.stopMeta}>
                      <span className={styles.stopTitle}>
                        #{pic.index} {pic.title}
                      </span>
                      <span className={styles.stopSub}>
                        {pic.cardLine} · {pic.heightM} m
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeModal === "contact" && (
          <div className={styles.modalBody}>
            <div className={styles.tabRow} role="tablist" aria-label="Inquiry mode">
              <button
                type="button"
                role="tab"
                aria-selected={contactTrack === "owner"}
                onClick={() => setContactTrack("owner")}
                className={
                  contactTrack === "owner" ? styles.tabActive : styles.tabIdle
                }
              >
                For Hotel &amp; Villa Owners
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={contactTrack === "guest"}
                onClick={() => setContactTrack("guest")}
                className={
                  contactTrack === "guest" ? styles.tabActive : styles.tabIdle
                }
              >
                Guest Concierge Desk
              </button>
            </div>

            {contactTrack === "owner" ? (
              <div className={styles.contactPane}>
                <p className={styles.modalLead}>
                  This showcase is an example website engineered by Gusti Cahya
                  to drive direct WhatsApp bookings and keep reservations free
                  from OTA platform fees.
                </p>
                <form onSubmit={handleOwnerSubmit} className={styles.formStack} noValidate>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="owner-name" className={styles.fieldLabel}>
                      Your Name / Role
                    </label>
                    <input
                      id="owner-name"
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Made Putra, Villa Owner"
                      className={styles.fieldInput}
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="property-name" className={styles.fieldLabel}>
                      Hotel or Villa Name
                    </label>
                    <input
                      id="property-name"
                      type="text"
                      value={propertyName}
                      onChange={(e) => setPropertyName(e.target.value)}
                      placeholder="e.g. Villa Uluwatu Cliff"
                      className={styles.fieldInput}
                    />
                  </div>

                  {ownerError && (
                    <p role="alert" className={styles.errorBox}>
                      Error: {ownerError}
                    </p>
                  )}

                  <button type="submit" className={styles.primaryBtn}>
                    Discuss Custom Website via WhatsApp
                  </button>
                </form>

                {ownerWaUrl && (
                  <div className={styles.resultBox} role="status">
                    <p className={styles.resultHeading}>
                      WhatsApp Inquiry Ready ({HOTEL_VILLA_CONFIG.whatsappDisplay})
                    </p>
                    <div className={styles.resultActions}>
                      <a
                        href={ownerWaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.waBtn}
                      >
                        Chat with Gusti on WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.contactPane}>
                <p className={styles.modalLead}>
                  Reach the {HOTEL_VILLA_CONFIG.brand} private residence team
                  directly by WhatsApp or schedule a private viewing at any
                  elevation.
                </p>
                <div className={styles.resultActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => onSwitchModal("booking")}
                  >
                    Open Direct Booking Form
                  </button>
                  <a
                    href={buildHotelWhatsAppUrl(
                      "Halo AERIS Sky Homes Concierge, saya ingin menanyakan ketersediaan kamar dan harga direct booking."
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.waBtn}
                  >
                    Message Concierge ({HOTEL_VILLA_CONFIG.whatsappDisplay})
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
