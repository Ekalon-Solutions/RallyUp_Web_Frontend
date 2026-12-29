"use client"

import Link from "next/link"
import { HostPage, HostShell, useMine } from "@/components/oto/host-page"
import { MyApplicationCard } from "@/components/oto/oto-my-application"
import { HOST, isApproved, MyOrganizerStatus } from "@/components/oto/oto-my-status"
import { OtoButton } from "@/components/oto/oto-ui"
import { Empty } from "@/components/oto/review/list-parts"

function HostEvents() {
  const { data: mine, error, load } = useMine()
  const organizer = mine?.organizer ?? null
  const approved = isApproved(organizer)

  return (
    <HostPage
      title="Host an event"
      subtitle="Run a one-off event without a club."
      loading={!mine}
      error={mine ? null : error}
      onRetry={load}
      action={approved && (
        <div className="flex flex-wrap gap-2.5">
          <OtoButton asChild tone="secondary"><Link href={`${HOST}/profile`}>Your details</Link></OtoButton>
          <OtoButton asChild><Link href={`${HOST}/new`}>New event</Link></OtoButton>
        </div>
      )}
    >
      {organizer && <MyOrganizerStatus organizer={organizer} />}
      {mine && mine.applications.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {mine.applications.map((app) => <MyApplicationCard key={app._id} app={app} organizer={organizer} onChanged={load} />)}
        </ul>
      ) : !organizer ? (
        <Empty title="Become an organizer" text="Tell us who you are, what you want to run and where to pay your ticket money. Our team checks each request before you can create events.">
          <OtoButton asChild><Link href={`${HOST}/profile`}>Get started</Link></OtoButton>
        </Empty>
      ) : approved && (
        <Empty title="No events yet" text="You are approved. Create your first event and send it for review.">
          <OtoButton asChild><Link href={`${HOST}/new`}>Create an event</Link></OtoButton>
        </Empty>
      )}
    </HostPage>
  )
}

export default function HostEventsPage() {
  return <HostShell><HostEvents /></HostShell>
}
