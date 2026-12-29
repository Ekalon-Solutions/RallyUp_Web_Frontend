import Link from "next/link"
import { Button } from "@/components/ui/button"
import type { OtoMyApplication } from "@/lib/api"
import { categoryLabel, dateRange, money, timeAgo } from "./oto-format"
import { outlineButton, Pill, Tag, type OtoTone } from "./oto-ui"

/** Rejected applications can be sent again; live events can change until they start. */
export const canEdit = (app: OtoMyApplication) =>
  app.status === "rejected" || (["approved", "flagged"].includes(app.status) && new Date(app.event.startTime) > new Date())

/** The latest rejection or unpublishing, as full sentences: "Reason. Note." */
export function decisionText(app: OtoMyApplication): string {
  const last = [...app.history].reverse().find((h) => h.action === "rejected" || h.action === "unpublished")
  return [last?.reason, last?.note]
    .filter((s): s is string => Boolean(s))
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`))
    .join(" ")
}

function state(app: OtoMyApplication): { tone: OtoTone; label: string; text?: string } {
  const reason = decisionText(app)
  switch (app.status) {
    case "pending": return { tone: "warning", label: "In review", text: `Sent ${timeAgo(app.waitingSince)}. You can edit it once we decide.` }
    case "rejected": return { tone: "error", label: "Not approved", text: `${reason} This was attempt ${app.attempt} of ${app.maxAttempts}.` }
    case "closed": return { tone: "neutral", label: "Closed", text: `${reason} This was the last attempt.` }
    case "suspended": return { tone: "neutral", label: "Unpublished", text: `${reason} Buyers are being refunded.` }
  }
  if (!app.event.salesPausedAt) return { tone: "success", label: "Live", text: `${app.event.currentAttendees ?? 0} tickets sold` }
  const what = [app.flags.includes("edit") && "changes", app.flags.includes("bank") && "payout details"].filter(Boolean).join(" and ")
  return { tone: "warning", label: "Live · sales paused", text: `We are checking your ${what}. Ticket sales resume after that.` }
}

export function MyApplicationCard({ app, editable }: { app: OtoMyApplication; editable: boolean }) {
  const { tone, label, text } = state(app)
  const { event } = app
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-[21px]">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 break-words font-bold">{event.title}</h2>
          <Tag>{categoryLabel(event.category)}</Tag>
          <Pill tone={tone}>{label}</Pill>
        </div>
        <p className="text-xs text-muted-foreground">{dateRange(event.startTime, event.endTime)} · {money(event.ticketPrice, event.currency)}</p>
        {text && <p className="break-words text-sm">{text}</p>}
      </div>
      {editable && (
        <Button asChild variant={app.status === "rejected" ? "default" : "outline"} className={app.status === "rejected" ? "shrink-0 font-semibold" : `${outlineButton} shrink-0`}>
          <Link href={`/dashboard/user/host-events/${app._id}`} aria-label={`${app.status === "rejected" ? "Edit and resubmit" : "Edit"} ${event.title}`}>
            {app.status === "rejected" ? "Edit and resubmit" : "Edit event"}
          </Link>
        </Button>
      )}
    </li>
  )
}
