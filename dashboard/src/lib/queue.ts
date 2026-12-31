export interface PlatformPublishState {
  status: "pending" | "published" | "failed" | "skipped";
  id?: string;
  url?: string;
  error?: string;
  attempts?: number;
  publishedAt?: string;
  lastAttemptAt?: string;
}

export interface ScheduledQueueItem {
  videoName: string;
  title: string;
  status: "pending" | "approved" | "rejected" | "published" | "partial" | "failed";
  updatedAt: string;
  scheduledFor?: string;
  category?: string;
  topic?: string;
  downloadUrl?: string;
  platforms?: Partial<Record<"youtube" | "instagram" | "facebook", PlatformPublishState>>;
}

const SLOT_12H_RE = /^\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)\s*(IST|UTC)?\s*$/i;
const SLOT_24H_RE = /^\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(IST|UTC)?\s*$/i;

/**
 * Parse a queue `scheduledFor` string into UTC epoch ms.
 * Handles "2026-12-31 07:30 AM IST", "2026-12-31 06:30 PM IST", 24h IST, and ISO strings.
 */
export function parseScheduledForMs(value?: string | null): number | null {
  if (!value || typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;

  const m12 = raw.match(SLOT_12H_RE);
  if (m12) {
    const [, y, mo, d, hStr, mi, ampm, tzLabel] = m12;
    let h = Number(hStr);
    if (h < 1 || h > 12) return null;
    if (ampm.toUpperCase() === "AM") {
      h = h === 12 ? 0 : h;
    } else {
      h = h === 12 ? 12 : h + 12;
    }
    const offset = (tzLabel || "IST").toUpperCase() === "UTC" ? "Z" : "+05:30";
    const iso = `${y}-${mo}-${d}T${String(h).padStart(2, "0")}:${mi}:00${offset}`;
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? null : ms;
  }

  const m24 = raw.match(SLOT_24H_RE);
  if (m24) {
    const [, y, mo, d, hStr, mi, tzLabel] = m24;
    const offset = (tzLabel || "IST").toUpperCase() === "UTC" ? "Z" : "+05:30";
    const iso = `${y}-${mo}-${d}T${String(Number(hStr)).padStart(2, "0")}:${mi}:00${offset}`;
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? null : ms;
  }

  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Chronological comparator so 07:30 AM IST ALWAYS sorts before 06:30 PM IST.
 */
export function compareQueueItemsChronologically(a: ScheduledQueueItem, b: ScheduledQueueItem): number {
  const aMs = parseScheduledForMs(a.scheduledFor);
  const bMs = parseScheduledForMs(b.scheduledFor);
  if (aMs !== null && bMs !== null && aMs !== bMs) return aMs - bMs;
  if (aMs !== null && bMs === null) return -1;
  if (aMs === null && bMs !== null) return 1;
  return (a.updatedAt || "").localeCompare(b.updatedAt || "");
}

export function isDueNow(item: ScheduledQueueItem, nowMs = Date.now(), earlyGraceMinutes = 20): boolean {
  if (item.status !== "approved") return false;
  if (!item.scheduledFor || !item.scheduledFor.trim()) return true;
  const ms = parseScheduledForMs(item.scheduledFor);
  if (ms === null) return false;
  return ms <= nowMs + earlyGraceMinutes * 60_000;
}

export function getMissingPlatforms(item: ScheduledQueueItem): Array<"youtube" | "instagram" | "facebook"> {
  const all: Array<"youtube" | "instagram" | "facebook"> = ["youtube", "instagram", "facebook"];
  if (!item.platforms) return all;
  return all.filter((p) => item.platforms?.[p]?.status !== "published");
}
