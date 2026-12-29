"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { AdminHealth } from "@/components/owner/logistics/admin-health"
import { LogisticsView } from "@/components/owner/logistics/logistics-view"
import { useAuth } from "@/contexts/auth-context"

export default function LogisticsPage() {
  const { user } = useAuth()
  return <DashboardLayout>{user?.role === "system_owner" ? <LogisticsView /> : <AdminHealth />}</DashboardLayout>
}
