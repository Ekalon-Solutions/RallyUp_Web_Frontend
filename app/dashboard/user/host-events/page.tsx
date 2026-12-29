"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { canEdit, MyApplicationCard } from "@/components/oto/oto-my-application"
import { displayFont, otoTheme, outlineButton } from "@/components/oto/oto-ui"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type OtoMine } from "@/lib/api"
import { cn } from "@/lib/utils"

function HostEvents() {
  const [mine, setMine] = useState<OtoMine | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getMyOtoApplications()
    if (res.success && res.data) setMine(res.data)
    else setError(res.message || res.error || "Your applications could not be loaded")
  }, [])
  useEffect(() => { load() }, [load])

  const apply = <Button asChild className="h-[42px] self-start px-[18px] font-semibold sm:self-auto"><Link href="/dashboard/user/host-events/new">New event</Link></Button>
  return (
    <div className={cn(otoTheme, "flex flex-col gap-[22px]")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={cn(displayFont, "text-[40px] leading-[44px]")}>Host an Event</h1>
          <p className="text-sm text-muted-foreground">Run a one-off event without a club. Our team reviews your first one before it goes live.</p>
        </div>
        {mine && mine.applications.length > 0 && apply}
      </div>

      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <p className="text-sm">{error}</p>
          <Button variant="outline" className={outlineButton} onClick={load}>Try again</Button>
        </div>
      ) : !mine ? (
        <div className="space-y-3" aria-label="Loading your events">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : mine.applications.length ? (
        <ul className="flex flex-col gap-3">
          {mine.applications.map((app) => <MyApplicationCard key={app._id} app={app} editable={canEdit(app)} />)}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-4 py-12 text-center">
          <p className={cn(displayFont, "text-2xl leading-7")}>No events yet</p>
          <p className="max-w-md text-sm text-muted-foreground">Tell us about your event, yourself and the account to pay ticket money into. Our decision will show here.</p>
          <Button asChild className="font-semibold"><Link href="/dashboard/user/host-events/new">Apply to host an event</Link></Button>
        </div>
      )}
    </div>
  )
}

export default function HostEventsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <HostEvents />
      </DashboardLayout>
    </ProtectedRoute>
  )
}
