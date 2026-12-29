"use client"

import { useCallback, useEffect, useState } from "react"
import { DetailRow, OtoButton } from "@/components/oto/oto-ui"
import { apiClient, type WhatsAppBillingInvoice, type WhatsAppCreditDebitNote } from "@/lib/api"
import { cn } from "@/lib/utils"
import { OwnerDialog } from "../parts"
import { count, longTime, periodName, rate, rupees } from "./format"

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className={cn("flex justify-between gap-4 border-t py-2.5 text-[15px] leading-[22px] first:border-t-0", strong && "font-semibold")}><dt>{label}</dt><dd className="shrink-0">{value}</dd></div>
}

export function InvoiceDialog({ invoice: i, onNote, onClose }: { invoice: WhatsAppBillingInvoice; onNote: () => void; onClose: () => void }) {
  const [notes, setNotes] = useState<{ list: WhatsAppCreditDebitNote[]; total: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    const res = await apiClient.getWhatsAppInvoiceNotes(i._id)
    if (res.success && res.data) setNotes({ list: res.data.notes, total: res.data.adjustedTotal })
    else setFailed(true)
  }, [i._id])
  useEffect(() => { load() }, [load])

  return (
    <OwnerDialog
      width="md"
      title={i.invoiceNumber}
      description={`${i.clubName || i.clubId} · ${periodName(i.periodLabel)} · ${i.status === "issued" ? "Issued" : "Draft"}`}
      onClose={onClose}
      footer={<><OtoButton tone="secondary" onClick={onNote}>Add a note</OtoButton><OtoButton onClick={onClose}>Close</OtoButton></>}
    >
      <dl className="rounded-2xl border px-3.5 py-1">
        <Line label={`${count(i.marketingMessageCount)} marketing messages × ${rate(i.ratePerMessage)}`} value={rupees(i.baseAmount)} />
        <Line label={`GST ${i.gstPercent}%`} value={rupees(i.gstAmount)} />
        <Line label="Total" value={rupees(i.totalAmount)} strong />
        {notes && notes.list.length > 0 && <Line label="After notes" value={rupees(notes.total)} strong />}
      </dl>
      <dl className="space-y-1.5">
        <DetailRow label="Settles">{i.settlementNote || "Against the club's next payout"}</DetailRow>
        {i.prorationNote && <DetailRow label="Prorated">{i.prorationNote}</DetailRow>}
        <DetailRow label="Notes">
          {failed ? <button type="button" onClick={load} className="font-semibold underline">Could not be loaded. Try again</button>
            : !notes ? "Loading"
            : notes.list.map((n) => `${n.type === "credit" ? "Credit" : "Debit"} ${rupees(n.amount)}: ${n.reason} (${[n.createdByName, longTime(n.createdAt)].filter(Boolean).join(", ")})`).join("\n") || "None"}
        </DetailRow>
      </dl>
    </OwnerDialog>
  )
}
