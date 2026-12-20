import {
  HOTEL_VILLA_CONFIG,
  INITIAL_BOOKINGS,
  RESIDENCE_UNITS,
  type BookingRecord,
  type BookingStatus,
  type HotelVillaConfig,
  type HotelVillaStoreData,
  type ResidenceUnit,
} from "./aerisData";

const STORAGE_KEY = "aeris_hotel_villa_store_v1";
const CHANNEL_NAME = "aeris-hotel-villa";
const LOCAL_EVENT = "aeris-store-change";

const SEED_STORE: HotelVillaStoreData = {
  config: { ...HOTEL_VILLA_CONFIG },
  units: RESIDENCE_UNITS.map((u) => ({ ...u, highlights: [...u.highlights] })),
  bookings: INITIAL_BOOKINGS.map((b) => ({ ...b })),
};

let cachedRaw: string | null = null;
let cachedStore: HotelVillaStoreData = SEED_STORE;

export function getSeedStore(): HotelVillaStoreData {
  return SEED_STORE;
}

export function getStore(): HotelVillaStoreData {
  if (typeof window === "undefined") return SEED_STORE;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STORE;
    if (raw === cachedRaw) return cachedStore;

    const parsed = JSON.parse(raw) as Partial<HotelVillaStoreData>;
    cachedRaw = raw;
    cachedStore = {
      config: { ...SEED_STORE.config, ...(parsed.config ?? {}) },
      units:
        Array.isArray(parsed.units) && parsed.units.length > 0
          ? parsed.units
          : SEED_STORE.units,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : SEED_STORE.bookings,
    };
    return cachedStore;
  } catch {
    return SEED_STORE;
  }
}

function broadcastChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(LOCAL_EVENT));
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "sync", ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel restriction in private modes
  }
}

export function saveStore(data: HotelVillaStoreData): HotelVillaStoreData {
  if (typeof window !== "undefined") {
    const raw = JSON.stringify(data);
    cachedRaw = raw;
    cachedStore = data;
    window.localStorage.setItem(STORAGE_KEY, raw);
    broadcastChange();
  }
  return data;
}

export function subscribeStore(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_EVENT, onChange);
  let ch: BroadcastChannel | null = null;
  try {
    if ("BroadcastChannel" in window) {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = onChange;
    }
  } catch {
    ch = null;
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_EVENT, onChange);
    ch?.close();
  };
}

export function addBooking(
  input: Omit<BookingRecord, "id" | "code" | "status" | "createdAt">
): { store: HotelVillaStoreData; created: BookingRecord } {
  const current = getStore();
  const nextNumber = 101 + current.bookings.length;
  const created: BookingRecord = {
    ...input,
    id: `bk-${Date.now()}`,
    code: `AER-${nextNumber}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  const next = saveStore({
    ...current,
    bookings: [created, ...current.bookings],
  });
  return { store: next, created };
}

export function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): HotelVillaStoreData {
  const current = getStore();
  return saveStore({
    ...current,
    bookings: current.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
  });
}

export function upsertUnit(unit: ResidenceUnit): HotelVillaStoreData {
  const current = getStore();
  const exists = current.units.some((u) => u.id === unit.id);
  const units = exists
    ? current.units.map((u) => (u.id === unit.id ? unit : u))
    : [...current.units, unit];
  return saveStore({ ...current, units });
}

export function deleteUnit(unitId: string): HotelVillaStoreData {
  const current = getStore();
  if (current.units.length <= 1) return current;
  return saveStore({
    ...current,
    units: current.units.filter((u) => u.id !== unitId),
  });
}

export function updateConfig(config: HotelVillaConfig): HotelVillaStoreData {
  const current = getStore();
  return saveStore({ ...current, config });
}

export function resetStore(): HotelVillaStoreData {
  const fresh: HotelVillaStoreData = {
    config: { ...SEED_STORE.config },
    units: SEED_STORE.units.map((u) => ({ ...u, highlights: [...u.highlights] })),
    bookings: SEED_STORE.bookings.map((b) => ({ ...b })),
  };
  return saveStore(fresh);
}
