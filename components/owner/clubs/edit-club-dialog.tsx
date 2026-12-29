"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { apiClient, type Club } from "@/lib/api"
import { ClubFields } from "./club-fields"
import { clubSchema, digits, problem, type ClubValues } from "./club-utils"

export function EditClubDialog({ club, onClose, onSaved }: { club: Club; onClose: () => void; onSaved: () => void }) {
  const form = useForm<ClubValues>({
    resolver: zodResolver(clubSchema),
    defaultValues: {
      name: club.name ?? "", slug: club.slug ?? "", description: club.description ?? "", website: club.website ?? "",
      contactEmail: club.contactEmail ?? "", contactPhone: digits(club.contactPhone ?? ""),
      address: { street: club.address?.street ?? "", city: club.address?.city ?? "", state: club.address?.state ?? "", zipCode: club.address?.zipCode ?? "", country: club.address?.country ?? "" },
    },
  })
  const [error, setError] = useState<string | null>(null)
  const busy = form.formState.isSubmitting

  const submit = async ({ slug, ...values }: ClubValues) => {
    setError(null)
    // An empty slug keeps the current one.
    const res = await apiClient.updateClub(club._id, slug ? { ...values, slug } : values)
    if (res.success) {
      toast.success(`${values.name} saved`)
      return onSaved()
    }
    if ((res.data as { suggestedSlug?: string } | undefined)?.suggestedSlug !== undefined) form.setError("slug", { message: problem(res, "This slug is taken") }, { shouldFocus: true })
    else setError(problem(res, "Failed to update club"))
  }

  return (
    <OwnerDialog
      title={`Edit ${club.name}`}
      width="lg"
      busy={busy}
      onClose={onClose}
      onSubmit={form.handleSubmit(submit)}
      footer={<>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton type="submit" disabled={busy}>{busy && <Spinner />}Save changes</OtoButton>
      </>}
    >
      <ClubFields control={form.control} slugHint="Changing it changes the club's web address." />
      <Notice icon="clock" title="Contract terms are in Service Matrix">Change the status, Require approval, maximum members and the platform fee there. Change the Super Admin in Manage admins.</Notice>
      {error && <Notice role="alert" icon="alert" tone="error" title="Not saved">{error}</Notice>}
    </OwnerDialog>
  )
}
