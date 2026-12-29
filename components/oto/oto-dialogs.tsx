"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import type { OtoReview } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { categoryLabel } from "./oto-format"
import { Banner, displayFont, otoTheme, outlineButton } from "./oto-ui"

// Both lists are checked by the API (oneTimeOrganizerService.ts); keep them in step.
const REJECT_REASONS = [
  "Misleading or incomplete information",
  "Identity could not be verified",
  "Payout account could not be verified",
  "Event type not allowed",
  "Unsafe or prohibited content",
  "Other",
]
const UNPUBLISH_REASONS = [
  "Price changed after sales opened",
  "Misleading price or details",
  "Bank details could not be verified",
  "Unsafe or prohibited content",
  "Other",
]

export type OtoDecision = "approve" | "reject" | "unpublish" | "revoke"

interface DialogProps<T> {
  review: OtoReview
  busy: boolean
  onClose: () => void
  onSubmit: (payload: T) => void
}

function Shell({ title, description, action, destructive, disabled, busy, onClose, onSubmit, children }: {
  title: string
  description: string
  action?: string
  destructive?: boolean
  disabled?: boolean
  busy?: boolean
  onClose: () => void
  onSubmit?: () => void
  children?: React.ReactNode
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent hideCloseButton className={cn(otoTheme, "max-w-[520px] rounded-2xl border-[hsl(var(--oto-border-strong))] bg-card p-5 sm:rounded-2xl sm:p-6")}>
        <DialogHeader className="text-left">
          <DialogTitle className={cn(displayFont, "text-2xl leading-7 tracking-normal")}>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter className="gap-2.5 sm:space-x-0">
          <Button variant="outline" className={outlineButton} onClick={onClose} disabled={busy}>{action ? "Cancel" : "Close"}</Button>
          {action && (
            <Button variant={destructive ? "destructive" : "default"} className="font-semibold" onClick={onSubmit} disabled={disabled || busy}>
              {busy && <Loader2 className="animate-spin" />}
              {action}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Check({ id, checked, onChange, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="size-[18px] rounded-[5px] border-input data-[state=checked]:border-primary" />
      <Label htmlFor={id} className="cursor-pointer text-sm font-medium leading-5">{children}</Label>
    </div>
  )
}

function ReasonAndNote({ reasons, reason, onReason, note, onNote }: {
  reasons: string[]
  reason: string
  onReason: (v: string) => void
  note: string
  onNote: (v: string) => void
}) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="oto-reason" className="text-xs font-medium text-muted-foreground">Reason</Label>
        <Select value={reason} onValueChange={onReason}>
          <SelectTrigger id="oto-reason" className="bg-card"><SelectValue /></SelectTrigger>
          <SelectContent className={otoTheme}>
            {reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="oto-note" className="text-xs font-medium text-muted-foreground">Note to organizer (optional)</Label>
        <Textarea id="oto-note" value={note} onChange={(e) => onNote(e.target.value)} maxLength={1000} placeholder="Add a short explanation" className="min-h-[84px] bg-card" />
      </div>
    </>
  )
}

export function ApproveDialog({ review, busy, onClose, onSubmit }: DialogProps<{ version: string; overviewReviewed: boolean; applicantVerified: boolean }>) {
  const [overviewReviewed, setOverview] = useState(false)
  const [applicantVerified, setApplicant] = useState(false)
  const type = categoryLabel(review.event.category)
  const flagged = review.status === "flagged"
  return (
    <Shell
      title={flagged ? "Approve these changes?" : "Approve this application?"}
      description={
        flagged
          ? `${review.event.title} stays live${review.event.salesPaused ? " and ticket sales resume right away" : ""}. Open reports are marked as resolved.`
          : `${review.organizer.name} gets event creation access for ${type}. ${review.event.title} publishes right away. The platform fee of ${review.platformFeePercent}% (plus 18% GST) is locked for this event.`
      }
      action={flagged ? "Approve changes" : "Approve"}
      disabled={!overviewReviewed || !applicantVerified}
      busy={busy}
      onClose={onClose}
      onSubmit={() => onSubmit({ version: review.version, overviewReviewed, applicantVerified })}
    >
      <Check id="oto-overview" checked={overviewReviewed} onChange={setOverview}>
        {flagged ? "Changes and reports reviewed" : "Event type and overview reviewed"}
      </Check>
      <Check id="oto-applicant" checked={applicantVerified} onChange={setApplicant}>
        {flagged ? "Organizer identity and payout account verified" : "Applicant identity and payout account verified"}
      </Check>
      {!flagged && (
        <Banner tone="warning" label="Trusted organizer">
          {review.organizer.name} can create {type} events. They publish without review unless reported.
        </Banner>
      )}
    </Shell>
  )
}

export function RejectDialog({ review, busy, onClose, onSubmit }: DialogProps<{ reason: string; note?: string; notify: boolean }>) {
  const [reason, setReason] = useState(REJECT_REASONS[0])
  const [note, setNote] = useState("")
  const [notify, setNotify] = useState(true)
  const attempt = `attempt ${review.attempt} of ${review.maxAttempts}`
  const final = review.attempt >= review.maxAttempts
  return (
    <Shell
      title={final ? "Reject for the last time?" : "Reject this application?"}
      description={
        final
          ? `This is ${attempt}. The organizer cannot edit or resubmit after this.`
          : `The organizer can edit their details and resubmit. This is ${attempt}.`
      }
      action={final ? "Reject and close" : "Reject application"}
      destructive
      busy={busy}
      onClose={onClose}
      onSubmit={() => onSubmit({ reason, note: note.trim() || undefined, notify })}
    >
      <ReasonAndNote reasons={REJECT_REASONS} reason={reason} onReason={setReason} note={note} onNote={setNote} />
      <div className="flex items-center gap-2.5">
        <Switch id="oto-notify" checked={notify} onCheckedChange={setNotify} />
        <Label htmlFor="oto-notify" className="cursor-pointer text-sm font-medium">Email the organizer with this reason</Label>
      </div>
    </Shell>
  )
}

export function UnpublishDialog({ review, busy, onClose, onSubmit }: DialogProps<{ reason: string; note?: string; revokeTrust: boolean }>) {
  const [reason, setReason] = useState(UNPUBLISH_REASONS[0])
  const [note, setNote] = useState("")
  const trusted = review.organizer.trustStatus === "trusted"
  const [revokeTrust, setRevoke] = useState(trusted)
  const sold = review.event.ticketsSold
  return (
    <Shell
      title="Unpublish and suspend?"
      description={`${review.event.title} goes offline now and cannot be put back. ${
        sold ? `${sold} ${sold === 1 ? "ticket is" : "tickets are"} refunded under the One-Time Organizers refund policy.` : "No tickets have been sold."
      }`}
      action="Unpublish event"
      destructive
      busy={busy}
      onClose={onClose}
      onSubmit={() => onSubmit({ reason, note: note.trim() || undefined, revokeTrust })}
    >
      <ReasonAndNote reasons={UNPUBLISH_REASONS} reason={reason} onReason={setReason} note={note} onNote={setNote} />
      {trusted && (
        <Check id="oto-revoke" checked={revokeTrust} onChange={setRevoke}>
          Also revoke trusted status and hold future submissions for review
        </Check>
      )}
    </Shell>
  )
}

export function RevokeDialog({ review, busy, onClose, onSubmit }: DialogProps<void>) {
  return (
    <Shell
      title="Revoke trusted status?"
      description={`New events from ${review.organizer.name} will wait for review. ${review.event.title} is not affected.`}
      action="Revoke trusted status"
      destructive
      busy={busy}
      onClose={onClose}
      onSubmit={() => onSubmit()}
    />
  )
}

export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <Shell title="Approval rules" description="How one-time organizer applications are handled." onClose={onClose}>
      <ul className="list-disc space-y-2 pl-5 text-sm">
        <li>Events and activities only. Donations are not available to one-time organizers.</li>
        <li>A first approval makes an organizer trusted for that event type. Later submissions of that type publish automatically.</li>
        <li>Editing a live event or changing bank details pauses ticket sales and sends it back here.</li>
        <li>A member report sends a live event back here. Sales stay open while you review it.</li>
        <li>An application can be submitted 3 times. The third rejection closes it.</li>
      </ul>
    </Shell>
  )
}
