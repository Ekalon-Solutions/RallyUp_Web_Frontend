"use client"

import { Suspense } from "react"
import { useRouter } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { duration, plural, waitedFor } from "@/components/oto/oto-format"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { eventDecision, organizerDecision, organizerOf } from "@/components/oto/review/decisions"
import { EventSlip } from "@/components/oto/review/event-slip"
import { EVENT_TABS, eventActions, eventCounts, EVENTS_HREF, eventTab, PROFILES_HREF } from "@/components/oto/review/event-state"
import { ALL_TYPES, Empty, Filters, Kpis, OwnerPage, PageTitle, Tabs, type RowAction } from "@/components/oto/review/list-parts"
import { useList } from "@/components/oto/review/use-list"
import { useLoad } from "@/components/oto/review/use-load"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type OtoEventList, type OtoEventRow } from "@/lib/api"

const load = () => apiClient.getOtoEvents()

function kpis({ events, averageReviewMs }: OtoEventList) {
  const counts = eventCounts(events)
  const of = (tab: string) => events.filter((row) => eventTab(row) === tab)
  const oldest = of("pending").map((r) => r.waitingSince).sort()[0]
  const lastTry = of("resubmitted").filter((r) => r.attempt >= r.maxAttempts).length
  return [
    { label: "Pending events", value: counts.pending ?? 0, hint: oldest ? `Oldest waiting ${waitedFor(oldest)}` : "Nothing waiting" },
    { label: "Resubmitted", value: counts.resubmitted ?? 0, hint: lastTry ? `${lastTry} on ${lastTry === 1 ? "its" : "their"} last try` : counts.resubmitted ? "None on the last try" : "Nothing waiting" },
    { label: "Flagged", value: counts.flagged ?? 0, hint: counts.flagged ? "Sales paused until you decide" : "No reports" },
    { label: "Average review time", value: averageReviewMs === null ? "–" : duration(averageReviewMs, true), hint: "Target under 24 hours" },
  ]
}

function EventApprovals() {
  const router = useRouter()
  const { data, error, load: reload } = useLoad(load)
  const { ask, dialog } = useDecision(reload)
  const { tab, inTab, shown, filters } = useList(data?.events ?? [], EVENT_TABS, eventTab, (row) => [row.event.category])
  const current = EVENT_TABS.find((t) => t.id === tab)!

  const actionsFor = (row: OtoEventRow): RowAction[] => [
    { label: "View event", icon: "eye", href: `${EVENTS_HREF}/${row._id}` },
    { label: "View profile", icon: "user", href: `${PROFILES_HREF}/${row.organizer._id}` },
    ...eventActions(row).map(({ action, ...item }) => ({
      ...item,
      onSelect: () => ask(action === "suspend" ? organizerDecision("suspend", organizerOf(row)) : eventDecision(action, row)),
    })),
  ]

  return (
    <OwnerPage>
      <PageTitle title="Event approvals" subtitle={current.subtitle} />
      {!data ? (
        error ? <LoadError message={error} onRetry={reload} /> : <div aria-label="Loading events" className="space-y-5"><Skeleton className="h-28 w-full" /><Skeleton className="h-80 w-full" /></div>
      ) : (
        <>
          <Kpis items={kpis(data)} />
          <Tabs label="Event status" base={EVENTS_HREF} tabs={EVENT_TABS} active={tab} counts={eventCounts(data.events)} />
          {data.events.length > 0 && <Filters {...filters} />}
          {shown.length ? (
            <ul className="grid gap-3 xl:grid-cols-2">{shown.map((row) => <EventSlip key={row._id} row={row} actions={actionsFor(row)} />)}</ul>
          ) : inTab.length ? (
            <Empty title={`No ${filters.type} here`} text={`Clear the filter to see all ${plural(inTab.length, "event")} in this tab.`}>
              <OtoButton tone="secondary" small onClick={() => filters.onType(ALL_TYPES)}>Clear filters</OtoButton>
            </Empty>
          ) : tab === "pending" ? (
            <Empty title="No events waiting" text="New events appear here. You get an email when one arrives.">
              <OtoButton tone="secondary" small onClick={() => router.push(`${PROFILES_HREF}?tab=pending`)}>See organizer requests</OtoButton>
            </Empty>
          ) : (
            <Empty title="Nothing here" text={tab === "all" ? "Events from one-time organizers appear here." : `No ${current.label.toLowerCase()} events right now.`} />
          )}
        </>
      )}
      {dialog}
    </OwnerPage>
  )
}

export default function EventApprovalsPage() {
  return (
    <ProtectedRoute requireSystemOwner>
      <Suspense><EventApprovals /></Suspense>
    </ProtectedRoute>
  )
}
