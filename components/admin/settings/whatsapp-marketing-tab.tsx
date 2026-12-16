"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { MessageSquare, Info } from "lucide-react"
import { toast } from "sonner"
import { useRequiredClubId } from "@/hooks/useRequiredClubId"
import { useClubFeatures } from "@/hooks/useClubFeatures"
import { apiClient, WhatsAppMarketingStatus, WhatsAppMarketingTerms } from "@/lib/api"
import { WhatsAppMarketingTermsModal } from "@/components/modals/whatsapp-marketing-terms-modal"
import { WhatsAppBulkSend } from "@/components/admin/whatsapp-bulk-send"
import { WhatsAppStatusCard } from "@/components/admin/whatsapp-status-card"
import { LockedFeaturePage, FeatureUnavailableOverlay } from "@/components/feature-gate"
import { useCanManageFees } from "@/hooks/useCanManageFees"

export function WhatsAppMarketingTab() {
  const clubId = useRequiredClubId()
  const { isEnabled, loading: featuresLoading, config } = useClubFeatures(clubId)
  const canManageFees = useCanManageFees()
  const [status, setStatus] = useState<WhatsAppMarketingStatus | null>(null)
  const [terms, setTerms] = useState<WhatsAppMarketingTerms | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const [showCancelTip, setShowCancelTip] = useState(false)
  const [toggling, setToggling] = useState(false)

  const load = useCallback(async () => {
    if (!clubId) return
    try {
      const res = await apiClient.getWhatsAppMarketingStatus(clubId)
      if (res.success && res.data) {
        setStatus(res.data.status)
        setTerms(res.data.terms)
      } else {
        toast.error(res.error || "Failed to load WhatsApp Marketing status")
      }
    } catch {
      toast.error("Failed to load WhatsApp Marketing status")
    } finally {
      setLoading(false)
    }
  }, [clubId])

  const featureEnabled = isEnabled("wa_marketing")

  useEffect(() => {
    if (featuresLoading || !featureEnabled) return
    load()
  }, [load, featuresLoading, featureEnabled])

  const handleToggle = async (next: boolean) => {
    if (!clubId) return
    if (!status) {
      toast.error("Still loading WhatsApp Marketing status — try again in a moment.")
      return
    }

    // Enabling for the first time (or after a Terms reset) → mandatory T&C modal.
    if (next && status.needsAcceptance) {
      setShowCancelTip(false)
      setModalOpen(true)
      return
    }

    if (toggling) return
    setToggling(true)
    try {
      const res = await apiClient.setWhatsAppMarketingEnabled(clubId, next)
      if (res.success && res.data) {
        setStatus(res.data.status)
        toast.success(next ? "WhatsApp Marketing enabled" : "WhatsApp Marketing disabled")
      } else if (res.status === 409) {
        // Backend says consent is required — open the modal.
        setModalOpen(true)
      } else {
        toast.error(res.error || "Failed to update")
      }
    } catch {
      toast.error("Failed to update")
    } finally {
      setToggling(false)
    }
  }

  const handleAccept = async () => {
    if (!clubId) return
    setAccepting(true)
    try {
      const res = await apiClient.acceptWhatsAppMarketingTerms(clubId)
      if (res.success && res.data) {
        setStatus(res.data.status)
        setModalOpen(false)
        toast.success("Terms accepted — WhatsApp Marketing enabled")
      } else {
        toast.error(res.error || "Failed to record acceptance")
      }
    } catch {
      toast.error("Failed to record acceptance")
    } finally {
      setAccepting(false)
    }
  }

  const handleCancel = () => {
    // Toggle stays OFF; show a tooltip explaining why.
    setModalOpen(false)
    setShowCancelTip(true)
  }

  const enabled = status?.enabled ?? false
  const pdfUrl = clubId ? apiClient.getWhatsAppMarketingTermsPdfUrl(clubId) : "#"

  if (!featuresLoading && !featureEnabled) {
    return (
      <LockedFeaturePage
        featureKey="wa_marketing"
        featureLabel="WhatsApp Marketing"
        clubId={clubId ?? ""}
        currentTier={config?.billing_tier}
      />
    )
  }

  return (
    <div className="relative space-y-4">
      {clubId && (
        <FeatureUnavailableOverlay featureKey="wa_marketing" featureLabel="WhatsApp Marketing" clubId={clubId} />
      )}

      {/* Service status + billing usage — financial admins only */}
      {canManageFees && <WhatsAppStatusCard clubId={clubId} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-green-600" />
            WhatsApp Marketing
          </CardTitle>
          <CardDescription>
            Send promotional WhatsApp broadcasts to your members. Requires acceptance of the billing
            Terms & Conditions ({status ? `INR ${status.ratePerMessage} / message + ${status.gstPercent}% GST` : "INR 1.5 / message + GST"}).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-4">
            <div className="space-y-0.5">
              <Label className="text-base">Enable WhatsApp Marketing</Label>
              {status?.enabled && (
                <p className="text-sm text-muted-foreground">
                  {`Terms accepted${status.lastAcceptedByName ? ` by ${status.lastAcceptedByName}` : ""}.`}
                </p>
              )}
            </div>

            <TooltipProvider>
              <Tooltip open={showCancelTip} onOpenChange={setShowCancelTip}>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Switch
                      checked={enabled}
                      disabled={loading}
                      onCheckedChange={handleToggle}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-xs flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 flex-shrink-0" />
                  Marketing messages cannot be sent until the Terms & Conditions are accepted.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {status?.enabled && (
            <div className="flex items-center gap-2">
              <Badge>T&C Accepted</Badge>
              <Badge className="bg-green-600">Active</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk send is only meaningful once the service is enabled. */}
      {clubId && status?.enabled && status?.tcAccepted && <WhatsAppBulkSend clubId={clubId} />}

      <WhatsAppMarketingTermsModal
        open={modalOpen}
        terms={terms}
        pdfUrl={pdfUrl}
        accepting={accepting}
        onAccept={handleAccept}
        onCancel={handleCancel}
      />
    </div>
  )
}
