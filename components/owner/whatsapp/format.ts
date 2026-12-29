import type { ApiResponse } from "@/lib/api"

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, hourCycle: "h23" })
  return (at: string | number) => format.format(new Date(at))
}
/** "22 Dec, 18:40" */
export const shortTime = formatter({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
/** "23 Dec 2026, 14:02" */
export const longTime = formatter({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
/** "22 Dec, 14:02:10" */
export const exactTime = formatter({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" })

export const count = (n: number) => n.toLocaleString("en-IN")
export const rupees = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n)
/** A price per message can have more than two decimals. */
export const rate = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 4 }).format(n)

/** The API answers "Server error" when a Club ID is not a database id, so check it first. */
export const isClubId = (id: string) => /^[0-9a-f]{24}$/i.test(id)

/** "2026-11" is "November 2026". Billing months are UTC. */
export const periodName = (period: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${period}-01T00:00:00Z`))

/** This month and the 23 before it, newest first. */
export function billingPeriods(now = new Date()): string[] {
  return Array.from({ length: 24 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7))
}

/** For `useDecision`, which expects an organizer decision's data back. */
export const outcome = ({ success, message, error, status }: ApiResponse<unknown>) => ({ success, message, error, status })
