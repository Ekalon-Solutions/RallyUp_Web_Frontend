"use client"

import { useState } from "react"
import { OtoButton } from "@/components/oto/oto-ui"
import { OwnerDialog, Spinner } from "@/components/owner/parts"
import { apiClient, type Club } from "@/lib/api"
import { CurrentTeamCard, TeamPicker } from "./team-picker"
import { useClubTeam, type FoundTeam } from "./use-club-team"

export function ClubTeamDialog({ club, onClose }: { club: Club; onClose: () => void }) {
  const team = useClubTeam(club._id)
  const [picked, setPicked] = useState<FoundTeam | null>(null)
  const saving = team.busy === "save"

  return (
    <OwnerDialog
      title="Sports & team"
      description={`${club.name} follows this team for fixtures, the league table and the news feed.`}
      width="md"
      busy={saving}
      onClose={onClose}
      footer={<>
        <OtoButton tone="secondary" disabled={saving} onClick={onClose}>Cancel</OtoButton>
        <OtoButton disabled={!picked || Boolean(team.busy)} onClick={async () => { if (picked && (await team.save(picked))) onClose() }}>{saving && <Spinner />}Save team</OtoButton>
      </>}
    >
      <TeamPicker picked={picked} onPick={setPicked} disabled={saving} />
      <CurrentTeamCard team={team} tableClubId={club._id} fetchEvents={() => apiClient.post(`/system-owner/clubs/${club._id}/fetch-next-events`)} />
    </OwnerDialog>
  )
}
