"use client"

import { useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { EventImageUploader } from "@/components/events/event-image-uploader"
import { Button } from "@/components/ui/button"
import { Form } from "@/components/ui/form"
import { Label } from "@/components/ui/label"
import { apiClient, type OtoMyApplication, type OtoOrganizer, type OtoReceipt } from "@/lib/api"
import { getUserTimezone } from "@/lib/timezone"
import { feeHandlingLabel } from "./oto-format"
import { plainOptions, SelectField, TextField } from "./oto-form-fields"
import { CURRENCIES, formDefaults, otoFormSchema, toPayload, TYPE_GROUPS, type OtoFormOutput, type OtoFormValues } from "./oto-form-schema"
import { OrganizerFields } from "./oto-organizer-fields"
import { OtoCard, outlineButton } from "./oto-ui"

const FEE_OPTIONS = [{ options: ["pass_to_buyer", "absorb"].map((value) => ({ value, label: feeHandlingLabel(value) })) }]
const grid = "grid gap-4 sm:grid-cols-2"

interface Props {
  /** null for a new application. */
  application: OtoMyApplication | null
  organizer: OtoOrganizer | null
  hasLiveEvents: boolean
  onSaved: (receipt: OtoReceipt) => void
  onCancel: () => void
}

export function OtoApplicationForm({ application, organizer, hasLiveEvents, onSaved, onCancel }: Props) {
  const form = useForm<OtoFormValues, unknown, OtoFormOutput>({
    resolver: zodResolver(otoFormSchema),
    defaultValues: formDefaults(application, organizer),
  })
  const [cover, setCover] = useState<File | null>(null)
  const [savedCover, setSavedCover] = useState(application?.event.eventImage)
  const [error, setError] = useState<string | null>(null)
  // Kept so that fixing a refused submission doesn't upload the same picture twice.
  const uploaded = useRef<{ file: File; key: string } | null>(null)

  const live = application?.status === "approved" || application?.status === "flagged"
  const { isSubmitting } = form.formState
  const [listingType, category] = form.watch("type").split(":")
  const publishesNow =
    !application &&
    !form.watch("organizer") &&
    organizer?.trustStatus === "trusted" &&
    Boolean(organizer.identityVerifiedAt && organizer.payoutVerifiedAt) &&
    organizer.eventAccess.includes(category)

  const coverKey = async (): Promise<string | null | undefined> => {
    if (!cover) return application?.event.eventImage && !savedCover ? null : undefined
    if (uploaded.current?.file !== cover) {
      const res = await apiClient.uploadOtoImage(cover)
      if (!res.success || !res.data) throw new Error(res.message || res.error || "The cover image could not be uploaded")
      uploaded.current = { file: cover, key: res.data.key }
    }
    return uploaded.current.key
  }

  const submit = async (values: OtoFormOutput) => {
    setError(null)
    try {
      const payload = toPayload(values, await coverKey())
      const res = application
        ? await apiClient.updateOtoApplication(application._id, payload)
        : await apiClient.submitOtoApplication(payload)
      if (!res.success || !res.data) throw new Error(res.message || res.error || "That did not go through. Try again.")
      onSaved(res.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not go through. Try again.")
    }
  }

  const action = live ? "Save changes" : application ? "Resubmit application" : publishesNow ? "Publish event" : "Submit application"
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="flex max-w-[860px] flex-col gap-[22px]">
        <OtoCard title="Event overview">
          <SelectField
            name="type"
            label="Event type"
            placeholder="Choose a type"
            groups={TYPE_GROUPS}
            disabled={live}
            hint={live ? "The type cannot change after approval." : "Donations are not available to one-time organizers."}
          />
          <TextField name="title" label="Title" />
          <TextField name="description" label="Description" rows={5} hint="Say what happens, what the ticket includes and who can come." />
          <div className="space-y-2">
            <Label>Cover image (optional)</Label>
            <div className="max-w-md">
              <EventImageUploader
                value={cover}
                onChange={(file) => { setCover(file); if (!file) setSavedCover(undefined) }}
                existingImageUrl={savedCover}
                title="Click or drag to upload a cover"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </OtoCard>

        <OtoCard title="Date and place">
          <div className={grid}>
            <TextField name="startTime" label="Starts" type="datetime-local" hint={`Your time zone: ${getUserTimezone()}`} />
            <TextField name="endTime" label="Ends (optional)" type="datetime-local" />
            {listingType === "activity" && (
              <TextField name="scheduleNote" label="Schedule (optional)" placeholder="Weekly, Fridays 7 PM" className="sm:col-span-2" />
            )}
            <TextField name="venue" label="Venue" placeholder="Name and full address" className="sm:col-span-2" />
          </div>
        </OtoCard>

        <OtoCard title="Tickets">
          <div className={grid}>
            <TextField name="ticketPrice" label="Ticket price" inputMode="decimal" hint="Enter 0 for a free event." />
            <SelectField name="currency" label="Currency" groups={plainOptions(CURRENCIES)} disabled={live} hint={live ? "The currency cannot change after approval." : undefined} />
            <TextField name="maxAttendees" label="Capacity" inputMode="numeric" />
            <SelectField name="feeHandlingType" label="Fees" groups={FEE_OPTIONS} hint="Platform 6% + 18% GST, payment gateway 2% + 18% GST." />
          </div>
          <p className="text-sm text-muted-foreground">Ticket sales close when the event starts. Buyers can get a refund until 24 hours before that.</p>
        </OtoCard>

        <OrganizerFields saved={organizer} hasLiveEvents={hasLiveEvents} />

        {error && <p role="alert" className="text-sm font-semibold text-[hsl(var(--oto-error))]">{error}</p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className={outlineButton} disabled={isSubmitting} onClick={onCancel}>Cancel</Button>
          <Button type="submit" className="font-semibold" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
            {action}
          </Button>
        </div>
      </form>
    </Form>
  )
}
