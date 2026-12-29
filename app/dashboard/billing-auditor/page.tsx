"use client"

import { useState } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Icon } from "@/components/nav-icon"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { DecisionBar, Empty, Kpis, OwnerPage } from "@/components/oto/review/list-parts"
import { AlertsTable } from "@/components/owner/billing/alerts-table"
import { ALERT_TYPES, useBillingAlerts } from "@/components/owner/billing/use-billing-alerts"
import { Chip, ListSkeleton, PageHead, Spinner, TabStrip } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"

const SEVERITIES = [{ value: "all", label: "All severities" }, { value: "critical", label: "Critical only" }, { value: "warning", label: "Warnings only" }]
const TYPES = [{ value: "all", label: "All problems" }, ...Object.entries(ALERT_TYPES).map(([value, { label }]) => ({ value, label }))]

export default function BillingAuditorPage() {
  const { user, isLoading } = useAuth()
  const isOwner = user?.role === "system_owner"
  const [view, setView] = useState("open")
  const [severity, setSeverity] = useState("all")
  const [type, setType] = useState("all")
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const resolved = view === "resolved"
  const { all, alerts, loading, error, load, resolve, resolving } = useBillingAlerts(!isLoading && isOwner, resolved, severity, type)
  // Only what is still on screen under the filters counts as selected.
  const selected = new Set(alerts.map((a) => a._id).filter((id) => picked.has(id)))
  const count = (level: string) => (all ? all.filter((a) => a.severity === level).length : "–")
  const filter = (level: string) => ({ active: severity === level, onClick: () => setSeverity(severity === level ? "all" : level) })
  const filtered = severity !== "all" || type !== "all"
  const clear = () => { setSeverity("all"); setType("all") }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        {!isLoading && !isOwner ? (
          <p className="py-24 text-center text-muted-foreground">Only system owners can access the Billing Auditor.</p>
        ) : (
          <OwnerPage footer={!resolved && selected.size > 0 && (
            <DecisionBar text={`${selected.size} ${selected.size === 1 ? "alert" : "alerts"} selected`}>
              <OtoButton tone="secondary" disabled={resolving.size > 0} onClick={() => setPicked(new Set())}>Clear</OtoButton>
              <OtoButton disabled={resolving.size > 0} onClick={() => resolve([...selected])}>{resolving.size > 0 && <Spinner />}Resolve selected</OtoButton>
            </DecisionBar>
          )}>
            <PageHead
              title="Billing Auditor"
              subtitle="Clubs whose switched-on features do not match what they pay for."
              actions={<>
                <OtoButton tone="secondary" small disabled={loading} onClick={load}>{loading ? <Spinner /> : <Icon name="retry" className="size-[18px]" />}Refresh</OtoButton>
                <OtoButton tone="secondary" small asChild><Link href="/dashboard/billing-settings">Billing settings</Link></OtoButton>
                <OtoButton tone="secondary" small asChild><Link href="/dashboard/feature-matrix">Service Matrix</Link></OtoButton>
              </>}
            />
            <TabStrip label="Alerts" tabs={[{ id: "open", label: "Open" }, { id: "resolved", label: "Resolved" }]} active={view} onSelect={(id) => { setView(id); setPicked(new Set()) }} />
            <Kpis phone items={[
              { label: "Critical", value: count("critical"), hint: "Tap to filter", tone: !resolved && Number(count("critical")) > 0 ? "error" : undefined, ...filter("critical") },
              { label: "Warnings", value: count("warning"), hint: "Tap to filter", ...filter("warning") },
              { label: resolved ? "Resolved" : "Open in total", value: all?.length ?? "–", hint: "Up to the 200 newest" },
            ]} />
            <div className="flex flex-wrap gap-2">
              <Chip label="Severity" value={severity} options={SEVERITIES} onChange={setSeverity} />
              <Chip label="Problem" value={type} options={TYPES} onChange={setType} />
            </div>
            {error ? <LoadError message="Could not load the billing alerts" onRetry={load} />
              : !all ? <ListSkeleton />
              : alerts.length > 0 ? <AlertsTable alerts={alerts} resolved={resolved} selected={selected} onSelect={setPicked} resolving={resolving} onResolve={resolve} />
              : filtered ? <Empty title="No alerts match" text="Change or clear the filters."><OtoButton tone="secondary" small onClick={clear}>Clear filters</OtoButton></Empty>
              : <Empty title={resolved ? "Nothing resolved yet" : "All clear"} text={resolved ? "Alerts you resolve show up here." : "No club has a billing conflict. New ones show up after the next feature sync."} />}
          </OwnerPage>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
