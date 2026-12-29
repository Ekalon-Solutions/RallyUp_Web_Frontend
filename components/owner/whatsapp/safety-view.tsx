"use client"

import { useEffect, useState } from "react"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { Empty } from "@/components/oto/review/list-parts"
import { apiClient, type WhatsAppSafetyLogEntry } from "@/lib/api"
import { ListSkeleton } from "../parts"
import { WhatsAppPage } from "../whatsapp-page"
import { smallText } from "./bits"
import { ApplyButton, badClubId, ClubIdChip, ClubIdError } from "./club-filter"
import { SafetyTable } from "./safety-table"
import { TrustedCard } from "./trusted-card"

export function SafetyView() {
  const [draft, setDraft] = useState("")
  // An object, so pressing Apply again reloads.
  const [filter, setFilter] = useState({ clubId: "" })
  const [invalid, setInvalid] = useState(false)
  const [logs, setLogs] = useState<WhatsAppSafetyLogEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const apply = (clubId = draft) => {
    setDraft(clubId)
    setInvalid(badClubId(clubId))
    if (!badClubId(clubId)) setFilter({ clubId: clubId.trim() })
  }

  useEffect(() => {
    let live = true
    setLogs(null)
    setError(null)
    apiClient.listWhatsAppSafetyLogs({ clubId: filter.clubId || undefined, limit: 200 }).then((res) => {
      if (!live) return
      if (res.success && res.data) setLogs(res.data.logs)
      else setError(res.error || "The safety log could not be loaded.")
    })
    return () => { live = false }
  }, [filter])

  return (
    <WhatsAppPage tab="safety">
      <div className="flex flex-wrap items-center gap-2">
        <ClubIdChip value={draft} onChange={setDraft} onEnter={() => apply()} />
        <ApplyButton onClick={() => apply()} />
      </div>
      {invalid && <ClubIdError />}
      <p className={smallText}>Every bulk marketing send by a club. Read only: to stop a club&apos;s WhatsApp marketing, switch it off in Service Matrix.</p>
      {filter.clubId && <TrustedCard key={filter.clubId} clubId={filter.clubId} />}
      {error ? <LoadError message={error} onRetry={() => setFilter({ ...filter })} /> : !logs ? <ListSkeleton /> : logs.length ? (
        <>
          <SafetyTable logs={logs} onClub={apply} />
          {logs.length === 200 && <p className={smallText}>The newest 200. Pick a club to see its older ones.</p>}
        </>
      ) : filter.clubId ? (
        <Empty title="No bulk sends match" text={`Club ${filter.clubId} has not sent a bulk marketing message yet.`}>
          <OtoButton tone="secondary" small onClick={() => apply("")}>Clear filter</OtoButton>
        </Empty>
      ) : <Empty title="No bulk sends yet" text="Sends show here when a club messages its members in bulk." />}
    </WhatsAppPage>
  )
}
