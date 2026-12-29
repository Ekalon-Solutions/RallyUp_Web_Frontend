import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"

export interface BillingAlert { _id: string; club: { _id: string; name: string; slug: string } | string; club_name?: string; alert_type: string; feature_key?: string; service_id?: string; description: string; severity: "warning" | "critical"; resolved: boolean; resolved_at?: string; resolved_by_name?: string; created_at: string }

export const ALERT_TYPES: Record<string, { label: string; text: string }> = {
  feature_above_tier: { label: "Feature above tier", text: "A feature is on that the club's paid tier does not include." },
  delinquent_premium_active: { label: "Unpaid, premium still on", text: "Billing is overdue but a premium feature is still active." },
  trial_expired_still_active: { label: "Trial expired, still on", text: "A trial feature ended and was not switched off." },
  manual_override_delinquent: { label: "Manual override", text: "A feature was switched on by hand for a club that owes money." },
}
export const alertClub = (a: BillingAlert) => a.club_name || (typeof a.club === "object" && a.club?.name) || "Unknown club"

/** Open or resolved billing alerts, critical first, with resolving one or many. */
export function useBillingAlerts(enabled: boolean, resolved: boolean, severity: string, type: string) {
  const [all, setAll] = useState<BillingAlert[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [resolving, setResolving] = useState<Set<string>>(new Set())
  const latest = useRef(0)

  const load = useCallback(async () => {
    const id = ++latest.current
    setLoading(true)
    const res = await apiClient.getBillingAlerts({ resolved, limit: 200 }).catch(() => null)
    if (id !== latest.current) return // open/resolved was switched meanwhile
    if (res?.success && res.data) setAll(res.data as BillingAlert[])
    setError(!res?.success)
    setLoading(false)
  }, [resolved])
  useEffect(() => { if (enabled) { setAll(null); void load() } }, [enabled, load])

  const alerts = useMemo(() => (all ?? [])
    .filter((a) => (severity === "all" || a.severity === severity) && (type === "all" || a.alert_type === type))
    .sort((a, b) => Number(b.severity === "critical") - Number(a.severity === "critical")), [all, severity, type])

  const resolve = async (ids: string[]) => {
    setResolving(new Set(ids))
    const results = await Promise.allSettled(ids.map((id) => apiClient.resolveBillingAlert(id)))
    const done = new Set(ids.filter((_, i) => { const r = results[i]; return r.status === "fulfilled" && r.value?.success }))
    setResolving(new Set())
    setAll((list) => list?.filter((a) => !done.has(a._id)) ?? null)
    if (done.size) toast.success(done.size === 1 ? "Alert resolved" : `${done.size} alerts resolved`)
    if (done.size < ids.length) toast.error(`${ids.length - done.size} could not be resolved. Try again.`)
  }

  return { all, alerts, loading, error, load, resolve, resolving }
}
