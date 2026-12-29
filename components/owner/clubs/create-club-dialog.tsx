"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, type Control } from "react-hook-form"
import { toast } from "sonner"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, SectionTitle, Spinner } from "@/components/owner/parts"
import { Switch } from "@/components/ui/switch"
import { apiClient } from "@/lib/api"
import { ClubFields, grid, PhoneField, TextField } from "./club-fields"
import { newClubSchema, PHONE_HINT, problem, type ClubValues, type NewClubValues } from "./club-utils"

const EMPTY: NewClubValues = {
  name: "", slug: "", description: "", website: "", contactEmail: "", contactPhone: "", countryCode: "+91",
  address: { street: "", city: "", state: "", zipCode: "", country: "" },
  superAdminEmail: "", superAdminPhone: "", superAdminCountryCode: "+91",
  allowPublicRegistration: true, requireApproval: false, maxMembers: "1000", platformFeePercent: "5",
}

export function SwitchRow({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-[22px]">{label}</span>
        {hint && <span className="block text-[13px] leading-[18px] text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
    </label>
  )
}

export function CreateClubDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const form = useForm<NewClubValues>({ resolver: zodResolver(newClubSchema), defaultValues: EMPTY })
  const { control, formState: { isSubmitting: busy } } = form
  const [error, setError] = useState<string | null>(null)
  const [suggested, setSuggested] = useState<string | null>(null)

  const submit = async ({ allowPublicRegistration, requireApproval, maxMembers, platformFeePercent, ...club }: NewClubValues) => {
    setError(null)
    setSuggested(null)
    // A variable, not a literal: the API also takes the slug and the contact's country code.
    const payload = { ...club, settings: { allowPublicRegistration, requireApproval, maxMembers: Number(maxMembers) }, platformFeePercent: Number(platformFeePercent) }
    const res = await apiClient.createClub(payload)
    if (res.success) {
      toast.success(`${club.name} created`)
      return onCreated()
    }
    const slug = (res.data as { suggestedSlug?: string | null } | undefined)?.suggestedSlug
    if (slug === undefined) return setError(problem(res, "Failed to create club"))
    setSuggested(slug)
    form.setError("slug", { message: problem(res, "This slug is taken") }, { shouldFocus: true })
  }

  return (
    <OwnerDialog
      title="Create a club"
      description="The club and its Super Admin are created together."
      width="lg"
      busy={busy}
      onClose={onClose}
      onSubmit={form.handleSubmit(submit)}
      footer={<>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton type="submit" disabled={busy}>{busy && <Spinner />}Create club</OtoButton>
      </>}
    >
      <ClubFields
        control={control as unknown as Control<ClubValues>}
        slugHint="Lowercase letters, numbers and hyphens."
        phone={<PhoneField control={control} name="contactPhone" codeName="countryCode" label="Contact phone" hint={PHONE_HINT} />}
      />
      {suggested && (
        <OtoButton type="button" tone="secondary" small className="self-start" onClick={() => { form.setValue("slug", suggested, { shouldValidate: true }); setSuggested(null) }}>Use {suggested}</OtoButton>
      )}
      <SectionTitle>Super Admin</SectionTitle>
      <div className={grid}>
        <TextField control={control} name="superAdminEmail" label="Email" type="email" hint="They sign in with a one-time code sent here or to their phone." />
        <PhoneField control={control} name="superAdminPhone" codeName="superAdminCountryCode" label="Phone" hint={PHONE_HINT} />
      </div>
      <SectionTitle>Contract terms</SectionTitle>
      <Controller control={control} name="allowPublicRegistration" render={({ field }) => <SwitchRow label="Public registration" hint="The club is listed publicly and anyone can ask to join" checked={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="requireApproval" render={({ field }) => <SwitchRow label="Require approval" hint="New members wait for an admin to approve them" checked={field.value} onChange={field.onChange} />} />
      <div className={grid}>
        <TextField control={control} name="maxMembers" label="Maximum members" inputMode="numeric" />
        <TextField control={control} name="platformFeePercent" label="Platform fee (%)" inputMode="decimal" hint="Plus 18% GST. Agreed in the contract." />
      </div>
      {error && <Notice role="alert" icon="alert" tone="error" title="The club was not created">{error}</Notice>}
    </OwnerDialog>
  )
}
