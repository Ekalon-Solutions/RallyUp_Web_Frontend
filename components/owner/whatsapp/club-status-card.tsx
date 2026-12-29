"use client"

import { useCallback, useEffect, useState } from "react"
import { DetailRow, LoadError, OtoButton, OtoCard, OtoTag } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { apiClient, type WhatsAppOptInCurrentStatus } from "@/lib/api"
import { ListSkeleton } from "../parts"
import { longTime, outcome } from "./format"

/** Where one club stands now, with the way to turn its marketing off. Mount it with the club as `key`. */
export function ClubStatusCard({ clubId, onChanged }: { clubId: string; onChanged: () => void }) {
  const [status, setStatus] = useState<WhatsAppOptInCurrentStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getMarketingOptInStatus(clubId)
    if (res.success && res.data) setStatus(res.data.status)
    else setError(res.error || "This club's status could not be loaded.")
  }, [clubId])
  useEffect(() => { load() }, [load])
  const { ask, dialog } = useDecision(() => { load(); onChanged() })

  if (error) return <LoadError message={error} onRetry={load} />
  if (!status) return <ListSkeleton rows={1} />

  const turnOff = () => ask({
    title: "Turn off this club's marketing?",
    text: "The club can no longer send WhatsApp marketing. This and your reason stay in the log for good.",
    fields: [{ name: "note", kind: "textarea", label: "Reason", required: true, placeholder: "Why this club's access is turned off" }],
    confirm: "Turn off",
    danger: true,
    done: "WhatsApp marketing turned off for this club.",
    run: async ({ note }) => outcome(await apiClient.systemOverrideDisableMarketing(clubId, String(note))),
  })

  return (
    <OtoCard title="This club now">
      <dl className="space-y-1.5">
        <DetailRow label="Club ID">{clubId}</DetailRow>
        <DetailRow label="Marketing"><OtoTag tone={status.enabled ? "success" : "neutral"} label={status.enabled ? "On" : "Off"} /></DetailRow>
        <DetailRow label="Days on in a row">{status.enabled ? status.consecutiveDaysActive : 0}</DetailRow>
        <DetailRow label="Last change">{status.lastChangeAt ? `${longTime(status.lastChangeAt)}${status.lastChangeBy ? ` by ${status.lastChangeBy}` : ""}` : "—"}</DetailRow>
      </dl>
      {status.enabled && <OtoButton tone="danger" small onClick={turnOff} className="w-fit">Turn off marketing</OtoButton>}
      {dialog}
    </OtoCard>
  )
}
