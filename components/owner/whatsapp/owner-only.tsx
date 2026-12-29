"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"

/** The four WhatsApp pages are for the System Owner. Nothing inside loads for anyone else. */
export function OwnerOnly({ denied, children }: { denied: string; children: React.ReactNode }) {
  const { user } = useAuth()
  return (
    <ProtectedRoute>
      <DashboardLayout>
        {user?.role === "system_owner" ? children : (
          <div className="flex h-64 items-center justify-center text-center">
            <div>
              <h2 className="mb-2 text-2xl font-bold text-muted-foreground">Access Denied</h2>
              <p className="text-muted-foreground">{denied}</p>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
