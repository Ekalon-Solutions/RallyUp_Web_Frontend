"use client"

import { useCallback, useEffect, useState } from "react"
import { apiClient } from "@/lib/api"

export type HealthStatus = "connected" | "degraded" | "disconnected"
export interface Health { status: HealthStatus | null; reason: string | null; at: number }

/** Shiprocket's state, asked again every minute. */
export function useHealth() {
  const [health, setHealth] = useState<Health | null>(null)
  const [busy, setBusy] = useState(true)
  const refresh = useCallback(async () => {
    setBusy(true)
    const res = await apiClient.getLogisticsHealth()
    setHealth(res.success && res.data
      ? { status: res.data.status as HealthStatus, reason: res.data.reason, at: Date.now() }
      : { status: null, reason: res.error ?? null, at: Date.now() })
    setBusy(false)
  }, [])
  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 60_000)
    return () => clearInterval(timer)
  }, [refresh])
  return { health, setHealth, busy, refresh }
}
