"use client"

import { Activity, RefreshCw, WifiOff } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useHealth } from "./use-health"

const STATES = {
  connected: { label: "Connected", badge: "border-green-200 bg-green-100 text-green-800", dot: "animate-pulse bg-green-500" },
  degraded: { label: "Degraded", badge: "border-amber-200 bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  disconnected: { label: "Disconnected", badge: "border-red-200 bg-red-100 text-red-800", dot: "bg-red-500" },
}

/** What a club admin sees of this page, in the club dashboard's look: the state only. */
export function AdminHealth() {
  const { health, busy, refresh } = useHealth()
  const state = health?.status ? STATES[health.status] : null
  return (
    <div className="space-y-4 p-4 sm:space-y-6 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Logistics Health</h1>
          <p className="text-sm text-muted-foreground">Shiprocket API integration status and diagnostics</p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={busy} className="w-full sm:w-auto">
          <RefreshCw className={cn("mr-2 h-4 w-4", busy && "animate-spin")} />
          Refresh
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4" />API Handshake Status</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            {state ? (
              <>
                <span className={cn("h-3 w-3 shrink-0 rounded-full", state.dot)} />
                <Badge variant="outline" className={state.badge}>{state.label}</Badge>
                {health?.reason && <span className="text-sm text-muted-foreground">{health.reason}</span>}
              </>
            ) : <span className="text-sm text-muted-foreground">{health ? "Unknown" : "Checking…"}</span>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><WifiOff className="h-4 w-4" />Test Connectivity</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">Perform an instant handshake to verify the Shiprocket connection.</p>
            <Button disabled className="w-full">Ping Shiprocket</Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">System owner access required</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
