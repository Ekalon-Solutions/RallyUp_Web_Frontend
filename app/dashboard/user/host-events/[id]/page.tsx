"use client"

import { useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { HostPage, HostShell, useMine } from "@/components/oto/host-page"
import { OtoApplicationForm } from "@/components/oto/oto-application-form"
import { canEdit, decisionText } from "@/components/oto/oto-my-application"
import { HOST, isApproved } from "@/components/oto/oto-my-status"
import { Notice } from "@/components/oto/oto-ui"
import type { OtoMyApplication, OtoReceipt } from "@/lib/api"

const SAVED: Partial<Record<OtoReceipt["status"], string>> = {
  pending: "Sent for review. Our decision will show here.",
  approved: "Your event is live.",
  flagged: "Saved. Ticket sales are paused until we check the changes.",
}

function FormNotice({ app }: { app: OtoMyApplication }) {
  if (app.status !== "rejected") {
    return <Notice icon="alert" tone="warning" title="This event is live">Saving changes pauses ticket sales until our team checks them.</Notice>
  }
  return (
    <Notice icon="alert" tone="error" title="Not approved">
      {decisionText(app)} {app.attempt + 1 >= app.maxAttempts ? "This will be your last attempt." : `This will be attempt ${app.attempt + 1} of ${app.maxAttempts}.`}
    </Notice>
  )
}

/** /new creates an event; /<id> resubmits a rejected event or edits a live one. */
function HostEventForm() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: mine, error, load } = useMine()
  const isNew = id === "new"
  const organizer = mine?.organizer ?? null
  const app = mine?.applications.find((a) => a._id === id) ?? null

  // Only approved organizers create events; everyone else starts with (or sees the state of) their request.
  const notYet = Boolean(mine && isNew && !isApproved(organizer))
  useEffect(() => { if (notYet) router.replace(`${HOST}/profile`) }, [notYet, router])

  const blocked = mine && !isNew && (!app ? "This event was not found." : !canEdit(app, organizer) ? "This event can no longer be edited." : null)
  return (
    <HostPage
      back
      title={isNew ? "New event" : app?.status === "rejected" ? "Edit and resubmit" : "Edit event"}
      loading={!mine || notYet}
      error={blocked || (mine ? null : error)}
      onRetry={blocked ? undefined : load}
    >
      {app && <div className="max-w-[860px]"><FormNotice app={app} /></div>}
      {organizer && (
        <OtoApplicationForm
          application={app}
          organizer={organizer}
          onCancel={() => router.push(HOST)}
          onSaved={({ status }) => { toast.success(SAVED[status] ?? "Saved"); router.push(HOST) }}
        />
      )}
    </HostPage>
  )
}

export default function HostEventFormPage() {
  return <HostShell><HostEventForm /></HostShell>
}
