import Link from "next/link"
import type { OtoEventRow } from "@/lib/api"
import { cn } from "@/lib/utils"
import { categoryLabel, place, weekdayDate } from "../oto-format"
import { displaySemi, OtoTag } from "../oto-ui"
import { EVENTS_HREF, eventStub, eventTag } from "./event-state"
import { RowMenu, type RowAction } from "./list-parts"

export function AttemptDots({ attempt, max }: { attempt: number; max: number }) {
  return (
    <span aria-hidden className="flex gap-[5px]">
      {Array.from({ length: max }, (_, i) => <span key={i} className={cn("size-2.5 rounded-full border-[1.5px] border-current", i < attempt && "bg-current")} />)}
    </span>
  )
}

/** One event as a ticket: details on the left, how long it waits (or what it sold) on the stub. */
export function EventSlip({ row, actions }: { row: OtoEventRow; actions: RowAction[] }) {
  const { event, organizer } = row
  const stub = eventStub(row)
  return (
    <li className="relative flex min-h-[152px] overflow-hidden rounded-2xl border bg-[hsl(var(--oto-paper))]">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-4 py-3.5">
        <div className="flex min-h-10 items-start gap-3">
          <h2 className={cn(displaySemi, "min-w-0 flex-1 text-[22px] leading-6 [overflow-wrap:anywhere]")}>
            {/* The whole slip opens the event; the menu sits above it. */}
            <Link href={`${EVENTS_HREF}/${row._id}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-foreground">{event.title}</Link>
          </h2>
          <div className="relative z-10"><RowMenu label={`Actions for ${event.title}`} actions={actions} /></div>
        </div>
        <p className="text-sm leading-5 text-muted-foreground">{categoryLabel(event.category)} · {row.scheduleNote || weekdayDate(event.startTime)}</p>
        <p className="text-sm leading-5 text-muted-foreground">{organizer.name} · {place(organizer)}</p>
        <div className="mt-auto flex flex-wrap gap-1.5">
          <OtoTag {...eventTag(row)} />
          {organizer.trusted && <OtoTag tone="solid" label="Trusted" />}
        </div>
      </div>
      <div className="flex w-[116px] shrink-0 flex-col items-center justify-between border-l-2 border-dashed border-[hsl(var(--oto-border-strong))] px-2 py-3.5 text-center">
        <span className="text-[13px] leading-[18px] text-muted-foreground">{stub.label}</span>
        <span className={cn(displaySemi, "text-[26px] leading-7")}>{stub.value}</span>
        {stub.attempt && (
          <>
            <AttemptDots attempt={row.attempt} max={row.maxAttempts} />
            <span className="text-[13px] leading-[18px] text-muted-foreground">Attempt {row.attempt} of {row.maxAttempts}</span>
          </>
        )}
      </div>
    </li>
  )
}
