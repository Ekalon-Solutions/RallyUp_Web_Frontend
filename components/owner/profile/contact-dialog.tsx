"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { CountryCodeSelect } from "@/components/country-code-select"
import { OtoButton } from "@/components/oto/oto-ui"
import { Field, OwnerDialog, Spinner } from "@/components/owner/parts"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/auth-context"
import { CodeStep } from "./code-step"
import { confirmCode, sendCode, type ContactKind, type ContactTarget } from "./contact-codes"

const schemas = {
  email: z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email"), phoneNumber: z.string(), countryCode: z.string() }),
  phone: z.object({ email: z.string(), phoneNumber: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^\d{9,15}$/, "Enter 9 to 15 digits")), countryCode: z.string() }),
  verify: z.object({ email: z.string(), phoneNumber: z.string(), countryCode: z.string() }),
}
const TITLES: Record<ContactKind, string> = { email: "Change email", phone: "Change phone", verify: "Verify your phone" }
const DONE: Record<ContactKind, string> = { email: "Email changed", phone: "Phone changed", verify: "Phone verified" }

/** New email or phone, then the code sent to it. `verify` sends one to the number already saved. */
export function ContactDialog({ kind, current, onClose }: { kind: ContactKind; current: Required<ContactTarget>; onClose: () => void }) {
  const { updateProfile, checkAuth } = useAuth()
  const [sent, setSent] = useState<{ target: ContactTarget; session?: string } | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schemas[kind]),
    defaultValues: { email: "", phoneNumber: kind === "verify" ? current.phoneNumber : "", countryCode: current.countryCode },
  })
  const isPhone = kind !== "email"
  const field = isPhone ? "phoneNumber" : "email"
  const number = `${current.countryCode} ${current.phoneNumber}`

  const send = handleSubmit(async ({ email, phoneNumber, countryCode }) => {
    const target = isPhone ? { phoneNumber, countryCode } : { email }
    try {
      setSent({ target, session: await sendCode(kind, target) })
    } catch (e) {
      setError(field, { message: e instanceof Error ? e.message : "The code could not be sent. Try again." })
    }
  })

  if (sent) {
    const { target, session } = sent
    return (
      <CodeStep
        to={isPhone ? `${target.countryCode} ${target.phoneNumber}` : target.email!}
        isPhone={isPhone}
        onBack={() => setSent(null)}
        onClose={onClose}
        onResend={async (delivery) => { const next = await sendCode(kind, target, delivery, true); setSent({ target, session: next ?? session }) }}
        onConfirm={async (code) => {
          await confirmCode(kind, target, code, session, updateProfile)
          await checkAuth()
          toast.success(DONE[kind])
          onClose()
        }}
      />
    )
  }

  return (
    <OwnerDialog
      title={TITLES[kind]}
      description={kind === "verify" ? `We will send a 6-digit code by WhatsApp to ${number}.` : undefined}
      busy={isSubmitting}
      onClose={onClose}
      onSubmit={send}
      footer={<><OtoButton type="button" tone="secondary" disabled={isSubmitting} onClick={onClose}>Cancel</OtoButton><OtoButton type="submit" disabled={isSubmitting}>{isSubmitting && <Spinner />}Send code</OtoButton></>}
    >
      {kind === "verify" && errors.phoneNumber && <p role="alert" className="text-sm leading-5 text-[hsl(var(--oto-error))]">{errors.phoneNumber.message}</p>}
      {kind === "email" && (
        <>
          <Field label="Current email">{(p) => <Input {...p} value={current.email} readOnly disabled />}</Field>
          <Field label="New email" hint="We will send a 6-digit code to the new email. Your current email keeps working until the new one is confirmed." error={errors.email?.message}>{(p) => <Input {...p} type="email" autoComplete="email" {...register("email")} />}</Field>
        </>
      )}
      {kind === "phone" && (
        <>
          <Field label="Current phone">{(p) => <Input {...p} value={number} readOnly disabled />}</Field>
          <Field label="New phone" hint="We will send a 6-digit code by WhatsApp to the new number. You sign in with this number from then on." error={errors.phoneNumber?.message}>
            {(p) => (
              <div className="flex gap-2">
                <Controller control={control} name="countryCode" render={({ field: f }) => <CountryCodeSelect value={f.value} onValueChange={f.onChange} className="w-24 shrink-0" />} />
                <Input {...p} type="tel" inputMode="tel" autoComplete="tel-national" className="min-w-0 flex-1" {...register("phoneNumber")} />
              </div>
            )}
          </Field>
        </>
      )}
    </OwnerDialog>
  )
}
