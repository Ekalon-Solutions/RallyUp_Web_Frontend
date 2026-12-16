export type AccessibleClub = { _id: string; name: string; logo?: string }

export function normalizeClubId(club: unknown): string | null {
  if (!club) return null
  if (typeof club === "string") return club
  if (typeof club === "object" && club !== null && "_id" in club) {
    const id = (club as { _id?: unknown })._id
    return id != null ? String(id) : null
  }
  return null
}

/**
 * A club is only selectable if it is actually live. Memberships in a club that
 * was deactivated or soft-deleted are still returned by the API (the row itself
 * stays valid), and the club-selection helpers used to take the first membership
 * with an active *status* without ever checking the *club* — so a member whose
 * newest membership sat in a deleted club had activeClubId pointed at it and
 * every member-facing screen loaded against a dead tenant and came up empty.
 *
 * Only exclude when we positively know the club is dead: when `club_id` is an
 * unpopulated id (a bare string) there is no status to judge, and dropping it
 * would lose access rather than fix anything.
 */
export function isClubUsable(club: unknown): boolean {
  if (!club || typeof club !== "object") return true
  const c = club as { status?: unknown; is_deleted?: unknown }
  if (c.is_deleted === true) return false
  if (typeof c.status === "string" && c.status !== "active") return false
  return true
}

export function buildAccessibleClubs(user: unknown): AccessibleClub[] {
  if (!user || typeof user !== "object") return []
  const userAny = user as Record<string, unknown>
  if (userAny.role === "system_owner") return []

  const list: AccessibleClub[] = []
  const push = (id: string | null, name: string, logo?: string) => {
    if (!id || list.some((x) => x._id === id)) return
    list.push({ _id: id, name, logo })
  }

  const isAdmin = userAny.role === "admin" || userAny.role === "super_admin"
  if (isAdmin && Array.isArray(userAny.clubs)) {
    for (const c of userAny.clubs) {
      const id = normalizeClubId(c)
      const name =
        typeof c === "object" && c && "name" in c && typeof (c as { name?: string }).name === "string"
          ? (c as { name: string }).name
          : "Unknown Club"
      const logo =
        typeof c === "object" && c && "logo" in c ? (c as { logo?: string }).logo : undefined
      push(id, name, logo)
    }
  }

  // Fallback: an admin's real access is granted via clubAdminContexts (and,
  // for super admins, superAdminClubIds). `clubs` is normally kept in sync
  // with these, but if it's ever stale/empty (legacy data, a deleted club
  // filtered out of the populate) an otherwise-valid admin would resolve to
  // zero accessible clubs and every club-scoped feature/nav check downstream
  // would silently stay unresolved. Fold those sources in as IDs so access
  // isn't lost even without a display name.
  if (isAdmin) {
    const contexts = Array.isArray(userAny.clubAdminContexts) ? userAny.clubAdminContexts : []
    for (const ctx of contexts) {
      const id = normalizeClubId((ctx as { clubId?: unknown })?.clubId)
      push(id, "Unknown Club")
    }
    if (userAny.role === "super_admin" && Array.isArray(userAny.superAdminClubIds)) {
      for (const id of userAny.superAdminClubIds as unknown[]) {
        push(normalizeClubId(id), "Unknown Club")
      }
    }
  }

  const memberships = Array.isArray(userAny.memberships)
    ? (userAny.memberships as unknown[]).filter(
        (m) =>
          typeof m === "object" &&
          m !== null &&
          "status" in m &&
          ["active", "expired"].includes((m as { status: string }).status),
      )
    : []

  for (const m of memberships) {
    const rec = m as Record<string, unknown>
    const club = rec.club_id ?? rec.club
    if (!isClubUsable(club)) continue
    const id = normalizeClubId(club)
    const name =
      typeof club === "object" && club && "name" in club
        ? String((club as { name: string }).name)
        : "Unknown Club"
    const logo =
      typeof club === "object" && club && "logo" in club
        ? (club as { logo?: string }).logo
        : undefined
    push(id, name, logo)
  }

  return list
}

export function isClubAccessible(
  clubId: string | null | undefined,
  clubs: AccessibleClub[],
): boolean {
  if (!clubId) return false
  return clubs.some((c) => c._id === String(clubId))
}

export function reconcileActiveClubId(
  activeClubId: string | null,
  accessibleClubs: AccessibleClub[],
): string | null {
  if (accessibleClubs.length === 0) return null
  if (activeClubId && isClubAccessible(activeClubId, accessibleClubs)) return activeClubId
  return accessibleClubs[0]._id
}

export function getAccessibleClub(
  clubId: string | null | undefined,
  accessibleClubs: AccessibleClub[],
): AccessibleClub | null {
  if (!clubId) return null
  return accessibleClubs.find((c) => c._id === String(clubId)) ?? null
}
