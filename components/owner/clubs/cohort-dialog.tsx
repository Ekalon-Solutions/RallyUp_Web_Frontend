"use client"

import { useState } from "react"
import { plural } from "@/components/oto/oto-format"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { Meter, OwnerDialog, Spinner } from "@/components/owner/parts"
import { CLUB_FEATURE_KEYS } from "@/lib/clubFeatures"
import { ON_OFF, setFeature } from "./bulk-bar"
import { grid } from "./club-fields"
import { BILLING, options, TIERS, type MatrixClub } from "./matrix-utils"
import { Pick } from "./pick"

/** One feature, on or off, for every club on a plan or billing status. */
export function CohortDialog({ clubs, labels, onClose, onApplied }: { clubs: MatrixClub[]; labels: Record<string, string>; onClose: () => void; onApplied: () => void }) {
  const [tier, setTier] = useState("all")
  const [billing, setBilling] = useState("all")
  const [feature, setFeatureKey] = useState("")
  const [action, setAction] = useState("on")
  const [done, setDone] = useState<number | null>(null)
  /** Names of the clubs that failed, once finished. */
  const [failed, setFailed] = useState<string[] | null>(null)
  const targets = clubs.filter((c) => (tier === "all" || c.billing_tier === tier) && (billing === "all" || c.billing_status === billing))
  const busy = done !== null && !failed

  const apply = async () => {
    setDone(0)
    const ids = await setFeature(targets.map((c) => c.clubId), feature, action === "on", "cohort_bulk_toggle", setDone)
    setFailed(targets.filter((c) => ids.includes(c.clubId)).map((c) => c.name))
    onApplied()
  }

  if (failed) {
    return (
      <OwnerDialog title={`${plural(targets.length - failed.length, "club")} updated`} description={`${labels[feature]} is switched ${action}.`} onClose={onClose} footer={<OtoButton onClick={onClose}>Close</OtoButton>}>
        {failed.length > 0 && <Notice icon="alert" tone="error" title={`Failed for ${plural(failed.length, "club")}`}>{failed.join(", ")}</Notice>}
      </OwnerDialog>
    )
  }

  return (
    <OwnerDialog
      title="Change a group of clubs"
      description="Switch one feature on or off for every club that matches."
      width="md"
      busy={busy}
      onClose={onClose}
      footer={<>
        <OtoButton tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton disabled={busy || !feature || !targets.length} onClick={apply}>{busy && <Spinner />}Switch {action} for {plural(targets.length, "club")}</OtoButton>
      </>}
    >
      <div className={grid}>
        <Pick label="Plan" disabled={busy} value={tier} options={[{ value: "all", label: "All plans" }, ...options(TIERS)]} onChange={setTier} />
        <Pick label="Billing status" disabled={busy} value={billing} options={[{ value: "all", label: "All billing" }, ...options(BILLING)]} onChange={setBilling} />
        <Pick label="Feature" disabled={busy} value={feature} placeholder="Choose a feature" options={CLUB_FEATURE_KEYS.map((k) => ({ value: k, label: labels[k] }))} onChange={setFeatureKey} />
        <Pick label="Change" disabled={busy} value={action} options={ON_OFF} onChange={setAction} />
      </div>
      {done !== null ? (
        <div role="status" className="space-y-2 text-sm leading-5"><p>{done} of {plural(targets.length, "club")} done</p><Meter value={done} max={targets.length} label="Clubs done" /></div>
      ) : targets.length ? (
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-sm font-semibold leading-5">{plural(targets.length, "club")}</p>
          <ul className="mt-1 max-h-40 overflow-y-auto text-sm leading-6 text-muted-foreground">{targets.map((c) => <li key={c.clubId}>{c.name}</li>)}</ul>
        </div>
      ) : <p className="text-sm leading-5 text-muted-foreground">No clubs match.</p>}
    </OwnerDialog>
  )
}
