"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { apiClient, type WhatsAppBillingInvoice } from "@/lib/api"
import { Field, OwnerDialog, Spinner } from "../parts"
import { rupees } from "./format"

const schema = (total: number) => z.object({
  type: z.enum(["credit", "debit"]),
  amount: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount, such as 250.50").refine((v) => Number(v) > 0, "Enter more than 0"),
  reason: z.string().trim().min(1, "Enter a reason"),
  // The API also counts the notes already made against this invoice.
}).refine((v) => v.type === "debit" || Number(v.amount) <= total, { path: ["amount"], message: `A credit cannot be more than ${rupees(total)}` })
type Values = z.infer<ReturnType<typeof schema>>

export function NoteDialog({ invoice, onClose, onSaved }: { invoice: WhatsAppBillingInvoice; onClose: () => void; onSaved: () => void }) {
  const [failure, setFailure] = useState<string | null>(null)
  const { register, control, handleSubmit, formState: { errors, isSubmitting: busy } } = useForm<Values>({ resolver: zodResolver(schema(invoice.totalAmount)), defaultValues: { type: "credit", amount: "", reason: "" } })

  const save = async ({ type, amount, reason }: Values) => {
    setFailure(null)
    const res = await apiClient.createWhatsAppInvoiceNote(invoice._id, { type, amount: Number(amount), reason })
    if (!res.success) return setFailure(res.error || "The connection dropped before it was saved. Check the invoice's notes, then try again.")
    toast.success(`${type === "credit" ? "Credit" : "Debit"} note added.`)
    onSaved()
  }

  return (
    <OwnerDialog
      title="Credit or debit note"
      description={`${invoice.invoiceNumber} · ${invoice.clubName || invoice.clubId} · ${rupees(invoice.totalAmount)}. A note cannot be changed later.`}
      busy={busy}
      onClose={onClose}
      onSubmit={handleSubmit(save)}
      footer={<><OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton><OtoButton type="submit" disabled={busy}>{busy && <Spinner />}Add note</OtoButton></>}
    >
      <Field label="Type" error={errors.type?.message}>
        {(ids) => (
          <Controller control={control} name="type" render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
              <SelectTrigger {...ids} ref={field.ref} onBlur={field.onBlur}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="credit">Credit: the club owes less</SelectItem>
                <SelectItem value="debit">Debit: the club owes more</SelectItem>
              </SelectContent>
            </Select>
          )} />
        )}
      </Field>
      <Field label="Amount (₹)" error={errors.amount?.message}>
        {(ids) => <Input {...ids} {...register("amount")} disabled={busy} inputMode="decimal" autoComplete="off" />}
      </Field>
      <Field label="Reason" error={errors.reason?.message}>
        {(ids) => <Textarea {...ids} {...register("reason")} disabled={busy} />}
      </Field>
      {failure && <Notice role="alert" icon="alert" tone="error" title="That did not go through">{failure}</Notice>}
    </OwnerDialog>
  )
}
