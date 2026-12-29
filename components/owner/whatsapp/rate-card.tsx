"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { OtoButton, OtoCard } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { Input } from "@/components/ui/input"
import { apiClient, type WhatsAppConfig } from "@/lib/api"
import { Field } from "../parts"
import { outcome, rate as money } from "./format"

const schema = z.object({
  rate: z.string().trim().regex(/^\d{1,4}(\.\d{1,4})?$/, "Enter an amount, such as 0.88").refine((v) => Number(v) > 0, "Enter more than 0"),
})

export function RateCard({ current, onSaved }: { current: number; onSaved: (config: WhatsAppConfig) => void }) {
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), values: { rate: String(current ?? "") } })
  const { ask, dialog } = useDecision(() => {})

  const submit = form.handleSubmit((values) => {
    const next = Number(values.rate)
    if (next === current) return form.setError("rate", { message: "That is the rate already" })
    ask({
      title: "Change the marketing rate?",
      text: `From ${money(current)} to ${money(next)} per marketing message, plus GST. A month is billed at the rate set when its billing runs, so this covers every message in the months not billed yet.`,
      confirm: "Change rate",
      done: `Marketing rate saved: ${money(next)} a message.`,
      run: async () => {
        const res = await apiClient.updateWhatsAppConfig({ marketingRatePerMessage: next })
        if (res.success && res.data) onSaved(res.data.config)
        return outcome(res)
      },
    })
  })

  return (
    <OtoCard title="Marketing rate">
      <form noValidate onSubmit={submit} className="space-y-2.5">
        <Field label="Rate per marketing message (₹)" hint="Plus 18% GST. Admin status cards show a new rate on their next load." error={form.formState.errors.rate?.message}>
          {(ids) => <Input {...ids} {...form.register("rate")} inputMode="decimal" autoComplete="off" />}
        </Field>
        <OtoButton type="submit" small>Save rate</OtoButton>
      </form>
      {dialog}
    </OtoCard>
  )
}
