import { apiClient } from "@/lib/api"

export type ContactKind = "email" | "phone" | "verify"
export interface ContactTarget { email?: string; phoneNumber?: string; countryCode?: string }
export type Delivery = "whatsapp" | "sms"
interface Reply { success: boolean; error?: string; data?: { sessionInfo?: string; otpProof?: string; contactChangeToken?: string } }

const must = (res: unknown, message: string) => {
  const reply = res as Reply & { errorDetails?: { details?: { message?: string } } }
  if (!reply.success) throw new Error(reply.errorDetails?.details?.message || reply.error || message)
  return reply.data ?? {}
}

/** Sends the 6-digit code; the answer is the session to confirm it with. */
export async function sendCode(kind: ContactKind, target: ContactTarget, delivery?: Delivery, again?: boolean): Promise<string | undefined> {
  const failed = "The code could not be sent. Try again."
  if (kind !== "verify") return must(await apiClient.requestProfileContactOtp({ channel: kind, ...target, delivery }), failed).sessionInfo
  const phone = { phoneNumber: target.phoneNumber, countryCode: target.countryCode, role: "user" as const }
  return must(await (again ? apiClient.resendOTP({ ...phone, channel: delivery }) : apiClient.sendOtp(phone)), failed).sessionInfo
}

type Save = (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>

/** Checks the code, then saves the new address or number (or marks the current one verified). */
export async function confirmCode(kind: ContactKind, target: ContactTarget, otp: string, sessionInfo: string | undefined, save: Save) {
  const failed = "That code is not right, or it has expired."
  if (kind === "verify") {
    const { otpProof } = must(await apiClient.verifyOTP({ phoneNumber: target.phoneNumber, countryCode: target.countryCode, otp, sessionInfo, role: "user" }), failed)
    must(await apiClient.verifyPhoneNumber({ otpProof }), failed)
    return
  }
  const { contactChangeToken } = must(await apiClient.verifyProfileContactOtp({ channel: kind, ...target, otp, sessionInfo }), failed)
  if (!contactChangeToken) throw new Error(failed)
  const saved = await save({ ...target, [kind === "email" ? "emailChangeToken" : "phoneChangeToken"]: contactChangeToken })
  if (!saved.success) throw new Error(saved.error || "The change could not be saved. Try again.")
}
