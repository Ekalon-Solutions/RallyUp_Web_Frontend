"use client"

import { Icon } from "@/components/nav-icon"
import { iconButton, OtoTag } from "@/components/oto/oto-ui"
import { DataTable, TwoLines, type Column } from "@/components/owner/parts"
import { deviceLabel } from "@/lib/device-label"
import { cn } from "@/lib/utils"
import { ago, shortDate, type AuditRow } from "./audit-data"

export function AuditTable({ label, rows, onOpen, footer }: { label: string; rows: AuditRow[]; onOpen: (row: AuditRow) => void; footer: React.ReactNode }) {
  const view = (row: AuditRow, className?: string) => (
    <button type="button" aria-label={`Details: ${row.title}, ${shortDate(row.at)}`} onClick={() => onOpen(row)} className={cn(iconButton, className)}><Icon name="eye" className="size-5" /></button>
  )
  const columns: Column<AuditRow>[] = [
    { id: "at", label: "Timestamp", className: "whitespace-nowrap", cell: (r) => <TwoLines title={shortDate(r.at)} sub={ago(r.at)} /> },
    { id: "actor", label: "Actor", className: "min-w-[112px]", cell: (r) => <TwoLines title={r.actor} sub={r.role} /> },
    { id: "club", label: "Club", className: "min-w-[96px]", cell: (r) => r.club ?? "—" },
    { id: "what", label: "What changed", className: "min-w-[180px]", cell: (r) => <><TwoLines title={r.title} sub={r.description && <span className="line-clamp-3">{r.description}</span>} />{r.tag && <div className="mt-1"><OtoTag {...r.tag} /></div>}</> },
    { id: "values", label: "Old → new", className: "min-w-[92px]", cell: (r) => <span className="line-clamp-4">{r.oldValue} → {r.newValue}</span> },
    { id: "reason", label: "Reason", className: "max-xl:hidden", cell: (r) => <span className="line-clamp-4">{r.reason ?? "—"}</span> },
    { id: "ip", label: "IP and device", className: "min-w-[128px] max-xl:hidden", cell: (r) => <><div>{r.ip ?? "—"}</div><div className="text-[13px] leading-[18px] text-muted-foreground">{deviceLabel(r.userAgent)}</div></> },
    { id: "view", label: "Details", hideLabel: true, className: "w-14", cell: (r) => view(r) },
  ]
  return (
    <DataTable
      label={label}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      footer={footer}
      phone={(r) => (
        <>
          <div className="flex min-h-10 items-start gap-2 pr-12">
            <p className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px]">{r.title}</p>
            {r.tag && <OtoTag {...r.tag} />}
          </div>
          {view(r, "absolute right-4 top-3")}
          {r.description && <p className="line-clamp-4 [overflow-wrap:anywhere]">{r.description}</p>}
          <p className="font-semibold [overflow-wrap:anywhere]">{r.oldValue} → {r.newValue}</p>
          <p className="text-muted-foreground">{r.actor} · {r.club ?? "no club"}</p>
          <p className="text-muted-foreground">{shortDate(r.at)} · {ago(r.at)}</p>
        </>
      )}
    />
  )
}
