import { z } from "zod"
import type { OtoApplicationInput, OtoMyApplication, OtoOrganizer } from "@/lib/api"
import { utcToDatetimeLocal } from "@/lib/timezone"
import { categoryLabel } from "./oto-format"

// Categories and currencies are checked by the API (oneTimeOrganizerService.ts, Event.ts); keep them in step.
const CATEGORIES = {
  event: [
    "screenings", "watch-parties", "matchday", "footy-meets", "tournaments", "social-events",
    "club-events", "workshops", "travel-days", "auctions", "general-meeting", "others",
  ],
  activity: ["contests", "workshops", "offsite-trips", "general-meeting", "others"],
}
const typeOptions = (listing: keyof typeof CATEGORIES) =>
  CATEGORIES[listing].map((c) => ({ value: `${listing}:${c}`, label: categoryLabel(c) }))
export const TYPE_GROUPS = [
  { label: "One-off events", options: typeOptions("event") },
  { label: "Activities and series", options: typeOptions("activity") },
]
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "CAD", "BRL", "JPY", "MXN", "ZAR"]

/** What the local bank code is called. Everywhere else it is the SWIFT / BIC. */
const BANK_CODE: Record<string, string> = {
  India: "IFSC",
  "United Kingdom": "Sort code",
  "United States": "Routing number",
  Australia: "BSB",
  Canada: "Transit number",
}
export const bankCodeLabel = (country: string) => BANK_CODE[country] ?? "SWIFT / BIC"
export const COUNTRIES = [
  "India", "Argentina", "Australia", "Austria", "Bangladesh", "Belgium", "Brazil", "Canada", "Denmark", "Egypt",
  "France", "Germany", "Ghana", "Greece", "Hong Kong", "Indonesia", "Ireland", "Italy", "Japan", "Kenya", "Malaysia",
  "Mexico", "Nepal", "Netherlands", "New Zealand", "Nigeria", "Norway", "Pakistan", "Philippines", "Poland",
  "Portugal", "Qatar", "Saudi Arabia", "Singapore", "South Africa", "Spain", "Sri Lanka", "Sweden", "Switzerland",
  "Thailand", "Turkey", "United Arab Emirates", "United Kingdom", "United States", "Vietnam",
]

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `Use ${max} characters or fewer`)

const organizerSchema = z
  .object({
    country: text("Country", 50),
    clubOrTeam: z.string().trim().max(100, "Use 100 characters or fewer"),
    identityDocument: z.enum(["government_id", "passport"]),
    payoutCountry: text("Bank country", 50),
    accountHolder: text("Account holder", 100),
    bankName: z.string().trim().max(100, "Use 100 characters or fewer"),
    accountNumber: z.string().transform((v) => v.replace(/[\s-]/g, "")).pipe(z.string().regex(/^[A-Za-z0-9]{6,34}$/, "Enter a valid account number")),
    routingCode: text("Bank code", 34),
  })
  .refine((o) => o.payoutCountry !== "India" || /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(o.routingCode), {
    path: ["routingCode"],
    message: "An IFSC has 11 characters, such as HDFC0001234",
  })

export const otoFormSchema = z
  .object({
    type: z.string().min(1, "Choose an event type"),
    title: text("Title", 200),
    description: text("Description", 5000),
    venue: text("Venue", 300),
    startTime: z.string().min(1, "Start time is required").refine((v) => !v || new Date(v).getTime() > Date.now(), "Start time must be in the future"),
    endTime: z.string(),
    scheduleNote: z.string().trim().max(120, "Use 120 characters or fewer"),
    maxAttendees: z.string().trim().regex(/^[1-9]\d{0,5}$/, "Enter how many people can come"),
    ticketPrice: z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter a price, or 0 for a free event"),
    currency: z.string(),
    feeHandlingType: z.enum(["pass_to_buyer", "absorb"]),
    /** null: keep the details already on file. */
    organizer: organizerSchema.nullable(),
  })
  .refine((v) => !v.endTime || new Date(v.endTime) > new Date(v.startTime), { path: ["endTime"], message: "End time must be after the start" })
  .refine((v) => v.currency !== "JPY" || !v.ticketPrice.includes("."), { path: ["ticketPrice"], message: "Yen prices have no decimals" })

export type OtoFormValues = z.input<typeof otoFormSchema>
export type OtoFormOutput = z.output<typeof otoFormSchema>

/** The account number is never sent back to the browser, so it has to be typed again to change anything here. */
export const organizerDefaults = (o: OtoOrganizer | null): NonNullable<OtoFormValues["organizer"]> => ({
  country: o?.country ?? "India",
  clubOrTeam: o?.clubOrTeam ?? "",
  identityDocument: o?.identityDocument ?? "government_id",
  payoutCountry: o?.payout.country ?? "India",
  accountHolder: o?.payout.accountHolder ?? "",
  bankName: o?.payout.bankName ?? "",
  accountNumber: "",
  routingCode: o?.payout.routingCode ?? "",
})

export function formDefaults(app: OtoMyApplication | null, organizer: OtoOrganizer | null): OtoFormValues {
  const e = app?.event
  return {
    type: e ? `${e.listingType}:${e.category}` : "",
    title: e?.title ?? "",
    description: e?.description ?? "",
    venue: e?.venue ?? "",
    startTime: e ? utcToDatetimeLocal(e.startTime) : "",
    endTime: e?.endTime ? utcToDatetimeLocal(e.endTime) : "",
    scheduleNote: app?.scheduleNote ?? "",
    maxAttendees: e?.maxAttendees ? String(e.maxAttendees) : "",
    ticketPrice: e ? String(e.ticketPrice) : "",
    currency: e?.currency ?? "INR",
    feeHandlingType: e?.feeHandlingType ?? "pass_to_buyer",
    organizer: organizer ? null : organizerDefaults(null),
  }
}

/** `eventImageKey`: undefined keeps the current cover, null removes it. */
export function toPayload(v: OtoFormOutput, eventImageKey?: string | null): OtoApplicationInput {
  const [listingType, category] = v.type.split(":")
  return {
    scheduleNote: listingType === "activity" ? v.scheduleNote : "",
    event: {
      listingType,
      category,
      title: v.title,
      description: v.description,
      venue: v.venue,
      startTime: new Date(v.startTime).toISOString(),
      endTime: v.endTime ? new Date(v.endTime).toISOString() : undefined,
      maxAttendees: Number(v.maxAttendees),
      ticketPrice: Number(v.ticketPrice),
      currency: v.currency,
      feeHandlingType: v.feeHandlingType,
      eventImageKey,
    },
    organizer: v.organizer
      ? {
          country: v.organizer.country,
          clubOrTeam: v.organizer.clubOrTeam,
          identityDocument: v.organizer.identityDocument,
          payout: {
            country: v.organizer.payoutCountry,
            accountHolder: v.organizer.accountHolder,
            bankName: v.organizer.bankName,
            accountNumber: v.organizer.accountNumber,
            routingLabel: bankCodeLabel(v.organizer.payoutCountry),
            routingCode: v.organizer.routingCode,
          },
        }
      : undefined,
  }
}
