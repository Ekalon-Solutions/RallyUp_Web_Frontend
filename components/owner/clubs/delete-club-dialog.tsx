"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { apiClient, type Club } from "@/lib/api"
import { cn } from "@/lib/utils"
import { problem } from "./club-utils"

const WAIT = 30
const red = "text-[hsl(var(--oto-error))]"

/** Warning first, then a 6-digit code. The API makes, sends and checks the code itself. */
export function DeleteClubDialog({ club, onClose, onDeleted }: { club: Club; onClose: () => void; onDeleted: () => void }) {
  const [otpToken, setOtpToken] = useState<string | null>(null)
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const send = async () => {
    setBusy(true)
    setError(null)
    const res = await apiClient.generateClubDeletionOTP({ clubId: club._id, action: "delete" })
    setBusy(false)
    if (!res.success || !res.data?.otpToken) return setError(problem(res, "The code could not be sent. Try again."))
    setOtpToken(res.data.otpToken)
    setCode("")
    setWait(WAIT)
  }

  const remove = async () => {
    if (!otpToken || code.length < 6) return
    setBusy(true)
    setError(null)
    const res = await apiClient.deleteClubWithOTP({ clubId: club._id, otpToken, otp: code })
    setBusy(false)
    if (res.success) {
      toast.success(`${club.name} deleted`)
      return onDeleted()
    }
    const left = (res.data as { remainingAttempts?: number } | undefined)?.remainingAttempts
    setError(left === undefined ? problem(res, "The club was not deleted. Try again.") : `That code doesn't match. ${left} ${left === 1 ? "try" : "tries"} left.`)
  }

  const cancel = <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
  const shared = { busy, onClose }

  if (!otpToken) {
    return (
      <OwnerDialog
        {...shared}
        title={`Delete ${club.name}?`}
        description="The club leaves every list. Its members, events, membership plans, polls and store are switched off. A 6-digit code goes to your phone and email to confirm."
        footer={<>{cancel}<OtoButton tone="dangerSolid" disabled={busy} onClick={send}>{busy && <Spinner />}Send code</OtoButton></>}
      >
        <Notice icon="flag" tone="error" title="You can't undo this here">Only delete a club that has left Wingman and asked to be removed.</Notice>
        {error && <p role="alert" className={cn("text-sm leading-5", red)}>{error}</p>}
      </OwnerDialog>
    )
  }

  return (
    <OwnerDialog
      {...shared}
      title="Enter the 6-digit code"
      description={`Sent to your phone and email. Entering it deletes ${club.name}.`}
      onSubmit={(e) => { e.preventDefault(); void remove() }}
      footer={<>{cancel}<OtoButton type="submit" tone="dangerSolid" disabled={busy || code.length < 6}>{busy && <Spinner />}Delete club</OtoButton></>}
    >
      <InputOTP maxLength={6} value={code} onChange={setCode} disabled={busy} autoFocus inputMode="numeric" pattern="^[0-9]*$" autoComplete="one-time-code" aria-label="6-digit code" aria-invalid={Boolean(error)}>
        <InputOTPGroup className="gap-2">
          {Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} className={cn("h-[52px] w-11 rounded-xl border border-input text-xl font-semibold first:rounded-l-xl last:rounded-r-xl", error && "border-[hsl(var(--oto-error))]")} />)}
        </InputOTPGroup>
      </InputOTP>
      {error && <p role="alert" className={cn("text-sm leading-5", red)}>{error}</p>}
      {wait > 0
        ? <p className="text-sm leading-5 text-muted-foreground">Resend code in 0:{String(wait).padStart(2, "0")}</p>
        : <button type="button" disabled={busy} onClick={send} className="self-start text-sm font-semibold leading-5 underline underline-offset-2 disabled:opacity-50">Resend code</button>}
    </OwnerDialog>
  )
}
