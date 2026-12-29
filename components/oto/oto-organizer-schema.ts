import { z } from "zod"
import type { OtoOrganizer, OtoOrganizerInput } from "@/lib/api"
import { categoryLabel } from "./oto-format"
import { RUN_OPTIONS, text } from "./oto-form-schema"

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

export const organizerFormSchema = z
  .object({
    city: text("City", 80),
    country: text("Country", 50),
    clubOrTeam: z.string().trim().max(100, "Use 100 characters or fewer"),
    wantsToRun: z.array(z.string()).min(1, "Choose at least one"),
    firstEventIdea: z.string().trim().max(500, "Use 500 characters or fewer"),
    /** One link per line. */
    links: z
      .string()
      .transform((v) => v.split(/\s+/).filter(Boolean))
      .refine((links) => links.length <= 5, "Add up to 5 links")
      .refine((links) => links.every((l) => l.length <= 300 && /^https?:\/\/[^\s.]+\.\S+$/i.test(l)), "Enter full links that start with https://"),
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

export type OrganizerFormValues = z.input<typeof organizerFormSchema>
export type OrganizerFormOutput = z.output<typeof organizerFormSchema>

/** The account number is never sent back to the browser, so it has to be typed again to save changes. */
export const organizerDefaults = (o: OtoOrganizer | null): OrganizerFormValues => ({
  city: o?.city ?? "",
  country: o?.country ?? "India",
  clubOrTeam: o?.clubOrTeam ?? "",
  wantsToRun: RUN_OPTIONS.filter(({ label }) => o?.wantsToRun.some((c) => categoryLabel(c) === label)).map(({ value }) => value),
  firstEventIdea: o?.firstEventIdea ?? "",
  links: o?.links.join("\n") ?? "",
  identityDocument: o?.identityDocument ?? "government_id",
  payoutCountry: o?.payout.country ?? "India",
  accountHolder: o?.payout.accountHolder ?? "",
  bankName: o?.payout.bankName ?? "",
  accountNumber: "",
  routingCode: o?.payout.routingCode ?? "",
})

export const toOrganizerInput = ({ payoutCountry, accountHolder, bankName, accountNumber, routingCode, ...about }: OrganizerFormOutput): OtoOrganizerInput => ({
  ...about,
  payout: { country: payoutCountry, accountHolder, bankName, accountNumber, routingLabel: bankCodeLabel(payoutCountry), routingCode },
})
