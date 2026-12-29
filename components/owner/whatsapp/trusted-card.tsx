"use client"

import { useCallback, useEffect, useId, useState } from "react"
import { toast } from "sonner"
import { LoadError, OtoCard } from "@/components/oto/oto-ui"
import { Switch } from "@/components/ui/switch"
import { apiClient } from "@/lib/api"
import { ListSkeleton } from "../parts"
import { smallText } from "./bits"

/** Lifts one club's cap of 5,000 messages a day. Mount it with the club as `key`. */
export function TrustedCard({ clubId }: { clubId: string }) {
  const id = useId()
  const [trusted, setTrusted] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    const res = await apiClient.getWhatsAppTrustedStatus(clubId)
    if (res.success && res.data) setTrusted(res.data.trustedStatus)
    else setError(res.error || "This club's trusted status could not be loaded.")
  }, [clubId])
  useEffect(() => { load() }, [load])

  const change = async (value: boolean) => {
    setSaving(true)
    const res = await apiClient.setWhatsAppTrustedStatus(clubId, value)
    if (res.success && res.data) {
      setTrusted(res.data.trustedStatus)
      toast.success(value ? "Trusted: the cap of 5,000 a day is lifted." : "Not trusted: the cap of 5,000 a day applies.")
    } else toast.error(res.error || "The trusted status could not be saved")
    setSaving(false)
  }

  if (error) return <LoadError message={error} onRetry={load} />
  if (trusted === null) return <ListSkeleton rows={1} />
  return (
    <OtoCard title="Trusted club">
      <div className="flex items-center gap-4">
        <label htmlFor={id} className={`${smallText} flex-1`}>
          Club {clubId}. {trusted ? "Trusted: the cap of 5,000 messages a day is lifted." : "Not trusted: at most 5,000 messages a day."}
        </label>
        <Switch id={id} checked={trusted} disabled={saving} onCheckedChange={change} />
      </div>
    </OtoCard>
  )
}
