import { apiClient, type ApiResponse, type OtoDecisionResult, type OtoEventRow, type OtoOrganizerRow } from "@/lib/api"
import { firstName, plural } from "../oto-format"

/** Every pop-up is one of these: what it says, what it asks, what it does. */
export interface DecisionField {
  name: string
  kind: "select" | "input" | "textarea" | "percent" | "checkbox"
  label: string
  options?: string[]
  required?: boolean
  placeholder?: string
  hint?: string
  initial?: string | boolean
}
export type DecisionValues = Record<string, string | boolean>
export interface Decision {
  title: string
  text: string
  fields?: DecisionField[]
  confirm: string
  cancel?: string
  danger?: boolean
  /** Shown when it went through. */
  done: string
  run: (values: DecisionValues) => Promise<ApiResponse<OtoDecisionResult>>
}

export const DEFAULT_FEE = "6"
export const FEES_KEPT = "Platform and payment fees are not refunded."

// The API checks these lists (oneTimeOrganizerService.ts, otoProfileService.ts); keep them in step.
const REJECT_EVENT = ["Venue address is incomplete", "Date clashes with venue hours", "Event details are misleading or incomplete", "Event type not allowed", "Unsafe or prohibited content", "Other"]
const UNPUBLISH = ["Event details were misleading", "Price changed after sales opened", "Reported by buyers", "Bank details could not be verified", "Unsafe or prohibited content", "Other"]
const KEEP_LIVE = ["Move the event to a new date instead", "Too close to the event to cancel", "Other"]
const REJECT_REQUEST = ["Bank account is not in the name on the request", "ID does not match the name on the request", "Could not be reached to check the request", "Event plan is not clear", "Event type not allowed", "Other"]
const REMOVE_APPROVAL = ["Repeated misleading event details", "Reported by buyers", "ID or bank details could not be verified", "Unsafe or prohibited content", "Other"]
const SUSPEND = ["Reported by buyers", "Misleading event details", "ID or bank details need checking", "Unsafe or prohibited content", "Other"]

const reason = (options: string[]): DecisionField => ({ name: "reason", kind: "select", label: "Reason", options, required: true, initial: options[0] })
const note = (placeholder = "Add a short explanation"): DecisionField => ({ name: "note", kind: "textarea", label: "Note to the organizer (optional)", placeholder })
const check = (label: string, placeholder?: string): DecisionField => ({ name: "check", kind: "input", label: `${label} (required)`, required: true, placeholder, hint: "Goes to Audit Logs. The organizer does not see it." })
const HOW = check("How did you check?", "Video call, ID and bank details seen")

export type EventAction = "approve" | "reject" | "unpublish" | "confirmCancellation" | "keepLive" | "resumeSales"
export type OrganizerAction = "approve" | "dismissReports" | "reject" | "suspend" | "reinstate" | "trust" | "untrust" | "fee" | "moveToPending"

export function eventDecision(action: EventAction, row: OtoEventRow, fee = row.organizer.feePercent): Decision {
  const { title, ticketsSold } = row.event
  const who = firstName(row.organizer.name)
  const send = (decision: Parameters<typeof apiClient.decideOtoEvent>[1]) => (values: DecisionValues) =>
    apiClient.decideOtoEvent(row._id, decision, { ...values, version: row.version })
  const refunds = ticketsSold ? `${plural(ticketsSold, "ticket")} will be refunded to the way each buyer paid. ${FEES_KEPT}` : "No tickets have been sold."
  // The API keeps a suspended organizer's sales paused whatever happens to the event.
  const suspended = row.organizer.status === "suspended"
  const sales = suspended ? `Ticket sales for ${title} stay paused while ${who} is suspended.` : `Ticket sales resume for ${title}.`
  // New or changed details can't be approved unseen.
  const details: DecisionField[] = row.organizer.detailsUnverified
    ? [{ name: "detailsChecked", kind: "checkbox", label: `I checked ${who}'s new ID or bank details`, required: true }]
    : []

  switch (action) {
    case "approve":
      return row.status === "flagged"
        ? {
            title: row.reportCount ? "Dismiss the reports?" : "Approve the changes?",
            text: `${sales}${row.reportCount ? ` The ${row.reportCount === 1 ? "buyer" : `${row.reportCount} buyers`} who reported it will hear that it was checked.` : ""}`,
            fields: [check("What you checked"), ...details],
            confirm: suspended ? "Approve" : "Approve and resume sales",
            done: suspended ? `${title} is approved. Its sales stay paused.` : `Ticket sales resumed for ${title}.`,
            run: send("approve"),
          }
        : {
            title: "Approve this event?",
            text: `${title} publishes now and tickets go on sale. ${who} is told in the app and by email. The platform fee of ${fee}% + 18% GST is locked for this event.`,
            fields: details,
            confirm: "Approve and publish",
            done: `${title} is live. ${who} has been told.`,
            run: send("approve"),
          }
    case "reject": {
      const last = row.attempt >= row.maxAttempts
      return {
        title: last ? "Reject for the last time?" : "Reject this event?",
        text: last
          ? `This was try ${row.attempt} of ${row.maxAttempts}. The event closes and ${who} cannot resubmit it.`
          : `${who} can fix it and resubmit. This was try ${row.attempt} of ${row.maxAttempts}.`,
        fields: [reason(REJECT_EVENT), note("Add what to fix")],
        confirm: last ? "Reject and close" : "Reject",
        danger: true,
        done: last ? `${title} is rejected and closed.` : `${title} is rejected. ${who} has been told why.`,
        run: send("reject"),
      }
    }
    case "unpublish":
      return {
        title: row.status === "flagged" ? "Reject and unpublish?" : "Unpublish this event?",
        text: `${title} goes offline now and cannot be put back. ${refunds}`,
        fields: [reason(UNPUBLISH), note()],
        confirm: row.status === "flagged" ? "Reject and unpublish" : "Unpublish",
        danger: true,
        done: `${title} is offline.`,
        run: send("unpublish"),
      }
    case "confirmCancellation":
      return {
        title: `Cancel ${title}?`,
        text: `The event goes offline now and cannot be put back. ${refunds}`,
        confirm: "Confirm cancellation",
        cancel: "Go back",
        danger: true,
        done: `${title} is cancelled.`,
        run: send("confirm-cancellation"),
      }
    case "keepLive":
      return {
        title: "Keep the event live?",
        text: `${suspended ? sales : `Ticket sales resume${row.flags.length ? " once you have decided the open reports or changes" : ""}.`} ${who} is told why the event was not cancelled.`,
        fields: [reason(KEEP_LIVE), note()],
        confirm: "Keep event live",
        done: `${title} stays live. ${who} has been told why.`,
        run: send("keep-live"),
      }
    case "resumeSales":
      return {
        title: "Resume ticket sales?",
        text: `Tickets for ${title} go back on sale now.`,
        confirm: "Resume sales",
        done: `Ticket sales resumed for ${title}.`,
        run: send("resume-sales"),
      }
  }
}

type OrganizerRef = Pick<OtoOrganizerRow, "_id" | "version" | "name" | "status"> & Partial<Pick<OtoOrganizerRow, "attempt" | "maxAttempts" | "feePercent">>

/** The organizer behind an event. The event's version carries the organizer's as its second half. */
export const organizerOf = (row: OtoEventRow): OrganizerRef => ({ ...row.organizer, version: row.version.split(".")[1] })

export function organizerDecision(action: OrganizerAction, o: OrganizerRef): Decision {
  const who = firstName(o.name)
  const send = (decision: Parameters<typeof apiClient.decideOtoOrganizer>[1], extra: object = {}) => (values: DecisionValues) =>
    apiClient.decideOtoOrganizer(o._id, decision, {
      ...values,
      ...extra,
      ...("feePercent" in values ? { feePercent: Number(values.feePercent) } : {}),
      version: o.version,
    })
  const fee = (hint: string): DecisionField => ({ name: "feePercent", kind: "percent", label: "Platform fee (%)", required: true, initial: String(o.feePercent ?? DEFAULT_FEE), hint })

  switch (action) {
    case "approve":
      return {
        title: `Approve ${o.name}?`,
        text: `${who} can create events and is told in the app and by email. Their ID and payout account are marked as checked.`,
        fields: [HOW, fee("Plus 18% GST. Locked for each event when it is approved.")],
        confirm: "Approve organizer",
        done: `${o.name} is approved.`,
        run: send("approve"),
      }
    case "dismissReports":
      return {
        title: `Dismiss the reports on ${who}?`,
        text: `${who} stays approved and the sales that were paused by the reports resume. The buyers who reported will hear that it was checked.`,
        fields: [check("What you checked")],
        confirm: "Approve",
        done: `Reports dismissed. ${o.name} stays approved.`,
        run: send("dismiss-reports"),
      }
    case "reject": {
      const last = (o.attempt ?? 1) >= (o.maxAttempts ?? 3)
      if (o.status === "pending") {
        return {
          title: last ? "Reject for the last time?" : `Reject ${o.name}?`,
          text: last ? `This was request ${o.attempt} of ${o.maxAttempts}. ${who} cannot ask again after this.` : `${who} can fix this and ask again. This was request ${o.attempt} of ${o.maxAttempts}.`,
          fields: [reason(REJECT_REQUEST), HOW, note("Add what to fix")],
          confirm: last ? "Reject and close" : "Reject",
          danger: true,
          done: `${o.name} is rejected and has been told why.`,
          run: send("reject"),
        }
      }
      return {
        title: `Take away ${who}'s approval?`,
        text: `${who} moves to Rejected and cannot create events. Live events are unpublished and their buyers refunded. ${FEES_KEPT}`,
        fields: [reason(REMOVE_APPROVAL), HOW, note()],
        confirm: "Reject",
        danger: true,
        done: `${o.name} is no longer approved.`,
        run: send("reject"),
      }
    }
    case "suspend":
      return {
        title: `Suspend ${o.name}?`,
        text: `${who} cannot create events while suspended and loses Trusted. The profile moves to Profiles > Suspended.`,
        fields: [reason(SUSPEND), { name: "pauseSales", kind: "checkbox", label: `Pause ticket sales on ${who}'s live events`, initial: true }, note()],
        confirm: "Suspend",
        danger: true,
        done: `${o.name} is suspended.`,
        run: send("suspend"),
      }
    case "reinstate":
      return {
        title: `Reinstate ${o.name}?`,
        text: `${who} goes back to the status they had before. Paused events stay paused unless you resume them here.`,
        fields: [
          { name: "reason", kind: "textarea", label: "Reason (required)", required: true },
          { name: "resumeSales", kind: "checkbox", label: "Resume paused events now", initial: false },
        ],
        confirm: "Reinstate",
        done: `${o.name} is reinstated.`,
        run: send("reinstate"),
      }
    case "trust":
      return {
        title: `Mark ${who} as Trusted?`,
        text: "New events publish without review. Buyer reports still pause sales and come to Flagged. You can remove Trusted at any time.",
        fields: [{ name: "reason", kind: "textarea", label: "Reason (required)", required: true }],
        confirm: "Mark as Trusted",
        done: `${o.name} is Trusted.`,
        run: send("trust", { trusted: true }),
      }
    case "untrust":
      return {
        title: `Remove Trusted from ${who}?`,
        text: "New events wait for review again. Live events are not affected.",
        fields: [{ name: "reason", kind: "textarea", label: "Reason (optional)" }],
        confirm: "Remove Trusted",
        done: `${o.name} is no longer Trusted.`,
        run: send("trust", { trusted: false }),
      }
    case "fee":
      return {
        title: `Change ${who}'s platform fee`,
        text: "Applies to events approved from now on. Events already approved keep the rate locked when they were approved.",
        fields: [fee("Plus 18% GST. Logged in Audit Logs.")],
        confirm: "Save fee",
        done: `${o.name}'s platform fee is changed.`,
        run: send("fee"),
      }
    case "moveToPending":
      return {
        title: `Move ${who} back to Pending?`,
        text: "The request goes back to the queue for a fresh review. This does not use up an attempt.",
        fields: [{ name: "reason", kind: "textarea", label: "Reason (required)", required: true }],
        confirm: "Move to Pending",
        done: `${o.name} is back in Pending.`,
        run: send("move-to-pending"),
      }
  }
}
