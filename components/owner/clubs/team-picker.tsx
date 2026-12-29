"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { OtoButton } from "@/components/oto/oto-ui"
import { Field, Spinner } from "@/components/owner/parts"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { apiClient, type ApiResponse } from "@/lib/api"
import type { ClubTeam, FoundTeam } from "./use-club-team"

const Badge = ({ src }: { src?: string }) => (src ? <img src={src} alt="" className="size-9 shrink-0 object-contain" /> : <span className="size-9 shrink-0 rounded-lg bg-muted" />)

/** Search by name and pick one team. */
export function TeamPicker({ picked, onPick, disabled }: { picked: FoundTeam | null; onPick: (team: FoundTeam | null) => void; disabled?: boolean }) {
  const [query, setQuery] = useState("")
  const [teams, setTeams] = useState<FoundTeam[]>([])
  const [searching, setSearching] = useState(false)

  const search = async () => {
    if (!query.trim()) return void toast.error("Enter a team name to search")
    setSearching(true)
    onPick(null)
    const res = await apiClient.get<{ data: FoundTeam[] }>("/sports/search-teams", { params: { q: query.trim() } })
    setSearching(false)
    const found = res.success && Array.isArray(res.data?.data) ? res.data.data : []
    setTeams(found)
    if (!res.success) toast.error("Search failed")
    else if (!found.length) toast.error(`No teams match "${query.trim()}"`)
  }

  return (
    <>
      <Field label="Search for a team">
        {(props) => (
          <div className="flex gap-2">
            <Input {...props} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search() } }} placeholder="Such as Liverpool" autoComplete="off" />
            <OtoButton type="button" tone="secondary" disabled={searching || disabled} onClick={search}>{searching && <Spinner />}Search</OtoButton>
          </div>
        )}
      </Field>
      {teams.length > 0 && (
        <RadioGroup aria-label="Teams" value={picked?.idTeam ?? ""} onValueChange={(id) => onPick(teams.find((t) => t.idTeam === id) ?? null)} disabled={disabled} className="gap-2">
          {teams.map((team) => (
            <label key={team.idTeam} className="flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-muted">
              <RadioGroupItem value={team.idTeam ?? ""} className="size-5 shrink-0" />
              <Badge src={team.badge} />
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-[22px]">{team.name}</span>
                <span className="block text-[13px] leading-[18px] text-muted-foreground">{[team.leagueName, team.country, team.idTeam].filter(Boolean).join(" · ")}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      )}
    </>
  )
}

/** The team in use, with the two updates that can be run by hand. */
export function CurrentTeamCard({ team, fetchEvents, tableClubId }: { team: ClubTeam; fetchEvents: () => Promise<ApiResponse>; tableClubId?: string }) {
  const { current, busy, run } = team
  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5">
        <Badge src={current?.teamBadge} />
        <p className="min-w-0 text-[15px] leading-[22px] [overflow-wrap:anywhere]">
          {current === undefined ? "Loading the current team…" : current ? <><span className="font-semibold">Current team: {current.teamName}</span>{current.teamId && <span className="text-muted-foreground"> ({current.teamId})</span>}</> : "No team set yet"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <OtoButton type="button" tone="secondary" small disabled={!current || Boolean(busy)} onClick={() => run("events", fetchEvents, "Next events fetched", "Failed to fetch next events")}>
          {busy === "events" ? <Spinner /> : <Icon name="retry" className="size-[18px]" />}Fetch next events
        </OtoButton>
        <OtoButton type="button" tone="secondary" small disabled={Boolean(busy)} onClick={() => run("table", () => apiClient.refreshLeagueTables(tableClubId), "League table refreshed", "Failed to refresh league table")}>
          {busy === "table" ? <Spinner /> : <Icon name="retry" className="size-[18px]" />}Refresh league table
        </OtoButton>
      </div>
    </>
  )
}
