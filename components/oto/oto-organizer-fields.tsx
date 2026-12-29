"use client"

import { useFormContext } from "react-hook-form"
import type { OtoOrganizer } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { plainOptions, SelectField, TextField } from "./oto-form-fields"
import { bankCodeLabel, COUNTRIES, organizerDefaults, type OtoFormValues } from "./oto-form-schema"
import { Banner, Field, OtoCard, outlineButton } from "./oto-ui"

const DOCUMENTS = [{ options: [{ value: "government_id", label: "Government ID" }, { value: "passport", label: "Passport" }] }]
const grid = "grid gap-4 sm:grid-cols-2"

/** Shows the details on file until the organizer chooses to change them. */
export function OrganizerFields({ saved, hasLiveEvents }: { saved: OtoOrganizer | null; hasLiveEvents: boolean }) {
  const { watch, setValue, clearErrors } = useFormContext<OtoFormValues>()
  const editing = watch("organizer")
  const setOrganizer = (value: OtoFormValues["organizer"]) => {
    clearErrors("organizer")
    setValue("organizer", value, { shouldDirty: true })
  }

  if (!editing) {
    return (
      <OtoCard title="Your details and payout account">
        {saved && (
          <dl className="flex flex-col gap-2.5">
            <Field label="Country">{saved.country}</Field>
            <Field label="ID document">{saved.identityDocument === "passport" ? "Passport" : "Government ID"}</Field>
            {saved.clubOrTeam && <Field label="Club or team">{saved.clubOrTeam}</Field>}
            <Field label="Account holder">{saved.payout.accountHolder}</Field>
            <Field label="Account number">•••• {saved.payout.accountLast4}</Field>
            <Field label={saved.payout.routingLabel}>{saved.payout.routingCode}</Field>
          </dl>
        )}
        <Button type="button" variant="outline" className={`${outlineButton} w-fit`} onClick={() => setOrganizer(organizerDefaults(saved))}>Change details</Button>
      </OtoCard>
    )
  }

  return (
    <>
      <OtoCard title="About you">
        <div className={grid}>
          <SelectField name="organizer.country" label="Country" groups={plainOptions(COUNTRIES)} />
          <SelectField name="organizer.identityDocument" label="ID document" groups={DOCUMENTS} hint="Keep it ready. Our team may ask to see it during review." />
          <TextField name="organizer.clubOrTeam" label="Club or team (optional)" autoComplete="organization" className="sm:col-span-2" />
        </div>
      </OtoCard>
      <OtoCard title="Payout account">
        <p className="text-sm text-muted-foreground">Ticket money is paid here. We store the account number encrypted and only ever show its last 4 digits.</p>
        {hasLiveEvents && (
          <Banner tone="warning" label="Live events">Changing payout details pauses ticket sales on all your live events until our team checks them.</Banner>
        )}
        <div className={grid}>
          <SelectField name="organizer.payoutCountry" label="Bank country" groups={plainOptions(COUNTRIES)} />
          <TextField name="organizer.accountHolder" label="Account holder" autoComplete="off" />
          <TextField name="organizer.bankName" label="Bank (optional)" autoComplete="off" />
          <TextField name="organizer.routingCode" label={bankCodeLabel(editing.payoutCountry)} autoComplete="off" />
          <TextField
            name="organizer.accountNumber"
            label="Account number or IBAN"
            autoComplete="off"
            hint={saved ? `Enter it again to save changes. On file: •••• ${saved.payout.accountLast4}` : undefined}
            className="sm:col-span-2"
          />
        </div>
        {saved && (
          <Button type="button" variant="outline" className={`${outlineButton} w-fit`} onClick={() => setOrganizer(null)}>Keep saved details</Button>
        )}
      </OtoCard>
    </>
  )
}
