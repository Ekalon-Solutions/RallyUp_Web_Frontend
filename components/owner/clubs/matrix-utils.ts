import { z } from "zod"
import { apiClient, type ApiResponse, type Club } from "@/lib/api"
import { CONSTRAINT_LABELS_SHORT } from "@/lib/billingConstraints"
import { CLUB_FEATURE_KEYS, FEATURE_CONSTRAINT_KEY, FEATURE_LABELS, type ClubFeatureKey } from "@/lib/clubFeatures"
import { plural } from "@/components/oto/oto-format"
import { CLUB_STATUSES } from "./club-utils"

export const MATRIX_HREF = "/dashboard/feature-matrix"
type Matrix = NonNullable<Awaited<ReturnType<typeof apiClient.getClubFeatureMatrix>>["data"]>
export type MatrixClub = Matrix["clubs"][number]

export async function loadMatrix(): Promise<ApiResponse<Matrix>> {
  const res = await apiClient.getClubFeatureMatrix()
  if (!res.success || !res.data) return res
  // Clubs from before these fields existed have none of them.
  const clubs = res.data.clubs.map((c) => ({ ...c, flags: Array.isArray(c.flags) ? c.flags : [], feature_constraints: c.feature_constraints ?? {}, platformFeePercent: c.platformFeePercent ?? 5, maxMembers: c.maxMembers ?? 1000 }))
  return { ...res, data: { ...res.data, clubs, labels: { ...FEATURE_LABELS, ...res.data.labels } } }
}

export const TIERS = ["free", "starter", "pro", "enterprise"]
/** What the API accepts. */
export const BILLING = ["active", "trial", "delinquent"]
export const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
export const options = (values: string[]) => values.map((value) => ({ value, label: title(value) }))

export const FEATURE_GROUPS: { title: string; keys: ClubFeatureKey[] }[] = [
  { title: "Club", keys: ["membership", "events", "external_ticketing", "coupons", "volunteer"] },
  { title: "Revenue", keys: ["merchandise", "refunds"] },
  { title: "FanZone", keys: ["news", "gallery", "polls", "chants", "leaderboard", "forum", "predictions"] },
  { title: "Settings", keys: ["reporting", "website", "wa_marketing", "ads"] },
]
export const FEATURE_TOTAL = CLUB_FEATURE_KEYS.length
export const isOn = (club: MatrixClub, key: string) => club.flags.find((f) => f.key === key)?.enabled ?? false
export const onCount = (club: MatrixClub) => CLUB_FEATURE_KEYS.filter((k) => isOn(club, k)).length
export const meterTone = (on: number) => (on / FEATURE_TOTAL >= 0.8 ? "success" : on / FEATURE_TOTAL >= 0.4 ? "warning" : "error")
export const LIMITS = Object.entries(FEATURE_CONSTRAINT_KEY).map(([feature, key]) => ({ feature: feature as ClubFeatureKey, key }))
export const limitLabel = (key: string) => (key === "max_wa_messages" ? "Max messages a month" : (CONSTRAINT_LABELS_SHORT[key] ?? key))

export const featuresSchema = z.object({
  status: z.enum(["active", "inactive", "suspended"]),
  billing_tier: z.string(),
  billing_status: z.string(),
  requireApproval: z.boolean(),
  maxMembers: z.string().trim().regex(/^[1-9]\d{0,6}$/, "Enter a number of 1 or more"),
  platformFeePercent: z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a fee, such as 5").refine((v) => Number(v) <= 100, "Enter 100 or less"),
  flags: z.record(z.string(), z.boolean()),
  /** Empty is no limit; the API stores that as 0. */
  limits: z.record(z.string(), z.string().trim().regex(/^\d{0,9}$/, "Enter a whole number")),
})
export type FeatureValues = z.infer<typeof featuresSchema>

export const initialValues = (club: MatrixClub, settings?: Club["settings"]): FeatureValues => ({
  status: club.status as FeatureValues["status"],
  billing_tier: club.billing_tier,
  billing_status: club.billing_status,
  requireApproval: settings?.requireApproval ?? false,
  maxMembers: String(club.maxMembers),
  platformFeePercent: String(club.platformFeePercent),
  flags: Object.fromEntries(CLUB_FEATURE_KEYS.map((k) => [k, isOn(club, k)])),
  limits: Object.fromEntries(LIMITS.map(({ key }) => [key, club.feature_constraints[key] ? String(club.feature_constraints[key]) : ""])),
})

export const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`)

/** What differs between two sets of values: words for the bar, and the two requests that save it. */
export function changesOf(before: FeatureValues, now: FeatureValues, club: MatrixClub, labels: Record<string, string>) {
  const flipped = CLUB_FEATURE_KEYS.filter((k) => now.flags[k] !== before.flags[k])
  const off = flipped.filter((k) => !now.flags[k]).map((k) => labels[k])
  const on = flipped.filter((k) => now.flags[k]).map((k) => labels[k])
  const limits = LIMITS.filter(({ key }) => Number(now.limits[key] || 0) !== Number(before.limits[key] || 0))
  const status = now.status !== before.status
  const approval = now.requireApproval !== before.requireApproval
  const tier = now.billing_tier !== before.billing_tier
  const billing = now.billing_status !== before.billing_status
  const fee = Number(now.platformFeePercent) !== Number(before.platformFeePercent)
  const max = Number(now.maxMembers) !== Number(before.maxMembers)

  const words = [
    off.length && `${list(off)} switched off`,
    on.length && `${list(on)} switched on`,
    limits.length && plural(limits.length, "limit"),
    status && `status ${CLUB_STATUSES.find((s) => s.value === now.status)?.label}`,
    approval && `Require approval ${now.requireApproval ? "on" : "off"}`,
    max && "maximum members", fee && "platform fee", tier && "plan", billing && "billing status",
  ].filter(Boolean)

  const patch = {
    ...(flipped.length && { updates: Object.fromEntries(flipped.map((k) => [k, { enabled: now.flags[k] }])) }),
    ...(tier && { billing_tier: now.billing_tier }),
    ...(billing && { billing_status: now.billing_status }),
    ...(fee && { platformFeePercent: Number(now.platformFeePercent) }),
    ...(max && { maxMembers: Number(now.maxMembers) }),
    // Only when a limit changed, so a save never rewrites them as a side effect.
    ...(limits.length && { feature_constraints: { ...club.feature_constraints, ...Object.fromEntries(limits.map(({ key }) => [key, Number(now.limits[key] || 0)])) } }),
  }
  // A dotted path changes this one setting and leaves the club's other settings alone.
  const clubUpdate = { ...(status && { status: now.status }), ...(approval && { "settings.requireApproval": now.requireApproval }) }
  const total = flipped.length + limits.length + [status, approval, max, fee, tier, billing].filter(Boolean).length
  return { off, total, text: words.join(", "), patch, clubUpdate }
}
