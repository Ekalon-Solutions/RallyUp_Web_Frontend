"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { Icon } from "@/components/nav-icon"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { OwnerPage, Tabs } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { PageHead } from "@/components/owner/parts"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type NewsClub, type NewsSettings, type NewsSource } from "@/lib/api"
import { CoverageTab } from "./coverage-tab"
import { OverrideDialog } from "./override-dialog"
import { RankingBar, RankingTab } from "./ranking-tab"
import { SourceDialog } from "./source-dialog"
import { SourcesTab } from "./sources-tab"

const TABS = [{ id: "sources", label: "Sources" }, { id: "ranking", label: "Feed preview & ranking" }, { id: "coverage", label: "Coverage & mapping" }]
const loadFeed = () => apiClient.getNewsFeed()
const loadSettings = () => apiClient.getNewsSettings()
const loadClubs = () => apiClient.getNewsClubs()

function Loading({ kpis }: { kpis?: boolean }) {
  return (
    <div role="status" aria-label="Loading the news feed" className="flex flex-col gap-5">
      {kpis && <div className="hidden grid-cols-2 gap-3 md:grid xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-[20px]" />)}</div>}
      <div className="flex flex-col gap-2.5">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[58px] rounded-2xl" />)}</div>
    </div>
  )
}

export function NewsFeed() {
  const wanted = useSearchParams().get("tab")
  const tab = TABS.find((t) => t.id === wanted)?.id ?? "sources"
  const feed = useLoad(loadFeed)
  const settings = useLoad(loadSettings)
  const clubs = useLoad(loadClubs)
  // Kept here, so a look at another tab does not lose the changes.
  const [draft, setDraft] = useState<NewsSettings | null>(null)
  const [source, setSource] = useState<NewsSource | "new" | null>(null)
  const [override, setOverride] = useState<NewsClub | "new" | null>(null)
  const { ask, dialog } = useDecision(() => { feed.load(); settings.load(); clubs.load() })

  const button = (label: string, onClick: () => void, disabled?: boolean) => <OtoButton disabled={disabled} onClick={onClick}><Icon name="plus" className="size-[18px]" />{label}</OtoButton>
  const addSource = button("Add source", () => setSource("new"), !feed.data)
  const addOverride = button("Add override", () => setOverride("new"), !clubs.data || !feed.data)

  const current = settings.data && (draft ?? settings.data)
  const failed = [feed, ...(tab === "sources" ? [] : [clubs]), ...(tab === "ranking" ? [settings] : [])].find((l) => !l.data && l.error)
  const retry = () => [feed, clubs, settings].forEach((l) => { if (!l.data) l.load() })

  return (
    <OwnerPage footer={tab === "ranking" && settings.data && current && (
      <RankingBar saved={settings.data} draft={current} clubs={clubs.data?.filter((c) => c.active).length} ask={ask} onReset={() => setDraft(null)} />
    )}>
      <PageHead title="News Feed" subtitle="Outside sports news in one feed, ranked for each member and guest. Changes apply to every club." actions={tab === "sources" ? addSource : tab === "coverage" ? addOverride : undefined} />
      <Tabs label="News feed" base="/dashboard/news-feed" tabs={TABS} active={tab} counts={{ sources: feed.data?.attention ?? 0 }} />
      {failed ? <LoadError message={failed.error!} onRetry={retry} />
        : tab === "sources" ? (feed.data ? <SourcesTab feed={feed.data} addButton={addSource} ask={ask} onEdit={setSource} reload={feed.load} /> : <Loading kpis />)
        : tab === "ranking" ? (current && clubs.data ? <RankingTab settings={current} clubs={clubs.data} onChange={setDraft} /> : <Loading />)
        : clubs.data && feed.data ? <CoverageTab clubs={clubs.data} sports={feed.data.sports} addButton={addOverride} ask={ask} onEdit={setOverride} /> : <Loading />}

      {source && feed.data && <SourceDialog source={source === "new" ? undefined : source} sports={feed.data.sports} onClose={() => setSource(null)} onSaved={() => { setSource(null); feed.load() }} />}
      {override && clubs.data && feed.data && <OverrideDialog club={override === "new" ? undefined : override} clubs={clubs.data} sports={feed.data.sports} onClose={() => setOverride(null)} onSaved={() => { setOverride(null); clubs.load() }} />}
      {dialog}
    </OwnerPage>
  )
}
