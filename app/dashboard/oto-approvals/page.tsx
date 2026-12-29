"use client"

import { useCallback, useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { RulesDialog } from "@/components/oto/oto-dialogs"
import { categoryLabel, REASON_LABELS, reasonsFor, type OtoReason } from "@/components/oto/oto-format"
import { OtoStats, OtoTable } from "@/components/oto/oto-queue"
import { displayFont, otoTheme, outlineButton } from "@/components/oto/oto-ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiClient, type OtoApplicationRow, type OtoReviewList } from "@/lib/api"
import { cn } from "@/lib/utils"

const isNew = (row: OtoApplicationRow) => row.status === "pending" && row.attempt === 1
const isFlagged = (row: OtoApplicationRow) => row.status === "flagged"
const isResubmitted = (row: OtoApplicationRow) => row.status === "pending" && row.attempt > 1

const TABS = {
  review: {
    label: "Needs review",
    title: "Applications",
    description: "Oldest waiting first. Open an application to review the applicant, payout account and event overview.",
    rows: (list: OtoReviewList) => list.queue,
  },
  new: {
    label: "New applications",
    title: "New applications",
    description: "First applications from one-time organizers. Oldest waiting first.",
    rows: (list: OtoReviewList) => list.queue.filter(isNew),
  },
  flagged: {
    label: "Flagged",
    title: "Flagged events",
    description: "Live events that were reported or edited after approval.",
    rows: (list: OtoReviewList) => list.queue.filter(isFlagged),
  },
  resubmitted: {
    label: "Resubmitted",
    title: "Resubmitted applications",
    description: "Applications the organizer edited and sent again after a rejection.",
    rows: (list: OtoReviewList) => list.queue.filter(isResubmitted),
  },
  approved: {
    label: "Approved organizers",
    title: "Approved organizers",
    description: "Trusted organizers and their latest live event. Their new events publish without review.",
    rows: (list: OtoReviewList) => list.approved,
  },
}
type TabKey = keyof typeof TABS

function EmptyState({ tab, filtered, onShowApproved, onClear }: { tab: TabKey; filtered: boolean; onShowApproved: () => void; onClear: () => void }) {
  const copy = filtered
    ? { title: "No matches", text: "Nothing here matches your search and filters." }
    : tab === "approved"
      ? { title: "No approved organizers yet", text: "Organizers appear here after their first approved application." }
      : { title: "No applications waiting", text: "New and resubmitted applications from one-time organizers appear here. You get an email when one arrives." }
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className={cn(displayFont, "text-2xl leading-7")}>{copy.title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{copy.text}</p>
      {filtered ? (
        <Button variant="outline" className={cn(outlineButton, "mt-2")} onClick={onClear}>Clear filters</Button>
      ) : tab !== "approved" && (
        <Button variant="outline" className={cn(outlineButton, "mt-2")} onClick={onShowApproved}>View approved organizers</Button>
      )}
    </div>
  )
}

function OtoApprovals() {
  const [list, setList] = useState<OtoReviewList | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabKey>("review")
  const [search, setSearch] = useState("")
  const [type, setType] = useState("all")
  const [reason, setReason] = useState<OtoReason | "all">("all")
  const [showRules, setShowRules] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getOtoApplications()
    if (res.success && res.data) setList(res.data)
    else setError(res.message || res.error || "Applications could not be loaded")
  }, [])
  useEffect(() => { load() }, [load])

  const clearFilters = () => { setSearch(""); setType("all"); setReason("all") }
  const query = search.trim().toLowerCase()
  const tabRows = list ? TABS[tab].rows(list) : []
  const rows = tabRows.filter(
    (row) =>
      (!query || `${row.event.title} ${row.organizer.name}`.toLowerCase().includes(query)) &&
      (type === "all" || categoryLabel(row.event.category) === type) &&
      (reason === "all" || reasonsFor(row).includes(reason))
  )
  const types = list ? [...new Set([...list.queue, ...list.approved].map((row) => categoryLabel(row.event.category)))].sort() : []

  return (
    <div className={cn(otoTheme, "flex flex-col gap-[22px]")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={cn(displayFont, "text-[40px] leading-[44px]")}>OTO Approvals</h1>
          <p className="text-sm text-muted-foreground">Review one-time organizer applications. Approved events publish automatically.</p>
        </div>
        <Button variant="outline" className={cn(outlineButton, "h-[42px] self-start px-[18px] sm:self-auto")} onClick={() => setShowRules(true)}>Approval rules</Button>
      </div>

      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <p className="text-sm">{error}</p>
          <Button variant="outline" className={outlineButton} onClick={load}>Try again</Button>
        </div>
      ) : !list ? (
        <div className="space-y-[22px]" aria-label="Loading applications">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(value) => { setTab(value as TabKey); setReason("all") }} className="flex min-w-0 flex-col gap-[22px]">
          <TabsList className="w-full flex-nowrap justify-start gap-7 overflow-x-auto rounded-none border-b bg-transparent p-0 sm:justify-start">
            {(Object.keys(TABS) as TabKey[]).map((key) => (
              <TabsTrigger
                key={key}
                value={key}
                className="flex-none rounded-none border-b-2 border-transparent px-0 pb-2.5 pt-2 text-sm sm:px-0 data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
              >
                {TABS[key].label} ({TABS[key].rows(list).length})
              </TabsTrigger>
            ))}
          </TabsList>

          <OtoStats queue={list.queue} stats={list.stats} />

          <div className="flex flex-col gap-3.5 sm:flex-row">
            <Input
              type="search"
              aria-label="Search event or organizer"
              placeholder="Search event or organizer…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-[38px] bg-card px-3.5 sm:w-[300px]"
            />
            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Filter by type" className="h-[38px] bg-card px-3.5 font-medium sm:w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent className={otoTheme}>
                <SelectItem value="all">All types</SelectItem>
                {types.map((label) => <SelectItem key={label} value={label}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
            {tab !== "approved" && (
              <Select value={reason} onValueChange={(value) => setReason(value as OtoReason | "all")}>
                <SelectTrigger aria-label="Filter by reason" className="h-[38px] bg-card px-3.5 font-medium sm:w-[170px]"><SelectValue /></SelectTrigger>
                <SelectContent className={otoTheme}>
                  <SelectItem value="all">All reasons</SelectItem>
                  {Object.entries(REASON_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

          <TabsContent value={tab} className="mt-0 min-w-0 rounded-xl border bg-card p-4 sm:p-[21px]">
            <h2 className={cn(displayFont, "text-2xl leading-7")}>{TABS[tab].title} ({rows.length})</h2>
            <p className="mb-1.5 text-sm text-muted-foreground">{TABS[tab].description}</p>
            {rows.length ? (
              <OtoTable rows={rows} />
            ) : (
              <EmptyState tab={tab} filtered={tabRows.length > 0} onShowApproved={() => setTab("approved")} onClear={clearFilters} />
            )}
          </TabsContent>
        </Tabs>
      )}
      {showRules && <RulesDialog onClose={() => setShowRules(false)} />}
    </div>
  )
}

export default function OtoApprovalsPage() {
  return (
    <ProtectedRoute requireSystemOwner>
      <DashboardLayout>
        <OtoApprovals />
      </DashboardLayout>
    </ProtectedRoute>
  )
}
