// The auth user is a union of member/admin shapes; screens read a few optional
// fields that only some variants carry. Narrow the cast here instead of `any`.
export interface LooseClub {
  _id?: string
  name?: string
  slug?: string
  logo?: string
  description?: string
  contactEmail?: string
  contactPhone?: string
}

export interface LooseMembership {
  status?: string
  club_id?: LooseClub | string
  club?: LooseClub | string
}

export interface LooseUser {
  _id?: string
  role?: string
  isVendor?: boolean
  first_name?: string
  last_name?: string
  club?: LooseClub | string
  clubs?: (LooseClub | string)[]
  memberships?: LooseMembership[]
}

export const asLooseUser = (user: unknown): LooseUser => user as LooseUser
