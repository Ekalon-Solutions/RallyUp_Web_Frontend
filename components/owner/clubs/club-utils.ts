import { z } from "zod"
import { apiClient, type Admin, type ApiResponse, type Club, type OtoDecisionResult } from "@/lib/api"
import type { OtoTagData } from "@/components/oto/oto-ui"

export type ClubStatus = Club["status"]
export const CLUB_STATUSES: { value: ClubStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "suspended", label: "Suspended" },
]
const TONES: Record<string, OtoTagData["tone"]> = { active: "success", inactive: "neutral", suspended: "error" }
export const statusTag = (status: string): OtoTagData => ({ tone: TONES[status] ?? "neutral", label: CLUB_STATUSES.find((s) => s.value === status)?.label ?? status })

/** "Arsenal Mumbai Supporters' Club" is AMS. */
export const initials = (name: string) => name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 3).map((w) => w[0]).join("").toUpperCase() || "?"
export const count = (n: number) => n.toLocaleString("en-IN")

export const superAdminOf = (club: Club): Admin | null => (club.superAdmin && typeof club.superAdmin === "object" ? club.superAdmin : null)
/** A club's Super Admin is created as "Super Admin - <club>" and keeps that name until they set their own. */
export const superAdminName = (club: Club) => {
  const name = superAdminOf(club)?.name
  return !name ? "not assigned" : name.startsWith("Super Admin - ") ? "name not set yet" : name
}

export async function loadClubs(): Promise<ApiResponse<Club[]>> {
  const first = await apiClient.getClubs({ page: 1, limit: 100 })
  if (!first.success || !first.data) return { success: false, error: first.error || "Failed to load clubs" }
  // The API gives 100 clubs at most per page.
  const others = Array.from({ length: Math.max(0, (first.data.pagination?.pages ?? 1) - 1) }, (_, i) => apiClient.getClubs({ page: i + 2, limit: 100 }))
  const rest = await Promise.all(others)
  const failed = rest.find((r) => !r.success)
  if (failed) return { success: false, error: failed.error || "Failed to load clubs" }
  return { success: true, data: [...first.data.clubs, ...rest.flatMap((r) => r.data?.clubs ?? [])] }
}

/** For useDecision, which only reads the result of organizer decisions. */
export const asDecision = ({ success, message, error, status }: ApiResponse): ApiResponse<OtoDecisionResult> => ({ success, message, error, status })
export const problem = (res: ApiResponse, fallback: string) => res.message || res.error || fallback

export const emailRule = z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address")
export const phoneRule = z.string().trim().regex(/^\d{9,15}$/, "Enter 9 to 15 digits, without the country code")
export const PHONE_HINT = "Number without the country code, 9 to 15 digits."
export const digits = (value: string) => value.replace(/\D/g, "").slice(0, 15)
const slugRule = z.string().trim().regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens")

export const clubSchema = z.object({
  name: z.string().trim().min(1, "Club name is required"),
  slug: slugRule,
  description: z.string(),
  website: z.string().trim(),
  contactEmail: emailRule,
  contactPhone: phoneRule,
  address: z.object({ street: z.string(), city: z.string(), state: z.string(), zipCode: z.string(), country: z.string() }),
})
export type ClubValues = z.infer<typeof clubSchema>

export const newClubSchema = clubSchema.extend({
  slug: slugRule.min(1, "Slug is required"),
  countryCode: z.string(),
  superAdminEmail: emailRule,
  superAdminPhone: phoneRule,
  superAdminCountryCode: z.string().regex(/^\+\d{1,4}$/, "Choose a country code"),
  allowPublicRegistration: z.boolean(),
  requireApproval: z.boolean(),
  maxMembers: z.string().trim().regex(/^[1-9]\d{0,6}$/, "Enter a number of 1 or more"),
  platformFeePercent: z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a fee, such as 5").refine((v) => Number(v) <= 100, "Enter 100 or less"),
})
export type NewClubValues = z.infer<typeof newClubSchema>
