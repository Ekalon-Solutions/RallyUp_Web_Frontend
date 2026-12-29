"use client"

import { DetailRow, OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { OwnerDialog } from "@/components/owner/parts"
import { deviceLabel } from "@/lib/device-label"
import { ago, fullDate, type AuditRow } from "./audit-data"

export function AuditDetails({ row, onClose }: { row: AuditRow; onClose: () => void }) {
  return (
    <OwnerDialog title={row.title} tag={row.tag && <OtoTag {...row.tag} />} description={`${fullDate(row.at)} · ${ago(row.at)}`} onClose={onClose} footer={<OtoButton onClick={onClose}>Close</OtoButton>}>
      <dl className="divide-y rounded-2xl border px-3.5 text-[15px] leading-[22px]">
        <div className="flex justify-between gap-4 py-2.5"><dt className="shrink-0">Old value</dt><dd className="min-w-0 text-right [overflow-wrap:anywhere]">{row.oldValue}</dd></div>
        <div className="flex justify-between gap-4 py-2.5 font-semibold"><dt className="shrink-0">New value</dt><dd className="min-w-0 text-right [overflow-wrap:anywhere]">{row.newValue}</dd></div>
      </dl>
      <dl className="flex flex-col gap-1.5">
        <DetailRow label="Actor">{row.actor} · {row.role}</DetailRow>
        <DetailRow label="Club">{row.club ?? "No club"}</DetailRow>
        {row.description && <DetailRow label="Description">{row.description}</DetailRow>}
        {row.reason && <DetailRow label="Reason">{row.reason}</DetailRow>}
        <DetailRow label="IP address">{row.ip ?? "Not recorded"}</DetailRow>
        <DetailRow label="Device">{deviceLabel(row.userAgent) ?? "Not recorded"}{row.userAgent && <span className="block text-[13px] leading-[18px] text-muted-foreground">{row.userAgent}</span>}</DetailRow>
        <DetailRow label="Record">{row.id}</DetailRow>
      </dl>
    </OwnerDialog>
  )
}
