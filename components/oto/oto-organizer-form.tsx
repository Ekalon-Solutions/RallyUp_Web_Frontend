"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm, useFormContext } from "react-hook-form"
import { Checkbox } from "@/components/ui/checkbox"
import { Form, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { apiClient, type OtoOrganizer } from "@/lib/api"
import { plainOptions, SelectField, TextField } from "./oto-form-fields"
import { RUN_OPTIONS } from "./oto-form-schema"
import { bankCodeLabel, COUNTRIES, organizerDefaults, organizerFormSchema, toOrganizerInput, type OrganizerFormOutput, type OrganizerFormValues } from "./oto-organizer-schema"
import { Notice, OtoButton, OtoCard } from "./oto-ui"

const DOCUMENTS = [{ options: [{ value: "government_id", label: "Government ID" }, { value: "passport", label: "Passport" }] }]
const grid = "grid gap-4 sm:grid-cols-2"

function RunField() {
  const { control } = useFormContext()
  return (
    <FormField
      control={control}
      name="wantsToRun"
      render={({ field }) => (
        <FormItem>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">What do you want to run?</legend>
            <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
              {RUN_OPTIONS.map(({ value, label }, i) => (
                <label key={value} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
                  <Checkbox
                    ref={i === 0 ? field.ref : undefined}
                    checked={field.value.includes(value)}
                    onCheckedChange={(on) => field.onChange(on ? [...field.value, value] : field.value.filter((v: string) => v !== value))}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

/** Asks to become an organizer, asks again after a rejection, or changes the details of an approved one. */
export function OtoOrganizerForm({ saved, hasLiveEvents, onSaved, onCancel }: { saved: OtoOrganizer | null; hasLiveEvents: boolean; onSaved: () => void; onCancel: () => void }) {
  const form = useForm<OrganizerFormValues, unknown, OrganizerFormOutput>({ resolver: zodResolver(organizerFormSchema), defaultValues: organizerDefaults(saved) })
  const [error, setError] = useState<string | null>(null)
  const { isSubmitting } = form.formState
  const approved = saved?.status === "approved" || saved?.status === "flagged"

  const submit = async (values: OrganizerFormOutput) => {
    setError(null)
    const res = await apiClient.saveOtoOrganizer(toOrganizerInput(values))
    if (res.success) onSaved()
    else setError(res.message || res.error || "That did not go through. Try again.")
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="flex max-w-[860px] flex-col gap-4">
        <OtoCard title="About you">
          <div className={grid}>
            <TextField name="city" label="City" autoComplete="address-level2" />
            <SelectField name="country" label="Country" groups={plainOptions(COUNTRIES)} />
            <TextField name="clubOrTeam" label="Club, team or group (optional)" autoComplete="organization" />
            <SelectField name="identityDocument" label="ID document" groups={DOCUMENTS} hint="Keep it ready. Our team asks to see it before approving." />
          </div>
        </OtoCard>
        <OtoCard title="Your events">
          <RunField />
          <TextField name="firstEventIdea" label="Your first event idea (optional)" rows={3} placeholder="What, where and for how many people" />
          <TextField name="links" label="Links (optional)" rows={3} placeholder="https://instagram.com/yourgroup" hint="Up to 5 pages that show who you are. One per line." />
        </OtoCard>
        <OtoCard title="Payout account">
          <p className="text-sm leading-5 text-muted-foreground">Ticket money is paid here. We store the account number encrypted and only ever show its last 4 digits.</p>
          {hasLiveEvents && <Notice icon="alert" tone="warning" title="You have live events">Changing payout details pauses ticket sales on them until our team checks the new account.</Notice>}
          <div className={grid}>
            <SelectField name="payoutCountry" label="Bank country" groups={plainOptions(COUNTRIES)} />
            <TextField name="accountHolder" label="Account holder" autoComplete="off" hint="As written on your ID." />
            <TextField name="bankName" label="Bank (optional)" autoComplete="off" />
            <TextField name="routingCode" label={bankCodeLabel(form.watch("payoutCountry"))} autoComplete="off" />
            <TextField
              name="accountNumber"
              label="Account number or IBAN"
              autoComplete="off"
              hint={saved ? `Enter it again to save. On file: ••••${saved.payout.accountLast4}` : undefined}
              className="sm:col-span-2"
            />
          </div>
        </OtoCard>
        {error && <Notice role="alert" icon="alert" tone="error" title="Not saved">{error}</Notice>}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <OtoButton type="button" tone="secondary" disabled={isSubmitting} onClick={onCancel}>Cancel</OtoButton>
          <OtoButton type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {approved ? "Save changes" : saved ? "Ask again" : "Send request"}
          </OtoButton>
        </div>
      </form>
    </Form>
  )
}
