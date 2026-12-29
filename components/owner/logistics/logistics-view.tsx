"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { OtoButton, OtoCard } from "@/components/oto/oto-ui"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { apiClient } from "@/lib/api"
import { cn } from "@/lib/utils"
import { PageHead, Spinner } from "../parts"
import { smallText, StatusLine, type DotTone } from "../whatsapp/bits"
import { exactTime, longTime } from "../whatsapp/format"
import { CallLogCard } from "./call-log-card"
import { CouriersCard } from "./couriers-card"
import { useHealth, type HealthStatus } from "./use-health"

const STATES: Record<HealthStatus, { tone: DotTone; label: string }> = {
  connected: { tone: "success", label: "Connected" },
  degraded: { tone: "warning", label: "Connected, with trouble" },
  disconnected: { tone: "error", label: "Not connected" },
}
const UNKNOWN = { tone: "neutral" as const, label: "Could not check" }

export function LogisticsView() {
  const { health, setHealth, busy, refresh } = useHealth()
  const [pinging, setPinging] = useState(false)
  const [ping, setPing] = useState<{ ok: boolean; latencyMs: number; message: string; at: number } | null>(null)

  const test = async () => {
    setPinging(true)
    const res = await apiClient.testShiprocketConnectivity()
    if (res.success && res.data) {
      const { ok, latencyMs, message } = res.data
      const at = Date.now()
      setPing({ ok, latencyMs, message, at })
      setHealth({ status: ok ? "connected" : "disconnected", reason: ok ? null : message, at })
      if (ok) toast.success(`Shiprocket answered in ${latencyMs} ms.`)
      else toast.error(message || "Shiprocket did not answer. Check its setup.")
    } else toast.error(res.error || "The ping did not go through. Check your connection.")
    setPinging(false)
  }

  const state = health?.status ? STATES[health.status] ?? UNKNOWN : UNKNOWN
  return (
    <OwnerPage>
      <PageHead
        title="Logistics"
        subtitle="Health of the Shiprocket connection that club stores ship with."
        actions={<OtoButton tone="secondary" small disabled={busy} onClick={refresh}><Icon name="retry" className={cn("size-[18px]", busy && "animate-spin")} />Refresh</OtoButton>}
      />
      <div className="grid gap-3 md:grid-cols-2 md:gap-5">
        <OtoCard title="API handshake">
          <StatusLine tone={health ? state.tone : "neutral"}>{health ? state.label : "Checking"}</StatusLine>
          {health?.reason && <p className={smallText}>{health.reason}</p>}
          {health && <p className={smallText}>Checked {longTime(health.at)}</p>}
        </OtoCard>
        <OtoCard title="Test connectivity">
          <p className={smallText}>{!ping ? "Signs in to Shiprocket now and times it." : ping.ok ? `Last ping ${ping.latencyMs} ms · ${exactTime(ping.at)}` : `Last ping failed · ${exactTime(ping.at)}`}</p>
          <OtoButton tone="secondary" small disabled={pinging} onClick={test} className="w-fit">{pinging && <Spinner />}{pinging ? "Pinging" : "Ping Shiprocket"}</OtoButton>
        </OtoCard>
      </div>
      <CouriersCard />
      <CallLogCard />
    </OwnerPage>
  )
}
