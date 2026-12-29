"use client"

import { useCallback, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { LoadError, OtoButton, OtoCard, OtoTag } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { DecisionBar, OwnerPage } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { ListSkeleton, PageHead, Spinner } from "@/components/owner/parts"
import { apiClient, type ApiResponse, type Club } from "@/lib/api"
import { CLUB_FEATURE_KEYS, FEATURE_DEPENDENCIES, type ClubFeatureKey } from "@/lib/clubFeatures"
import { TextField } from "./club-fields"
import { asDecision, CLUB_STATUSES, digits, problem, statusTag } from "./club-utils"
import { SwitchRow } from "./create-club-dialog"
import { FeatureRow } from "./feature-row"
import { BILLING, changesOf, FEATURE_GROUPS, FEATURE_TOTAL, featuresSchema, initialValues, list, MATRIX_HREF, options, TIERS, type FeatureValues, type MatrixClub } from "./matrix-utils"
import { Pick } from "./pick"

type Props = { club: MatrixClub; labels: Record<string, string>; onSaved: () => Promise<void> }
const back = { href: MATRIX_HREF, label: "Service Matrix" }

export function ClubFeatures(props: Props) {
  const { club, onSaved } = props
  // The matrix leaves out Require approval; the club has it.
  const { data, error, load } = useLoad(useCallback(() => apiClient.getClubById(club.clubId), [club.clubId]))
  const [saves, setSaves] = useState(0)
  if (!data) return <OwnerPage><PageHead title={club.name} back={back} />{error ? <LoadError message={error} onRetry={load} /> : <ListSkeleton />}</OwnerPage>
  // A new key starts the form again from what was saved.
  return <FeaturesForm key={saves} {...props} settings={data.settings} onSaved={async () => { await Promise.all([onSaved(), load()]); setSaves((n) => n + 1) }} />
}

function FeaturesForm({ club, labels, settings, onSaved }: Props & { settings: Club["settings"] }) {
  const [before] = useState(() => initialValues(club, settings))
  const { control, handleSubmit, watch, reset, formState: { isSubmitting: busy } } = useForm<FeatureValues>({ resolver: zodResolver(featuresSchema), defaultValues: before })
  const now = watch()
  const changes = changesOf(before, now, club, labels)
  const { ask, dialog } = useDecision(onSaved)

  const send = async (values: FeatureValues): Promise<ApiResponse> => {
    const { patch, clubUpdate } = changesOf(before, values, club, labels)
    // Both can be sent again safely, so a failure half way is repaired by saving again.
    if (Object.keys(clubUpdate).length) {
      const res = await apiClient.updateClub(club.clubId, clubUpdate)
      if (!res.success) return res
    }
    return Object.keys(patch).length ? apiClient.patchClubFeatures(club.clubId, { ...patch, reasonCode: "service_matrix_edit" }) : { success: true }
  }

  const submit = async (values: FeatureValues) => {
    const { off } = changesOf(before, values, club, labels)
    if (off.length) {
      const are = off.length === 1 ? "is" : "are"
      return ask({
        title: `Hide ${off.length === 1 ? off[0] : `${off.length} features`}?`,
        text: `${list(off)} will be hidden for ${club.name}'s members and admins. Their data is kept and comes back if you switch them on again.`,
        confirm: "Save changes",
        done: `Saved. ${list(off)} ${are} hidden for this club.`,
        run: () => send(values).then(asDecision),
      })
    }
    const res = await send(values)
    if (!res.success) return void toast.error(problem(res, "The changes were not saved"))
    toast.success(`Saved changes for ${club.name}`)
    await onSaved()
  }

  /** Some features need another one: that one cannot go off first. */
  const blocked = (key: ClubFeatureKey) => {
    const needing = (FEATURE_DEPENDENCIES[key] ?? []).filter((k) => now.flags[k]).map((k) => labels[k])
    if (needing.length) toast.error(`${labels[key]} can't be switched off while ${list(needing)} is on. Switch that off first.`)
    return needing.length > 0
  }

  const on = CLUB_FEATURE_KEYS.filter((k) => now.flags[k]).length
  const select = (name: "status" | "billing_tier" | "billing_status", label: string, items: { value: string; label: string }[]) => (
    <Controller control={control} name={name} render={({ field }) => (
      <Pick label={label} value={field.value} onChange={field.onChange} options={items.some((o) => o.value === field.value) ? items : [...items, ...options([field.value])]} />
    )} />
  )

  // The pop-up sits outside the form: its own submit would bubble up to this one.
  return (
    <>
      <form onSubmit={handleSubmit(submit)} noValidate className="contents">
        <OwnerPage footer={
          <DecisionBar text={changes.total ? `${changes.total} unsaved ${changes.total === 1 ? "change" : "changes"}: ${changes.text}.` : "No unsaved changes. Feature and fee changes are logged in Audit Logs."}>
            <OtoButton type="button" tone="secondary" disabled={busy || !changes.total} onClick={() => reset(before)}>Cancel</OtoButton>
            <OtoButton type="submit" disabled={busy || !changes.total}>{busy && <Spinner />}Save changes</OtoButton>
          </DecisionBar>
        }>
          <PageHead title={club.name} back={back} tag={<OtoTag {...statusTag(club.status)} />} subtitle={`${on} of ${FEATURE_TOTAL} features on${changes.total ? ` (${changes.total} unsaved)` : ""} · platform fee ${club.platformFeePercent}%`} />
          <OtoCard title="Contract terms">
            <div className="grid gap-3.5 md:grid-cols-3">
              {select("status", "Status", CLUB_STATUSES)}
              <TextField control={control} name="maxMembers" label="Maximum members" inputMode="numeric" format={digits} />
              <TextField control={control} name="platformFeePercent" label="Platform fee (%)" inputMode="decimal" />
              {select("billing_tier", "Plan", options(TIERS))}
              {select("billing_status", "Billing status", options(BILLING))}
            </div>
            <Controller control={control} name="requireApproval" render={({ field }) => <SwitchRow label="Require approval" hint="New members wait for an admin to approve them" checked={field.value} onChange={field.onChange} />} />
          </OtoCard>
          <div className="gap-3 md:columns-2 md:gap-3">
            {FEATURE_GROUPS.map((group) => (
              <OtoCard key={group.title} title={group.title} className="mb-3 break-inside-avoid">
                <ul className="divide-y">{group.keys.map((key) => <FeatureRow key={key} feature={key} label={labels[key]} control={control} blocked={blocked} />)}</ul>
              </OtoCard>
            ))}
          </div>
        </OwnerPage>
      </form>
      {dialog}
    </>
  )
}
