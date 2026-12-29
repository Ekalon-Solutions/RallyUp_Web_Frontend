"use client"

import { OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { ago, fullDate, keyLabel } from "@/components/owner/audit/audit-data"
import { DataTable, Spinner, TwoLines, type Column } from "@/components/owner/parts"
import { Checkbox } from "@/components/ui/checkbox"
import { alertClub, ALERT_TYPES, type BillingAlert } from "./use-billing-alerts"

interface Props { alerts: BillingAlert[]; resolved: boolean; selected: Set<string>; onSelect: (ids: Set<string>) => void; resolving: Set<string>; onResolve: (ids: string[]) => void }

export function AlertsTable({ alerts, resolved, selected, onSelect, resolving, onResolve }: Props) {
  const busy = resolving.size > 0
  const toggle = (id: string) => { const next = new Set(selected); if (!next.delete(id)) next.add(id); onSelect(next) }
  const box = (a: BillingAlert) => <Checkbox aria-label={`Select the alert for ${alertClub(a)}`} checked={selected.has(a._id)} disabled={busy} onCheckedChange={() => toggle(a._id)} className="size-[22px] rounded-[6px]" />
  const type = (a: BillingAlert) => ALERT_TYPES[a.alert_type]?.label ?? a.alert_type
  const feature = (a: BillingAlert) => { const key = a.feature_key ?? a.service_id; return key && keyLabel(key) }
  const severity = (a: BillingAlert) => <OtoTag tone={a.severity === "critical" ? "error" : "warning"} label={a.severity === "critical" ? "Critical" : "Warning"} />
  const when = (a: BillingAlert) => (resolved && a.resolved_at) || a.created_at
  const resolve = (a: BillingAlert) => <OtoButton tone="secondary" small disabled={busy} onClick={() => onResolve([a._id])}>{resolving.has(a._id) && <Spinner />}Resolve</OtoButton>
  const allSelected = alerts.every((a) => selected.has(a._id))

  const columns: Column<BillingAlert>[] = [
    ...(resolved ? [] : [{ id: "select", label: "Select", hideLabel: true, className: "w-12", cell: box }]),
    { id: "club", label: "Club", cell: (a) => <TwoLines title={alertClub(a)} sub={typeof a.club === "object" ? a.club?.slug : undefined} /> },
    { id: "type", label: "Problem", className: "min-w-[220px]", cell: (a) => <TwoLines title={type(a)} sub={a.description} /> },
    { id: "feature", label: "Feature", cell: (a) => feature(a) ?? "—" },
    { id: "severity", label: "Severity", cell: severity },
    { id: "when", label: resolved ? "Resolved" : "Raised", className: "whitespace-nowrap", cell: (a) => <span title={fullDate(when(a))}>{ago(when(a))}{resolved && a.resolved_by_name && <span className="block text-[13px] leading-[18px] text-muted-foreground">by {a.resolved_by_name}</span>}</span> },
    ...(resolved ? [] : [{ id: "action", label: "Action", hideLabel: true, className: "text-right", cell: resolve }]),
  ]
  return (
    <DataTable
      label="Billing alerts"
      columns={columns}
      rows={alerts}
      rowKey={(a) => a._id}
      toolbar={resolved ? undefined : (
        <label className="flex cursor-pointer items-center gap-2.5 text-[15px] leading-[22px]">
          <Checkbox checked={allSelected ? true : selected.size ? "indeterminate" : false} disabled={busy} onCheckedChange={() => onSelect(allSelected ? new Set() : new Set(alerts.map((a) => a._id)))} className="size-[22px] rounded-[6px]" />
          Select all {alerts.length}
        </label>
      )}
      phone={(a) => (
        <>
          <div className="flex items-start gap-2.5">
            {!resolved && box(a)}
            <p className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{alertClub(a)}</p>
            {severity(a)}
          </div>
          <p className="font-semibold">{type(a)}{feature(a) && ` · ${feature(a)}`}</p>
          <p className="[overflow-wrap:anywhere]">{a.description}</p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground">{resolved ? "Resolved" : "Raised"} {ago(when(a)).toLowerCase()}{resolved && a.resolved_by_name && ` by ${a.resolved_by_name}`}</p>
            {!resolved && resolve(a)}
          </div>
        </>
      )}
    />
  )
}
