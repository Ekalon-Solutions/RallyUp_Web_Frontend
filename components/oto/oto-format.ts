import type { OtoApplicationRow } from "@/lib/api"

const CATEGORY_LABELS: Record<string, string> = {
  screenings: "Screenings",
  "footy-meets": "Footy Meets",
  tournaments: "Contests & Tournaments",
  contests: "Contests & Tournaments",
  auctions: "Auctions",
  "club-events": "Club Events",
  "social-events": "Social Events",
  "watch-parties": "Watch Parties",
  "travel-days": "Travel Days",
  workshops: "Workshops",
  "general-meeting": "General Meetings",
  matchday: "Matchday",
  "offsite-trips": "Trips",
  others: "Other",
}

export const categoryLabel = (category: string) => CATEGORY_LABELS[category] ?? category

const HOUR = 3_600_000

/** "1d 6h", "3h 20m", "12m". */
export function duration(ms: number, withMinutes = false): string {
  const minutes = Math.floor(Math.max(0, ms) / 60_000)
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  if (d) return h ? `${d}d ${h}h` : `${d}d`
  if (h) return withMinutes && m ? `${h}h ${m}m` : `${h}h`
  return m ? `${m}m` : "under 1m"
}

export const timeAgo = (iso: string) => {
  const ms = Date.now() - new Date(iso).getTime()
  return ms < 60_000 ? "just now" : `${duration(ms)} ago`
}

export const isOverdue = (iso: string) => Date.now() - new Date(iso).getTime() > 24 * HOUR

export function money(amount: number, currency: string): string {
  if (!amount) return "Free"
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : undefined,
  }).format(amount)
}

const parts = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", options).format(new Date(iso)).replace(",", "")

export const dayMonth = (iso: string) => parts(iso, { day: "numeric", month: "short" })
export const fullDate = (iso: string) => parts(iso, { day: "numeric", month: "short", year: "numeric" })
export const weekdayDate = (iso: string) =>
  parts(iso, { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const time = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(iso))

export function dateRange(start: string, end?: string): string {
  if (!end) return `${weekdayDate(start)}, ${time(start)}`
  return weekdayDate(start) === weekdayDate(end)
    ? `${weekdayDate(start)}, ${time(start)} to ${time(end)}`
    : `${weekdayDate(start)}, ${time(start)} to ${weekdayDate(end)}, ${time(end)}`
}

export const feeHandlingLabel = (type: string) =>
  type === "absorb" ? "Organizer absorbs platform and gateway fees" : "Buyer pays platform and gateway fees"

/** The API stores change values as plain text: money as "INR 600.00", dates as ISO. */
export function changeValue(field: string, value: string): string {
  const price = value.match(/^([A-Z]{3}) ([\d.]+)$/)
  if (field === "Ticket price" && price) return money(Number(price[2]), price[1])
  if (field.endsWith("time") && !Number.isNaN(Date.parse(value))) return dateRange(value)
  if (field === "Fees") return feeHandlingLabel(value)
  return value
}

export function priceText(row: OtoApplicationRow): string {
  const now = money(row.event.ticketPrice, row.event.currency)
  if (row.previousPrice) return `${changeValue("Ticket price", row.previousPrice)} → ${now}`
  return row.event.listingType === "activity" && row.scheduleNote && row.event.ticketPrice ? `${now} per session` : now
}

const FLAG_TEXT = {
  report: (row: OtoApplicationRow) => `Reported by ${row.reportCount} ${row.reportCount === 1 ? "user" : "users"}`,
  bank: () => "Bank details changed",
  edit: () => "Key fields edited",
}

export type OtoReason = "new" | "resubmitted" | "report" | "bank" | "edit"
export const REASON_LABELS: Record<OtoReason, string> = {
  new: "New application",
  resubmitted: "Resubmission",
  report: "Reported",
  bank: "Bank details changed",
  edit: "Key fields edited",
}

export function reasonsFor(row: OtoApplicationRow): OtoReason[] {
  if (row.status === "flagged") return row.flags
  if (row.status !== "pending") return []
  return [row.attempt > 1 ? "resubmitted" : "new"]
}

export function applicationText(row: OtoApplicationRow): string {
  if (row.status === "flagged") return row.flags.map((flag) => FLAG_TEXT[flag](row)).join(" · ")
  if (row.status === "approved") return "Approved"
  return row.attempt > 1 ? `Resubmission · ${row.attempt} of ${row.maxAttempts}` : "New application"
}

export function organizerText(row: Pick<OtoApplicationRow, "attempt" | "status" | "organizer">): string {
  const { country, trustStatus } = row.organizer
  if (trustStatus === "trusted") return `${country} · Approved organizer`
  if (trustStatus === "revoked") return `${country} · Trust revoked`
  return `${country} · ${row.attempt > 1 ? "Resubmitted" : "New applicant"}`
}
