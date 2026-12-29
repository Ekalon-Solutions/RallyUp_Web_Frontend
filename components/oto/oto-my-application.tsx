"use client"

import { useState } from "react"
import Link from "next/link"
import { apiClient, type OtoMyApplication, type OtoOrganizer } from "@/lib/api"
import { categoryLabel, dateRange, hasEnded, money, sentences, timeAgo } from "./oto-format"
import { HOST, isApproved } from "./oto-my-status"
import { OtoButton, OtoTag, type OtoTagData } from "./oto-ui"
import { useDecision } from "./review/decision-dialog"

const isLive = (app: OtoMyApplication) => app.status === "approved" || app.status === "flagged"

/** Rejected events can be sent again; live events can change until they start. Both need an approved organizer. */
export const canEdit = (app: OtoMyApplication, organizer: OtoOrganizer | null) =>
  isApproved(organizer) && (app.status === "rejected" || (isLive(app) && new Date(app.event.startTime) > new Date()))

/** Why the last decision went the way it did, as full sentences. */
export function decisionText(app: OtoMyApplication): string {
  const last = [...app.history].reverse().find((h) => ["rejected", "unpublished", "kept_live"].includes(h.action))
  return sentences(last?.reason, last?.note)
}

function state(app: OtoMyApplication): OtoTagData & { text?: string } {
  const reason = decisionText(app)
  const sold = app.event.currentAttendees ?? 0
  const refunds = sold ? " Buyers are being refunded." : ""
  switch (app.status) {
    case "pending": return { tone: "neutral", label: "In review", text: `Sent ${timeAgo(app.waitingSince)}. You can edit it once we decide.` }
    case "rejected": return { tone: "warning", label: "Not approved", text: `${reason} This was attempt ${app.attempt} of ${app.maxAttempts}.` }
    case "closed": return { tone: "error", label: "Closed", text: `${reason} This was the last attempt.` }
    case "suspended": return { tone: "neutral", label: "Unpublished", text: `${reason}${refunds}` }
    case "cancel_requested": return { tone: "warning", label: "Cancellation requested", text: "Ticket sales are paused while our team decides." }
    case "cancelled": return { tone: "neutral", label: "Cancelled", text: `Our team confirmed your request.${refunds}` }
  }
  if (hasEnded(app.event)) return { tone: "neutral", label: "Completed", text: `${sold} tickets sold` }
  if (!app.event.salesPausedAt) {
    const kept = app.history.at(-1)?.action === "kept_live" ? `We did not cancel this event: ${reason} ` : ""
    return { tone: "success", label: "Live", text: `${kept}${sold} tickets sold` }
  }
  const what = [app.flags.includes("edit") && "changes", app.flags.includes("bank") && "payout details"].filter(Boolean).join(" and ")
  return { tone: "warning", label: "Live · sales paused", text: `We are checking ${what ? `your ${what}` : "this event"}. Ticket sales resume after that.` }
}

export function MyApplicationCard({ app, organizer, onChanged }: { app: OtoMyApplication; organizer: OtoOrganizer | null; onChanged: () => void }) {
  const { ask, dialog } = useDecision(onChanged)
  const { text, ...tag } = state(app)
  const { event } = app
  const rejected = app.status === "rejected"

  const askToCancel = () => ask({
    title: `Cancel ${event.title}?`,
    text: "Ticket sales pause now. Our team checks the request, and buyers are refunded once it is confirmed.",
    fields: [{ name: "reason", kind: "textarea", label: "Reason (required)", required: true }],
    confirm: "Ask to cancel",
    cancel: "Go back",
    danger: true,
    done: "Your request is sent. Ticket sales are paused.",
    run: async ({ reason }) => ({ ...(await apiClient.requestOtoCancellation(app._id, String(reason))), data: undefined }),
  })

  return (
    <li className="flex flex-col gap-3 rounded-[20px] border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 text-base font-semibold leading-[22px] [overflow-wrap:anywhere]">{event.title}</h2>
          <OtoTag {...tag} />
        </div>
        <p className="text-sm leading-5 text-muted-foreground">{categoryLabel(event.category)} · {dateRange(event.startTime, event.endTime)} · {money(event.ticketPrice, event.currency)}</p>
        {text && <p className="text-sm leading-5 [overflow-wrap:anywhere]">{text}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 empty:hidden">
        {isLive(app) && !hasEnded(event) && <OtoButton tone="danger" small onClick={askToCancel} aria-label={`Ask to cancel ${event.title}`}>Ask to cancel</OtoButton>}
        {canEdit(app, organizer) && (
          <OtoButton asChild small tone={rejected ? "primary" : "secondary"}>
            <Link href={`${HOST}/${app._id}`} aria-label={`${rejected ? "Edit and resubmit" : "Edit"} ${event.title}`}>{rejected ? "Edit and resubmit" : "Edit event"}</Link>
          </OtoButton>
        )}
      </div>
      {dialog}
    </li>
  )
}
