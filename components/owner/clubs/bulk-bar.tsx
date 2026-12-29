"use client"

import { useState } from "react"
import { toast } from "sonner"
import { plural } from "@/components/oto/oto-format"
import { OtoButton } from "@/components/oto/oto-ui"
import { SectionTitle, Spinner } from "@/components/owner/parts"
import { apiClient } from "@/lib/api"
import { CLUB_FEATURE_KEYS } from "@/lib/clubFeatures"
import { problem } from "./club-utils"
import { options, TIERS, title } from "./matrix-utils"
import { Pick } from "./pick"

export const ON_OFF = [{ value: "on", label: "Switch on" }, { value: "off", label: "Switch off" }]

/** One feature for many clubs, a few requests at a time. Gives back the clubs that failed. */
export async function setFeature(clubIds: string[], key: string, enabled: boolean, reasonCode: string, onProgress?: (done: number) => void) {
  const failed: string[] = []
  for (let i = 0; i < clubIds.length; i += 5) {
    await Promise.all(clubIds.slice(i, i + 5).map(async (id) => {
      const res = await apiClient.patchClubFeatures(id, { updates: { [key]: { enabled } }, reasonCode })
      if (!res.success) failed.push(id)
    }))
    onProgress?.(Math.min(i + 5, clubIds.length))
  }
  return failed
}

export function BulkBar({ selected, labels, onApplied, onClear }: { selected: string[]; labels: Record<string, string>; onApplied: () => void; onClear: () => void }) {
  const [tier, setTier] = useState("pro")
  const [feature, setFeatureKey] = useState("")
  const [action, setAction] = useState("on")
  const [busy, setBusy] = useState<"tier" | "feature" | null>(null)

  const applyTier = async () => {
    setBusy("tier")
    const res = await apiClient.bulkApplyClubBillingTier(selected, tier, "bulk_matrix")
    setBusy(null)
    if (!res.success) return void toast.error(problem(res, "The plan was not changed"))
    toast.success(`${title(tier)} plan set for ${plural(res.data?.updated ?? selected.length, "club")}`)
    onApplied()
  }
  const applyFeature = async () => {
    setBusy("feature")
    const failed = await setFeature(selected, feature, action === "on", "bulk_feature_matrix")
    setBusy(null)
    const done = selected.length - failed.length
    if (done) toast.success(`${labels[feature]} switched ${action} for ${plural(done, "club")}`)
    if (failed.length) toast.error(`Failed for ${plural(failed.length, "club")}`)
    onApplied()
  }

  return (
    <section aria-label="Bulk actions" className="flex flex-col gap-3 rounded-[20px] border bg-card p-4">
      <div className="flex items-center gap-3">
        <SectionTitle className="flex-1">{plural(selected.length, "club")} selected</SectionTitle>
        <OtoButton tone="secondary" small disabled={Boolean(busy)} onClick={onClear}>Clear selection</OtoButton>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
        <Pick label="Plan" className="md:w-40" value={tier} options={options(TIERS)} onChange={setTier} />
        <OtoButton tone="secondary" disabled={Boolean(busy)} onClick={applyTier}>{busy === "tier" && <Spinner />}Set plan</OtoButton>
        <Pick label="Feature" className="md:ml-4 md:w-56" value={feature} placeholder="Choose a feature" options={CLUB_FEATURE_KEYS.map((k) => ({ value: k, label: labels[k] }))} onChange={setFeatureKey} />
        <Pick label="Change" className="md:w-40" value={action} options={ON_OFF} onChange={setAction} />
        <OtoButton tone="secondary" disabled={Boolean(busy) || !feature} onClick={applyFeature}>{busy === "feature" && <Spinner />}Apply</OtoButton>
      </div>
    </section>
  )
}
