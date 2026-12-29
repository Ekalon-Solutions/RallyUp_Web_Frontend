"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { toast } from "sonner"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { ApproveDialog, RejectDialog, RevokeDialog, UnpublishDialog, type OtoDecision } from "@/components/oto/oto-dialogs"
import { DecisionCard, EventCards, OrganizerCards, ReviewHeader } from "@/components/oto/oto-review"
import { otoTheme, outlineButton } from "@/components/oto/oto-ui"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type ApiResponse, type OtoDecisionResult, type OtoRefundResult, type OtoReview } from "@/lib/api"
import { cn } from "@/lib/utils"

function reportRefunds(refunds: OtoRefundResult) {
  if (refunds.error || refunds.failed) {
    toast.error(refunds.error || `${refunds.failed} refunds failed. Use "Retry refunds" on this page.`)
  } else if (refunds.processed) {
    toast.success(`${refunds.processed} tickets refunded`)
  }
}

function OtoReviewDetail() {
  const { id } = useParams<{ id: string }>()
  const [review, setReview] = useState<OtoReview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<OtoDecision | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getOtoApplication(id)
    if (res.success && res.data) setReview(res.data)
    else setError(res.message || res.error || "The application could not be loaded")
  }, [id])
  useEffect(() => { load() }, [load])

  const decide = async (call: Promise<ApiResponse<OtoDecisionResult>>, done: string) => {
    setBusy(true)
    const res = await call
    setBusy(false)
    if (res.success) {
      setDialog(null)
      toast.success(done)
      if (res.data?.emailSent === false) toast.warning("The email to the organizer could not be sent")
      if (res.data?.refunds) reportRefunds(res.data.refunds)
    } else {
      toast.error(res.message || res.error || "That did not go through. Try again.")
      // 409: someone else decided, or the application changed. Show the current version.
      if (res.status !== 409) return
      setDialog(null)
    }
    await load()
  }

  const retryRefunds = async () => {
    setBusy(true)
    const res = await apiClient.retryOtoRefunds(id)
    setBusy(false)
    if (res.success && res.data) reportRefunds(res.data)
    else toast.error(res.message || res.error || "Refunds could not be started")
    await load()
  }

  const dialogProps = review && { review, busy, onClose: () => setDialog(null) }
  return (
    <div className={cn(otoTheme, "flex flex-col gap-[22px]")}>
      <Link href="/dashboard/oto-approvals" className="-mb-3 w-fit text-sm font-semibold text-muted-foreground hover:text-foreground">← Back to OTO Approvals</Link>
      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <p className="text-sm">{error}</p>
          <Button variant="outline" className={outlineButton} onClick={load}>Try again</Button>
        </div>
      ) : !review ? (
        <div className="space-y-[22px]" aria-label="Loading application">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <>
          <ReviewHeader r={review} />
          <div className="grid items-start gap-[22px] xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col gap-[22px]"><EventCards r={review} /></div>
            <div className="flex min-w-0 flex-col gap-[22px]">
              <OrganizerCards r={review} />
              <DecisionCard r={review} busy={busy} onDecide={setDialog} onRetryRefunds={retryRefunds} />
            </div>
          </div>
        </>
      )}

      {dialogProps && dialog === "approve" && (
        <ApproveDialog {...dialogProps} onSubmit={(p) => decide(apiClient.approveOtoApplication(id, p), review.status === "flagged" ? "Changes approved" : "Approved. The event is live.")} />
      )}
      {dialogProps && dialog === "reject" && (
        <RejectDialog {...dialogProps} onSubmit={(p) => decide(apiClient.rejectOtoApplication(id, p), "Application rejected")} />
      )}
      {dialogProps && dialog === "unpublish" && (
        <UnpublishDialog {...dialogProps} onSubmit={(p) => decide(apiClient.unpublishOtoApplication(id, p), "Event unpublished")} />
      )}
      {dialogProps && dialog === "revoke" && (
        <RevokeDialog {...dialogProps} onSubmit={() => decide(apiClient.revokeOtoTrust(id), "Trusted status revoked")} />
      )}
    </div>
  )
}

export default function OtoReviewPage() {
  return (
    <ProtectedRoute requireSystemOwner>
      <DashboardLayout>
        <OtoReviewDetail />
      </DashboardLayout>
    </ProtectedRoute>
  )
}
