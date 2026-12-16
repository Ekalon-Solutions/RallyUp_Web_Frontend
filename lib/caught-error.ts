/** Loose shape for values caught in `catch (e: unknown)`; cast once, then read fields safely. */
export type ErrorBody = {
  message?: string
  error?: string
  details?: string
  errors?: string[]
  validationErrors?: string[]
  statusCode?: number
  status?: number
  [key: string]: unknown
}

export type CaughtError = {
  message?: string
  uploaded?: File[]
  status?: number
  errorDetails?: ErrorBody
  response?: { status?: number; data?: ErrorBody }
}

export type LooseClub = {
  _id?: string
  name?: string
  logo?: string
  description?: string
  website?: string
  address?: { street?: string; city?: string; state?: string; zipCode?: string; country?: string }
  contactEmail?: string
  contactPhone?: string
  status?: string
  settings?: { allowPublicRegistration?: boolean; requireApproval?: boolean; maxMembers?: number } & Record<string, unknown>
}

/** Union-typed auth users expose different fields per role; read them through this view. */
export type LooseMembership = {
  _id?: string
  status?: string
  club_id?: LooseClub
  club?: LooseClub
  start_date?: string
  end_date?: string
}

export type LooseUser = {
  _id?: string
  id?: string
  role?: string
  name?: string
  first_name?: string
  last_name?: string
  phoneNumber?: string
  phone?: string
  countryCode?: string
  club?: LooseClub
  clubs?: Array<string | LooseClub>
  memberships?: LooseMembership[]
}

/** Id of a club that may be populated (object) or a bare id string. */
export const idOf = (c?: string | LooseClub): string | undefined => (typeof c === 'string' ? c : c?._id)

/** Loose view of an API client response, for reading optional fields the declared type omits. */
export type LooseResponse = {
  success?: boolean
  data?: { [key: string]: unknown }
  error?: string
  message?: string
  code?: string
  status?: number
  statusCode?: number | string
  errorDetails?: ErrorBody
}
