"use client"

import { useCallback, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { Controller, useForm, type Control } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { Icon } from "@/components/nav-icon"
import { OTO_CHANGED } from "@/components/owner/owner-nav"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { OtoDecisionResult } from "@/lib/api"
import { cn } from "@/lib/utils"
import { displayFont, Notice, OtoButton, otoTheme } from "../oto-ui"
import type { Decision, DecisionField, DecisionValues } from "./decisions"

const boxClass = "h-12 rounded-xl border-input bg-transparent px-3.5 text-[15px] md:text-[15px]"

function fieldSchema(f: DecisionField) {
  if (f.kind === "checkbox") return z.boolean().refine((v) => v || !f.required, "Tick this to go on")
  if (f.kind === "percent") return z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a fee, such as 6").refine((v) => Number(v) <= 100, "Enter 100 or less")
  const s = z.string().trim().max(500, "Use 500 characters or fewer")
  return f.required ? s.min(1, "This is required") : s
}

function FieldInput({ field: f, control, disabled }: { field: DecisionField; control: Control<DecisionValues>; disabled: boolean }) {
  const id = `decision-${f.name}`
  return (
    <Controller
      control={control}
      name={f.name}
      render={({ field: { value, onChange, onBlur, ref }, fieldState: { error } }) => {
        const shared = { id, ref, onBlur, disabled, "aria-invalid": Boolean(error), "aria-describedby": error || f.hint ? `${id}-help` : undefined }
        const help = (error || f.hint) && (
          <p id={`${id}-help`} role={error ? "alert" : undefined} className={cn("text-[13px] leading-[18px]", error ? "text-[hsl(var(--oto-error))]" : "text-muted-foreground")}>{error?.message ?? f.hint}</p>
        )
        if (f.kind === "checkbox") {
          return (
            <div className="space-y-1">
              <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-[15px] leading-[22px]">
                <Checkbox {...shared} checked={value === true} onCheckedChange={(v) => onChange(v === true)} className="size-[22px] rounded-[6px] border-input data-[state=checked]:border-primary" />
                {f.label}
              </label>
              {help}
            </div>
          )
        }
        return (
          <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-semibold leading-5">{f.label}</label>
            {f.kind === "select" ? (
              <Select value={String(value)} onValueChange={onChange} disabled={disabled}>
                <SelectTrigger {...shared} className={boxClass}><SelectValue /></SelectTrigger>
                <SelectContent className={cn(otoTheme, "rounded-xl")}>
                  {f.options?.map((o) => <SelectItem key={o} value={o} className="min-h-10 text-[15px]">{o}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : f.kind === "textarea" ? (
              <Textarea {...shared} value={String(value)} onChange={onChange} placeholder={f.placeholder} className={cn(boxClass, "h-[88px] resize-none py-3")} />
            ) : (
              <Input {...shared} value={String(value)} onChange={onChange} placeholder={f.placeholder} inputMode={f.kind === "percent" ? "decimal" : undefined} autoComplete="off" className={boxClass} />
            )}
            {help}
          </div>
        )
      }}
    />
  )
}

function DecisionDialog({ decision, onClose, onDone }: { decision: Decision; onClose: () => void; onDone: () => void }) {
  const fields = decision.fields ?? []
  const form = useForm<DecisionValues>({
    resolver: zodResolver(z.object(Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)])))),
    defaultValues: Object.fromEntries(fields.map((f) => [f.name, f.initial ?? (f.kind === "checkbox" ? false : "")])),
  })
  const [error, setError] = useState<string | null>(null)
  const busy = form.formState.isSubmitting

  const submit = async (values: DecisionValues) => {
    setError(null)
    const res = await decision.run(values)
    if (res.success) {
      toast.success(decision.done)
      report(res.data)
      onDone()
    } else if (res.status === 409) {
      // Someone else decided, or it changed meanwhile: close this and show the current version.
      toast.error(res.message || res.error || "This changed meanwhile. Check it again.")
      onDone()
    } else {
      setError(res.message || res.error || "The connection dropped before it was saved. Try again.")
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent hideCloseButton className={cn(otoTheme, "w-[calc(100vw-2rem)] max-w-[480px] gap-0 rounded-3xl bg-background p-0 sm:rounded-3xl sm:p-0")}>
        <form onSubmit={form.handleSubmit(submit)} noValidate>
          <div className="flex flex-col gap-3.5 px-6 py-[22px]">
            <div className="flex items-start gap-3">
              <DialogTitle className={cn(displayFont, "flex-1 text-[28px] leading-[30px] tracking-normal [overflow-wrap:anywhere]")}>{decision.title}</DialogTitle>
              <DialogClose disabled={busy} aria-label="Close" className="rounded-[6px] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"><Icon name="x" className="size-6" /></DialogClose>
            </div>
            <DialogDescription className="text-[15px] leading-[22px] [overflow-wrap:anywhere]">{decision.text}</DialogDescription>
            {fields.map((f) => <FieldInput key={f.name} field={f} control={form.control} disabled={busy} />)}
            {error && <Notice role="alert" icon="alert" tone="error" title="That did not go through">{error}</Notice>}
          </div>
          <div className="flex justify-end gap-2.5 border-t px-6 py-3.5 max-sm:[&>*]:flex-1">
            <OtoButton type="button" tone="secondary" onClick={onClose} disabled={busy}>{decision.cancel ?? "Cancel"}</OtoButton>
            <OtoButton type="submit" tone={decision.danger ? "dangerSolid" : "primary"} disabled={busy} className="h-auto min-h-12 whitespace-normal">
              {busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
              {error ? "Try again" : decision.confirm}
            </OtoButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** The parts of a decision that can fail after it was saved. */
export function report(result?: OtoDecisionResult) {
  if (result?.emailSent === false) toast.warning("The email to the organizer could not be sent")
  if (result?.failedEvents?.length) toast.error(`Not finished for: ${result.failedEvents.join(", ")}. Open the event to try again.`)
  const refunds = result?.refunds
  if (refunds?.error || refunds?.failed) toast.error(refunds.error || `${refunds.failed} refunds did not go through. Use "Retry refunds" on the event.`)
}

/** `ask(decision)` opens the pop-up; `onDone` reloads the page behind it. */
export function useDecision(onDone: () => void) {
  const [decision, setDecision] = useState<Decision | null>(null)
  const close = useCallback(() => setDecision(null), [])
  const dialog = decision && (
    <DecisionDialog
      decision={decision}
      onClose={close}
      onDone={() => { close(); window.dispatchEvent(new Event(OTO_CHANGED)); onDone() }}
    />
  )
  return { ask: setDecision, dialog }
}
