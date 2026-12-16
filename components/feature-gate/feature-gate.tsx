"use client"

import type { ReactNode } from "react"
import { useClubFeatures } from "@/hooks/useClubFeatures"
import type { ClubFeatureKey } from "@/lib/clubFeatures"
import { LockedInline } from "./locked-inline"

interface FeatureGateProps {
  feature: ClubFeatureKey
  clubId: string | null | undefined
  children: ReactNode
  fallback?: ReactNode
  label?: string
}

export function FeatureGate({ feature, clubId, children, fallback, label }: FeatureGateProps) {
  const { isEnabled, loading, config } = useClubFeatures(clubId)

  // No resolved flags yet: render nothing rather than flash locked UI. Reloads keep the cached config.
  if (loading && !config) return null

  if (!isEnabled(feature)) {
    if (fallback === null) return null
    if (fallback !== undefined) return <>{fallback}</>
    return <LockedInline label={label ?? feature} />
  }

  return <>{children}</>
}
