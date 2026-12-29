import { OtoTag } from "@/components/oto/oto-ui"
import { RowMenu } from "@/components/oto/review/list-parts"
import type { WhatsAppBillingInvoice } from "@/lib/api"
import { DataTable } from "../parts"
import { count, rupees } from "./format"

function Status({ invoice: i }: { invoice: WhatsAppBillingInvoice }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {i.status === "issued" ? <OtoTag tone="warning" label="Issued" /> : <OtoTag tone="neutral" label="Draft" />}
      {i.zeroBill && <OtoTag tone="neutral" label="Zero bill" />}
      {i.proratedFrom && <OtoTag tone="neutral" label="Prorated" />}
    </span>
  )
}

export function InvoiceTable({ invoices, onOpen }: { invoices: WhatsAppBillingInvoice[]; onOpen: (invoice: WhatsAppBillingInvoice, view: "invoice" | "note") => void }) {
  const menu = (i: WhatsAppBillingInvoice) => (
    <RowMenu
      label={`Actions for ${i.invoiceNumber}`}
      actions={[
        { label: "View invoice", icon: "file", onSelect: () => onOpen(i, "invoice") },
        { label: "Credit or debit note", icon: "edit", onSelect: () => onOpen(i, "note") },
      ]}
    />
  )
  return (
    <DataTable
      label="Invoices"
      rows={invoices}
      rowKey={(i) => i._id}
      columns={[
        { id: "number", label: "Invoice", cell: (i) => i.invoiceNumber },
        { id: "club", label: "Club", cell: (i) => <span className="font-semibold">{i.clubName || i.clubId}</span> },
        { id: "messages", label: "Messages", cell: (i) => count(i.marketingMessageCount) },
        { id: "amount", label: "Amount incl. GST", cell: (i) => rupees(i.totalAmount) },
        { id: "status", label: "Status", cell: (i) => <Status invoice={i} /> },
        { id: "actions", label: "Actions", hideLabel: true, className: "w-14 text-right", cell: menu },
      ]}
      phone={(i) => (
        <>
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{i.clubName || i.clubId}</span>
            {menu(i)}
          </div>
          <p className="text-muted-foreground">{i.invoiceNumber} · {count(i.marketingMessageCount)} messages</p>
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{rupees(i.totalAmount)}</span><Status invoice={i} /></div>
        </>
      )}
    />
  )
}
