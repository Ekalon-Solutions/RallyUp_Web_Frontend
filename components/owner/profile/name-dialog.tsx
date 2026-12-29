"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { OtoButton } from "@/components/oto/oto-ui"
import { Field, OwnerDialog, Spinner } from "@/components/owner/parts"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/auth-context"

const schema = z.object({ name: z.string().trim().min(1, "Enter your name").max(100, "Use 100 characters or fewer") })

export function NameDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const { updateProfile } = useAuth()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name } })
  const save = handleSubmit(async (values) => {
    const result = await updateProfile(values)
    if (!result.success) return setError("name", { message: result.error || "The name could not be saved. Try again." })
    toast.success("Name saved")
    onClose()
  })
  return (
    <OwnerDialog
      title="Change name"
      busy={isSubmitting}
      onClose={onClose}
      onSubmit={save}
      footer={<><OtoButton type="button" tone="secondary" disabled={isSubmitting} onClick={onClose}>Cancel</OtoButton><OtoButton type="submit" disabled={isSubmitting}>{isSubmitting && <Spinner />}Save</OtoButton></>}
    >
      <Field label="Full name" hint="Shown in the audit log next to everything you do." error={errors.name?.message}>{(p) => <Input {...p} autoComplete="name" {...register("name")} />}</Field>
    </OwnerDialog>
  )
}
