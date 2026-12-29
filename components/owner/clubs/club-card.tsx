import { displaySemi, OtoTag } from "@/components/oto/oto-ui"
import { RowMenu, type RowAction } from "@/components/oto/review/list-parts"
import { Meter } from "@/components/owner/parts"
import type { Club } from "@/lib/api"
import { cn } from "@/lib/utils"
import { count, initials, statusTag, superAdminName } from "./club-utils"

/** `members` is undefined while it loads and null when it could not be loaded. */
export function ClubCard({ club, members, actions }: { club: Club; members?: number | null; actions: RowAction[] }) {
  const max = club.settings?.maxMembers ?? 0
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-[20px] border bg-card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn(displaySemi, "flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-lg leading-none")}>{initials(club.name)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-[22px] [overflow-wrap:anywhere]">{club.name}</h2>
          <p className="text-[13px] leading-[18px] text-muted-foreground [overflow-wrap:anywhere]">{club.slug}</p>
        </div>
        <RowMenu label={`Actions for ${club.name}`} actions={actions} />
      </div>
      <OtoTag {...statusTag(club.status)} />
      <p className="mt-auto pt-1 text-sm leading-5 text-muted-foreground">
        {members === undefined ? "Counting members…" : members === null ? "Member count not available" : `${count(members)} of ${count(max)} members`}
      </p>
      <Meter value={members ?? 0} max={max} label={`Members of ${club.name}`} />
      <p className="text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">Super Admin · {superAdminName(club)}</p>
    </li>
  )
}
