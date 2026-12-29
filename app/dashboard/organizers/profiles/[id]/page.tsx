"use client"

import { useCallback } from "react"
import { useParams } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { LoadError } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { PROFILES_HREF } from "@/components/oto/review/event-state"
import { BackLink, OwnerPage, Tabs } from "@/components/oto/review/list-parts"
import { ProfileView, RequestFooter, RequestView } from "@/components/oto/review/profile-detail"
import { PROFILE_TABS, profileCounts, profileTab } from "@/components/oto/review/profile-state"
import { useLoad } from "@/components/oto/review/use-load"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient } from "@/lib/api"

const loadList = () => apiClient.getOtoOrganizers()

function Profile() {
  const { id } = useParams<{ id: string }>()
  const { data: o, error, load } = useLoad(useCallback(() => apiClient.getOtoOrganizer(id), [id]))
  const list = useLoad(loadList) // Only for the numbers in the tabs.
  const { ask, dialog } = useDecision(() => { load(); list.load() })
  const request = o?.status === "pending"

  return (
    <OwnerPage footer={o && request && <RequestFooter o={o} ask={ask} />}>
      <Tabs label="Organizer status" base={PROFILES_HREF} tabs={PROFILE_TABS} active={o ? profileTab(o) : undefined} counts={list.data ? profileCounts(list.data) : {}} />
      <div className={request ? "-mb-3" : undefined}><BackLink href={o ? `${PROFILES_HREF}?tab=${profileTab(o)}` : PROFILES_HREF}>Profiles</BackLink></div>
      {o ? (
        request ? <RequestView o={o} ask={ask} /> : <ProfileView o={o} ask={ask} />
      ) : error ? (
        <LoadError message={error} onRetry={load} />
      ) : (
        <div aria-label="Loading organizer" className="space-y-5"><Skeleton className="h-40 w-full" /><Skeleton className="h-80 w-full" /></div>
      )}
      {dialog}
    </OwnerPage>
  )
}

export default function ProfilePage() {
  return <ProtectedRoute requireSystemOwner><Profile /></ProtectedRoute>
}
