"use client"

import { useCallback, useEffect, useState } from "react"
import { LoadError } from "@/components/oto/oto-ui"
import { apiClient, type WhatsAppConfig } from "@/lib/api"
import { ListSkeleton } from "../parts"
import { WhatsAppPage } from "../whatsapp-page"
import { MessagesCard } from "./messages-card"
import { RateCard } from "./rate-card"
import { ConnectionCard, CredentialsCard, TierCard } from "./setup-cards"

export function SetupView() {
  const [config, setConfig] = useState<WhatsAppConfig | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getWhatsAppConfig()
    if (res.success && res.data) setConfig(res.data.config)
    else setError(res.error || "The WhatsApp setup could not be loaded.")
  }, [])
  useEffect(() => { load() }, [load])

  return (
    <WhatsAppPage tab="setup">
      {config ? (
        <div className="grid gap-3 md:grid-cols-2 md:gap-5">
          <ConnectionCard config={config} onChecked={load} />
          <TierCard config={config} onSaved={setConfig} />
          <CredentialsCard config={config} />
          <RateCard current={config.marketingRatePerMessage} onSaved={setConfig} />
        </div>
      ) : error ? <LoadError message={error} onRetry={load} /> : <ListSkeleton rows={4} />}
      <MessagesCard />
    </WhatsAppPage>
  )
}
