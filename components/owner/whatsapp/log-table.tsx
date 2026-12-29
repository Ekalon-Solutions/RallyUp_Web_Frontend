import { OtoTag, type OtoTagData } from "@/components/oto/oto-ui"
import type { WhatsAppOptInAction, WhatsAppOptInLogEntry } from "@/lib/api"
import { cn } from "@/lib/utils"
import { DataTable } from "../parts"
import { ClubName } from "./club-filter"
import type { LogEmail } from "./emails-dialog"
import { shortTime } from "./format"

const ACTIONS: Record<WhatsAppOptInAction, OtoTagData> = {
  enabled: { tone: "success", label: "Enabled" },
  re_enabled: { tone: "success", label: "Enabled again" },
  disabled: { tone: "neutral", label: "Disabled" },
  system_override_disabled: { tone: "error", label: "Turned off by System Owner" },
  reset_role_change: { tone: "warning", label: "Reset after a role change" },
  communication_error: { tone: "error", label: "Email did not arrive" },
}
export const actionTag = (action: WhatsAppOptInAction): OtoTagData => ACTIONS[action] ?? { tone: "neutral", label: action }
const SOURCES: Record<string, string> = { mobile_app: "Mobile app", web_dashboard: "Web dashboard", system: "System" }
const source = (l: WhatsAppOptInLogEntry) => SOURCES[l.source] ?? l.source

const Note = ({ text }: { text?: string }) => (text ? <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{text}</p> : null)

export function LogTable({ logs, emails, onClub, onEmail }: { logs: WhatsAppOptInLogEntry[]; emails: Map<string, LogEmail> | null; onClub: (clubId: string) => void; onEmail: (log: WhatsAppOptInLogEntry) => void }) {
  const emailLink = (l: WhatsAppOptInLogEntry, className: string, before = "") => {
    const email = emails?.get(l._id)
    if (!email) return null
    return (
      <button type="button" aria-label={`Confirmation emails for ${l.clubName || "this club"}`} onClick={() => onEmail(l)} className={cn("rounded-[6px] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground", className)}>
        {before}{email.attempts} of {email.maxAttempts} · {email.recipients.some((r) => r.openedAt) ? "Opened" : "Not opened"}
      </button>
    )
  }
  return (
    <DataTable
      label="Opt-in log"
      rows={logs}
      rowKey={(l) => l._id}
      columns={[
        { id: "time", label: "Time", className: "whitespace-nowrap", cell: (l) => shortTime(l.createdAt) },
        { id: "club", label: "Club", cell: (l) => <ClubName name={l.clubName} onPick={() => onClub(l.clubId)} /> },
        { id: "action", label: "Action", cell: (l) => <><OtoTag {...actionTag(l.action)} /><Note text={l.note} /></> },
        { id: "source", label: "Source", cell: source },
        { id: "admin", label: "Admin", cell: (l) => <span title={l.actorId}>{l.actorName || "—"}</span> },
        { id: "terms", label: "T&C", cell: (l) => l.tcVersion || "—" },
        { id: "email", label: "Email", cell: (l) => emailLink(l, "text-left text-sm font-semibold leading-5") ?? "—" },
      ]}
      phone={(l) => (
        <>
          <div className="flex items-start justify-between gap-3 text-[15px] leading-[22px]">
            <ClubName name={l.clubName} onPick={() => onClub(l.clubId)} />
            <span className="max-w-[55%] shrink-0"><OtoTag {...actionTag(l.action)} /></span>
          </div>
          <p className="text-muted-foreground">{shortTime(l.createdAt)} · {source(l)} · {l.actorName || "—"}</p>
          <p className="text-muted-foreground">T&amp;C {l.tcVersion || "—"}{emails?.has(l._id) && <> · {emailLink(l, "", "email ")}</>}</p>
          <Note text={l.note} />
        </>
      )}
    />
  )
}
