"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { apiClient, type OtoEventDetail } from "@/lib/api"
import { firstName, fullDate, plural, sentences } from "../oto-format"
import { Notice, OtoButton, OtoTag, pageTitle } from "../oto-ui"
import { report } from "./decision-dialog"
import { eventDecision, organizerDecision, organizerOf, type Decision } from "./decisions"
import { eventActions, eventMeta, eventTag, PROFILES_HREF, type EventMenuItem } from "./event-state"
import { DecisionBar } from "./list-parts"

export function EventHeading({ d }: { d: OtoEventDetail }) {
  const decided = [...d.history].reverse().find((h) => ["rejected", "cancelled", "unpublished"].includes(h.action))
  const newEvent = d.status === "pending" && d.attempt === 1
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{d.event.title}</h1>
        {!newEvent && <OtoTag {...eventTag(d)} />}
        {d.organizer.trusted && <OtoTag tone="solid" label="Trusted" />}
      </div>
      <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">{eventMeta(d, decided, decided && fullDate(decided.at))}</p>
    </div>
  )
}

/** What a System Owner should know before reading the rest. */
export function EventNotices({ d }: { d: OtoEventDetail }) {
  const who = firstName(d.organizer.name)
  const rejections = d.history.filter((h) => h.action === "rejected")
  const last = rejections.at(-1)
  return (
    <>
      {d.status === "pending" && !["approved", "flagged"].includes(d.organizer.status) && (
        <Notice icon="ban" tone="error" title={`${who} is not an approved organizer`}>This event cannot be approved until {who} is. You can still reject it.</Notice>
      )}
      {d.status === "pending" && last && (
        d.attempt >= d.maxAttempts
          ? <Notice icon="alert" tone="error" title="Last try">{`Rejected ${rejections.length === 2 ? "twice" : `${rejections.length} times`}: ${sentences(...rejections.map((r) => r.reason))}\nRejecting now closes this event for good.`}</Notice>
          : <Notice icon="alert" tone="warning" title="Rejected once before">Reason given: {sentences(last.reason, last.note)}</Notice>
      )}
      {d.status === "flagged" && (d.reports.length > 0
        ? <Notice icon="flag" tone="error" title={`${plural(d.reports.length, "buyer")} reported this event`}>Ticket sales are paused until you decide. {who} has not been told who reported it.</Notice>
        : <Notice icon="alert" tone="warning" title={d.flags.includes("bank") ? `${who} changed their bank details` : `${who} edited this live event`}>Ticket sales are paused until you check the change.</Notice>
      )}
      {d.status === "cancel_requested" && (
        <Notice icon="alert" tone="warning" title={`${who} asked to cancel this event`}>Reason: {sentences(d.cancelReason)} Ticket sales are paused while you decide.</Notice>
      )}
      {d.status === "approved" && d.event.salesPaused && d.organizer.status !== "approved" && (
        <Notice icon="ban" tone="warning" title="Ticket sales are paused">{who} is {d.organizer.status === "suspended" ? "suspended" : "reported"}. Decide on {who}’s profile first.</Notice>
      )}
      {["suspended", "cancelled"].includes(d.status) && d.history.at(-1)?.reason && (
        <Notice icon="alert" title="Reason">{sentences(d.history.at(-1)?.reason, d.history.at(-1)?.note)}</Notice>
      )}
    </>
  )
}

function footerText(d: OtoEventDetail): string {
  const who = firstName(d.organizer.name)
  const buyers = d.sales.buyers ? `refunds its ${plural(d.sales.buyers, "buyer")}` : "stops its sales"
  const left = d.maxAttempts - d.attempt
  switch (d.status) {
    case "pending":
      if (!left) return `This is the last try. Rejecting closes the event and ${who} cannot resubmit it.`
      return `Approving publishes this event. Rejecting lets ${who} fix it and resubmit (${left === 1 ? "1 try" : `${left} tries`} left).`
    case "flagged": return `Approve ${d.reports.length ? "dismisses the reports" : "accepts the changes"}${d.organizer.status === "suspended" ? `; sales stay paused while ${who} is suspended` : " and resumes sales"}. Reject unpublishes the event and ${buyers}.`
    case "approved": return `Unpublishing takes the event offline and ${buyers}.`
    case "cancel_requested": return `Confirming cancels the event and ${buyers}. Keeping it live tells ${who} why.`
    default: return "Some refunds are still open. Tickets that are already refunded are skipped."
  }
}

const LABELS: Partial<Record<EventMenuItem["action"], string>> = { reject: "Reject and close", approve: "Approve and publish" }

export function EventFooter({ d, ask, reload }: { d: OtoEventDetail; ask: (decision: Decision) => void; reload: () => void }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const actions = eventActions(d)
  const retry = ["suspended", "cancelled"].includes(d.status) && !d.event.refunded && d.event.ticketsSold > 0
  if (!actions.length && !retry) return null

  const retryRefunds = async () => {
    setBusy(true)
    const res = await apiClient.decideOtoEvent(d._id, "refund")
    setBusy(false)
    if (!res.success || !res.data) toast.error(res.message || res.error || "Refunds could not be started")
    else if (res.data.error || res.data.failed) report({ refunds: { processed: 0, failed: null, ...res.data } })
    else toast.success(res.data.processed ? `${plural(res.data.processed, "ticket")} refunded` : "No refunds were left to run")
    reload()
  }

  const button = ({ action, label, danger, icon }: EventMenuItem) => {
    const main = action === "approve"
    const long = d.status === "pending" && (main || d.attempt >= d.maxAttempts) ? LABELS[action] : undefined
    // On a new event Reject is an everyday answer, so it only turns red on the last try.
    const quiet = action === "reject" && d.attempt < d.maxAttempts
    return (
      <OtoButton
        key={action}
        tone={main ? "primary" : danger && !quiet ? "danger" : "secondary"}
        disabled={main && d.status === "pending" && !["approved", "flagged"].includes(d.organizer.status)}
        onClick={() => ask(action === "suspend" ? organizerDecision("suspend", organizerOf(d)) : eventDecision(action, d, d.platformFeePercent ?? undefined))}
      >
        {main && d.status === "pending" && <Icon name={icon} className="size-[18px]" />}
        {long ?? label}
      </OtoButton>
    )
  }

  return (
    <DecisionBar text={footerText(d)}>
      {d.status === "approved" && <OtoButton tone="secondary" onClick={() => router.push(`${PROFILES_HREF}/${d.organizer._id}`)}>View profile</OtoButton>}
      {/* The main answer sits on the right, as in the design; menus list it first. */}
      {[...actions].reverse().map(button)}
      {retry && <OtoButton tone="secondary" disabled={busy} onClick={retryRefunds}><Icon name="retry" className="size-[18px]" />Retry refunds</OtoButton>}
    </DecisionBar>
  )
}
