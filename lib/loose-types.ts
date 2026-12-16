// Narrow views over loosely-typed API/auth objects, used instead of `any` casts.

export interface LooseClubRef {
  _id?: string
  name?: string
}

/** Union of the fields read off User | Admin | SystemOwner across the UI. */
export interface LooseUser {
  _id: string // callers only read this for a signed-in user
  id?: string
  accountId?: string
  role?: string
  name?: string
  email?: string
  phone?: string
  phoneNumber?: string
  countryCode?: string
  username?: string
  first_name?: string
  last_name?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state_province?: string
  zip_code?: string
  country?: string
  isVendor?: boolean
  membershipStatus?: string
  memberships?: Array<{ status?: string }>
  club?: LooseClubRef
  clubs?: Array<LooseClubRef | string>
}

export const clubIdOf = (c: LooseClubRef | string | undefined): string | undefined =>
  typeof c === "string" ? c : c?._id

export const asLooseUser = (u: unknown): LooseUser => (u ?? {}) as LooseUser

export interface RazorpayPaymentResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

export interface RazorpayFailureResponse {
  error?: { description?: string; reason?: string; code?: string; metadata?: { order_id?: string; payment_id?: string } }
}

/** Safe message extraction for `catch (e: unknown)`. */
export const errMsg = (e: unknown, fallback = ""): string =>
  e instanceof Error ? e.message : typeof e === "string" ? e : fallback
