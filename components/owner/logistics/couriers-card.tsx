"use client"

import { useCallback, useEffect, useState } from "react"
import { LoadError } from "@/components/oto/oto-ui"
import { apiClient } from "@/lib/api"
import { ListSkeleton } from "../parts"
import { ActionCard, RefreshButton, smallText } from "../whatsapp/bits"

export function CouriersCard() {
  const [couriers, setCouriers] = useState<{ id: number; name: string; etd?: string }[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)

  const load = useCallback(async (fresh: boolean) => {
    setBusy(true)
    const res = await apiClient.getShiprocketCouriers(fresh)
    if (res.success && res.data) setCouriers(res.data.couriers ?? [])
    setError(res.success ? null : res.error || "The couriers could not be loaded.")
    setBusy(false)
  }, [])
  useEffect(() => { load(false) }, [load])

  return (
    <ActionCard title={couriers ? `Available couriers · ${couriers.length}` : "Available couriers"} action={<RefreshButton label="Refresh couriers" busy={busy} onClick={() => load(true)} />}>
      {error ? <LoadError message={error} onRetry={() => load(true)} /> : !couriers ? <ListSkeleton rows={1} /> : couriers.length === 0 ? (
        <p className={smallText}>No couriers loaded. Check that Shiprocket is connected, then refresh.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {couriers.map((c) => (
            <li key={c.id} className="flex min-h-9 items-center rounded-[18px] border border-input px-3.5 py-1 text-sm leading-5">{c.name}{c.etd && <span className="text-muted-foreground">&nbsp;· {c.etd}</span>}</li>
          ))}
        </ul>
      )}
    </ActionCard>
  )
}
