"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { apiClient } from "@/lib/api"
import { setAuthSessionCookie } from "@/lib/auth-session-cookie"
import { COUNTRY_DIAL_CODES } from "@/lib/countryCodes"

const today = () => new Date().toISOString().slice(0, 10)

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100, "Keep your name under 100 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  countryCode: z.string().min(1),
  phoneNumber: z.string().trim().regex(/^\d{7,15}$/, "Enter 7 to 15 digits, without the country code"),
  date_of_birth: z.string().min(1, "Enter your date of birth").refine((d) => d < today(), "Enter a date in the past"),
})
type Values = z.infer<typeof schema>

const LABEL = "text-[10px] font-bold uppercase tracking-widest text-secondary"
const INPUT = "h-12 rounded-xl border-secondary bg-white text-black focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0"
const SUBMIT = "h-12 w-full rounded-xl bg-primary text-sm font-bold text-white"

/** Creates a club-free account: details, then a code sent to the email address. */
export function SignupForm({ onDone, onLogin }: { onDone: () => void; onLogin: () => void }) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", countryCode: "+91", phoneNumber: "", date_of_birth: "" },
  })
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState("")
  // The code works once, so keep its proof in case creating the account has to be retried.
  const [proof, setProof] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const run = async (step: () => Promise<string | void>) => {
    setBusy(true)
    setError("")
    setError((await step()) || "")
    setBusy(false)
  }

  const sendCode = (v: Values) => run(async () => {
    const res = await apiClient.sendSignupCode({ email: v.email, phoneNumber: v.phoneNumber, countryCode: v.countryCode })
    if (!res.success) return res.error || "We could not send the code. Try again."
    setCode("")
    setProof("")
    setCodeSent(true)
  })

  const create = () => run(async () => {
    const values = form.getValues()
    let verificationToken = proof
    if (!verificationToken) {
      const checked = await apiClient.verifySignupCode({ email: values.email, otp: code })
      if (!checked.success || !checked.data?.guestToken) return checked.error || "That code is not right. Try again."
      verificationToken = checked.data.guestToken
      setProof(verificationToken)
    }
    const res = await apiClient.registerGuest({ ...values, verificationToken })
    if (!res.success || !res.data?.token) return res.error || "We could not create your account. Try again."
    localStorage.setItem("token", res.data.token)
    localStorage.setItem("userType", res.data.role)
    setAuthSessionCookie()
    onDone()
  })

  const text = (name: keyof Values, label: string, props: React.ComponentProps<"input">) => (
    <FormField control={form.control} name={name} render={({ field }) => (
      <FormItem className="min-w-0 flex-1 space-y-1.5">
        <FormLabel className={LABEL}>{label}</FormLabel>
        <FormControl><Input {...props} {...field} className={INPUT} /></FormControl>
        <FormMessage className="text-xs" />
      </FormItem>
    )} />
  )
  const alert = error && <p role="alert" className="text-sm text-red-600">{error}</p>

  if (codeSent) {
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void create() }}>
        <p className="text-sm text-secondary">Enter the 6-digit code we sent to <strong>{form.getValues("email")}</strong>.</p>
        <div className="space-y-1.5">
          <label htmlFor="signup-code" className={LABEL}>Code</label>
          <Input
            id="signup-code"
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${INPUT} text-center text-xl tracking-[0.4em]`}
          />
        </div>
        {alert}
        <Button type="submit" disabled={busy || code.length < 6} className={SUBMIT}>{busy ? "Creating..." : "Create account"}</Button>
        <div className="flex justify-between text-xs text-secondary underline">
          <button type="button" disabled={busy} onClick={() => { setCodeSent(false); setError("") }}>Change details</button>
          <button type="button" disabled={busy} onClick={() => void sendCode(form.getValues())}>Send a new code</button>
        </div>
      </form>
    )
  }

  return (
    <Form {...form}>
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit(sendCode)}>
        {text("fullName", "Full name", { autoComplete: "name" })}
        {text("email", "Email", { type: "email", autoComplete: "email" })}
        <div className="flex items-start gap-2">
          <FormField control={form.control} name="countryCode" render={({ field }) => (
            <FormItem className="w-[92px] space-y-1.5">
              <FormLabel className={LABEL}>Code</FormLabel>
              <FormControl>
                <select {...field} autoComplete="tel-country-code" className={`${INPUT} w-full border px-3 text-sm`}>
                  {COUNTRY_DIAL_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </FormControl>
            </FormItem>
          )} />
          {text("phoneNumber", "Phone number", { type: "tel", autoComplete: "tel-national" })}
        </div>
        {text("date_of_birth", "Date of birth", { type: "date", max: today(), autoComplete: "bday" })}
        {alert}
        <Button type="submit" disabled={busy} className={SUBMIT}>{busy ? "Sending code..." : "Continue"}</Button>
        <p className="text-center text-xs text-secondary">
          Already have an account? <button type="button" onClick={onLogin} className="font-bold underline">Log in</button>
        </p>
      </form>
    </Form>
  )
}
