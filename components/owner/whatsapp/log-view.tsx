"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { Empty } from "@/components/oto/review/list-parts"
import { apiClient, type WhatsAppOptInLogEntry } from "@/lib/api"
import { triggerBlobDownload } from "@/lib/utils"
import { ListSkeleton, SearchChip } from "../parts"
import { WhatsAppPage } from "../whatsapp-page"
import { smallText } from "./bits"
import { ApplyButton, badClubId, ClubIdChip, ClubIdError } from "./club-filter"
import { ClubStatusCard } from "./club-status-card"
import { EmailsDialog, type LogEmail } from "./emails-dialog"
import { count } from "./format"
import { LogTable } from "./log-table"

const NONE = { clubId: "", search: "" }
interface LogData { logs: WhatsAppOptInLogEntry[]; total: number; emails: Map<string, LogEmail> | null }

export function LogView() {
  const [draft, setDraft] = useState(NONE)
  // A new object on every Apply, so pressing it again reloads.
  const [filter, setFilter] = useState(NONE)
  const [invalid, setInvalid] = useState(false)
  const [data, setData] = useState<LogData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<WhatsAppOptInLogEntry | null>(null)
  const [exporting, setExporting] = useState(false)

  const apply = (next = draft) => {
    setDraft(next)
    setInvalid(badClubId(next.clubId))
    if (!badClubId(next.clubId)) setFilter({ clubId: next.clubId.trim(), search: next.search.trim() })
  }
  const params = { clubId: filter.clubId || undefined, search: filter.search || undefined }

  useEffect(() => {
    let live = true
    setData(null)
    setError(null)
    const clubId = filter.clubId || undefined
    Promise.all([
      apiClient.listMarketingOptInLogs({ clubId, search: filter.search || undefined, limit: 200 }),
      apiClient.listMarketingServiceEmails({ clubId, limit: 200 }),
    ]).then(([logs, emails]) => {
      if (!live) return
      if (!logs.success || !logs.data) return setError(logs.error || "The log could not be loaded.")
      if (!emails.success) toast.error("The confirmation emails could not be loaded")
      setData({ ...logs.data, emails: emails.data?.emails ? new Map((emails.data.emails as LogEmail[]).map((e) => [e.optInLogId ?? e._id, e])) : null })
    })
    return () => { live = false }
  }, [filter])

  const download = async () => {
    setExporting(true)
    const res = await apiClient.downloadFile("/system-owner/whatsapp-marketing-logs/export.csv", { params })
    if (res.success && res.blob) triggerBlobDownload(res.blob, "whatsapp-optin-log.csv")
    else toast.error("The CSV could not be made. Try again.")
    setExporting(false)
  }

  const filtered = Boolean(filter.clubId || filter.search)
  return (
    <WhatsAppPage tab="log">
      <p className={smallText}>Every time a club switched WhatsApp marketing on or off. Nothing here can be edited.</p>
      <div className="flex flex-wrap items-center gap-2">
        <SearchChip label="Club, admin or note" value={draft.search} onChange={(search) => setDraft({ ...draft, search })} onEnter={() => apply()} />
        <ClubIdChip value={draft.clubId} onChange={(clubId) => setDraft({ ...draft, clubId })} onEnter={() => apply()} />
        <ApplyButton onClick={() => apply()} />
        <OtoButton tone="secondary" small disabled={exporting} onClick={download}><Icon name="download" className="size-[18px]" />Export CSV</OtoButton>
      </div>
      {invalid && <ClubIdError />}
      {filter.clubId && <ClubStatusCard key={filter.clubId} clubId={filter.clubId} onChanged={() => setFilter({ ...filter })} />}
      {error ? <LoadError message={error} onRetry={() => setFilter({ ...filter })} /> : !data ? <ListSkeleton /> : data.logs.length ? (
        <>
          <LogTable logs={data.logs} emails={data.emails} onClub={(clubId) => apply({ ...draft, clubId })} onEmail={setOpen} />
          {data.total > data.logs.length && <p className={smallText}>The newest {count(data.logs.length)} of {count(data.total)}. Search or pick a club to see older ones.</p>}
        </>
      ) : filtered ? (
        <Empty title="No changes match" text={`Nothing in the log matches ${[filter.search, filter.clubId && `Club ID ${filter.clubId}`].filter(Boolean).join(" and ")}. Try a club name, an admin or clear the search.`}>
          <OtoButton tone="secondary" small onClick={() => apply(NONE)}>Clear search</OtoButton>
        </Empty>
      ) : <Empty title="No changes yet" text="Clubs show here when they switch WhatsApp marketing on or off." />}
      {open && data?.emails?.get(open._id) && <EmailsDialog log={open} email={data.emails.get(open._id)!} onClose={() => setOpen(null)} />}
    </WhatsAppPage>
  )
}
