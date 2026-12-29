"use client"

import { useCallback } from "react"
import { useParams } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { LoadError } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { eventCards } from "@/components/oto/review/event-cards"
import { EventFooter, EventHeading, EventNotices } from "@/components/oto/review/event-review"
import { EVENT_TABS, eventCounts, EVENTS_HREF, eventTab } from "@/components/oto/review/event-state"
import { BackLink, OwnerPage, Tabs } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient } from "@/lib/api"

const loadList = () => apiClient.getOtoEvents()

function EventReview() {
  const { id } = useParams<{ id: string }>()
  const { data: d, error, load } = useLoad(useCallback(() => apiClient.getOtoEvent(id), [id]))
  const list = useLoad(loadList) // Only for the numbers in the tabs.
  const reload = () => { load(); list.load() }
  const { ask, dialog } = useDecision(reload)
  const cards = d && eventCards(d)

  return (
    <OwnerPage footer={d && <EventFooter d={d} ask={ask} reload={reload} />}>
      <Tabs label="Event status" base={EVENTS_HREF} tabs={EVENT_TABS} active={d ? eventTab(d) : undefined} counts={list.data ? eventCounts(list.data.events) : {}} />
      <div className="-mb-3"><BackLink href={d ? `${EVENTS_HREF}?tab=${eventTab(d)}` : EVENTS_HREF}>Event approvals</BackLink></div>
      {d && cards ? (
        <>
          <EventHeading d={d} />
          <EventNotices d={d} />
          <div className="grid items-start gap-3 lg:gap-4 xl:grid-cols-[minmax(0,540fr)_minmax(0,396fr)]">
            <div className="flex min-w-0 flex-col gap-3">{cards.main}</div>
            <div className="flex min-w-0 flex-col gap-3">{cards.side}</div>
          </div>
        </>
      ) : error ? (
        <LoadError message={error} onRetry={load} />
      ) : (
        <div aria-label="Loading event" className="space-y-5"><Skeleton className="h-16 w-full" /><Skeleton className="h-96 w-full" /></div>
      )}
      {dialog}
    </OwnerPage>
  )
}

export default function EventReviewPage() {
  return <ProtectedRoute requireSystemOwner><EventReview /></ProtectedRoute>
}
