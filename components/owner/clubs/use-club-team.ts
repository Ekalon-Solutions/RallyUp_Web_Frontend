import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { apiClient, type ApiResponse } from "@/lib/api"
import type { LooseResponse } from "@/lib/caught-error"

export interface FoundTeam { idTeam?: string; name?: string; badge?: string; logo?: string; leagueName?: string; country?: string }
export interface CurrentTeam { teamId?: string; teamName?: string; teamBadge?: string }

/** The team a club follows, and what can be done with it. */
export function useClubTeam(clubId: string) {
  /** undefined while loading, null when none is set. */
  const [current, setCurrent] = useState<CurrentTeam | null>()
  const [busy, setBusy] = useState<string | null>(null)
  const wanted = useRef(clubId)
  wanted.current = clubId

  const load = useCallback(async () => {
    setCurrent(undefined)
    if (!clubId) return
    const res = await apiClient.getClubSettings(clubId)
    // The club may have changed while this one loaded.
    if (wanted.current !== clubId) return
    const data = res.success && res.data ? (res.data as LooseResponse).data || res.data : null
    const s = data?.sports
    setCurrent(s?.teamId || s?.teamName ? { teamId: s.teamId, teamName: s.teamName, teamBadge: s.teamBadge } : null)
  }, [clubId])
  useEffect(() => { load() }, [load])

  const run = async (name: string, work: () => Promise<ApiResponse>, done: string, failed: string) => {
    setBusy(name)
    const res = await work()
    setBusy(null)
    if (res.success) toast.success(done)
    else toast.error(res.message || res.error || failed)
    return res.success
  }

  const save = async (team: FoundTeam) => {
    const saved = await run("save", () => apiClient.updateClubSportsSettings(clubId, { teamName: team.name, teamId: String(team.idTeam), teamBadge: team.badge || "", teamLogo: team.logo || "" }), "Team saved", "Failed to save")
    if (saved) load()
    return saved
  }

  return { current, busy, run, save }
}
export type ClubTeam = ReturnType<typeof useClubTeam>
