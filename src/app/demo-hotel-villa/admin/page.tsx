"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  buildHotelWhatsAppUrl,
  formatRupiah,
  type BookingRecord,
  type BookingStatus,
  type HotelVillaConfig,
  type ResidenceUnit,
  type UnitAvailability,
  type VillaCategory,
} from "../aerisData";
import {
  deleteUnit,
  getSeedStore,
  getStore,
  resetStore,
  subscribeStore,
  updateBookingStatus,
  updateConfig,
  upsertUnit,
} from "../hotelVillaStore";
import styles from "./admin.module.css";

type AdminTab = "bookings" | "units" | "settings";

const DEMO_PIN = "1234";
const SESSION_AUTH_KEY = "aeris_admin_authed_v1";

const CATEGORY_LABELS: Record<Exclude<VillaCategory, "all">, string> = {
  villa: "Hilltop Villa",
  penthouse: "Sky Penthouse",
  pavilion: "Ocean Pavilion",
};

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  checked_in: "Checked-in",
  cancelled: "Cancelled",
};

function statusClass(status: BookingStatus): string {
  switch (status) {
    case "confirmed":
      return styles.statusConfirmed;
    case "checked_in":
      return styles.statusCheckedIn;
    case "cancelled":
      return styles.statusCancelled;
    default:
      return styles.statusPending;
  }
}

function buildGuestFollowUpUrl(booking: BookingRecord, brand: string): string {
  const digits = booking.guestPhone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const msg = [
    `Halo ${booking.guestName},`,
    `Terima kasih telah melakukan reservasi direct di ${brand} (Kode: ${booking.code}).`,
    `Detail: ${booking.unitName}, check-in ${booking.checkIn} s/d ${booking.checkOut} (${booking.nights} malam), estimasi ${formatRupiah(booking.totalDirect)}.`,
    `Kami siap bantu proses konfirmasi kedatangan Anda.`,
  ].join("\n");
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

const AUTH_EVENT = "aeris-admin-auth";

function subscribeAuth(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(AUTH_EVENT, onChange);
  return () => window.removeEventListener(AUTH_EVENT, onChange);
}

function getAuthSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(SESSION_AUTH_KEY) === "1";
}

function getAuthServerSnapshot(): boolean {
  return false;
}

export default function DemoHotelVillaAdminPage() {
  const authed = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot);
  const store = useSyncExternalStore(subscribeStore, getStore, getSeedStore);

  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
  const [bookingFilter, setBookingFilter] = useState<"all" | BookingStatus>("all");
  const [notice, setNotice] = useState<string | null>(null);

  const [showAddUnit, setShowAddUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitCategory, setNewUnitCategory] = useState<Exclude<VillaCategory, "all">>("villa");
  const [newUnitCapacity, setNewUnitCapacity] = useState("2 Tamu");
  const [newUnitArea, setNewUnitArea] = useState("140 m2");
  const [newUnitDirectRate, setNewUnitDirectRate] = useState("2900000");
  const [newUnitOtaRate, setNewUnitOtaRate] = useState("3500000");
  const [newUnitImageUrl, setNewUnitImageUrl] = useState(
    "https://images.pexels.com/photos/9400976/pexels-photo-9400976.jpeg?auto=compress&cs=tinysrgb&w=1200"
  );
  const [newUnitTagline, setNewUnitTagline] = useState("");

  const [configDraft, setConfigDraft] = useState<HotelVillaConfig | null>(null);
  const activeConfig = configDraft ?? store.config;

  function enterDemoAdmin() {
    window.sessionStorage.setItem(SESSION_AUTH_KEY, "1");
    window.dispatchEvent(new Event(AUTH_EVENT));
    setPinError(null);
  }

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === DEMO_PIN) {
      enterDemoAdmin();
      return;
    }
    setPinError("PIN tidak cocok. Gunakan PIN demo 1234.");
  }

  function handleLogout() {
    window.sessionStorage.removeItem(SESSION_AUTH_KEY);
    window.dispatchEvent(new Event(AUTH_EVENT));
    setPinInput("");
  }

  function showToast(message: string) {
    setNotice(message);
  }

  function handleStatusChange(bookingId: string, status: BookingStatus) {
    updateBookingStatus(bookingId, status);
    showToast(`Status reservasi diperbarui menjadi ${BOOKING_STATUS_LABELS[status]}.`);
  }

  function handleUnitSave(unit: ResidenceUnit) {
    upsertUnit(unit);
    showToast(`Unit "${unit.name}" tersimpan dan langsung aktif di halaman depan.`);
  }

  function handleUnitDelete(unit: ResidenceUnit) {
    if (store.units.length <= 1) {
      showToast("Minimal harus ada 1 unit aktif di katalog.");
      return;
    }
    deleteUnit(unit.id);
    showToast(`Unit "${unit.name}" dihapus dari katalog.`);
  }

  function handleAddUnitSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newUnitName.trim()) return;
    const direct = Number(newUnitDirectRate) || 2500000;
    const ota = Number(newUnitOtaRate) || Math.round(direct * 1.2);
    const created: ResidenceUnit = {
      id: `unit-${Date.now()}`,
      category: newUnitCategory,
      categoryLabel: CATEGORY_LABELS[newUnitCategory],
      name: newUnitName.trim(),
      tagline:
        newUnitTagline.trim() ||
        "Unit privat dengan sarapan harian dan akses reservasi langsung tanpa komisi OTA.",
      capacity: newUnitCapacity.trim() || "2 Tamu",
      area: newUnitArea.trim() || "120 m2",
      directRate: direct,
      otaRate: ota,
      availability: "available",
      imageUrl: newUnitImageUrl.trim(),
      imageAlt: newUnitName.trim(),
      highlights: ["Sarapan harian", "Direct rate hemat", "Concierge WhatsApp"],
    };
    upsertUnit(created);
    setNewUnitName("");
    setNewUnitTagline("");
    setShowAddUnit(false);
    showToast(`Unit baru "${created.name}" berhasil ditambahkan.`);
  }

  function handleConfigSubmit(e: FormEvent) {
    e.preventDefault();
    updateConfig(activeConfig);
    setConfigDraft(null);
    showToast("Pengaturan properti & WhatsApp admin berhasil disimpan.");
  }

  function handleResetDemo() {
    resetStore();
    setConfigDraft(null);
    showToast("Data demo dikembalikan ke kondisi awal.");
  }

  if (!authed) {
    return (
      <div className={styles.page}>
        <main className={styles.loginWrap}>
          <section className={styles.loginCard}>
            <div className={styles.brandRow} style={{ marginBottom: "1rem" }}>
              <span className={styles.brandMark} aria-hidden="true">
                A
              </span>
              <div>
                <h1 className={styles.brandTitle}>Panel Admin {store.config.brand}</h1>
                <p className={styles.brandMeta}>Manajemen Direct Booking &amp; Tarif Unit</p>
              </div>
            </div>

            <p className={styles.loginHint}>
              Mode Demo Interaktif: masukkan PIN <strong>1234</strong> atau klik tombol masuk cepat
              di bawah untuk mencoba pengelolaan reservasi dan tarif.
            </p>

            <form onSubmit={handlePinSubmit}>
              <label htmlFor="admin-pin" className={styles.label}>
                PIN Akses Admin
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                className={styles.input}
                placeholder="Masukkan PIN (1234)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
              />
              {pinError && <p className={styles.errorText}>{pinError}</p>}

              <div style={{ display: "grid", gap: "0.6rem", marginTop: "1rem" }}>
                <button type="submit" className={styles.btnPrimary}>
                  Masuk dengan PIN
                </button>
                <button type="button" className={styles.btnSecondary} onClick={enterDemoAdmin}>
                  Masuk Cepat (Mode Demo)
                </button>
                <Link href="/demo-hotel-villa" className={styles.btnSecondary}>
                  Kembali ke Halaman Publik
                </Link>
              </div>
            </form>
          </section>
        </main>
      </div>
    );
  }

  const activeBookings = store.bookings.filter((b) => b.status !== "cancelled");
  const pendingCount = store.bookings.filter((b) => b.status === "pending").length;
  const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalDirect, 0);
  const totalSavings = activeBookings.reduce((sum, b) => sum + b.totalSavings, 0);
  const availableUnitsCount = store.units.filter((u) => u.availability === "available").length;

  const filteredBookings =
    bookingFilter === "all"
      ? store.bookings
      : store.bookings.filter((b) => b.status === bookingFilter);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <div className={styles.brandRow}>
            <span className={styles.brandMark} aria-hidden="true">
              A
            </span>
            <div>
              <h1 className={styles.brandTitle}>Admin {store.config.brand}</h1>
              <p className={styles.brandMeta}>
                Tersimpan di browser sesi demo ini (sync otomatis ke tab publik)
              </p>
            </div>
          </div>

          <div className={styles.headerActions}>
            <Link href="/demo-hotel-villa" className={styles.btnSecondary}>
              Lihat Halaman Publik
            </Link>
            <button type="button" className={styles.btnSecondary} onClick={handleResetDemo}>
              Reset Data Demo
            </button>
            <button type="button" className={styles.btnSecondary} onClick={handleLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className={`${styles.container} ${styles.main}`}>
        {notice && (
          <div className={styles.noticeBanner} role="status">
            <span>{notice}</span>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setNotice(null)}
            >
              Tutup
            </button>
          </div>
        )}

        <section className={styles.kpiGrid} aria-label="Ringkasan Performa Direct Booking">
          <article className={styles.kpiCard}>
            <p className={styles.kpiLabel}>Reservasi Direct Aktif</p>
            <p className={styles.kpiValue}>{activeBookings.length} Booking</p>
            <p className={styles.kpiSub}>{pendingCount} menunggu konfirmasi</p>
          </article>

          <article className={styles.kpiCard}>
            <p className={styles.kpiLabel}>Potensi Omzet Direct</p>
            <p className={styles.kpiValue}>{formatRupiah(totalRevenue)}</p>
            <p className={styles.kpiSub}>0% potongan komisi platform</p>
          </article>

          <article className={styles.kpiCard}>
            <p className={styles.kpiLabel}>Margin OTA Terselamatkan</p>
            <p className={styles.kpiValue}>{formatRupiah(totalSavings)}</p>
            <p className={styles.kpiSub}>Selisih dibanding tarif OTA</p>
          </article>

          <article className={styles.kpiCard}>
            <p className={styles.kpiLabel}>Ketersediaan Unit</p>
            <p className={styles.kpiValue}>
              {availableUnitsCount} / {store.units.length} Tersedia
            </p>
            <p className={styles.kpiSub}>Live di katalog tamu</p>
          </article>
        </section>

        <div className={styles.tabBar}>
          <div className={styles.tabGroup} role="tablist" aria-label="Menu Admin">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "bookings"}
              className={`${styles.tabBtn} ${
                activeTab === "bookings" ? styles.tabBtnActive : ""
              }`}
              onClick={() => setActiveTab("bookings")}
            >
              Reservasi Masuk ({store.bookings.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "units"}
              className={`${styles.tabBtn} ${activeTab === "units" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("units")}
            >
              Unit &amp; Tarif ({store.units.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "settings"}
              className={`${styles.tabBtn} ${
                activeTab === "settings" ? styles.tabBtnActive : ""
              }`}
              onClick={() => setActiveTab("settings")}
            >
              Pengaturan Properti
            </button>
          </div>
        </div>

        {activeTab === "bookings" && (
          <section className={styles.panel} aria-label="Daftar Reservasi Masuk">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Reservasi Masuk</h2>
              <div className={styles.filterRow} role="group" aria-label="Filter status reservasi">
                {(["all", "pending", "confirmed", "checked_in", "cancelled"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      className={`${styles.filterPill} ${
                        bookingFilter === st ? styles.filterPillActive : ""
                      }`}
                      onClick={() => setBookingFilter(st)}
                    >
                      {st === "all" ? "Semua" : BOOKING_STATUS_LABELS[st]}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Tamu</th>
                    <th>Unit &amp; Jadwal</th>
                    <th>Total Direct</th>
                    <th>Status</th>
                    <th>Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={6}>Belum ada reservasi untuk filter ini.</td>
                    </tr>
                  ) : (
                    filteredBookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>
                          <span className={styles.codeBadge}>{booking.code}</span>
                        </td>
                        <td>
                          <strong>{booking.guestName}</strong>
                          <div className={styles.brandMeta}>{booking.guestPhone}</div>
                          {booking.notes && (
                            <div className={styles.brandMeta}>Catatan: {booking.notes}</div>
                          )}
                        </td>
                        <td>
                          <strong>{booking.unitName}</strong>
                          <div className={styles.brandMeta}>
                            {booking.checkIn} s/d {booking.checkOut} ({booking.nights} mlm,{" "}
                            {booking.guests} tamu)
                          </div>
                        </td>
                        <td>
                          <strong>{formatRupiah(booking.totalDirect)}</strong>
                          <div className={styles.brandMeta}>
                            Hemat {formatRupiah(booking.totalSavings)}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${statusClass(booking.status)}`}
                          >
                            {BOOKING_STATUS_LABELS[booking.status]}
                          </span>
                        </td>
                        <td>
                          <div className={styles.actionRow}>
                            <label htmlFor={`status-${booking.id}`} className={styles.label}>
                              Ubah Status
                            </label>
                            <select
                              id={`status-${booking.id}`}
                              className={styles.select}
                              value={booking.status}
                              onChange={(e) =>
                                handleStatusChange(booking.id, e.target.value as BookingStatus)
                              }
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="checked_in">Checked-in</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                            <a
                              href={buildGuestFollowUpUrl(booking, store.config.brand)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.btnPrimary}
                            >
                              Follow-up WA
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "units" && (
          <section className={styles.panel} aria-label="Kelola Unit dan Tarif">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Kelola Unit, Tarif &amp; Ketersediaan</h2>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => setShowAddUnit((prev) => !prev)}
              >
                {showAddUnit ? "Tutup Form Tambah" : "+ Tambah Unit Baru"}
              </button>
            </div>

            {showAddUnit && (
              <form
                onSubmit={handleAddUnitSubmit}
                className={styles.unitEditorCard}
                style={{ marginBottom: "1.25rem" }}
              >
                <h3 style={{ margin: "0 0 0.85rem", fontSize: "1.05rem" }}>Tambah Unit Baru</h3>
                <div className={styles.formGrid}>
                  <div>
                    <label htmlFor="new-unit-name" className={styles.label}>
                      Nama Unit *
                    </label>
                    <input
                      id="new-unit-name"
                      type="text"
                      className={styles.input}
                      placeholder="Contoh: Sunset Bamboo Villa"
                      value={newUnitName}
                      onChange={(e) => setNewUnitName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="new-unit-cat" className={styles.label}>
                      Kategori
                    </label>
                    <select
                      id="new-unit-cat"
                      className={styles.select}
                      value={newUnitCategory}
                      onChange={(e) =>
                        setNewUnitCategory(e.target.value as Exclude<VillaCategory, "all">)
                      }
                    >
                      <option value="villa">Hilltop Villa</option>
                      <option value="penthouse">Sky Penthouse</option>
                      <option value="pavilion">Ocean Pavilion</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-unit-cap" className={styles.label}>
                      Kapasitas
                    </label>
                    <input
                      id="new-unit-cap"
                      type="text"
                      className={styles.input}
                      value={newUnitCapacity}
                      onChange={(e) => setNewUnitCapacity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="new-unit-area" className={styles.label}>
                      Luas Area
                    </label>
                    <input
                      id="new-unit-area"
                      type="text"
                      className={styles.input}
                      value={newUnitArea}
                      onChange={(e) => setNewUnitArea(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="new-unit-direct" className={styles.label}>
                      Tarif Direct (Rp)
                    </label>
                    <input
                      id="new-unit-direct"
                      type="number"
                      className={styles.input}
                      value={newUnitDirectRate}
                      onChange={(e) => setNewUnitDirectRate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="new-unit-ota" className={styles.label}>
                      Pembanding OTA (Rp)
                    </label>
                    <input
                      id="new-unit-ota"
                      type="number"
                      className={styles.input}
                      value={newUnitOtaRate}
                      onChange={(e) => setNewUnitOtaRate(e.target.value)}
                    />
                  </div>
                  <div className={styles.fieldFull}>
                    <label htmlFor="new-unit-img" className={styles.label}>
                      URL Foto Unit
                    </label>
                    <input
                      id="new-unit-img"
                      type="url"
                      className={styles.input}
                      value={newUnitImageUrl}
                      onChange={(e) => setNewUnitImageUrl(e.target.value)}
                    />
                  </div>
                  <div className={styles.fieldFull}>
                    <label htmlFor="new-unit-tag" className={styles.label}>
                      Deskripsi Singkat
                    </label>
                    <textarea
                      id="new-unit-tag"
                      className={styles.textarea}
                      value={newUnitTagline}
                      onChange={(e) => setNewUnitTagline(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ marginTop: "0.9rem" }}>
                  <button type="submit" className={styles.btnPrimary}>
                    Simpan Unit Baru
                  </button>
                </div>
              </form>
            )}

            <div className={styles.unitList}>
              {store.units.map((unit) => (
                <UnitEditorCard
                  key={`${unit.id}-${unit.name}-${unit.directRate}-${unit.otaRate}-${unit.availability}`}
                  unit={unit}
                  onSave={handleUnitSave}
                  onDelete={handleUnitDelete}
                />
              ))}
            </div>
          </section>
        )}

        {activeTab === "settings" && (
          <section className={styles.panel} aria-label="Pengaturan Properti">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Pengaturan Properti &amp; WhatsApp Admin</h2>
            </div>

            <form onSubmit={handleConfigSubmit}>
              <div className={styles.formGrid}>
                <div>
                  <label htmlFor="cfg-brand" className={styles.label}>
                    Nama Brand Properti
                  </label>
                  <input
                    id="cfg-brand"
                    type="text"
                    className={styles.input}
                    value={activeConfig.brand}
                    onChange={(e) => setConfigDraft({ ...activeConfig, brand: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-loc" className={styles.label}>
                    Lokasi / Subjudul
                  </label>
                  <input
                    id="cfg-loc"
                    type="text"
                    className={styles.input}
                    value={activeConfig.location}
                    onChange={(e) => setConfigDraft({ ...activeConfig, location: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-wa-num" className={styles.label}>
                    Nomor WhatsApp (Format 628...)
                  </label>
                  <input
                    id="cfg-wa-num"
                    type="text"
                    className={styles.input}
                    value={activeConfig.whatsappNumber}
                    onChange={(e) =>
                      setConfigDraft({ ...activeConfig, whatsappNumber: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="cfg-wa-disp" className={styles.label}>
                    Nomor WhatsApp Tampil
                  </label>
                  <input
                    id="cfg-wa-disp"
                    type="text"
                    className={styles.input}
                    value={activeConfig.whatsappDisplay}
                    onChange={(e) =>
                      setConfigDraft({ ...activeConfig, whatsappDisplay: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="cfg-ci" className={styles.label}>
                    Jam Check-in
                  </label>
                  <input
                    id="cfg-ci"
                    type="text"
                    className={styles.input}
                    value={activeConfig.checkInTime}
                    onChange={(e) =>
                      setConfigDraft({ ...activeConfig, checkInTime: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="cfg-co" className={styles.label}>
                    Jam Check-out
                  </label>
                  <input
                    id="cfg-co"
                    type="text"
                    className={styles.input}
                    value={activeConfig.checkOutTime}
                    onChange={(e) =>
                      setConfigDraft({ ...activeConfig, checkOutTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem", flexWrap: "wrap" }}>
                <button type="submit" className={styles.btnPrimary}>
                  Simpan Pengaturan
                </button>
                <a
                  href={buildHotelWhatsAppUrl(
                    `Tes koneksi WhatsApp admin ${activeConfig.brand}`,
                    activeConfig.whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSecondary}
                >
                  Uji Link WhatsApp
                </a>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

function UnitEditorCard({
  unit,
  onSave,
  onDelete,
}: {
  unit: ResidenceUnit;
  onSave: (unit: ResidenceUnit) => void;
  onDelete: (unit: ResidenceUnit) => void;
}) {
  const [draft, setDraft] = useState<ResidenceUnit>(unit);

  return (
    <form
      className={styles.unitEditorCard}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
    >
      <div className={styles.unitEditorTop}>
        <div>
          <strong>{unit.name}</strong>
          <div className={styles.brandMeta}>
            Direct {formatRupiah(draft.directRate)} vs OTA {formatRupiah(draft.otaRate)}
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="submit" className={styles.btnPrimary}>
            Simpan Perubahan
          </button>
          <button type="button" className={styles.btnDanger} onClick={() => onDelete(unit)}>
            Hapus
          </button>
        </div>
      </div>

      <div className={styles.formGrid}>
        <div>
          <label htmlFor={`name-${unit.id}`} className={styles.label}>
            Nama Unit
          </label>
          <input
            id={`name-${unit.id}`}
            type="text"
            className={styles.input}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`avail-${unit.id}`} className={styles.label}>
            Status Ketersediaan
          </label>
          <select
            id={`avail-${unit.id}`}
            className={styles.select}
            value={draft.availability}
            onChange={(e) =>
              setDraft({ ...draft, availability: e.target.value as UnitAvailability })
            }
          >
            <option value="available">Tersedia</option>
            <option value="full">Penuh (Sold Out)</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
        <div>
          <label htmlFor={`cat-${unit.id}`} className={styles.label}>
            Kategori
          </label>
          <select
            id={`cat-${unit.id}`}
            className={styles.select}
            value={draft.category}
            onChange={(e) => {
              const cat = e.target.value as Exclude<VillaCategory, "all">;
              setDraft({
                ...draft,
                category: cat,
                categoryLabel: CATEGORY_LABELS[cat],
              });
            }}
          >
            <option value="villa">Hilltop Villa</option>
            <option value="penthouse">Sky Penthouse</option>
            <option value="pavilion">Ocean Pavilion</option>
          </select>
        </div>
        <div>
          <label htmlFor={`direct-${unit.id}`} className={styles.label}>
            Tarif Direct (Rp)
          </label>
          <input
            id={`direct-${unit.id}`}
            type="number"
            className={styles.input}
            value={draft.directRate}
            onChange={(e) => setDraft({ ...draft, directRate: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label htmlFor={`ota-${unit.id}`} className={styles.label}>
            Pembanding OTA (Rp)
          </label>
          <input
            id={`ota-${unit.id}`}
            type="number"
            className={styles.input}
            value={draft.otaRate}
            onChange={(e) => setDraft({ ...draft, otaRate: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label htmlFor={`cap-${unit.id}`} className={styles.label}>
            Kapasitas
          </label>
          <input
            id={`cap-${unit.id}`}
            type="text"
            className={styles.input}
            value={draft.capacity}
            onChange={(e) => setDraft({ ...draft, capacity: e.target.value })}
          />
        </div>
        <div className={styles.fieldFull}>
          <label htmlFor={`img-${unit.id}`} className={styles.label}>
            URL Foto Pexels
          </label>
          <input
            id={`img-${unit.id}`}
            type="url"
            className={styles.input}
            value={draft.imageUrl}
            onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
          />
        </div>
        <div className={styles.fieldFull}>
          <label htmlFor={`tag-${unit.id}`} className={styles.label}>
            Tagline Unit
          </label>
          <textarea
            id={`tag-${unit.id}`}
            className={styles.textarea}
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
          />
        </div>
      </div>
    </form>
  );
}
