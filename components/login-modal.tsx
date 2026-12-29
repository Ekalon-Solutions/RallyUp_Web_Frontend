"use client"

import React, { useState, useEffect } from "react"
import Image from "next/image"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { User, Shield, Mail, Phone, LogIn, X, MessageCircle, MessageSquare } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth"
import { auth } from "@/lib/firebase/config"
import { COUNTRY_DIAL_CODES } from "@/lib/countryCodes"
import { SignupForm } from "@/components/signup-form"

// Extend window object for global variables
type Tab = "user" | "admin"

export function getSafeRedirectPath(): string | null {
  if (typeof window === "undefined") return null
  const raw = new URLSearchParams(window.location.search).get("redirect")
  if (!raw?.startsWith("/")) return null
  // Let the URL parser decide: it normalises backslashes, tabs and newlines exactly as the
  // browser will, so tricks like a backslash or tab after the leading slash resolve off-origin.
  try {
    const url = new URL(raw, window.location.origin)
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null
  } catch {
    return null
  }
}

const validateEmail = (email: string) => {
  if (!email) return ""
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Please enter a valid email address"
}

const validatePhone = (phone: string) => {
  if (!phone) return ""
  return /^\d{9,15}$/.test(phone) ? "" : "Phone number must be 9–15 digits"
}

const setupRecaptcha = (phoneNumber: string) => {
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'modal-recaptcha-container', {
      'size': 'invisible',
      'callback': () => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      }
    });
  }
  return window.recaptchaVerifier
}

interface LoginModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after successful login. When provided, skips the /splash redirect. */
  onSuccess?: () => void
}

export function LoginModal({ open, onOpenChange, onSuccess }: LoginModalProps) {
  const { login, isAuthenticated, checkAuth } = useAuth()
  const router = useRouter()

  const finishLogin = async (alreadyNavigated = false) => {
    onOpenChange(false)
    if (alreadyNavigated) return
    if (onSuccess) {
      await checkAuth()
      onSuccess()
      return
    }
    const redirect = getSafeRedirectPath()
    window.location.href = redirect || "/splash"
  }

  const [tab, setTab] = useState<Tab>("user")
  const [signup, setSignup] = useState(false)
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [countryCode, setCountryCode] = useState("+91")
  const [otpSessionInfo, setOtpSessionInfo] = useState<string | undefined>()
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [emailError, setEmailError] = useState("")
  const [phoneError, setPhoneError] = useState("")

  const role = tab === "user" ? "user" : "admin"

  // Countdown timer effect
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown(resendCountdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCountdown])

  useEffect(() => {
    if (open && typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search)
      if (searchParams.get("signup")) setSignup(true)
      const urlEmail = searchParams.get("email")
      const urlPhone = searchParams.get("phone")
      if (urlEmail) setEmail((prev) => prev || urlEmail)
      if (urlPhone) setPhone((prev) => prev || urlPhone)
    }
  }, [open])

  const resetForm = () => {
    setSignup(false)
    setEmail("")
    setPhone("")
    setOtp("")
    setOtpSent(false)
    setSending(false)
    setVerifying(false)
    setResendCountdown(0)
    setEmailError("")
    setPhoneError("")
  }

  const startResendCountdown = () => {
    setResendCountdown(30)
  }

  const handleSendOtp = async () => {
    if (!email && !phone) {
      toast.error("Please enter your email or phone number")
      return
    }

    if (email) {
      const err = validateEmail(email)
      if (err) { 
        setEmailError(err)
        return 
      }
      setSending(true)
      try {
        const res = await apiClient.sendOtp({ email })
        if (res.success) {
          toast.success(`Code sent to ${email}`)
          setOtpSent(true)
          startResendCountdown()
        } else {
          toast.error(res.message || res.error || "Failed to send OTP")
        }
      } catch {
        toast.error("Failed to send OTP. Please try again.")
      } finally {
        setSending(false)
      }
    } else {
      const err = validatePhone(phone)
      if (err) { 
        setPhoneError(err)
        return 
      }
      setSending(true)
      try {
        // Use backend API for phone OTP
        const res = await apiClient.sendOtp({ 
          phoneNumber: phone, 
          countryCode: countryCode
        })
        
        if (res.success) {
          const phoneNumber = `${countryCode}${phone}`
          const channel = res.data?.deliveryChannel || 'SMS'
          const channelText = channel === 'whatsapp' ? 'WhatsApp' : 'SMS'
          toast.success(`OTP sent via ${channelText} to ${phoneNumber}`)
          setOtpSent(true)
          startResendCountdown()
          // Store session info for verification
          setOtpSessionInfo(res.data?.sessionInfo)
        } else {
          toast.error(res.message || "Failed to send OTP. Please try again.")
        }
      } catch {
        toast.error("Failed to send OTP. Please try again.")
      } finally {
        setSending(false)
      }
    }
  }

  const handleVerifyOtp = async () => {
    if (!otp) { 
      toast.error("Please enter the OTP")
      return 
    }
    setVerifying(true)
    try {
      let otpVerified = false;
      if (email) {
        const res = await apiClient.verifyEmailOTP({ email, otp })
        if (res.success) {
          otpVerified = true;
          if ((res.data as { token?: string } | undefined)?.token) {
            localStorage.setItem("token", (res.data as { token: string }).token)
          }
        } else {
          toast.error(res.message || res.error || "Invalid OTP")
        }
      } else {
        const res = await apiClient.verifyOTP({ 
          phoneNumber: phone,
          countryCode: countryCode,
          otp: otp,
          sessionInfo: otpSessionInfo
        })
        if (res.success) {
          otpVerified = true;
          if (res.data?.token) {
            localStorage.setItem("token", res.data.token)
          }
        } else {
          toast.error(res.message || "Invalid or expired OTP. Please try again.")
        }
      }

      if (otpVerified) {
        const backendResult = await login(email, phone, countryCode)
        if (backendResult?.success) {
          toast.success("Signed in successfully!")
          await finishLogin(backendResult.navigated)
        } else {
          toast.error(backendResult?.error || "Login failed")
        }
      }
    } catch {
      toast.error("Invalid OTP. Please try again.")
    } finally {
      setVerifying(false)
    }
  }

  const handleResendOTP = async (channel?: 'whatsapp' | 'sms') => {
    if (email) {
      try {
        const res = await apiClient.sendOtp({ email })
        if (res.success) {
          toast.success(`Code resent to ${email}.`)
          startResendCountdown()
        } else {
          toast.error("Failed to resend OTP. Please try again.")
        }
      } catch (error) {
        toast.error("Failed to resend OTP. Please try again.")
      }
    } else if (phone && countryCode) {
      try {
        const res = await apiClient.resendOTP({ 
          phoneNumber: phone, 
          countryCode: countryCode, 
          channel
        })
        if (res.success) {
          const phoneNumber = `${countryCode}${phone}`
          const ch = res.data?.deliveryChannel || 'sms'
          const channelText = ch === 'whatsapp' ? 'WhatsApp' : 'SMS'
          toast.success(`OTP resent via ${channelText} to ${phoneNumber}`)
          startResendCountdown()
          setOtpSessionInfo(res.data?.sessionInfo)
        } else {
          toast.error("Failed to resend OTP. Please try again.")
        }
      } catch (error) {
        toast.error("Failed to resend OTP. Please try again.")
      }
    }
  }

  const handleTabChange = (t: Tab) => {
    setTab(t)
    resetForm()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v) }}>
      <DialogContent className="public-theme p-0 sm:p-0 gap-0 w-[92vw] max-w-[360px] sm:w-full sm:max-w-[420px] overflow-hidden rounded-2xl border-0 shadow-2xl" hideCloseButton>
        <DialogTitle className="sr-only">Login to RallyUp</DialogTitle>
        {/* Header */}
        <div className="relative bg-secondary px-5 pt-4">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              aria-label="Close"
              onClick={() => { resetForm(); onOpenChange(false) }}
              className="text-white/70 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-white/70 text-xs">
              <span>Powered By</span>
              <Image src="/RallyUpSolutions Logo (Transparent Background).svg" alt="Wingman Pro" width={15} height={15} />
            </div>
          </div>

          {/* Logo */}
          <div className="flex flex-row items-center justify-center gap-2 w-full py-4">
            <div className="relative w-12 h-12 rounded-xl">
              <Image src="/Logo.svg" alt="Wingman Pro" fill className="object-contain" />
            </div>
            <span className="text-white font-black text-lg tracking-wide">
              WINGMAN <span className="text-primary">PRO</span>
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="max-h-[calc(90dvh-140px)] space-y-5 overflow-y-auto bg-white px-6 py-6">
          <div>
            <h2 className="text-2xl font-black text-secondary">
              {signup ? "Create your " : "Welcome, "}<span className="text-primary">{signup ? "account" : "Champ!"}</span>
            </h2>
            <p className="text-sm text-secondary mt-1">
              {signup
                ? "We'll email you a code to confirm it's you."
                : "Login made easy! Enter your details and we'll send you a secure OTP."}
            </p>
          </div>

          {signup ? (
            <SignupForm onDone={() => void finishLogin()} onLogin={() => setSignup(false)} />
          ) : !otpSent ? (
            <div className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="text-[10px] font-bold tracking-widest text-secondary uppercase">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setEmailError(""); if (e.target.value) setPhone("") }}
                    disabled={!!phone}
                    className="pl-9 h-12 rounded-xl border-secondary bg-white disabled:opacity-40 text-black placeholder:text-xs sm:placeholder:text-sm focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-primary focus:border-primary"
                  />
                </div>
                {emailError && <p className="text-red-500 text-xs">{emailError}</p>}
              </div>

              {/* OR */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs font-semibold text-muted-foreground">OR</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1 items-start">
                  <label htmlFor="login-country-code" className="text-[10px] font-bold tracking-widest text-secondary uppercase">Country Code</label>
                  <label htmlFor="login-phone" className="text-[10px] font-bold tracking-widest text-secondary uppercase">Phone Number</label>
                </div>
                <div className="flex gap-2">
                  <div className="relative w-[100px]">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-secondary" />
                    <select
                      id="login-country-code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      disabled={!!email}
                      className="w-full h-12 pl-8 pr-2 rounded-xl border border-secondary text-sm font-medium text-black bg-white focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-primary disabled:opacity-40 appearance-none"
                    >
                      {COUNTRY_DIAL_CODES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="relative flex-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-secondary" />
                    <Input
                      id="login-phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value); setPhoneError(""); if (e.target.value) setEmail("") }}
                      disabled={!!email}
                      className="pl-9 h-12 bg-white rounded-xl border-secondary disabled:opacity-40 text-black placeholder:text-xs sm:placeholder:text-sm focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-primary focus:border-primary"
                    />
                  </div>
                </div>
                {phoneError && <p className="text-red-500 text-xs">{phoneError}</p>}
              </div>

              <div id="modal-recaptcha-container" />

              <Button
                onClick={handleSendOtp}
                disabled={sending || (!email && !phone)}
                className="w-full h-12 rounded-xl bg-primary text-white font-bold text-sm gap-2"
              >
                {sending ? "Sending..." : "Send OTP"}
                <Phone className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                A 6-digit code was sent to <strong className="text-secondary">{email || `${countryCode}${phone}`}</strong>
              </p>
              <div className="space-y-1.5">
                <label htmlFor="login-otp" className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">OTP Code</label>
                <Input
                  id="login-otp"
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  className="bg-white h-12 rounded-xl text-center text-xl tracking-[0.4em] border-secondary text-black placeholder:text-xs sm:placeholder:text-sm placeholder:tracking-normal focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-primary focus:border-primary"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleVerifyOtp}
                  disabled={verifying || otp.length < 6}
                  className="flex-1 h-12 rounded-xl bg-primary hover:bg-[#d93c16] text-white font-bold gap-2"
                >
                  {verifying ? "Verifying..." : "Sign In"}
                  <LogIn className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleResendOTP()}
                  disabled={resendCountdown > 0 || sending}
                  className="h-12 px-4 rounded-xl border-secondary text-muted-foreground"
                >
                  {resendCountdown > 0 ? `${resendCountdown}s` : "Resend"}
                </Button>
              </div>
              {!email && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    onClick={() => handleResendOTP('whatsapp')}
                    disabled={resendCountdown > 0}
                    className="bg-green-700 hover:bg-green-600 text-white h-11 px-2 text-xs sm:text-sm gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {resendCountdown > 0 ? `Resend (${resendCountdown}s)` : "Resend via WhatsApp"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleResendOTP('sms')}
                    disabled={resendCountdown > 0}
                    className="border-secondary bg-white text-secondary hover:bg-secondary hover:text-white h-11 px-2 text-xs sm:text-sm gap-1.5"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {resendCountdown > 0 ? `Resend (${resendCountdown}s)` : "Resend via SMS"}
                    </span>
                  </Button>
                </div>
              )}
              <button
                onClick={resetForm}
                className="text-xs text-muted-foreground hover:text-foreground underline w-full text-center"
              >
                ← Back
              </button>
            </div>
          )}

          {!signup && !otpSent && (
            <p className="text-center text-xs text-secondary">
              New here? <button type="button" onClick={() => setSignup(true)} className="font-bold underline">Create an account</button>
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
