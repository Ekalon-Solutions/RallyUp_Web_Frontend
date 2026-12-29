"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { OtoButton, OtoCard } from "@/components/oto/oto-ui"
import { Spinner } from "@/components/owner/parts"
import { apiClient } from "@/lib/api"
import { TextField } from "./club-fields"
import { digits, problem } from "./club-utils"

const schema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_-]{3,}$/, "Use 3 or more letters, numbers, - or _"),
  percentOff: z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number from 1 to 100").refine((v) => Number(v) >= 1 && Number(v) <= 100, "Enter a number from 1 to 100"),
  maxUses: z.string().trim().regex(/^([1-9]\d*)?$/, "Enter 1 or more, or leave it empty"),
  expiresAt: z.string(),
})
type Values = z.infer<typeof schema>

export function WaiverForm({ onCreated }: { onCreated: () => void }) {
  const { control, handleSubmit, reset, setError, formState: { isSubmitting: busy } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { code: "", percentOff: "100", maxUses: "", expiresAt: "" } })

  const create = async ({ code, percentOff, maxUses, expiresAt }: Values) => {
    const res = await apiClient.createFeeWaiver({
      code,
      percentOff: Number(percentOff),
      maxUses: maxUses ? Number(maxUses) : undefined,
      // Valid through the end of that day.
      expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : undefined,
    })
    if (res.status === 409) return setError("code", { message: `${code} already exists. Codes must be unique.` }, { shouldFocus: true })
    if (!res.success) return void toast.error(problem(res, "Failed to create code"))
    toast.success(`Code ${code} created`)
    reset()
    onCreated()
  }

  return (
    <OtoCard title="New code">
      <form onSubmit={handleSubmit(create)} noValidate className="flex flex-col gap-3.5">
        <TextField control={control} name="code" label="Code" placeholder="CSR-2027" format={(v) => v.toUpperCase()} hint="Letters, numbers and hyphens. Clubs type this exactly." />
        <TextField control={control} name="percentOff" label="Platform fee off (%)" inputMode="decimal" />
        <TextField control={control} name="maxUses" label="Maximum drives (optional)" inputMode="numeric" format={digits} placeholder="Unlimited" hint="Leave empty for no limit." />
        <TextField control={control} name="expiresAt" label="Expires (optional)" type="date" hint="Leave empty for no expiry." />
        <OtoButton type="submit" disabled={busy} className="self-start">{busy && <Spinner />}Create code</OtoButton>
      </form>
    </OtoCard>
  )
}
