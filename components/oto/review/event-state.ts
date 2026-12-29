import type { OtoEventRow } from "@/lib/api"
import { hasEnded, plural, timeAgo, waitedFor } from "../oto-format"
import type { OtoTagData } from "../oto-ui"
import type { EventAction } from "./decisions"

export const EVENTS_HREF = "/dashboard/organizers/events"
export const PROFILES_HREF = "/dashboard/organizers/profiles"

export const EVENT_TABS = [
  { id: "all", label: "All", subtitle: "Every event from one-time organizers, newest first." },
  { id: "pending", label: "Pending", subtitle: "Events from approved organizers, oldest first. Trusted organizers’ events skip review." },
  { id: "resubmitted", label: "Resubmitted", subtitle: "Rejected events the organizer fixed and sent again. The third rejection closes the event." },
  { id: "flagged", label: "Flagged", subtitle: "Events that were reported, edited or whose bank details changed. Ticket sales stay paused until you decide." },
  { id: "approved", label: "Approved", subtitle: "Live and past events. Unpublishing a live event refunds its buyers." },
  { id: "rejected", label: "Rejected", subtitle: "Rejected events with the reason for each try. View only." },
  { id: "cancelled", label: "Cancelled", subtitle: "Organizers’ cancellation requests, unpublished events and the refunds that follow." },
]

type State = Pick<OtoEventRow, "status" | "attempt" | "maxAttempts" | "flags" | "reportCount" | "rejections" | "waitingSince"> & {
  event: Pick<OtoEventRow["event"], "startTime" | "endTime" | "ticketsSold" | "salesPaused" | "refunded">
}

export function eventTab({ status, attempt }: Pick<OtoEventRow, "status" | "attempt">): string {
  if (status === "pending") return attempt > 1 ? "resubmitted" : "pending"
  if (status === "closed") return "rejected"
  if (status === "cancel_requested" || status === "suspended") return "cancelled"
  return status
}

/** What waits for a decision in each tab. */
export function eventCounts(rows: OtoEventRow[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const row of rows) {
    if (["pending", "flagged", "cancel_requested"].includes(row.status)) counts[eventTab(row)] = (counts[eventTab(row)] ?? 0) + 1
  }
  return counts
}

export function eventTag(row: State): OtoTagData {
  const { status, attempt, maxAttempts, event } = row
  const sold = event.ticketsSold
  switch (status) {
    case "pending":
      if (attempt === 1) return { tone: "neutral", label: "New event" }
      return attempt < maxAttempts
        ? { tone: "warning", label: `Resubmitted · ${attempt} of ${maxAttempts}` }
        : { tone: "error", label: `Last try · ${attempt} of ${maxAttempts}` }
    case "flagged":
      if (row.reportCount) return { tone: "error", label: `Reported by ${plural(row.reportCount, "buyer")}` }
      return { tone: "warning", label: row.flags.includes("bank") ? "Bank details changed" : "Event edited" }
    case "approved":
      if (hasEnded(event)) return { tone: "neutral", label: "Completed" }
      return event.salesPaused ? { tone: "warning", label: "Sales paused" } : { tone: "success", label: `Live · ${sold} sold` }
    case "rejected": return { tone: "warning", label: "Rejected · can resubmit" }
    case "closed": return { tone: "error", label: `Closed · ${attempt} of ${maxAttempts}` }
    case "cancel_requested": return { tone: "warning", label: "Cancellation requested" }
    default:
      if (!sold) return { tone: "neutral", label: status === "cancelled" ? "Cancelled" : "Unpublished" }
      return { tone: "neutral", label: event.refunded ? "Refunded" : "Refund in progress" }
  }
}

/** The right-hand part of a slip. `attempt` adds the dots. */
export function eventStub(row: State): { label: string; value: string | number; attempt?: boolean } {
  switch (row.status) {
    case "pending": return { label: "Waiting", value: waitedFor(row.waitingSince), attempt: true }
    case "flagged": return { label: row.reportCount ? "Reported" : "Changed", value: waitedFor(row.waitingSince) }
    case "approved": return { label: "Sold", value: row.event.ticketsSold }
    case "rejected":
    case "closed": return { label: "Rejections", value: row.rejections, attempt: true }
    default: return { label: "Tickets", value: row.event.ticketsSold }
  }
}

export interface EventMenuItem { action: EventAction | "suspend"; label: string; icon: string; danger?: boolean }

/** What a System Owner can decide right now. The same list drives the row menu and the bar on the event's page. */
export function eventActions(row: OtoEventRow): EventMenuItem[] {
  switch (row.status) {
    case "pending": return [
      { action: "approve", label: "Approve", icon: "check" },
      { action: "reject", label: "Reject", icon: "x", danger: true },
    ]
    case "flagged": return [
      { action: "approve", label: "Approve", icon: "check" },
      { action: "unpublish", label: "Reject", icon: "x", danger: true },
      ...(row.organizer.status === "suspended" ? [] : [{ action: "suspend" as const, label: "Suspend organizer", icon: "ban", danger: true }]),
    ]
    case "approved": return hasEnded(row.event) ? [] : [
      ...(row.event.salesPaused && row.organizer.status === "approved" ? [{ action: "resumeSales" as const, label: "Resume sales", icon: "ticket" }] : []),
      { action: "unpublish", label: "Unpublish", icon: "undo", danger: true },
    ]
    case "cancel_requested": return [
      { action: "confirmCancellation", label: "Confirm cancellation", icon: "refund", danger: true },
      { action: "keepLive", label: "Keep event live", icon: "check" },
    ]
    default: return []
  }
}

export function eventMeta(row: State & { submittedAt: string; organizer: { name: string } }, decided?: { at: string; byName?: string }, date?: string): string {
  const by = decided?.byName ? ` by ${decided.byName}` : ""
  switch (row.status) {
    case "pending": return `${row.attempt > 1 ? "Sent again" : "Submitted"} ${timeAgo(row.waitingSince)} · ${row.attempt > 1 ? "Resubmitted" : "New event"} · Attempt ${row.attempt} of ${row.maxAttempts}`
    case "rejected": return `Rejected ${date}${by} · ${row.organizer.name} · View only`
    case "closed": return `Closed ${date}${by} · ${row.organizer.name} · View only`
    case "cancel_requested": return `Requested ${timeAgo(row.waitingSince)} by ${row.organizer.name}`
    case "cancelled": return `Cancelled ${date} · confirmed${by}`
    case "suspended": return `Unpublished ${date}${by}`
    default: return `${row.organizer.name} · ${plural(row.event.ticketsSold, "ticket")} sold`
  }
}
