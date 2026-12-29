"use client"

import type React from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type OtoMine } from "@/lib/api"
import { cn } from "@/lib/utils"
import { HOST } from "./oto-my-status"
import { LoadError, otoTheme, pageTitle } from "./oto-ui"
import { useLoad } from "./review/use-load"

const load = () => apiClient.getMyOtoApplications()
export const useMine = () => useLoad<OtoMine>(load)

/** Frame of the organizer's own pages: heading, then loading, error or content. */
export function HostPage({ title, subtitle, back, action, loading, error, onRetry, children }: {
  title: string; subtitle?: string; back?: boolean; action?: React.ReactNode; loading: boolean; error: string | null; onRetry?: () => void; children: React.ReactNode
}) {
  return (
    <div className={cn(otoTheme, "flex flex-col gap-5")}>
      {back && <Link href={HOST} className="-mb-3 w-fit text-sm font-semibold text-muted-foreground hover:text-foreground">← Back to your events</Link>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={pageTitle}>{title}</h1>
          {subtitle && <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {error ? <LoadError message={error} onRetry={onRetry} /> : loading ? <Skeleton className="h-60 w-full max-w-[860px]" aria-label="Loading" /> : children}
    </div>
  )
}

export function HostShell({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>
}
