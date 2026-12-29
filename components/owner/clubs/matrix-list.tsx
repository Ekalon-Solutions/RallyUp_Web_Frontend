"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Icon } from "@/components/nav-icon"
import { plural } from "@/components/oto/oto-format"
import { OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { Empty, Kpis, OwnerPage } from "@/components/oto/review/list-parts"
import { Chip, DataTable, Meter, PageHead, SearchChip, TwoLines, type Column } from "@/components/owner/parts"
import { Checkbox } from "@/components/ui/checkbox"
import { apiClient } from "@/lib/api"
import { BulkBar } from "./bulk-bar"
import { CLUB_STATUSES, statusTag } from "./club-utils"
import { CohortDialog } from "./cohort-dialog"
import { BILLING, FEATURE_TOTAL, MATRIX_HREF, meterTone, onCount, options, TIERS, title, type MatrixClub } from "./matrix-utils"

const all = (label: string) => ({ value: "all", label })
const box = "size-5 rounded-[6px] border-input data-[state=checked]:border-primary"

const FeatureMeter = ({ club }: { club: MatrixClub }) => {
  const on = onCount(club)
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <Meter value={on} max={FEATURE_TOTAL} tone={meterTone(on)} label={`Features on for ${club.name}`} className="w-full max-w-[120px]" />
      <span className="shrink-0">{on} of {FEATURE_TOTAL}</span>
    </div>
  )
}
const Edit = ({ club }: { club: MatrixClub }) => <OtoButton asChild tone="secondary" small><Link href={`${MATRIX_HREF}?club=${club.clubId}`} aria-label={`Edit ${club.name}`}>Edit</Link></OtoButton>

export function MatrixList({ clubs, labels, onChanged }: { clubs: MatrixClub[]; labels: Record<string, string>; onChanged: () => void }) {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [tier, setTier] = useState("all")
  const [billing, setBilling] = useState("all")
  const [picked, setPicked] = useState<string[]>([])
  const [cohort, setCohort] = useState(false)
  const [alerts, setAlerts] = useState(0)
  useEffect(() => { apiClient.getBillingAlertCount().then((res) => setAlerts((res.data as { count?: number } | undefined)?.count ?? 0)) }, [])

  const q = search.trim().toLowerCase()
  const shown = clubs.filter((c) =>
    (!q || [c.name, c.slug, c.clubId].some((v) => v?.toLowerCase().includes(q))) &&
    (status === "all" || c.status === status) && (tier === "all" || c.billing_tier === tier) && (billing === "all" || c.billing_status === billing))
  const filtered = shown.length < clubs.length || Boolean(q)
  const clear = () => { setSearch(""); setStatus("all"); setTier("all"); setBilling("all") }
  const of = (value: string) => clubs.filter((c) => c.status === value).length

  const toggle = (id: string, on: boolean) => setPicked((ids) => (on ? [...ids, id] : ids.filter((i) => i !== id)))
  const ids = shown.map((c) => c.clubId)
  const chosen = ids.filter((id) => picked.includes(id)).length
  const tick = (c: MatrixClub) => <Checkbox className={box} checked={picked.includes(c.clubId)} onCheckedChange={(v) => toggle(c.clubId, v === true)} aria-label={`Select ${c.name}`} />
  const plan = (c: MatrixClub) => `${title(c.billing_status)} · $${c.estimated_monthly_usd.toLocaleString()} a month`

  const columns: Column<MatrixClub>[] = [
    { id: "pick", label: "Select", hideLabel: true, className: "w-10", cell: tick },
    { id: "club", label: "Club", cell: (c) => <TwoLines title={c.name} sub={c.slug} /> },
    { id: "status", label: "Status", cell: (c) => <OtoTag {...statusTag(c.status)} /> },
    { id: "features", label: "Features on", className: "w-56", cell: (c) => <FeatureMeter club={c} /> },
    { id: "plan", label: "Plan", cell: (c) => <TwoLines title={title(c.billing_tier)} sub={plan(c)} /> },
    { id: "fee", label: "Platform fee", cell: (c) => `${c.platformFeePercent}%` },
    { id: "edit", label: "Edit", hideLabel: true, className: "w-px text-right", cell: (c) => <Edit club={c} /> },
  ]

  return (
    <OwnerPage>
      <PageHead
        title="Service Matrix"
        subtitle="Which features each club gets, and its contract terms. Edit a club to change them."
        actions={<>
          <OtoButton asChild tone={alerts ? "danger" : "secondary"} small><Link href="/dashboard/billing-auditor">{alerts ? plural(alerts, "billing alert") : "No billing alerts"}</Link></OtoButton>
          <OtoButton tone="secondary" small onClick={() => setCohort(true)}>Change a group of clubs</OtoButton>
        </>}
      />
      <Kpis items={[
        { label: "Clubs", value: clubs.length },
        { label: "Active", value: of("active"), hint: "Live to the public" },
        { label: "Inactive", value: of("inactive"), hint: "Not listed publicly" },
        { label: "Suspended", value: of("suspended"), hint: "Not listed publicly" },
      ]} />
      <div className="flex flex-wrap items-center gap-2">
        <SearchChip label="Search clubs" value={search} onChange={setSearch} />
        <Chip label="Status" value={status} onChange={setStatus} options={[all("All statuses"), ...CLUB_STATUSES]} />
        <Chip label="Plan" value={tier} onChange={setTier} options={[all("All plans"), ...options(TIERS)]} />
        <Chip label="Billing" value={billing} onChange={setBilling} options={[all("All billing"), ...options(BILLING)]} />
        {shown.length > 0 && (
          <label className="flex h-9 cursor-pointer items-center gap-2 px-1.5 text-sm md:ml-auto">
            <Checkbox className={box} checked={chosen === shown.length ? true : chosen ? "indeterminate" : false} onCheckedChange={(v) => setPicked((now) => (v === true ? [...new Set([...now, ...ids])] : now.filter((id) => !ids.includes(id))))} />
            Select all {shown.length}
          </label>
        )}
      </div>
      {picked.length > 0 && <BulkBar selected={picked} labels={labels} onApplied={onChanged} onClear={() => setPicked([])} />}
      {/* ponytail: every club is drawn at once; page the table when there are several hundred. */}
      {shown.length ? (
        <DataTable label="Clubs" columns={columns} rows={shown} rowKey={(c) => c.clubId} phone={(c) => (
          <>
            <div className="flex items-start gap-3"><span className="pt-0.5">{tick(c)}</span><div className="min-w-0 flex-1 text-[15px]"><TwoLines title={c.name} sub={c.slug} /></div><Edit club={c} /></div>
            <div className="flex items-center gap-2.5"><OtoTag {...statusTag(c.status)} /><FeatureMeter club={c} /></div>
            <p className="text-muted-foreground">Platform fee {c.platformFeePercent}% · {title(c.billing_tier)} plan, {plan(c)}</p>
          </>
        )} />
      ) : (
        <Empty title={filtered ? "No clubs match" : "No clubs yet"} text={filtered ? "Try another name or clear the filters." : "Create a club in Club Management first."}>
          {filtered && <OtoButton tone="secondary" small onClick={clear}><Icon name="x" className="size-[18px]" />Clear filters</OtoButton>}
        </Empty>
      )}
      {cohort && <CohortDialog clubs={clubs} labels={labels} onClose={() => setCohort(false)} onApplied={onChanged} />}
    </OwnerPage>
  )
}
