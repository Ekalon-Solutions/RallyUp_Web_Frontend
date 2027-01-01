"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { problem } from "@/components/owner/clubs/club-utils"
import { Pick } from "@/components/owner/clubs/pick"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { apiClient, type ApiResponse, type NewsClub } from "@/lib/api"
import { followText } from "./coverage-tab"

type Item = { id: string; name: string }

/** The choices that belong to `key`. `null` while they load. */
function useChoices(key: string, load: (key: string) => Promise<ApiResponse<Item[]>>) {
  const [state, setState] = useState<{ key: string; items?: Item[]; error?: string }>({ key: "" })
  useEffect(() => {
    if (!key) return
    let current = true
    load(key).then((res) => { if (current) setState(res.success && res.data ? { key, items: res.data } : { key, error: problem(res, "The list could not be loaded. Try again in a minute.") }) })
    return () => { current = false }
  }, [key, load])
  const mine = state.key === key ? state : undefined
  return { items: mine?.items ?? null, error: mine?.error, loading: Boolean(key) && !mine }
}
const loadLeagues = (sport: string) => apiClient.getNewsLeagues(sport)
const loadTeams = (leagueId: string) => apiClient.getNewsTeams(leagueId)

/** Adds an override, or edits the one of `club`. */
export function OverrideDialog({ club, clubs, sports, onClose, onSaved }: { club?: NewsClub; clubs: NewsClub[]; sports: { value: string; label: string }[]; onClose: () => void; onSaved: () => void }) {
  const saved = club?.override
  const [clubId, setClubId] = useState(club?.id ?? "")
  const [sport, setSport] = useState(saved?.sport ?? "")
  const [leagueId, setLeagueId] = useState(saved?.leagueId ?? "")
  const [teamId, setTeamId] = useState(saved?.teamId ?? "")
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const leagues = useChoices(sport, loadLeagues)
  const teams = useChoices(leagueId, loadTeams)
  const chosen = clubs.find((c) => c.id === clubId)

  // The saved names show until the lists arrive.
  const options = (items: Item[] | null, id: string | undefined, name: string | undefined) => (items ?? (id && name ? [{ id, name }] : [])).map((i) => ({ value: i.id, label: i.name }))

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setFailure(null)
    const res = await apiClient.saveNewsOverride(clubId, { leagueId, teamId })
    setBusy(false)
    if (!res.success) return setFailure(problem(res, "The connection dropped before it was saved. Try again."))
    toast.success(`Override saved for ${chosen?.name}.`)
    onSaved()
  }

  return (
    <OwnerDialog
      title={club ? `Edit ${club.name}` : "Add an override"}
      description={<span className="text-muted-foreground">{club ? "Changes apply to the club’s member feed on its next load." : "Choose what this club’s feed follows instead of its assigned team. Saving is logged in Audit Logs."}</span>}
      busy={busy}
      onClose={onClose}
      onSubmit={save}
      footer={<>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton type="submit" disabled={busy || !clubId || !leagueId || !teamId}>{busy && <Spinner />}{club ? "Save changes" : "Add override"}</OtoButton>
      </>}
    >
      {!club && <Pick label="Club" placeholder="Choose a club" value={clubId} options={clubs.filter((c) => c.active && !c.override).map((c) => ({ value: c.id, label: c.name }))} onChange={setClubId} disabled={busy} hint={chosen && (chosen.assigned ? `Today it follows ${followText(chosen.assigned)}` : "It has no assigned team")} />}
      <Pick label="Sport" placeholder="Choose a sport" value={sport} options={sports} onChange={(v) => { setSport(v); setLeagueId(""); setTeamId("") }} disabled={busy} />
      <Pick label="League" placeholder={leagues.loading ? "Loading leagues…" : sport ? "Choose a league" : "Choose a sport first"} value={leagueId} options={options(leagues.items, saved?.leagueId, saved?.leagueName)} onChange={(v) => { setLeagueId(v); setTeamId("") }} disabled={busy || !sport || leagues.loading} error={leagues.error} />
      <Pick label="Team" placeholder={teams.loading ? "Loading teams…" : leagueId ? "Choose a team" : "Choose a league first"} value={teamId} options={options(teams.items, saved?.teamId, saved?.teamName)} onChange={setTeamId} disabled={busy || !leagueId || teams.loading} error={teams.error} />
      {failure && <Notice role="alert" icon="alert" tone="error" title="Not saved">{failure}</Notice>}
    </OwnerDialog>
  )
}
