"use client"

import { useState } from "react"
import { OtoButton, OtoCard } from "@/components/oto/oto-ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { WhatsAppBillingRunStatus } from "@/lib/api"
import { Field, Spinner } from "../parts"
import { RefreshButton, smallText } from "./bits"
import { billingPeriods, periodName } from "./format"

export function RunCard({ period, onPeriod, run, ready, starting, onRun, onRefresh }: { period: string; onPeriod: (period: string) => void; run: WhatsAppBillingRunStatus | null; ready: boolean; starting: boolean; onRun: () => void; onRefresh: () => Promise<void> }) {
  const [refreshing, setRefreshing] = useState(false)
  const running = starting || run?.status === "running"
  const finished = run?.status === "completed"
  const refresh = async () => {
    setRefreshing(true)
    await onRefresh()
    setRefreshing(false)
  }
  return (
    <OtoCard title="Monthly run">
      <p className={smallText}>
        {finished ? `${periodName(period)} is done. A finished month cannot be run again.` : "On the 1st, the month before runs by itself. Pick a month to run it by hand or finish a run that stopped."}
      </p>
      <div className="flex flex-wrap items-end gap-2.5">
        <Field label="Period" className="w-full md:w-60">
          {(ids) => (
            <Select value={period} onValueChange={onPeriod}>
              <SelectTrigger {...ids}><SelectValue /></SelectTrigger>
              <SelectContent>{billingPeriods().map((p) => <SelectItem key={p} value={p}>{periodName(p)}</SelectItem>)}</SelectContent>
            </Select>
          )}
        </Field>
        <OtoButton disabled={!ready || running || finished} onClick={onRun}>{running && <Spinner />}{running ? "Running" : "Run aggregator"}</OtoButton>
        <div className="mb-1"><RefreshButton label="Refresh billing" busy={refreshing} onClick={refresh} /></div>
      </div>
    </OtoCard>
  )
}
