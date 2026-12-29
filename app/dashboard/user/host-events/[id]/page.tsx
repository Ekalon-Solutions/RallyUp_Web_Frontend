"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { OtoApplicationForm } from "@/components/oto/oto-application-form"
import { canEdit, decisionText } from "@/components/oto/oto-my-application"
import { Banner, displayFont, otoTheme, outlineButton } from "@/components/oto/oto-ui"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type OtoMine, type OtoMyApplication, type OtoReceipt } from "@/lib/api"
import { cn } from "@/lib/utils"

const LIST = "/dashboard/user/host-events"
const SAVED: Partial<Record<OtoReceipt["status"], string>> = {
  pending: "Sent for review. Our decision will show here.",
  approved: "Your event is live.",
  flagged: "Saved. Ticket sales are paused until we check the changes.",
}

function FormBanner({ app }: { app: OtoMyApplication }) {
  if (app.status !== "rejected") {
    return <Banner tone="warning" label="Live event">Saving changes pauses ticket sales until our team checks them.</Banner>
  }
  return (
    <Banner tone="error" label="Not approved">
      {decisionText(app)}{" "}
      {app.attempt + 1 >= app.maxAttempts ? "This will be your last attempt." : `This will be attempt ${app.attempt + 1} of ${app.maxAttempts}.`}
    </Banner>
  )
}

/** /new applies; /<application id> resubmits a rejected application or edits a live event. */
function HostEventForm() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [mine, setMine] = useState<OtoMine | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getMyOtoApplications()
    if (res.success && res.data) setMine(res.data)
    else setError(res.message || res.error || "This page could not be loaded")
  }, [])
  useEffect(() => { load() }, [load])

  const isNew = id === "new"
  const app = mine?.applications.find((a) => a._id === id) ?? null
  const blocked = mine && !isNew && (!app ? "This application was not found." : !canEdit(app) ? "This application can no longer be edited." : null)
  const title = isNew ? "Apply to Host an Event" : app?.status === "rejected" ? "Edit and Resubmit" : "Edit Event"

  return (
    <div className={cn(otoTheme, "flex flex-col gap-[22px]")}>
      <Link href={LIST} className="-mb-3 w-fit text-sm font-semibold text-muted-foreground hover:text-foreground">← Back to your events</Link>
      <h1 className={cn(displayFont, "text-[32px] leading-9 sm:text-[40px] sm:leading-[44px]")}>{title}</h1>
      {error || blocked ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <p className="text-sm">{error || blocked}</p>
          {error && <Button variant="outline" className={outlineButton} onClick={load}>Try again</Button>}
        </div>
      ) : !mine ? (
        <Skeleton className="h-96 w-full max-w-[860px]" aria-label="Loading" />
      ) : (
        <>
          {app && <div className="max-w-[860px]"><FormBanner app={app} /></div>}
          <OtoApplicationForm
            application={app}
            organizer={mine.organizer}
            hasLiveEvents={mine.applications.some((a) => a.status === "approved" || a.status === "flagged")}
            onCancel={() => router.push(LIST)}
            onSaved={({ status }) => { toast.success(SAVED[status] ?? "Saved"); router.push(LIST) }}
          />
        </>
      )}
    </div>
  )
}

export default function HostEventFormPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <HostEventForm />
      </DashboardLayout>
    </ProtectedRoute>
  )
}
