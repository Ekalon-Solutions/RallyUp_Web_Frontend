"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { LoadError, Notice, OtoButton } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { Empty, Kpis } from "@/components/oto/review/list-parts"
import { apiClient, type WhatsAppBillingInvoice, type WhatsAppBillingRunStatus } from "@/lib/api"
import { ListSkeleton, SectionTitle } from "../parts"
import { WhatsAppPage } from "../whatsapp-page"
import { smallText } from "./bits"
import { billingPeriods, count, outcome, periodName, rupees } from "./format"
import { InvoiceDialog } from "./invoice-dialog"
import { InvoiceTable } from "./invoice-table"
import { NoteDialog } from "./note-dialog"
import { RunCard } from "./run-card"

interface BillingData { run: WhatsAppBillingRunStatus | null; invoices: WhatsAppBillingInvoice[] }

function kpis({ run, invoices }: BillingData, month: string) {
  const running = run?.status === "running"
  const skipped = run ? run.totalClubs - run.processedClubs : 0
  const drafts = invoices.filter((i) => i.status === "draft").length
  const state = running ? "Running" : run?.status === "failed" ? "Stopped early" : skipped > 0 ? `${skipped} had marketing off` : "All done"
  return [
    { label: "Clubs processed", value: run ? `${run.processedClubs} of ${run.totalClubs}` : "—", hint: run ? state : "Not run yet" },
    { label: "Marketing messages", value: run ? count(run.totalMessages) : "—", hint: running ? "So far" : month },
    { label: "Revenue incl. GST", value: run ? rupees(run.totalRevenue) : "—", hint: running ? "So far" : run ? "Settles from payouts" : "Not run yet" },
    { label: "Invoices", value: invoices.length, hint: invoices.length ? `${invoices.length - drafts} issued · ${drafts} ${drafts === 1 ? "draft" : "drafts"}` : "None yet" },
  ]
}

export function BillingView() {
  const [current, previous] = billingPeriods()
  const [period, setPeriod] = useState(previous)
  const [data, setData] = useState<BillingData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [open, setOpen] = useState<{ invoice: WhatsAppBillingInvoice; view: "invoice" | "note" } | null>(null)
  const shown = useRef(period)
  const month = periodName(period)

  const load = useCallback(async () => {
    const [run, list] = await Promise.all([apiClient.getWhatsAppBillingRunStatus(period), apiClient.listWhatsAppBillingInvoices({ period })])
    // The month was changed meanwhile.
    if (shown.current !== period) return
    const failed = !run.success || !list.success
    setError(failed ? run.error || list.error || "The billing could not be loaded." : null)
    if (run.data && list.data && !failed) setData({ run: run.data.status, invoices: list.data.invoices })
  }, [period])
  useEffect(() => { load() }, [load])

  const running = data?.run?.status === "running"
  useEffect(() => {
    if (!running) return
    const timer = setInterval(load, 2000)
    return () => clearInterval(timer)
  }, [running, load])

  const pick = (next: string) => {
    shown.current = next
    setPeriod(next)
    setData(null)
    setError(null)
  }

  const start = async () => {
    setStarting(true)
    const res = await apiClient.runWhatsAppBilling(period)
    // It runs in the background; give it a moment to show up.
    if (res.success) await new Promise((r) => setTimeout(r, 800)).then(load)
    setStarting(false)
    return res
  }
  const run = async () => {
    const res = await start()
    if (res.success) toast.success(`Billing for ${month} started.`)
    else toast.error(res.error || "The billing run could not be started")
  }
  const { ask, dialog } = useDecision(() => {})
  const askRun = () => period !== current ? run() : ask({
    title: `Run ${month} before it ends?`,
    text: `A month can be billed once. Messages sent in ${month} after this run would not be billed.`,
    confirm: "Run it now",
    done: `Billing for ${month} started.`,
    run: async () => outcome(await start()),
  })

  return (
    <WhatsAppPage tab="billing">
      <RunCard period={period} onPeriod={pick} run={data?.run ?? null} ready={Boolean(data)} starting={starting} onRun={askRun} onRefresh={load} />
      {error && !data ? <LoadError message={error} onRetry={load} /> : !data ? <ListSkeleton /> : (
        <>
          {error && <Notice role="alert" icon="alert" tone="error" title="This may be out of date">{error}</Notice>}
          <Kpis phone items={kpis(data, month)} />
          {data.run?.status === "failed" && (
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="min-w-0 flex-1"><Notice icon="flag" tone="error" title="The run stopped before it was finished">{`${data.run.error ? `${data.run.error}. ` : ""}Clubs already invoiced are not billed twice.`}</Notice></div>
              <OtoButton tone="secondary" small disabled={starting} onClick={askRun}><Icon name="retry" className="size-[18px]" />Retry</OtoButton>
            </div>
          )}
          {data.invoices.length ? (
            <>
              <SectionTitle>Invoices · {month}</SectionTitle>
              <p className={smallText}>Amounts are locked; a credit or debit note corrects them. Each invoice settles against the club&apos;s next payout.</p>
              <InvoiceTable invoices={data.invoices} onOpen={(invoice, view) => setOpen({ invoice, view })} />
            </>
          ) : <Empty title="No invoices for this period yet" text={data.run?.status === "completed" ? `No club had WhatsApp marketing on in ${month}.` : running ? "They show here as clubs are processed." : `Run the aggregator for ${month} to draft them.`} />}
        </>
      )}
      {open?.view === "invoice" && <InvoiceDialog invoice={open.invoice} onNote={() => setOpen({ ...open, view: "note" })} onClose={() => setOpen(null)} />}
      {open?.view === "note" && <NoteDialog invoice={open.invoice} onClose={() => setOpen(null)} onSaved={() => { setOpen({ ...open, view: "invoice" }); load() }} />}
      {dialog}
    </WhatsAppPage>
  )
}
