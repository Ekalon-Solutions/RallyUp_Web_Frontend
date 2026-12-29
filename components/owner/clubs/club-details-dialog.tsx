"use client"

import { useCallback } from "react"
import { DetailRow, displaySemi, LoadError, OtoButton } from "@/components/oto/oto-ui"
import { useLoad } from "@/components/oto/review/use-load"
import { OwnerDialog } from "@/components/owner/parts"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type Club } from "@/lib/api"
import { cn, formatDisplayDate } from "@/lib/utils"
import { count, statusTag, superAdminName, superAdminOf } from "./club-utils"

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

export function ClubDetailsDialog({ club, onClose }: { club: Club; onClose: () => void }) {
  const { data: s, error, load } = useLoad(useCallback(() => apiClient.getClubStats(club._id), [club._id]))
  const cards = s && [
    ["Total members", s.totalMembers, `${percent(s.totalMembers, s.maxMembers)}% of the maximum`],
    ["Active", s.activeMembers, `${percent(s.activeMembers, s.totalMembers)}% of members`],
    ["Verified", s.verifiedMembers, `${percent(s.verifiedMembers, s.totalMembers)}% of members`],
    ["Administrators", s.totalAdmins, "Besides the Super Admin"],
    ["Maximum", s.maxMembers, `${count(Math.max(0, s.maxMembers - s.totalMembers))} places left`],
    ["Membership plans", s.membershipPlans, "Set up by the club"],
    ["Unverified", s.unverifiedMembers, "Phone not verified"],
    ["Inactive", s.inactiveMembers, "Account switched off"],
  ] as const
  const a = club.address
  const address = [a?.street, a?.city, [a?.state, a?.zipCode].filter(Boolean).join(" "), a?.country].filter(Boolean).join(", ")

  return (
    <OwnerDialog title={club.name} description="Statistics and details." width="lg" onClose={onClose} footer={<OtoButton tone="secondary" onClick={onClose}>Close</OtoButton>}>
      {error && !s ? <LoadError message={error} onRetry={load} /> : (
        <dl className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4">
          {cards ? cards.map(([label, value, hint]) => (
            <div key={label} className="flex min-w-0 flex-col rounded-2xl border bg-card p-3">
              <dt className="text-[13px] leading-[18px] text-muted-foreground">{label}</dt>
              <dd className="contents">
                <span className={cn(displaySemi, "text-[28px] leading-8")}>{count(value)}</span>
                <span className="text-[13px] leading-[18px] text-muted-foreground">{hint}</span>
              </dd>
            </div>
          )) : Array.from({ length: 8 }, (_, i) => <div key={i}><Skeleton className="h-[94px] rounded-2xl" /></div>)}
        </dl>
      )}
      <dl className="flex flex-col gap-2">
        <DetailRow label="Status">{statusTag(club.status).label}</DetailRow>
        <DetailRow label="Super Admin">{superAdminName(club)}{superAdminOf(club)?.email && `, ${superAdminOf(club)?.email}`}</DetailRow>
        <DetailRow label="Public registration">{club.settings?.allowPublicRegistration ? "On" : "Off"}</DetailRow>
        <DetailRow label="Require approval">{club.settings?.requireApproval ? "On" : "Off"}</DetailRow>
        <DetailRow label="Contact">{[club.contactEmail, club.contactPhone].filter(Boolean).join(", ") || "Not set"}</DetailRow>
        <DetailRow label="Website">
          {!club.website ? "Not set" : /^https?:\/\//i.test(club.website) ? <a href={club.website} target="_blank" rel="noopener noreferrer" className="underline">{club.website}</a> : club.website}
        </DetailRow>
        <DetailRow label="Address">{address || "Not set"}</DetailRow>
        <DetailRow label="Created">{formatDisplayDate(club.createdAt)}</DetailRow>
        {club.description && <DetailRow label="Description">{club.description}</DetailRow>}
      </dl>
    </OwnerDialog>
  )
}
