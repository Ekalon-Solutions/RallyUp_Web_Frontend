"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { Empty, Kpis } from "@/components/oto/review/list-parts"
import { Chip, ListSkeleton, Pager, SearchChip, Spinner } from "@/components/owner/parts"
import { KINDS, loadAudit, loadStats, openComplianceReport, PERIODS, RISKS, type AuditFilters, type AuditPage, type AuditRow, type AuditStats, type AuditTab } from "./audit-data"
import { AuditDetails } from "./audit-details"
import { AuditTable } from "./audit-table"

const START: AuditFilters = { search: "", days: "365", kind: "all", risk: "all" }
const LABELS: Record<AuditTab, string> = { changes: "Club changes", requests: "Upgrade requests", actions: "Admin actions" }

/** One of the three logs. Give it `key={tab}` so filters start fresh on each. */
export function AuditLog({ tab }: { tab: AuditTab }) {
  const [filters, setFilters] = useState(START)
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<AuditPage | null>(null)
  const [stats, setStats] = useState<AuditStats | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [open, setOpen] = useState<AuditRow | null>(null)
  const [retry, setRetry] = useState(0)
  const latest = useRef(0)

  const change = (next: Partial<AuditFilters>) => { setFilters((f) => ({ ...f, ...next })); setPage(1) }

  useEffect(() => {
    const id = ++latest.current
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const next = await loadAudit(tab, filters, page)
        if (id === latest.current) { setResult(next); setError("") }
      } catch (e) {
        if (id === latest.current) setError(e instanceof Error ? e.message : "Could not load the records")
      } finally {
        if (id === latest.current) setLoading(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [tab, filters, page, retry])

  useEffect(() => {
    if (tab === "changes") loadStats().then(setStats).catch(() => toast.error("Could not load the figures"))
  }, [tab, retry])

  const exportReport = async () => {
    setExporting(true)
    const outcome = await openComplianceReport(filters)
    setExporting(false)
    if (outcome === "failed") toast.error("Could not make the compliance report")
    if (outcome === "blocked") toast.info("Allow pop-ups to open the compliance report")
  }

  const alertsOnly = filters.kind === "alerts"
  return (
    <>
      {tab === "changes" && (
        <Kpis phone items={[
          { label: "Total records", value: stats?.total.toLocaleString() ?? "–", hint: "Since launch" },
          { label: "Changes today", value: stats?.today ?? "–", hint: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) },
          { label: "Clubs affected", value: stats?.clubs ?? "–", hint: "Last 30 days" },
          { label: "Security alerts", value: stats?.alerts ?? "–", hint: alertsOnly ? "Showing these · tap to clear" : "Last 30 days · tap to filter", tone: stats?.alerts ? "error" : undefined, active: alertsOnly, onClick: () => change(alertsOnly ? { kind: "all" } : { kind: "alerts", days: "30" }) },
        ]} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <SearchChip label={tab === "requests" ? "Search by admin or club" : "Search by actor"} value={filters.search} onChange={(search) => change({ search })} />
        <Chip label="Period" value={filters.days} options={PERIODS} onChange={(days) => change({ days })} />
        <Chip label="What changed" value={filters.kind} options={KINDS[tab]} onChange={(kind) => change({ kind })} />
        {tab === "actions" && <Chip label="Risk level" value={filters.risk} options={RISKS} onChange={(risk) => change({ risk })} />}
        {tab === "changes" && <OtoButton tone="secondary" small disabled={exporting} onClick={exportReport}>{exporting ? <Spinner /> : <Icon name="download" className="size-[18px]" />}Compliance PDF</OtoButton>}
      </div>
      {error ? (
        <LoadError message={error} onRetry={() => setRetry((n) => n + 1)} />
      ) : !result ? (
        <ListSkeleton />
      ) : result.rows.length === 0 && !loading ? (
        <Empty title="No records match" text="Try a longer period, or clear the filters.">
          <OtoButton tone="secondary" small onClick={() => change(START)}>Clear filters</OtoButton>
        </Empty>
      ) : (
        <div aria-busy={loading} className={loading ? "opacity-60" : undefined}>
          <AuditTable label={LABELS[tab]} rows={result.rows} onOpen={setOpen} footer={<Pager page={result.page} pages={result.pages} onPage={setPage} busy={loading} />} />
        </div>
      )}
      <p className="text-sm leading-5 text-muted-foreground">
        Records are kept since launch.{tab === "changes" && " The compliance PDF covers everything the filters match, up to 2,000 records."}
      </p>
      {open && <AuditDetails row={open} onClose={() => setOpen(null)} />}
    </>
  )
}
