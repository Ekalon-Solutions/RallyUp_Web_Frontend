"use client"

import { useCallback, useEffect, useState } from "react"
import { LoadError, OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { apiClient } from "@/lib/api"
import { DataTable, ListSkeleton, Pager } from "../parts"
import { ActionCard, smallText } from "../whatsapp/bits"
import { exactTime } from "../whatsapp/format"

interface Call { _id: string; endpoint: string; method: string; responseCode: number; durationMs?: number; success: boolean; errorMessage?: string; createdAt: string }

const Status = ({ call }: { call: Call }) => <OtoTag tone={call.success ? "success" : "error"} label={call.success ? "Success" : "Failed"} />
const Failure = ({ call }: { call: Call }) => (!call.success && call.errorMessage ? <p className="text-[13px] leading-[18px] text-[hsl(var(--oto-error))] [overflow-wrap:anywhere]">{call.errorMessage}</p> : null)
const took = (c: Call) => (c.durationMs == null ? "—" : `${c.durationMs} ms`)

export function CallLogCard() {
  const [log, setLog] = useState<{ calls: Call[]; page: number; pages: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)

  const load = useCallback(async (page: number) => {
    setBusy(true)
    const res = await apiClient.getLogisticsTraces(page, 15)
    if (res.success && res.data) setLog({ calls: res.data.traces ?? [], page, pages: res.data.pages ?? 1 })
    setError(res.success ? null : res.error || "The call log could not be loaded.")
    setBusy(false)
  }, [])
  useEffect(() => { load(1) }, [load])
  const reload = () => load(log?.page ?? 1)

  return (
    <ActionCard title="API call log" action={<OtoButton tone="secondary" small disabled={busy} onClick={reload}>Reload</OtoButton>}>
      {error ? <LoadError message={error} onRetry={reload} /> : !log ? <ListSkeleton rows={3} /> : log.calls.length === 0 ? <p className={smallText}>No calls yet.</p> : (
        <DataTable
          inset
          label="API call log"
          rows={log.calls}
          rowKey={(c) => c._id}
          columns={[
            { id: "method", label: "Method", cell: (c) => <span className="font-semibold">{c.method}</span> },
            { id: "endpoint", label: "Endpoint", cell: (c) => <>{c.endpoint}<Failure call={c} /></> },
            { id: "code", label: "Code", cell: (c) => c.responseCode || "—" },
            { id: "took", label: "Time", className: "whitespace-nowrap", cell: took },
            { id: "status", label: "Status", cell: (c) => <Status call={c} /> },
            { id: "at", label: "At", className: "whitespace-nowrap", cell: (c) => exactTime(c.createdAt) },
          ]}
          phone={(c) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{c.method} {c.endpoint}</span>
                <span className="shrink-0"><Status call={c} /></span>
              </div>
              <p className="text-muted-foreground">{c.responseCode || "—"} · {took(c)} · {exactTime(c.createdAt)}</p>
              <Failure call={c} />
            </>
          )}
        />
      )}
      {log && log.pages > 1 && <div className="flex items-center justify-end gap-2 [&>p]:flex-none"><Pager page={log.page} pages={log.pages} busy={busy} onPage={load} /></div>}
    </ActionCard>
  )
}
