"use client"

import type React from "react"
import Link from "next/link"
import { Icon } from "@/components/nav-icon"
import type { OtoOrganizerDetail } from "@/lib/api"
import { cn } from "@/lib/utils"
import { categoryLabel, categoryLabels, firstName, fullDate, place, plural, sentences, timeAgo, weekdayDate } from "../oto-format"
import { DetailRow, displayFont, displaySemi, Notice, OtoButton, OtoCard, OtoTag, pageTitle } from "../oto-ui"
import { DEFAULT_FEE, organizerDecision, type Decision } from "./decisions"
import { EVENTS_HREF } from "./event-state"
import { DecisionBar } from "./list-parts"
import { historyText, profileActions, profileEventTag, profileTag } from "./profile-state"

type Props = { o: OtoOrganizerDetail; ask: (decision: Decision) => void }
const list = "flex flex-col gap-2.5"
const columns = "grid items-start gap-3 lg:gap-4 xl:grid-cols-[minmax(0,540fr)_minmax(0,396fr)]"
const column = "flex min-w-0 flex-col gap-3"

const account = (o: OtoOrganizerDetail) => `${o.payout.bankName ? `${o.payout.bankName} · ` : ""}••••${o.payout.accountLast4}`

function History({ o, title = "History" }: { o: OtoOrganizerDetail; title?: string }) {
  return (
    <OtoCard title={title}>
      <dl className={list}>
        {[...o.history].reverse().map((h, i) => <DetailRow key={`${h.at}-${i}`} label={fullDate(h.at) === fullDate(new Date().toISOString()) ? "Today" : fullDate(h.at)}>{historyText(h)}</DetailRow>)}
      </dl>
    </OtoCard>
  )
}

/** Someone waiting to become an organizer (first request or a new try). */
export function RequestView({ o, ask }: Props) {
  const who = firstName(o.name)
  const last = [...o.history].reverse().find((h) => h.action === "rejected")
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{o.name}</h1>
          <OtoTag {...profileTag(o)} />
        </div>
        <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">
          {o.attempt > 1 ? `Asked for re-verification ${timeAgo(o.waitingSince)}` : `Requested ${timeAgo(o.waitingSince)} on the Wingman website`} · Attempt {o.attempt} of {o.maxAttempts}
        </p>
      </div>
      {last && (
        <Notice icon="alert" tone={o.attempt >= o.maxAttempts ? "error" : "warning"} title={o.attempt >= o.maxAttempts ? "Last try" : "Rejected before"}>
          Reason given: {sentences(last.reason, last.note)}{o.attempt >= o.maxAttempts ? " Rejecting now closes this request for good." : ""}
        </Notice>
      )}
      <Notice icon="clock" title="Check offline first">Call or meet {who} before deciding. Approve and Reject both ask how you checked; the note goes to Audit Logs.</Notice>
      <div className={columns}>
        <div className={column}>
          <OtoCard title="About the organizer">
            <dl className={list}>
              <DetailRow label="Name">{o.name}</DetailRow>
              <DetailRow label="City">{place(o)}</DetailRow>
              {o.clubOrTeam && <DetailRow label="Group">{o.clubOrTeam}</DetailRow>}
              <DetailRow label="Wants to run">{categoryLabels(o.wantsToRun) || "Not given"}</DetailRow>
              {o.firstEventIdea && <DetailRow label="First event idea">{o.firstEventIdea}</DetailRow>}
              {o.links.length > 0 && (
                <DetailRow label="Links">
                  {o.links.map((link) => <a key={link} href={link} target="_blank" rel="noopener noreferrer nofollow" className="block underline underline-offset-2">{link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>)}
                </DetailRow>
              )}
            </dl>
          </OtoCard>
          <OtoCard title="Contact and identity">
            <dl className={list}>
              <DetailRow label="Email">{o.email ?? "Not given"}</DetailRow>
              <DetailRow label="Phone">{o.phone ?? "Not given"}</DetailRow>
              <DetailRow label="ID">{o.identityDocument === "passport" ? "Passport" : "Government ID"}, to be shown to you</DetailRow>
            </dl>
          </OtoCard>
        </div>
        <div className={column}>
          <OtoCard title="Payout account">
            <dl className={list}>
              <DetailRow label="Account holder">{o.payout.accountHolder}</DetailRow>
              <DetailRow label="Bank">{account(o)}</DetailRow>
              <DetailRow label={o.payout.routingLabel}>{o.payout.routingCode}</DetailRow>
              <DetailRow label="Status">
                {o.payout.accountHolder.trim().toLowerCase() === o.name.toLowerCase() ? "Name matches the request" : "Name is different from the request"}{o.payout.changed ? " (changed)" : ""}
              </DetailRow>
            </dl>
          </OtoCard>
          <OtoCard title="Request history">
            <dl className={list}>
              <DetailRow label="Attempt">{o.attempt} of {o.maxAttempts}</DetailRow>
              <DetailRow label="Platform fee">Set when you approve (usually {DEFAULT_FEE}%)</DetailRow>
              {o.attempt > 1 && o.history.filter((h) => h.action !== "requested").map((h) => <DetailRow key={h.at} label={fullDate(h.at)}>{historyText(h)}</DetailRow>)}
            </dl>
          </OtoCard>
        </div>
      </div>
    </>
  )
}

export function RequestFooter({ o, ask }: Props) {
  const who = firstName(o.name)
  const left = o.maxAttempts - o.attempt
  return (
    <DecisionBar text={`Approving lets ${who} create events on the Wingman website. ${left ? `Rejecting leaves ${who} ${plural(left, "more request")}.` : `This is the last request: rejecting closes it.`}`}>
      <OtoButton tone={left ? "secondary" : "danger"} onClick={() => ask(organizerDecision("reject", o))}>{left ? "Reject" : "Reject and close"}</OtoButton>
      <OtoButton onClick={() => ask(organizerDecision("approve", o))}><Icon name="check" className="size-[18px]" />Approve organizer</OtoButton>
    </DecisionBar>
  )
}

function PassCard({ o }: { o: OtoOrganizerDetail }) {
  const when = o.status === "suspended" || o.status === "closed" || o.status === "rejected" ? `${o.status} ${fullDate(o.updatedAt)}` : o.approvedAt ? `approved ${fullDate(o.approvedAt)}` : "approved"
  const status = o.status === "flagged" ? "Approved · reported" : o.trusted ? "Approved · Trusted" : profileTag(o).label
  const stats: [string | number, string][] = [
    [o.totals.events, o.totals.events === 1 ? "event" : "events"],
    [o.totals.ticketsSold, "tickets sold"],
    [o.feePercent === null ? "Not set" : `${o.feePercent}%`, "platform fee"],
  ]
  return (
    <div className="flex flex-col gap-2.5 rounded-[20px] bg-foreground p-5 text-background">
      <p className="text-sm leading-5 opacity-70">One-Time Organizer · {when}</p>
      <h1 className={cn(displayFont, "text-[40px] leading-10 [overflow-wrap:anywhere]")}>{o.name}</h1>
      <div className="flex flex-wrap gap-2">
        <OtoTag tone="outline" label={status} />
        {[...new Set(o.wantsToRun.map(categoryLabel))].map((label) => <OtoTag key={label} tone="outline" label={label} />)}
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] leading-[18px] opacity-70">{label}</dt>
            <dd className={cn(displaySemi, "text-[28px] leading-[30px]")}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function StatusNotice({ o }: { o: OtoOrganizerDetail }) {
  const who = firstName(o.name)
  const last = (action: string) => [...o.history].reverse().find((h) => h.action === action)
  if (o.status === "flagged") {
    return (
      <Notice icon="flag" tone="error" title={`Reported by ${plural(o.reports.length, "buyer")}`}>
        {o.reports.map((r) => `${r.details ? `“${r.details}”` : `${r.reason}.`} A buyer, ${timeAgo(r.at)}.${r.eventTitle ? ` ${r.eventTitle} sales are paused.` : ""}`).join("\n")}
      </Notice>
    )
  }
  if (o.status === "suspended") {
    const entry = last("suspended")
    const paused = o.events.filter((e) => e.salesPaused && e.status === "approved").length
    return <Notice icon="ban" tone="error" title={`Suspended${entry ? ` on ${fullDate(entry.at)}` : ""}`}>{`${entry?.reason ? `Reason: ${sentences(entry.reason, entry.note)} ` : ""}${who} cannot create events${paused ? `, and ${plural(paused, "live event is", "live events are")} paused` : ""}.`}</Notice>
  }
  if (o.status === "closed") {
    return <Notice icon="alert" tone="error" title={`Request closed after ${o.attempt} tries`}>{who} can no longer ask for re-verification. You can still approve or suspend {who}, or move the request back to Pending.</Notice>
  }
  if (o.status === "rejected") {
    const entry = last("approval_removed") ?? last("rejected")
    return <Notice icon="alert" tone="warning" title="Not approved">{sentences(entry?.reason, entry?.note)} {who} can fix this and ask again.</Notice>
  }
  if (!o.payout.verified || !o.identityVerified) {
    return <Notice icon="alert" tone="warning" title="New details to check">{who} changed their {[!o.identityVerified && "ID", !o.payout.verified && "payout account"].filter(Boolean).join(" and ")}. You are asked to confirm them with the next event you approve.</Notice>
  }
  return null
}

/** Everyone who is not waiting for a first answer. */
export function ProfileView({ o, ask }: Props) {
  const buttons = profileActions(o).map(({ action, label, icon, danger }, i): React.ReactNode => (
    <OtoButton key={action} tone={danger ? "danger" : i === 0 ? "primary" : "secondary"} className="max-md:h-10 max-md:px-3.5 max-md:text-sm" onClick={() => ask(organizerDecision(action, o))}>
      {i === 0 && <Icon name={icon} className="size-[18px]" />}
      {label}
    </OtoButton>
  ))
  return (
    <>
      <PassCard o={o} />
      <StatusNotice o={o} />
      <div className="flex flex-wrap gap-2.5">{buttons}</div>
      <div className={columns}>
        <div className={column}>
          <OtoCard title="Events">
            {o.events.length ? (
              <ul>
                {o.events.map((e) => (
                  <li key={e._id} className="relative flex items-center gap-3 border-t py-2.5 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <Link href={`${EVENTS_HREF}/${e._id}`} className="text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere] after:absolute after:inset-0 hover:underline">{e.title}</Link>
                      <p className="text-[13px] leading-[18px] text-muted-foreground">{weekdayDate(e.startTime)} · {e.status === "pending" ? "waiting" : `${e.ticketsSold} sold`}</p>
                    </div>
                    <OtoTag {...profileEventTag(e)} />
                  </li>
                ))}
              </ul>
            ) : <p className="text-[15px] leading-[22px] text-muted-foreground">No events yet.</p>}
          </OtoCard>
          <OtoCard title="Contact and payout">
            <dl className={list}>
              <DetailRow label="Email">{o.email ?? "Not given"}</DetailRow>
              <DetailRow label="Phone">{o.phone ?? "Not given"}</DetailRow>
              <DetailRow label="City">{place(o)}</DetailRow>
              <DetailRow label="Payout account">{account(o)}{o.payout.verified ? "" : " (not verified)"}</DetailRow>
              <DetailRow label="Account holder">{o.payout.accountHolder}</DetailRow>
            </dl>
          </OtoCard>
        </div>
        <div className={column}><History o={o} /></div>
      </div>
    </>
  )
}
