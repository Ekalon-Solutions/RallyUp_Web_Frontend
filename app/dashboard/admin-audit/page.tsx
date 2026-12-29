"use client"

import { useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { AuditLog } from "@/components/owner/audit/audit-log"
import type { AuditTab } from "@/components/owner/audit/audit-data"
import { PageHead, TabStrip } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"

const TABS = [{ id: "changes", label: "Club changes" }, { id: "requests", label: "Upgrade requests" }, { id: "actions", label: "Admin actions" }]

export default function AdminAuditPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<AuditTab>("changes")

  return (
    <ProtectedRoute>
      <DashboardLayout>
        {user?.role === "system_owner" ? (
          <OwnerPage>
            <PageHead title="Audit Logs" subtitle="A tamper-proof record of what changed, who did it and why. Records cannot be edited or deleted." />
            <TabStrip label="Audit logs" tabs={TABS} active={tab} onSelect={(id) => setTab(id as AuditTab)} />
            <AuditLog key={tab} tab={tab} />
          </OwnerPage>
        ) : (
          <p className="py-24 text-center font-medium text-muted-foreground">Only system owners can access the Audit Log.</p>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
