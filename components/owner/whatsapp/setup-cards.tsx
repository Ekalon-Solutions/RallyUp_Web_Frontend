"use client"

import { useState } from "react"
import { toast } from "sonner"
import { DetailRow, displaySemi, OtoButton, OtoCard, OtoTag } from "@/components/oto/oto-ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiClient, type WhatsAppConfig, type WhatsAppMetaTier } from "@/lib/api"
import { cn } from "@/lib/utils"
import { Field, Meter, Spinner } from "../parts"
import { smallText, StatusLine } from "./bits"
import { count, longTime } from "./format"

export function ConnectionCard({ config, onChecked }: { config: WhatsAppConfig; onChecked: () => Promise<void> }) {
  const [testing, setTesting] = useState(false)
  const { connectionStatus: status, lastError, lastCheckedAt } = config
  const code = status === "error" && lastError?.code

  const test = async () => {
    setTesting(true)
    const res = await apiClient.testWhatsAppConnection()
    // The API answers 200 whether or not AiSensy did: the verdict is in the body.
    if (res.success && res.data?.connectionStatus === "active") toast.success("Connected: AiSensy answered.")
    else toast.error(res.data?.metaErrorCode ? `Not connected: Meta error ${res.data.metaErrorCode}` : res.data?.error || res.error || "Not connected")
    await onChecked()
    setTesting(false)
  }

  return (
    <OtoCard title="Connection">
      <StatusLine tone={status === "active" ? "success" : status === "error" ? "error" : "neutral"}>
        {status === "active" ? "Connected to AiSensy" : status === "error" ? `Not connected${code ? ` · Meta error ${code}` : ""}` : "Not set up"}
      </StatusLine>
      {status === "error" && lastError?.message && <p className="text-sm leading-5 text-[hsl(var(--oto-error))] [overflow-wrap:anywhere]">{lastError.message}</p>}
      <p className={smallText}>{lastCheckedAt ? `Last checked ${longTime(lastCheckedAt)}` : "Not checked yet"}</p>
      <OtoButton tone="secondary" small disabled={testing} onClick={test} className="w-fit">{testing && <Spinner />}{testing ? "Testing" : "Test connection"}</OtoButton>
    </OtoCard>
  )
}

const TIERS: Record<WhatsAppMetaTier, { name: string; option: string }> = {
  TIER_250: { name: "Tier 1", option: "Tier 1 · 250 a day" },
  TIER_1K: { name: "Tier 2", option: "Tier 2 · 1,000 a day" },
  TIER_10K: { name: "Tier 3", option: "Tier 3 · 10,000 a day" },
  TIER_100K: { name: "Tier 4", option: "Tier 4 · 100,000 a day" },
  UNLIMITED: { name: "Unlimited", option: "Unlimited" },
}

export function TierCard({ config, onSaved }: { config: WhatsAppConfig; onSaved: (config: WhatsAppConfig) => void }) {
  const [saving, setSaving] = useState(false)
  const { metaTier, tierLimit, sentInWindow } = config
  const capped = metaTier !== "UNLIMITED"

  const change = async (next: WhatsAppMetaTier) => {
    setSaving(true)
    const res = await apiClient.updateWhatsAppConfig({ metaTier: next })
    if (res.success && res.data) {
      onSaved(res.data.config)
      toast.success(`Meta tier saved: ${TIERS[next].option}`)
    } else toast.error(res.error || "The tier could not be saved")
    setSaving(false)
  }

  return (
    <OtoCard title="Meta messaging tier">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn(displaySemi, "text-[34px] leading-9")}>{count(sentInWindow)}</span>
        <span className={smallText}>{capped ? `of ${count(tierLimit)} today · ${TIERS[metaTier].name}` : "today · Unlimited"}</span>
      </p>
      {capped && <Meter value={sentInWindow} max={tierLimit} label="Messages sent today" />}
      <p className={smallText}>Messages over the daily cap queue and go out in batches.</p>
      <Field label="Tier">
        {(ids) => (
          <Select value={metaTier} onValueChange={(v) => change(v as WhatsAppMetaTier)} disabled={saving}>
            <SelectTrigger {...ids}><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(TIERS).map(([value, t]) => <SelectItem key={value} value={value}>{t.option}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </Field>
    </OtoCard>
  )
}

export function CredentialsCard({ config }: { config: WhatsAppConfig }) {
  return (
    <OtoCard title="API credentials">
      <dl className="space-y-1.5">
        <DetailRow label="Channel ID">{config.channelId || "—"}</DetailRow>
        <DetailRow label="Namespace">{config.namespace || "—"}</DetailRow>
        <DetailRow label="Project API key">{config.apiKeyMasked || "—"}</DetailRow>
        <DetailRow label="Environment">{config.envConfigured ? <OtoTag tone="success" label="Configured" /> : <OtoTag tone="error" label="Keys missing" />}</DetailRow>
      </dl>
      <p className={smallText}>View only. Loaded from the server.</p>
    </OtoCard>
  )
}
