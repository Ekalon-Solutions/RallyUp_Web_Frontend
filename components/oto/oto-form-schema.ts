import { z } from "zod"
import type { OtoApplicationInput, OtoMyApplication } from "@/lib/api"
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
/** What an organizer can say they want to run: each label once, though some categories share one. */
export const RUN_OPTIONS = [...new Map([...CATEGORIES.activity, ...CATEGORIES.event].map((value) => [categoryLabel(value), value])).entries()]
  .map(([label, value]) => ({ value, label }))
  .sort((a, b) => Number(a.value === "others") - Number(b.value === "others") || a.label.localeCompare(b.label))
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "CAD", "BRL", "JPY", "MXN", "ZAR"]

export const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `Use ${max} characters or fewer`)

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
  })
  .refine((v) => !v.endTime || new Date(v.endTime) > new Date(v.startTime), { path: ["endTime"], message: "End time must be after the start" })
  .refine((v) => v.currency !== "JPY" || !v.ticketPrice.includes("."), { path: ["ticketPrice"], message: "Yen prices have no decimals" })

export type OtoFormValues = z.input<typeof otoFormSchema>
export type OtoFormOutput = z.output<typeof otoFormSchema>

export function formDefaults(app: OtoMyApplication | null): OtoFormValues {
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
  }
}
