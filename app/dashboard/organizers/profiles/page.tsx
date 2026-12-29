"use client"

import { Suspense } from "react"
import { useRouter } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { plural, waitedFor } from "@/components/oto/oto-format"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { organizerDecision } from "@/components/oto/review/decisions"
import { PROFILES_HREF } from "@/components/oto/review/event-state"
import { ALL_TYPES, Empty, Filters, Kpis, OwnerPage, PageTitle, Tabs } from "@/components/oto/review/list-parts"
import { ProfileRows } from "@/components/oto/review/profile-rows"
import { PROFILE_TABS, profileActions, profileCounts, profileTab } from "@/components/oto/review/profile-state"
import { useList } from "@/components/oto/review/use-list"
import { useLoad } from "@/components/oto/review/use-load"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type OtoOrganizerRow } from "@/lib/api"

const load = () => apiClient.getOtoOrganizers()

function kpis(rows: OtoOrganizerRow[]) {
  const counts = profileCounts(rows)
  const of = (tab: string) => rows.filter((row) => profileTab(row) === tab)
  const oldest = of("pending").map((r) => r.waitingSince).sort()[0]
  const lastTry = of("resubmitted").filter((r) => r.attempt >= r.maxAttempts).length
  const reports = of("flagged").reduce((sum, r) => sum + r.reportCount, 0)
  const approved = [...of("approved"), ...of("flagged")]
  const now = new Date()
  const thisMonth = approved.filter((r) => r.approvedAt && new Date(r.approvedAt) >= new Date(now.getFullYear(), now.getMonth(), 1)).length
  return [
    { label: "Organizer requests", value: counts.pending ?? 0, hint: oldest ? `Oldest waiting ${waitedFor(oldest)}` : "Nothing waiting" },
    { label: "Resubmitted", value: counts.resubmitted ?? 0, hint: lastTry ? `${lastTry} on ${lastTry === 1 ? "its" : "their"} last try` : counts.resubmitted ? "None on the last try" : "Nothing waiting" },
    { label: "Flagged by buyers", value: counts.flagged ?? 0, hint: reports ? `${plural(reports, "report")} open` : "No reports" },
    { label: "Approved organizers", value: approved.length, hint: `${thisMonth} more this month` },
  ]
}

function Profiles() {
  const router = useRouter()
  const { data, error, load: reload } = useLoad(load)
  const { ask, dialog } = useDecision(reload)
  const { tab, inTab, shown, filters } = useList(data ?? [], PROFILE_TABS, profileTab, (row) => row.wantsToRun)
  const current = PROFILE_TABS.find((t) => t.id === tab)!

  return (
    <OwnerPage>
      <PageTitle title="Profiles" subtitle={current.subtitle} />
      {!data ? (
        error ? <LoadError message={error} onRetry={reload} /> : <div aria-label="Loading organizers" className="space-y-5"><Skeleton className="h-28 w-full" /><Skeleton className="h-80 w-full" /></div>
      ) : (
        <>
          <Kpis items={kpis(data)} />
          <Tabs label="Organizer status" base={PROFILES_HREF} tabs={PROFILE_TABS} active={tab} counts={profileCounts(data)} />
          {data.length > 0 && <Filters {...filters} />}
          {shown.length ? (
            <ProfileRows
              rows={shown}
              actionsFor={(row) => [
                { label: "View profile", icon: "eye", href: `${PROFILES_HREF}/${row._id}` },
                ...profileActions(row).map(({ action, ...item }) => ({ ...item, onSelect: () => ask(organizerDecision(action, row)) })),
              ]}
            />
          ) : inTab.length ? (
            <Empty title={`No ${filters.type} here`} text={`Clear the filter to see all ${plural(inTab.length, "organizer")} in this tab.`}>
              <OtoButton tone="secondary" small onClick={() => filters.onType(ALL_TYPES)}>Clear filters</OtoButton>
            </Empty>
          ) : tab === "pending" ? (
            <Empty title="No organizer requests" text="New requests from the Wingman website appear here. You get an email when one arrives.">
              <OtoButton tone="secondary" small onClick={() => router.push(`${PROFILES_HREF}?tab=approved`)}>See approved organizers</OtoButton>
            </Empty>
          ) : (
            <Empty title="Nobody here" text={tab === "all" ? "One-time organizers appear here once they apply." : `No ${current.label.toLowerCase()} organizers right now.`} />
          )}
        </>
      )}
      {dialog}
    </OwnerPage>
  )
}

export default function ProfilesPage() {
  return (
    <ProtectedRoute requireSystemOwner>
      <Suspense><Profiles /></Suspense>
    </ProtectedRoute>
  )
}
