import type React from "react"
import Link from "next/link"
import type { OtoEventDetail, OtoReport } from "@/lib/api"
import { amount, categoryLabel, changeValue, dateRange, dayMonth, feeHandlingLabel, firstName, fullDate, hasEnded, money, plural, sentences, timeAgo } from "../oto-format"
import { DetailRow, OtoCard } from "../oto-ui"
import { FEES_KEPT } from "./decisions"
import { PROFILES_HREF } from "./event-state"

const list = "flex flex-col gap-2.5"
const small = "text-[13px] leading-[18px] text-muted-foreground"

export function ReportsCard({ reports }: { reports: OtoReport[] }) {
  return (
    <OtoCard title={`Reports (${reports.length})`}>
      <ul>
        {reports.map((r) => (
          <li key={r.at} className="border-t py-2.5 last:pb-0">
            <div className="flex justify-between gap-3">
              <p className="text-[15px] font-semibold leading-[22px]">{r.reason}</p>
              <span className={small}>{timeAgo(r.at)}</span>
            </div>
            <p className="text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">{r.details ? `“${r.details}” ` : ""}A buyer</p>
          </li>
        ))}
      </ul>
    </OtoCard>
  )
}

/** Edits to a live event that nobody has checked yet. */
export function ChangesCard({ changes }: { changes: OtoEventDetail["changes"] }) {
  return (
    <OtoCard title="Changes since approval">
      <dl className={list}>
        {changes.map((c) => (
          <DetailRow key={c.field} label={c.field}>
            <span className="text-muted-foreground line-through">{changeValue(c.field, c.approved) || "Empty"}</span>
            {"\n"}{changeValue(c.field, c.now) || "Empty"}
          </DetailRow>
        ))}
      </dl>
    </OtoCard>
  )
}

export function AttemptsCard({ detail }: { detail: OtoEventDetail }) {
  return (
    <OtoCard title="Attempts">
      <dl className={list}>
        {detail.history.filter((h) => h.action === "rejected").map((h) => (
          <DetailRow key={h.at} label={`Attempt ${h.attempt} · ${dayMonth(h.at)}`}>
            {h.attempt >= detail.maxAttempts ? "Rejected and closed" : "Rejected"}: {sentences(h.reason, h.note)}
          </DetailRow>
        ))}
      </dl>
    </OtoCard>
  )
}

export function SalesCard({ detail: { sales, event, status } }: { detail: OtoEventDetail }) {
  const cancelling = status === "cancel_requested"
  return (
    <OtoCard title="Sales">
      <dl className={list}>
        <DetailRow label="Tickets sold">{event.ticketsSold}{event.maxAttendees ? ` of ${event.maxAttendees}` : ""}</DetailRow>
        <DetailRow label="Buyers">{sales.buyers}</DetailRow>
        <DetailRow label="Collected">{amount(sales.collected, event.currency)}</DetailRow>
        <DetailRow label="Platform fee">{amount(sales.platformFee, event.currency)} + GST</DetailRow>
        <DetailRow label={cancelling ? "Refund" : "Refunds"}>
          {cancelling ? `To the way each buyer paid. ${FEES_KEPT}` : sales.refunded.tickets ? `${sales.refunded.tickets} · ${amount(sales.refunded.amount, event.currency)}` : "None so far"}
        </DetailRow>
      </dl>
    </OtoCard>
  )
}

export function RefundsCard({ detail: { sales, event } }: { detail: OtoEventDetail }) {
  const row = ({ tickets, amount: total }: { tickets: number; amount: number }) => (tickets ? `${tickets} · ${amount(total, event.currency)}` : "None")
  return (
    <OtoCard title="Refunds">
      <dl className={list}>
        <DetailRow label="Buyers">{sales.buyers}</DetailRow>
        <DetailRow label="Refunded">{row(sales.refunded)}</DetailRow>
        <DetailRow label="In progress">{row(sales.refunding)}</DetailRow>
        <DetailRow label="Where to">The way each buyer paid</DetailRow>
      </dl>
      <p className={small}>Refunds usually reach buyers in 5 to 7 working days. {FEES_KEPT}</p>
    </OtoCard>
  )
}

export function EventCard({ detail: { event, scheduleNote, organizer } }: { detail: OtoEventDetail }) {
  const price = money(event.ticketPrice, event.currency)
  return (
    <OtoCard title="Event">
      {/* eslint-disable-next-line @next/next/no-img-element -- uploaded cover on a storage host */}
      {event.image && <img src={event.image} alt="" className="aspect-[2/1] w-full rounded-xl object-cover" />}
      <dl className={list}>
        <DetailRow label="Type">{categoryLabel(event.category)}</DetailRow>
        <DetailRow label="Date and time">{dateRange(event.startTime, event.endTime)}{scheduleNote ? `\n${scheduleNote}` : ""}</DetailRow>
        <DetailRow label="Venue">{event.venue}</DetailRow>
        {organizer.clubOrTeam && <DetailRow label="Club or team">{organizer.clubOrTeam}</DetailRow>}
        <DetailRow label="Tickets">{event.maxAttendees ? `${event.maxAttendees} at ${price}` : price}</DetailRow>
        <DetailRow label="Fees">{feeHandlingLabel(event.feeHandlingType)}</DetailRow>
        <DetailRow label="Description">{event.description}</DetailRow>
        <DetailRow label="Refund policy">
          {event.isRefundAllowed ? `Until ${event.refundCutoffHours} hours before the start. ${FEES_KEPT}` : "No refunds, unless the event is cancelled"}
        </DetailRow>
      </dl>
    </OtoCard>
  )
}

const STATUS: Record<string, string> = { pending: "Waiting for approval", flagged: "Approved · reported", rejected: "Rejected", closed: "Closed", suspended: "Suspended" }

export function OrganizerCard({ detail: { organizer: o, attempt, maxAttempts } }: { detail: OtoEventDetail }) {
  return (
    <OtoCard title="Organizer">
      <dl className={list}>
        <DetailRow label="Name">{o.name}</DetailRow>
        <DetailRow label="Status">{STATUS[o.status] ?? (o.approvedAt ? `Approved since ${fullDate(o.approvedAt)}` : "Approved")}</DetailRow>
        <DetailRow label="Trusted">{o.trusted ? "Yes" : "No"}</DetailRow>
        <DetailRow label="Events">{o.eventsPublished} published · {plural(o.reports, "report")}</DetailRow>
        <DetailRow label="Event attempt">{attempt} of {maxAttempts}</DetailRow>
      </dl>
      <Link href={`${PROFILES_HREF}/${o._id}`} className="w-fit text-sm font-semibold leading-5 underline underline-offset-2">View profile</Link>
    </OtoCard>
  )
}

/** Shown while new or changed ID or bank details wait for a check. */
export function PayoutCard({ detail: { organizer: o } }: { detail: OtoEventDetail }) {
  return (
    <OtoCard title="Details to check">
      <dl className={list}>
        <DetailRow label="ID">{o.identityDocument === "passport" ? "Passport" : "Government ID"}</DetailRow>
        <DetailRow label="Account holder">{o.payout.accountHolder}</DetailRow>
        <DetailRow label="Payout account">{o.payout.bankName ? `${o.payout.bankName} · ` : ""}••••{o.payout.accountLast4}{o.payout.changed ? " (changed)" : ""}</DetailRow>
        <DetailRow label={o.payout.routingLabel}>{o.payout.routingCode}</DetailRow>
      </dl>
    </OtoCard>
  )
}

export function FeesCard({ detail: { platformFeePercent, organizer, status } }: { detail: OtoEventDetail }) {
  const rate = platformFeePercent === null ? "Not set" : `${platformFeePercent}% + 18% GST`
  return (
    <OtoCard title="Fees for this event">
      <dl className={list}>
        <DetailRow label="Platform fee">{rate}{status === "pending" && platformFeePercent !== null ? ` (${firstName(organizer.name)}’s rate)` : ""}</DetailRow>
        <DetailRow label="Payment gateway">2% + 18% GST</DetailRow>
      </dl>
      <p className={small}>{status === "pending" ? "The platform rate is locked for this event when you approve." : "The platform rate was locked when this event was approved."}</p>
    </OtoCard>
  )
}

/** Which cards an event shows depends on where it is in its life. */
export function eventCards(d: OtoEventDetail): { main: React.ReactNode; side: React.ReactNode } {
  const over = d.status === "suspended" || d.status === "cancelled"
  const rejected = d.status === "rejected" || d.status === "closed"
  const onSale = d.status === "approved" || d.status === "flagged" || d.status === "cancel_requested"
  return {
    main: (
      <>
        {d.reports.length > 0 && <ReportsCard reports={d.reports} />}
        {d.changes.length > 0 && <ChangesCard changes={d.changes} />}
        {rejected && <AttemptsCard detail={d} />}
        {over && d.event.ticketsSold + d.sales.buyers > 0 && <RefundsCard detail={d} />}
        {onSale && <SalesCard detail={d} />}
        <EventCard detail={d} />
      </>
    ),
    side: (
      <>
        <OrganizerCard detail={d} />
        {d.organizer.detailsUnverified && ["pending", "flagged"].includes(d.status) && <PayoutCard detail={d} />}
        {!rejected && !over && !hasEnded(d.event) && <FeesCard detail={d} />}
      </>
    ),
  }
}
