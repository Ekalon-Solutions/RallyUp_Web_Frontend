"use client"

import { useEffect, useState } from "react"
import { OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import type { Delivery } from "./contact-codes"

const WAIT = 60
const link = "font-semibold text-foreground underline underline-offset-2 disabled:opacity-50"

/** Six boxes for the code, with a countdown before a new one can be sent. */
export function CodeStep({ to, isPhone, onBack, onClose, onConfirm, onResend }: { to: string; isPhone: boolean; onBack: () => void; onClose: () => void; onConfirm: (code: string) => Promise<void>; onResend: (delivery?: Delivery) => Promise<void> }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(WAIT)
  const [via, setVia] = useState<Delivery>("whatsapp")

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setError("")
    try { await work() } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again.") } finally { setBusy(false) }
  }
  const resend = (delivery?: Delivery) => run(async () => { await onResend(delivery); setCode(""); setWait(WAIT); if (delivery) setVia(delivery) })

  return (
    <OwnerDialog
      title="Enter the code"
      description={`We sent a 6-digit code ${isPhone ? (via === "sms" ? "by SMS " : "by WhatsApp ") : ""}to ${to}.`}
      busy={busy}
      onClose={onClose}
      onSubmit={(e) => { e.preventDefault(); if (code.length === 6) void run(() => onConfirm(code)) }}
      footer={<><OtoButton type="button" tone="secondary" disabled={busy} onClick={onBack}>Back</OtoButton><OtoButton type="submit" disabled={busy || code.length < 6}>{busy && <Spinner />}Confirm</OtoButton></>}
    >
      <InputOTP maxLength={6} value={code} onChange={setCode} disabled={busy} autoFocus inputMode="numeric" pattern="^[0-9]*$" autoComplete="one-time-code" aria-label="6-digit code" aria-invalid={Boolean(error)}>
        <InputOTPGroup className="gap-2">
          {Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} className="h-[52px] w-11 rounded-xl border border-input text-xl font-semibold first:rounded-l-xl last:rounded-r-xl" />)}
        </InputOTPGroup>
      </InputOTP>
      {error && <p role="alert" className="text-sm leading-5 text-[hsl(var(--oto-error))]">{error}</p>}
      <p className="text-sm leading-5 text-muted-foreground">
        {wait > 0 ? <>Send a new code in 0:{String(wait).padStart(2, "0")}</> : isPhone ? (
          <>Send a new code by <button type="button" className={link} disabled={busy} onClick={() => resend("whatsapp")}>WhatsApp</button> or <button type="button" className={link} disabled={busy} onClick={() => resend("sms")}>SMS</button></>
        ) : <button type="button" className={link} disabled={busy} onClick={() => resend()}>Send a new code</button>}
      </p>
    </OwnerDialog>
  )
}
