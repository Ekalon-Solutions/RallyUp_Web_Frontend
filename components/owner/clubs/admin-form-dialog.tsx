"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { firstName } from "@/components/oto/oto-format"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { apiClient, type Admin } from "@/lib/api"
import { PhoneField, TextField } from "./club-fields"
import { digits, emailRule, PHONE_HINT, phoneRule, problem } from "./club-utils"

const schema = z.object({ name: z.string().trim().min(1, "Name is required"), email: emailRule, phoneNumber: phoneRule, countryCode: z.string() })
type Values = z.infer<typeof schema>

/** Adds a new admin, or edits `admin`. */
export function AdminFormDialog({ clubId, admin, onClose, onSaved }: { clubId: string; admin?: Admin; onClose: () => void; onSaved: () => void }) {
  const { control, handleSubmit, formState: { isSubmitting: busy } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: admin?.name ?? "", email: admin?.email ?? "", phoneNumber: digits(admin?.phoneNumber ?? ""), countryCode: admin?.countryCode || "+91" },
  })
  const [error, setError] = useState<string | null>(null)

  const submit = async (values: Values) => {
    setError(null)
    // No role on an edit: sending one would change it.
    const res = admin ? await apiClient.updateStaffForClub(clubId, admin._id, values) : await apiClient.createStaffForClub(clubId, { ...values, role: "admin" })
    if (!res.success) return setError(problem(res, admin ? "Failed to save" : "Failed to create admin"))
    toast.success(admin ? `${values.name} saved` : `${values.name} added as Admin`)
    onSaved()
  }

  return (
    <OwnerDialog
      title={!admin ? "Create a new admin" : admin.name.startsWith("Super Admin - ") ? "Edit the Super Admin's details" : `Edit ${firstName(admin.name)}'s details`}
      description={admin ? "Sign-in codes go to this email and phone from now on, for every club they manage." : "They are added as an Admin and sign in with a one-time code. The Super Admin then sets their permissions."}
      busy={busy}
      onClose={onClose}
      onSubmit={handleSubmit(submit)}
      footer={<>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton type="submit" disabled={busy}>{busy && <Spinner />}{admin ? "Save" : "Add admin"}</OtoButton>
      </>}
    >
      <TextField control={control} name="name" label="Full name" />
      <TextField control={control} name="email" label="Email" type="email" />
      <PhoneField control={control} name="phoneNumber" codeName="countryCode" label="Phone" hint={PHONE_HINT} />
      {error && <Notice role="alert" icon="alert" tone="error" title={admin ? "Not saved" : "The admin was not added"}>{error}</Notice>}
    </OwnerDialog>
  )
}
