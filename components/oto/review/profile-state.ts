import type { OtoOrganizerDetail, OtoOrganizerRow } from "@/lib/api"
import { fullDate, hasEnded, plural, sentences, timeAgo, waitedFor } from "../oto-format"
import type { OtoTagData } from "../oto-ui"
import type { OrganizerAction } from "./decisions"

export const PROFILE_TABS = [
  { id: "all", label: "All", subtitle: "Every one-time organizer, any status." },
  { id: "pending", label: "Pending", subtitle: "Organizers who applied on the Wingman website. Check each one offline before deciding." },
  { id: "resubmitted", label: "Resubmitted", subtitle: "Rejected organizers asking for re-verification. The third rejection closes their request." },
  { id: "flagged", label: "Flagged", subtitle: "Organizers reported by buyers. Approve dismisses the reports; Reject takes the approval away." },
  { id: "approved", label: "Approved", subtitle: "Organizers who can create events. Mark one as Trusted so their new events skip review." },
  { id: "rejected", label: "Rejected", subtitle: "Rejected organizers and their tries. You can approve, suspend or move one back to Pending." },
  { id: "suspended", label: "Suspended", subtitle: "Suspended organizers cannot create events. Reinstate brings them back." },
]

export function profileTab({ status, attempt }: Pick<OtoOrganizerRow, "status" | "attempt">): string {
  if (status === "pending") return attempt > 1 ? "resubmitted" : "pending"
  return status === "closed" ? "rejected" : status
}

export function profileCounts(rows: OtoOrganizerRow[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const row of rows) {
    if (row.status === "pending" || row.status === "flagged") counts[profileTab(row)] = (counts[profileTab(row)] ?? 0) + 1
  }
  return counts
}

export function profileTag({ status, attempt, maxAttempts, reportCount }: OtoOrganizerRow): OtoTagData {
  switch (status) {
    case "pending":
      if (attempt === 1) return { tone: "neutral", label: "New request" }
      return attempt < maxAttempts ? { tone: "warning", label: `Resubmission #${attempt - 1}` } : { tone: "error", label: `Last try · ${attempt} of ${maxAttempts}` }
    case "flagged": return { tone: "error", label: `Reported by ${plural(reportCount, "buyer")}` }
    case "approved": return { tone: "success", label: "Approved" }
    case "rejected": return { tone: "warning", label: `Rejected · ${attempt} of ${maxAttempts}` }
    case "closed": return { tone: "error", label: `Closed · ${attempt} of ${maxAttempts}` }
    case "suspended": return { tone: "error", label: "Suspended" }
  }
}

export function updatedText(row: OtoOrganizerRow): string {
  if (row.status === "pending") return `Waiting ${waitedFor(row.waitingSince)}`
  return row.status === "flagged" ? timeAgo(row.updatedAt) : fullDate(row.updatedAt)
}

export interface ProfileMenuItem { action: OrganizerAction; label: string; icon: string; danger?: boolean }
const approve: ProfileMenuItem = { action: "approve", label: "Approve", icon: "check" }
const suspend: ProfileMenuItem = { action: "suspend", label: "Suspend", icon: "ban", danger: true }
const reject: ProfileMenuItem = { action: "reject", label: "Reject", icon: "x", danger: true }

/** What a System Owner can decide right now, for the row menu and for the buttons on the profile. */
export function profileActions(row: Pick<OtoOrganizerRow, "status" | "trusted">): ProfileMenuItem[] {
  switch (row.status) {
    case "pending": return [approve, reject]
    case "flagged": return [{ ...approve, action: "dismissReports" }, suspend, reject]
    case "approved": return [
      row.trusted ? { action: "untrust", label: "Remove Trusted", icon: "shield" } : { action: "trust", label: "Mark as Trusted", icon: "shield" },
      { action: "fee", label: "Change fee", icon: "refund" },
      suspend,
      reject,
    ]
    case "rejected":
    case "closed": return [approve, suspend, { action: "moveToPending", label: "Move to Pending", icon: "undo" }]
    case "suspended": return [{ action: "reinstate", label: "Reinstate", icon: "undo" }]
  }
}

const HISTORY: Record<string, string> = {
  approved: "Approved",
  rejected: "Rejected",
  approval_removed: "Approval taken away",
  suspended: "Suspended",
  reinstated: "Reinstated",
  trusted: "Marked as Trusted",
  trust_removed: "Trusted removed",
  fee_changed: "Platform fee changed",
  moved_to_pending: "Moved back to Pending",
  reports_dismissed: "Reports dismissed",
}

export function historyText({ action, attempt, byName, reason, note, check }: OtoOrganizerDetail["history"][number]): string {
  if (action === "requested") return attempt > 1 ? `Asked for re-verification (attempt ${attempt}).` : "Asked to become an organizer."
  if (action === "details_changed") return "Changed their details."
  const what = `${HISTORY[action] ?? action}${action === "rejected" ? ` on try ${attempt}` : ""}${byName ? ` by ${byName}` : ""}`
  return sentences(reason ? `${what}: ${reason}` : what, note && (action === "fee_changed" ? note : `Note: ${note}`), check && `Check: ${check}`)
}

export function profileEventTag(e: OtoOrganizerDetail["events"][number]): OtoTagData {
  switch (e.status) {
    case "pending": return { tone: "neutral", label: "Pending" }
    case "flagged": return { tone: "error", label: "Flagged" }
    case "cancel_requested": return { tone: "warning", label: "Cancellation requested" }
    case "rejected": return { tone: "warning", label: "Rejected" }
    case "closed": return { tone: "error", label: "Closed" }
    case "approved":
      if (hasEnded(e)) return { tone: "neutral", label: "Completed" }
      return e.salesPaused ? { tone: "warning", label: "Sales paused" } : { tone: "success", label: "Live" }
    default:
      if (!e.ticketsSold) return { tone: "neutral", label: e.status === "cancelled" ? "Cancelled" : "Unpublished" }
      return { tone: "neutral", label: e.refunded ? "Refunded" : "Refund in progress" }
  }
}
