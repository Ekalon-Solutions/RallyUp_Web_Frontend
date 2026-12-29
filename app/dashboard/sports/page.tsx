"use client"

import { useEffect, useMemo, useState } from "react"
import { LoadError, OtoButton, OtoCard } from "@/components/oto/oto-ui"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { loadClubs } from "@/components/owner/clubs/club-utils"
import { Pick } from "@/components/owner/clubs/pick"
import { CurrentTeamCard, TeamPicker } from "@/components/owner/clubs/team-picker"
import { useClubTeam, type FoundTeam } from "@/components/owner/clubs/use-club-team"
import { PageHead, Spinner } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"
import { apiClient } from "@/lib/api"
import type { LooseClub } from "@/lib/caught-error"
import { buildAccessibleClubs } from "@/lib/clubContext"

function ClubTeamForm({ clubId, isSystemOwner }: { clubId: string; isSystemOwner: boolean }) {
  const team = useClubTeam(clubId)
  const [picked, setPicked] = useState<FoundTeam | null>(null)
  const [saves, setSaves] = useState(0)
  const save = async () => {
    if (!picked || !(await team.save(picked))) return
    setPicked(null)
    setSaves((n) => n + 1)
  }
  return (
    <>
      <CurrentTeamCard
        team={team}
        // The System Owner refreshes every club's table; a club admin only their own.
        tableClubId={isSystemOwner ? undefined : clubId}
        fetchEvents={() => apiClient.proxyInternalNextMatches({ team: team.current?.teamName, teamId: team.current?.teamId, clubId })}
      />
      {/* A new key clears the search after a save. */}
      <TeamPicker key={saves} picked={picked} onPick={setPicked} disabled={team.busy === "save"} />
      <OtoButton className="self-start" disabled={!picked || Boolean(team.busy)} onClick={save}>{team.busy === "save" && <Spinner />}Save team</OtoButton>
    </>
  )
}

function Sports() {
  const { user } = useAuth()
  const isSystemOwner = user?.role === "system_owner"
  // A club admin only gets the clubs they run: they must not be able to change another club's team (BUG-140).
  const own = useMemo<LooseClub[]>(() => (isSystemOwner ? [] : buildAccessibleClubs(user)), [isSystemOwner, user])
  const [all, setAll] = useState<LooseClub[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [clubId, setClubId] = useState("")
  const clubs = isSystemOwner ? all : own

  const load = async () => {
    setError(null)
    const res = await loadClubs()
    if (res.success && res.data) setAll(res.data)
    else setError(res.error || "Failed to load clubs")
  }
  useEffect(() => { if (isSystemOwner) load() }, [isSystemOwner])

  return (
    <OwnerPage>
      <PageHead title="Sports" subtitle="The team each club follows for fixtures, the league table and the news feed." />
      {error ? <LoadError message={error} onRetry={load} /> : (
        <OtoCard title="Club team" className="gap-3.5 md:max-w-[640px]">
          <Pick label="Club" value={clubId} onChange={setClubId} disabled={!clubs} placeholder={clubs ? "Choose a club" : "Loading clubs…"} options={(clubs ?? []).map((c) => ({ value: c._id ?? "", label: c.name ?? "" }))} />
          {clubs?.some((c) => c._id === clubId) && <ClubTeamForm key={clubId} clubId={clubId} isSystemOwner={isSystemOwner} />}
        </OtoCard>
      )}
    </OwnerPage>
  )
}

export default function SportsPage() {
  return <ProtectedRoute requireAdmin><Sports /></ProtectedRoute>
}
