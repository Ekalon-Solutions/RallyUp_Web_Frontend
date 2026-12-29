/** Text helpers shared by the organizer's pages and the System Owner's. */

const CATEGORY_LABELS: Record<string, string> = {
  screenings: "Screenings",
  "footy-meets": "Play Meets",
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
/** "Screenings, Club Events": some categories share a label. */
export const categoryLabels = (categories: string[]) => [...new Set(categories.map(categoryLabel))].join(", ")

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

export const waitedFor = (iso: string) => duration(Date.now() - new Date(iso).getTime())
export const timeAgo = (iso: string) => (Date.now() - new Date(iso).getTime() < 60_000 ? "just now" : `${waitedFor(iso)} ago`)

/** An exact amount, zero included. */
export const amount = (value: number, currency: string) =>
  new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(value) ? 0 : undefined,
  }).format(value)
/** A ticket price. */
export const money = (value: number, currency: string) => (value ? amount(value, currency) : "Free")

const parts = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", options).format(new Date(iso)).replace(",", "")

export const dayMonth = (iso: string) => parts(iso, { day: "numeric", month: "short" })
export const fullDate = (iso: string) => parts(iso, { day: "numeric", month: "short", year: "numeric" })
export const weekdayDate = (iso: string) => parts(iso, { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const time = (iso: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(iso))

export function dateRange(start: string, end?: string): string {
  if (!end) return `${weekdayDate(start)}, ${time(start)}`
  return weekdayDate(start) === weekdayDate(end)
    ? `${weekdayDate(start)}, ${time(start)} to ${time(end)}`
    : `${weekdayDate(start)}, ${time(start)} to ${weekdayDate(end)}, ${time(end)}`
}

export const hasEnded = (event: { startTime: string; endTime?: string }) => new Date(event.endTime ?? event.startTime) < new Date()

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

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const firstName = (name: string) => name.split(" ")[0]
export const place = (o: { city?: string; country: string }) => (o.city && o.city !== o.country ? `${o.city}, ${o.country}` : o.country)

/** "Reason. Note." from separate pieces that may or may not end in a full stop. */
export const sentences = (...pieces: (string | undefined | null | false)[]) =>
  pieces.filter((s): s is string => Boolean(s)).map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(" ")
