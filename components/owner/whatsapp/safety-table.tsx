import { OtoTag, type OtoTagData } from "@/components/oto/oto-ui"
import type { WhatsAppSafetyLogEntry } from "@/lib/api"
import { cn } from "@/lib/utils"
import { DataTable, TwoLines } from "../parts"
import { ClubName } from "./club-filter"
import { count, rupees, shortTime } from "./format"

const RESULTS: Record<WhatsAppSafetyLogEntry["result"], OtoTagData> = {
  sent: { tone: "success", label: "Sent" },
  partial: { tone: "warning", label: "Partial" },
  rejected: { tone: "error", label: "Rejected" },
}
const Result = ({ log }: { log: WhatsAppSafetyLogEntry }) => <OtoTag {...(RESULTS[log.result] ?? { tone: "neutral", label: log.result })} />
const errorText = "text-[hsl(var(--oto-error))]"
const Rejection = ({ log }: { log: WhatsAppSafetyLogEntry }) => (log.rejectionReason ? <p className={cn("mt-0.5 text-[13px] leading-[18px]", errorText)}>{log.rejectionReason}</p> : null)

/** "super_admin" is "Super Admin". */
const role = (r?: string) => r?.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
const suppressed = ({ suppressed: s }: WhatsAppSafetyLogEntry) => count(s.optedOut + s.blockedMember + s.cooldown + s.invalidPhone)
const complaints = (l: WhatsAppSafetyLogEntry) => l.userBlocksReported + l.spamReports

export function SafetyTable({ logs, onClub }: { logs: WhatsAppSafetyLogEntry[]; onClub: (clubId: string) => void }) {
  return (
    <DataTable
      label="Safety log"
      rows={logs}
      rowKey={(l) => l._id}
      columns={[
        { id: "time", label: "Time", className: "whitespace-nowrap", cell: (l) => shortTime(l.createdAt) },
        { id: "club", label: "Club and template", cell: (l) => <TwoLines title={<ClubName name={l.clubName} onPick={() => onClub(l.clubId)} />} sub={l.templateName} /> },
        { id: "by", label: "Sent by", cell: (l) => <TwoLines title={l.triggeredByName || "—"} sub={role(l.triggeredByRole)} /> },
        { id: "result", label: "Result", cell: (l) => <><Result log={l} /><Rejection log={l} /></> },
        { id: "sent", label: "Sent", cell: (l) => count(l.sent) },
        { id: "suppressed", label: "Suppressed", cell: suppressed },
        { id: "cost", label: "Cost", cell: (l) => rupees(l.estimatedCostInr) },
        { id: "blocks", label: "Blocks / spam", cell: (l) => <span className={complaints(l) ? cn("font-semibold", errorText) : undefined}>{l.userBlocksReported} / {l.spamReports}</span> },
      ]}
      phone={(l) => (
        <>
          <div className="flex items-start justify-between gap-3 text-[15px] leading-[22px]">
            <ClubName name={l.clubName} onPick={() => onClub(l.clubId)} />
            <span className="shrink-0"><Result log={l} /></span>
          </div>
          <Rejection log={l} />
          <p className="text-muted-foreground [overflow-wrap:anywhere]">{shortTime(l.createdAt)} · {l.templateName}</p>
          <p className="text-muted-foreground">{[l.triggeredByName || "—", role(l.triggeredByRole)].filter(Boolean).join(" · ")}</p>
          <p className="text-muted-foreground">Sent {count(l.sent)} · suppressed {suppressed(l)} · {rupees(l.estimatedCostInr)} · <span className={complaints(l) ? errorText : undefined}>{l.userBlocksReported} blocks, {l.spamReports} spam</span></p>
        </>
      )}
    />
  )
}
