"use client"

import { useState } from "react"
import { toast } from "sonner"
import { plural } from "@/components/oto/oto-format"
import { Notice, OtoButton, OtoTag, type OtoTagData } from "@/components/oto/oto-ui"
import type { Decision } from "@/components/oto/review/decisions"
import { Empty, Kpis, RowMenu } from "@/components/oto/review/list-parts"
import { ago } from "@/components/owner/audit/audit-data"
import { asDecision, count, problem } from "@/components/owner/clubs/club-utils"
import { Chip, DataTable, SearchChip, TwoLines } from "@/components/owner/parts"
import { Switch } from "@/components/ui/switch"
import { apiClient, type NewsOverview, type NewsSource } from "@/lib/api"

export const TYPES = [{ value: "rss", label: "RSS" }, { value: "json", label: "JSON API" }]
const typeLabel = (type: string) => TYPES.find((t) => t.value === type)?.label
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

type State = "off" | NewsSource["status"]
const stateOf = (s: NewsSource): State => (s.active ? s.status : "off")
const STATES: Record<State, OtoTagData> = {
  healthy: { tone: "success", label: "Healthy" },
  malformed: { tone: "warning", label: "Skipped · malformed" },
  offline: { tone: "error", label: "Offline" },
  waiting: { tone: "neutral", label: "First fetch soon" },
  off: { tone: "neutral", label: "Off" },
}
const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(STATES).map(([value, { label }]) => ({ value, label }))]

function lastFetch(s: NewsSource) {
  if (s.status === "offline" && s.offlineSince) {
    const at = new Date(s.offlineSince)
    const today = at.toDateString() === new Date().toDateString()
    return `Offline since ${at.toLocaleString("en-US", today ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short" })}`
  }
  return s.lastFetchAt ? ago(s.lastFetchAt) : "Not yet"
}

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`)

function kpis({ sources, stats, attention }: NewsOverview) {
  const on = sources.filter((s) => s.active).length
  const change = stats.yesterday ? Math.round(((stats.added - stats.yesterday) / stats.yesterday) * 100) : null
  return [
    { label: "Active sources", value: `${on - attention} of ${sources.length}`, hint: attention ? `${attention} need${attention === 1 ? "s" : ""} attention` : on < sources.length ? `${sources.length - on} turned off` : "All working" },
    { label: "Stories added (24h)", value: count(stats.added), hint: change === null ? "None the day before" : change === 0 ? "Same as yesterday" : `${Math.abs(change)}% ${change > 0 ? "more" : "fewer"} than yesterday` },
    { label: "Duplicates merged", value: count(stats.merged), hint: stats.merging ? `${stats.added ? Number(((stats.merged / stats.added) * 100).toFixed(1)) : 0}% of stories` : "Merging is off" },
    { label: "Failed fetches (24h)", value: count(stats.failed), hint: stats.failed ? "Skipped and logged" : "Nothing skipped" },
  ]
}

function Attention({ sources }: { sources: NewsSource[] }) {
  const down = sources.filter((s) => ["offline", "malformed"].includes(stateOf(s)))
  if (!down.length) return null
  const others = sources.filter((s) => s.active).length - down.length
  return (
    <Notice icon="alert" tone="warning" title={down.length === 1 ? "1 source needs attention" : `${down.length} sources need attention`}>
      {`${list(down.map((s) => `${s.name} ${s.status === "offline" ? "is offline" : "sent malformed data"}`))}. ${others ? `The feed carries on from the other ${others}.` : "No other source is running."}`}
    </Notice>
  )
}

export function SourcesTab({ feed, addButton, ask, onEdit, reload }: { feed: NewsOverview; addButton: React.ReactNode; ask: (decision: Decision) => void; onEdit: (source: NewsSource) => void; reload: () => Promise<void> }) {
  const [search, setSearch] = useState("")
  const [type, setType] = useState("all")
  const [status, setStatus] = useState("all")
  const [busy, setBusy] = useState<string[]>([])
  const { sources } = feed

  if (!sources.length) return <Empty title="No news sources yet" text="Add an RSS feed or a JSON API. Stories start arriving after the first fetch.">{addButton}</Empty>

  const whileBusy = async (id: string, run: () => Promise<void>) => {
    setBusy((ids) => [...ids, id])
    await run()
    await reload()
    setBusy((ids) => ids.filter((x) => x !== id))
  }
  const turn = (s: NewsSource, active: boolean) => whileBusy(s.id, async () => {
    const res = await apiClient.switchNewsSource(s.id, active)
    if (!res.success) toast.error(problem(res, `${s.name} was not changed. Try again.`))
  })
  const fetchNow = (s: NewsSource) => whileBusy(s.id, async () => {
    const pending = toast.loading(`Fetching ${s.name}…`)
    const res = await apiClient.fetchNewsSource(s.id)
    if (res.success && res.data) toast.success(`${s.name} fetched: ${res.data.added ? `${res.data.added} new ${res.data.added === 1 ? "story" : "stories"}, ${res.data.merged} merged with others.` : "no new stories."}`, { id: pending })
    else toast.error(problem(res, `${s.name} could not be fetched`), { id: pending })
  })
  const remove = (s: NewsSource) => ask({
    title: `Remove ${s.name}?`,
    text: `New stories from ${s.name} stop. Stories already in feeds stay until they age out. You can add it again later.`,
    fields: [{ name: "reason", kind: "textarea", label: "Reason (for Audit Logs)", placeholder: "Offline for 3 days" }],
    confirm: "Remove source",
    danger: true,
    done: `${s.name} removed.`,
    run: async ({ reason }) => asDecision(await apiClient.removeNewsSource(s.id, String(reason))),
  })

  const term = search.trim().toLowerCase()
  const shown = sources.filter((s) => (type === "all" || s.type === type) && (status === "all" || stateOf(s) === status) && `${s.name} ${s.url}`.toLowerCase().includes(term))

  const toggle = (s: NewsSource) => <Switch checked={s.active} disabled={busy.includes(s.id)} onCheckedChange={(on) => turn(s, on)} aria-label={`${s.name} on`} />
  const menu = (s: NewsSource) => (
    <RowMenu label={`Actions for ${s.name}`} actions={[
      { label: "Edit", icon: "edit", onSelect: () => onEdit(s) },
      ...(busy.includes(s.id) ? [] : [{ label: "Fetch now", icon: "retry", onSelect: () => fetchNow(s) }]),
      { label: "Remove", icon: "trash", danger: true, onSelect: () => remove(s) },
    ]} />
  )

  return (
    <>
      <Kpis items={kpis(feed)} />
      <Attention sources={sources} />
      <div className="flex flex-wrap gap-2">
        <SearchChip label="Search sources" value={search} onChange={setSearch} />
        <Chip label="Type" value={type} onChange={setType} options={[{ value: "all", label: "All types" }, ...TYPES]} />
        <Chip label="Status" value={status} onChange={setStatus} options={STATUSES} />
      </div>
      {shown.length ? (
        <DataTable
          label="News sources"
          rows={shown}
          rowKey={(s) => s.id}
          columns={[
            { id: "source", label: "Source", cell: (s) => <TwoLines title={s.name} sub={shortUrl(s.url)} /> },
            { id: "type", label: "Type", cell: (s) => typeLabel(s.type), className: "whitespace-nowrap" },
            { id: "every", label: "Every", cell: (s) => `${s.everyMinutes} min`, className: "whitespace-nowrap" },
            { id: "last", label: "Last fetch", cell: lastFetch },
            { id: "stories", label: "Stories", cell: (s) => count(s.stories) },
            { id: "status", label: "Status", cell: (s) => <OtoTag {...STATES[stateOf(s)]} /> },
            { id: "on", label: "On", cell: toggle, className: "w-[60px]" },
            { id: "actions", label: "Actions", hideLabel: true, cell: menu, className: "w-14 text-right" },
          ]}
          phone={(s) => (
            <>
              <div className="flex items-center gap-3"><p className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{s.name}</p>{toggle(s)}{menu(s)}</div>
              <p className="text-muted-foreground [overflow-wrap:anywhere]">{shortUrl(s.url)}</p>
              <p>{typeLabel(s.type)} · every {s.everyMinutes} min · {count(s.stories)} {s.stories === 1 ? "story" : "stories"} in 24h</p>
              <div className="flex flex-wrap items-center gap-2"><OtoTag {...STATES[stateOf(s)]} /><span className="text-muted-foreground">{lastFetch(s)}</span></div>
            </>
          )}
        />
      ) : (
        <Empty title="No sources match" text={`Clear the filters to see all ${plural(sources.length, "source")}.`}>
          <OtoButton tone="secondary" small onClick={() => { setSearch(""); setType("all"); setStatus("all") }}>Clear filters</OtoButton>
        </Empty>
      )}
    </>
  )
}
