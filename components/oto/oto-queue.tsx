import Link from "next/link"
import type { OtoApplicationRow, OtoReviewList } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { applicationText, categoryLabel, duration, isOverdue, organizerText, priceText, timeAgo, weekdayDate } from "./oto-format"
import { displayFont, outlineButton, Pill, Tag } from "./oto-ui"

function RowStatus({ row }: { row: OtoApplicationRow }) {
  if (row.status === "flagged") return <Pill tone="error">Flagged</Pill>
  if (row.status === "approved") return <Pill tone="success">Live</Pill>
  return <Pill tone="warning">Pending</Pill>
}

function ReviewButton({ row, className }: { row: OtoApplicationRow; className?: string }) {
  const label = row.status === "approved" ? "View" : "Review"
  return (
    <Button asChild variant="outline" className={cn(outlineButton, "h-9 px-3.5", className)}>
      <Link href={`/dashboard/oto-approvals/${row._id}`} aria-label={`${label} ${row.event.title}`}>{label}</Link>
    </Button>
  )
}

const errorText = (row: OtoApplicationRow) => row.status === "flagged" && "text-[hsl(var(--oto-error))]"
const head = "h-auto px-2 py-[11px] text-xs font-medium"
const cell = "px-2 py-3"
/** Columns that fold into the others below the full desktop width. */
const wide = "hidden xl:table-cell"

export function OtoTable({ rows }: { rows: OtoApplicationRow[] }) {
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={head}>Event</TableHead>
              <TableHead className={cn(head, wide)}>Organizer</TableHead>
              <TableHead className={cn(head, wide)}>Application</TableHead>
              <TableHead className={cn(head, wide)}>Submitted</TableHead>
              <TableHead className={cn(head, wide)}>Price</TableHead>
              <TableHead className={head}>Status</TableHead>
              <TableHead className={cn(head, "w-[84px] text-center")}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row._id}>
                <TableCell className={cell}>
                  <p className="font-semibold">{row.event.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {categoryLabel(row.event.category)} · {row.scheduleNote || weekdayDate(row.event.startTime)}
                    <span className="xl:hidden"> · {row.organizer.name} · {row.organizer.country}</span>
                  </p>
                </TableCell>
                <TableCell className={cn(cell, wide)}>
                  <p className="font-medium">{row.organizer.name}</p>
                  <p className="text-xs text-muted-foreground">{organizerText(row)}</p>
                </TableCell>
                <TableCell className={cn(cell, wide, "font-medium", errorText(row))}>{applicationText(row)}</TableCell>
                <TableCell className={cn(cell, wide, "whitespace-nowrap")}>{timeAgo(row.waitingSince)}</TableCell>
                <TableCell className={cn(cell, wide)}>{priceText(row)}</TableCell>
                <TableCell className={cell}>
                  <RowStatus row={row} />
                  <p className={cn("mt-1 text-xs text-muted-foreground xl:hidden", errorText(row))}>{applicationText(row)}</p>
                </TableCell>
                <TableCell className={cn(cell, "text-center")}><ReviewButton row={row} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="divide-y md:hidden">
        {rows.map((row) => (
          <li key={row._id} className="flex flex-col gap-2 py-4">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 font-semibold">{row.event.title}</p>
              <RowStatus row={row} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Tag>{categoryLabel(row.event.category)}</Tag>
              {row.organizer.name} · {row.organizer.country}
            </div>
            <p className="text-xs text-muted-foreground">
              <span className={cn(errorText(row))}>{applicationText(row)}</span> · {timeAgo(row.waitingSince)} · {priceText(row)}
            </p>
            <ReviewButton row={row} className="w-full" />
          </li>
        ))}
      </ul>
    </>
  )
}

function Kpi({ label, value, note, tone }: { label: string; value: string | number; note: string; tone?: "warning" | "error" | "success" }) {
  const color = tone && { warning: "text-[hsl(var(--oto-warning))]", error: "text-[hsl(var(--oto-error))]", success: "text-[hsl(var(--oto-success))]" }[tone]
  return (
    <div className="flex flex-col gap-1 bg-card px-4 py-4 sm:px-[22px] sm:py-[18px]">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn(displayFont, "text-[28px] leading-8")}>{value}</dd>
      <dd className={cn("text-xs text-muted-foreground", color)}>{note}</dd>
    </div>
  )
}

export function OtoStats({ queue, stats }: Pick<OtoReviewList, "queue" | "stats">) {
  const pending = queue.filter((row) => row.status === "pending")
  const flagged = queue.filter((row) => row.status === "flagged")
  const count = (flag: "report" | "bank" | "edit") => flagged.filter((row) => row.flags.includes(flag)).length
  const breakdown = ([[count("report"), "report"], [count("bank"), "bank"], [count("edit"), "edit"]] as [number, string][])
    .filter(([n]) => n)
    .map(([n, label]) => `${n} ${label}${n === 1 || label === "bank" ? "" : "s"}`)
    .join(" · ")
  const oldest = pending[0]
  const change = stats.approvedThisMonth - stats.approvedLastMonth
  return (
    // gap-px over the border colour draws the dividers at every column count
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-4">
      <Kpi
        label="Awaiting application review"
        value={pending.length}
        note={oldest ? `Oldest: ${duration(Date.now() - new Date(oldest.waitingSince).getTime())}` : "Nothing waiting"}
        tone={!oldest ? "success" : isOverdue(oldest.waitingSince) ? "warning" : undefined}
      />
      <Kpi label="Flagged after approval" value={flagged.length} note={breakdown || "No reports or edits"} tone={breakdown ? "error" : undefined} />
      <Kpi
        label="Approved this month"
        value={stats.approvedThisMonth}
        note={change ? `${change > 0 ? "+" : ""}${change} vs last month` : "Same as last month"}
        tone={change > 0 ? "success" : undefined}
      />
      <Kpi
        label="Average review time"
        value={stats.averageReviewMs === null ? "–" : duration(stats.averageReviewMs, true)}
        note="Target: under 24h"
      />
    </dl>
  )
}
