import type React from "react"
import type { OtoReview } from "@/lib/api"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { OtoDecision } from "./oto-dialogs"
import { categoryLabel, changeValue, dateRange, dayMonth, feeHandlingLabel, fullDate, money, organizerText, timeAgo } from "./oto-format"
import { Banner, displayFont, Field, OtoCard, outlineButton, Pill, Tag, type OtoTone } from "./oto-ui"

const wasPublished = (r: OtoReview) => ["approved", "flagged", "suspended"].includes(r.status)

function statusPill(r: OtoReview): { tone: OtoTone; label: string } {
  switch (r.status) {
    case "pending": return { tone: "warning", label: "Pending review" }
    case "flagged": return { tone: "error", label: r.event.salesPaused ? "Live · sales paused" : "Live · flagged" }
    case "approved": return { tone: "success", label: "Live" }
    case "rejected": return { tone: "error", label: "Rejected" }
    case "closed": return { tone: "neutral", label: "Closed" }
    case "suspended": return { tone: "neutral", label: "Unpublished" }
  }
}

function subline(r: OtoReview): string {
  const attempt = `Attempt ${r.attempt} of ${r.maxAttempts}`
  const ago = timeAgo(r.waitingSince)
  const sold = `${r.event.ticketsSold} ${r.event.ticketsSold === 1 ? "ticket" : "tickets"} sold`
  if (r.status === "flagged") {
    return r.event.salesPaused ? `Edited by ${r.organizer.name} · ${ago} · ${sold}` : `By ${r.organizer.name} · Reported ${ago} · ${sold}`
  }
  if (wasPublished(r)) return `By ${r.organizer.name} · ${sold}`
  return r.attempt > 1 ? `Resubmitted ${ago} · ${attempt}` : `Application from ${r.organizer.name} · ${ago} · ${attempt}`
}

function ReviewBanner({ r }: { r: OtoReview }) {
  if (r.status === "flagged") {
    const causes = [
      r.flags.includes("edit") && "Key fields were edited after publishing.",
      r.flags.includes("bank") && "The organizer changed their bank details.",
      r.reportCount > 0 && `${r.reportCount} user ${r.reportCount === 1 ? "report was" : "reports were"} received.`,
      r.event.salesPaused ? "Ticket sales are paused until you decide." : "Ticket sales are still open.",
    ]
    return <Banner tone="error" label="Re-review required">{causes.filter(Boolean).join(" ")}</Banner>
  }
  if (r.status !== "pending") return null
  const reasons = r.history.filter((h) => h.action === "rejected").map((h) => h.reason)
  if (r.attempt >= r.maxAttempts) {
    return (
      <Banner tone="warning" label="Last attempt">
        Rejected before for: {reasons.join("; ")}. Rejecting now closes this application and the organizer cannot resubmit.
      </Banner>
    )
  }
  if (r.attempt > 1) {
    return <Banner tone="warning" label="Resubmitted">Last rejected for: {reasons.at(-1)}. Check what the organizer changed, then decide.</Banner>
  }
  return (
    <Banner tone="warning" label="New application">
      Check the applicant, payout account and event overview, then decide. Approving gives event creation access for{" "}
      {categoryLabel(r.event.category)} and publishes the event automatically. Donations are not available to one-time organizers.
    </Banner>
  )
}

export function ReviewHeader({ r }: { r: OtoReview }) {
  const pill = statusPill(r)
  return (
    <>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className={cn(displayFont, "min-w-0 break-words text-[30px] leading-9 sm:text-[40px] sm:leading-[44px]")}>{r.event.title}</h1>
          <Tag>{categoryLabel(r.event.category)}</Tag>
          <Pill tone={pill.tone}>{pill.label}</Pill>
        </div>
        <p className="text-sm text-muted-foreground">{subline(r)}</p>
      </div>
      <ReviewBanner r={r} />
    </>
  )
}

const head = "h-auto px-2 py-[11px] text-xs font-medium"
const cell = "px-2 py-3"

function ChangeValue({ field, value }: { field: string; value: string }) {
  if (field === "Cover image" && value.startsWith("https://")) {
    return <a href={value} target="_blank" rel="noopener noreferrer" className="underline">View image</a>
  }
  return <>{changeValue(field, value)}</>
}

export function EventCards({ r }: { r: OtoReview }) {
  const e = r.event
  return (
    <>
      <OtoCard title={wasPublished(r) ? "Event details" : "Event overview"}>
        {/* Organizer-supplied URL on any host, so next/image's allowlist doesn't fit. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {e.image && <img src={e.image} alt="" referrerPolicy="no-referrer" className="h-[120px] w-full rounded-lg object-cover sm:h-[150px]" />}
        <dl className="flex flex-col gap-2.5">
          <Field label="Event type">{categoryLabel(e.category)}</Field>
          {r.scheduleNote && <Field label="Schedule">{r.scheduleNote}</Field>}
          <Field label="Date and time">{dateRange(e.startTime, e.endTime)}</Field>
          <Field label="Venue">{e.venue}</Field>
          <Field label="Description">{e.description}</Field>
          <Field label="Capacity and price">
            {e.maxAttendees ? `${e.maxAttendees} places · ` : ""}{money(e.ticketPrice, e.currency)}
          </Field>
          <Field label="Policies">
            {e.isRefundAllowed ? `Refunds until ${e.refundCutoffHours}h before the start` : "No refunds"}
          </Field>
          <Field label="Fees">{feeHandlingLabel(e.feeHandlingType)}</Field>
        </dl>
      </OtoCard>

      {wasPublished(r) && (
        <OtoCard title="Tickets">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={head}>Tier</TableHead>
                <TableHead className={head}>Price</TableHead>
                <TableHead className={head}>Qty</TableHead>
                <TableHead className={head}>Sold</TableHead>
                <TableHead className={head}>Sales window</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="hover:bg-transparent">
                <TableCell className={cn(cell, "font-semibold")}>Standard</TableCell>
                <TableCell className={cell}>{money(e.ticketPrice, e.currency)}</TableCell>
                <TableCell className={cell}>{e.maxAttendees ?? "No limit"}</TableCell>
                <TableCell className={cell}>{e.ticketsSold}</TableCell>
                <TableCell className={cell}>{e.bookingEndTime ? `Until ${dayMonth(e.bookingEndTime)}` : "Open"}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </OtoCard>
      )}

      {r.changes.length > 0 && (
        <OtoCard title="Changes since approval">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={head}>Field</TableHead>
                <TableHead className={head}>Approved</TableHead>
                <TableHead className={head}>Now</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.changes.map((c) => (
                <TableRow key={c.field} className="align-top hover:bg-transparent">
                  <TableCell className={cn(cell, "align-top font-semibold")}>{c.field}</TableCell>
                  <TableCell className={cn(cell, "break-words align-top")}><ChangeValue field={c.field} value={c.approved} /></TableCell>
                  <TableCell className={cn(cell, "break-words align-top font-semibold text-[hsl(var(--oto-error))]")}><ChangeValue field={c.field} value={c.now} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </OtoCard>
      )}

      {r.reports.length > 0 && (
        <OtoCard title={`Reports (${r.reports.length})`}>
          <ul className="space-y-4">
            {r.reports.map((report) => (
              <li key={report.at} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="error">{report.reason}</Pill>
                  <span className="text-xs text-muted-foreground">Reported by a member · {timeAgo(report.at)}</span>
                </div>
                {report.details && <p className="break-words text-sm">“{report.details}”</p>}
              </li>
            ))}
          </ul>
        </OtoCard>
      )}
    </>
  )
}

export function OrganizerCards({ r }: { r: OtoReview }) {
  const o = r.organizer
  const document = o.identityDocument === "passport" ? "Passport" : "Government ID"
  const published = wasPublished(r)
  return (
    <>
      <OtoCard title={published ? "Organizer" : "Applicant"}>
        <div className="flex items-center gap-3">
          <Avatar className="size-10">
            <AvatarImage src={o.avatar} alt="" />
            <AvatarFallback className="bg-[hsl(var(--oto-tag))] text-sm font-semibold">{o.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{o.name}</p>
            <p className="text-xs text-muted-foreground">
              {o.trustedSince ? `${o.country} · Trusted since ${fullDate(o.trustedSince)}` : organizerText(r)}
            </p>
          </div>
        </div>
        <dl className="flex flex-col gap-2">
          {o.email && <Field stacked label="Email">{o.email}</Field>}
          {o.phone && <Field stacked label="Phone">{o.phone}</Field>}
          <Field stacked label="Country">{o.country}</Field>
          <Field stacked label="Identity">
            {o.identityVerified ? <Pill tone="success">{document} verified</Pill> : <Pill tone="warning">{document} not verified</Pill>}
          </Field>
          {o.clubOrTeam && <Field stacked label="Club or team">{o.clubOrTeam}</Field>}
          {o.joinedAt && <Field stacked label="Joined">{fullDate(o.joinedAt)}</Field>}
        </dl>
      </OtoCard>

      <OtoCard title="Payout details">
        {o.payout.verified ? (
          <Pill tone="success">Verified</Pill>
        ) : (
          <Pill tone={r.flags.includes("bank") ? "error" : "warning"}>{r.flags.includes("bank") ? "Changed, not verified" : "Not verified"}</Pill>
        )}
        <dl className="flex flex-col gap-2">
          <Field stacked label="Country">{o.payout.country}</Field>
          <Field stacked label="Account holder">{o.payout.accountHolder}</Field>
          {o.payout.bankName && <Field stacked label="Bank">{o.payout.bankName}</Field>}
          <Field stacked label="Account number">{o.payout.accountNumber}</Field>
          <Field stacked label={o.payout.routingLabel}>{o.payout.routingCode}</Field>
        </dl>
      </OtoCard>

      <OtoCard title={published ? "Organizer history" : "Application history"}>
        <dl className="flex flex-col gap-2">
          {published ? (
            <>
              <Field label="Events published">{o.eventsPublished}</Field>
              <Field label="Tickets sold">{o.ticketsSold}</Field>
              <Field label="Reports">{r.reportCount ? `${r.reportCount} open` : o.reports}</Field>
              <Field label="Trust status">
                {o.trustStatus === "trusted" ? <Pill tone="success">Trusted</Pill> : <Pill tone="neutral">Revoked</Pill>}
              </Field>
            </>
          ) : (
            <>
              <Field label="Attempt">{r.attempt} of {r.maxAttempts}</Field>
              <Field label="Rejections">{r.rejections}</Field>
              <Field label="Reports">{o.reports}</Field>
              <Field label="Event access">
                {o.eventAccess.length ? o.eventAccess.map(categoryLabel).join(", ") : <Pill tone="neutral">Not granted yet</Pill>}
              </Field>
            </>
          )}
        </dl>
      </OtoCard>

      <OtoCard title={published ? "Fees for this listing" : "Fees for this event"}>
        <p className="text-sm text-muted-foreground">
          Platform fee {r.platformFeePercent}% + 18% GST. Razorpay 2% + 18% GST.{" "}
          {published ? "The platform rate is locked for this event." : "The platform rate is locked for this event when you approve."}
        </p>
      </OtoCard>
    </>
  )
}

export function DecisionCard({ r, busy, onDecide, onRetryRefunds }: {
  r: OtoReview
  busy: boolean
  onDecide: (d: OtoDecision) => void
  onRetryRefunds: () => void
}) {
  const last = [...r.history].reverse().find((h) => h.action === "rejected" || h.action === "unpublished")
  const button = "h-10 w-full font-semibold"
  let actions: React.ReactNode = null
  let help: string

  if (r.status === "pending") {
    const access = `Approving gives ${r.organizer.name} event creation access for ${categoryLabel(r.event.category)} and publishes the event.`
    help = r.attempt >= r.maxAttempts
      ? `This is the last attempt. Rejecting closes the application. ${access}`
      : `${access} Rejecting lets the organizer edit their details and resubmit (attempt ${r.attempt} of ${r.maxAttempts}).`
    actions = (
      <>
        <Button className={button} onClick={() => onDecide("approve")}>Approve</Button>
        <Button
          variant="outline"
          className={cn(button, "border-[hsl(var(--oto-error))] bg-card text-[hsl(var(--oto-error))] hover:text-[hsl(var(--oto-error))]")}
          onClick={() => onDecide("reject")}
        >
          Reject
        </Button>
      </>
    )
  } else if (r.status === "flagged" || r.status === "approved") {
    help = `${
      r.status === "approved" ? "" : r.event.salesPaused ? "Approve changes to resume ticket sales. " : "Approve to keep the event live and close its reports. "
    }Unpublishing refunds buyers under the One-Time Organizers refund policy.`
    actions = (
      <>
        {r.status === "flagged" && <Button className={button} onClick={() => onDecide("approve")}>{r.changes.length || r.flags.includes("bank") ? "Approve changes" : "Keep live"}</Button>}
        <Button variant="destructive" className={button} onClick={() => onDecide("unpublish")}>Unpublish and suspend</Button>
        {r.organizer.trustStatus === "trusted" && (
          <Button variant="outline" className={cn(button, outlineButton)} onClick={() => onDecide("revoke")}>Revoke trusted status</Button>
        )}
      </>
    )
  } else {
    help = [last?.reason, last?.note, last?.byName && `Decided by ${last.byName} ${timeAgo(last.at)}.`].filter(Boolean).join("\n")
    actions = (
      <>
        <p className="text-sm font-medium">
          {r.status === "rejected" && "Rejected. The organizer can edit and resubmit."}
          {r.status === "closed" && "Closed after the last attempt."}
          {r.status === "suspended" && (r.refundsPending ? "Unpublished. Some refunds have not gone through." : "Unpublished. Refunds are complete.")}
        </p>
        {r.refundsPending && <Button className={button} disabled={busy} onClick={onRetryRefunds}>Retry refunds</Button>}
      </>
    )
  }
  return (
    <OtoCard title="Decision">
      {actions}
      <p className="whitespace-pre-line text-xs text-muted-foreground">{help}</p>
    </OtoCard>
  )
}
