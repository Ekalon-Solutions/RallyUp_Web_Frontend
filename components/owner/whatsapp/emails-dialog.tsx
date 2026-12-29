import { DetailRow, OtoButton, OtoCard } from "@/components/oto/oto-ui"
import type { WhatsAppOptInLogEntry, WhatsAppServiceEmailEntry } from "@/lib/api"
import { OwnerDialog } from "../parts"
import { longTime } from "./format"
import { actionTag } from "./log-table"

/** The API also sends which log entry an email belongs to. */
export type LogEmail = WhatsAppServiceEmailEntry & { optInLogId?: string }

const DELIVERY = { sent: "To everyone", partial: "To some of them", failed: "To nobody" }

export function EmailsDialog({ log, email, onClose }: { log: WhatsAppOptInLogEntry; email: LogEmail; onClose: () => void }) {
  const opened = email.recipients.filter((r) => r.openedAt)
  return (
    <OwnerDialog
      width="md"
      title="Confirmation emails"
      description={`${log.clubName || "Unnamed club"} · ${actionTag(log.action).label} on ${longTime(log.createdAt)}. Used to settle billing disputes.`}
      onClose={onClose}
      footer={<OtoButton onClick={onClose}>Close</OtoButton>}
    >
      <OtoCard title={`${email.ticketId} · attempt ${email.attempts} of ${email.maxAttempts}`}>
        <dl className="space-y-1.5">
          <DetailRow label="Sent">{longTime(email.createdAt)}</DetailRow>
          <DetailRow label="About">{email.type === "activation" ? "WhatsApp marketing switched on" : "WhatsApp marketing switched off"}</DetailRow>
          <DetailRow label="To">{email.recipients.map((r) => `${r.email}${r.role === "primary_owner" ? " (club owner)" : ""}${r.delivered ? "" : " · not delivered"}`).join("\n") || "Nobody"}</DetailRow>
          <DetailRow label="Delivered">{DELIVERY[email.status]}{email.status !== "sent" && email.lastError ? `. ${email.lastError}` : ""}</DetailRow>
          <DetailRow label="Opened">{opened.map((r) => `${r.email}, ${longTime(r.openedAt!)}${r.openCount > 1 ? ` (${r.openCount} times)` : ""}`).join("\n") || "Not opened"}</DetailRow>
        </dl>
      </OtoCard>
    </OwnerDialog>
  )
}
