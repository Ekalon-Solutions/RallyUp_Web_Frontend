import Link from "next/link"
import type { OtoOrganizer } from "@/lib/api"
import { sentences, timeAgo } from "./oto-format"
import { Notice, OtoButton } from "./oto-ui"

export const HOST = "/dashboard/user/host-events"
/** Reported organizers keep their approval until it is taken away. */
export const isApproved = (o: OtoOrganizer | null) => o?.status === "approved" || o?.status === "flagged"

const reasonOf = (o: OtoOrganizer, ...actions: string[]) => {
  const last = [...o.history].reverse().find((h) => actions.includes(h.action))
  return sentences(last?.reason, last?.note)
}

function state(o: OtoOrganizer): { icon: string; tone: "neutral" | "warning" | "error"; title: string; text: string } | null {
  switch (o.status) {
    case "pending": return { icon: "clock", tone: "neutral", title: "We are checking your request", text: `Sent ${timeAgo(o.waitingSince)}. Our team may call you and ask to see your ID. You can create events once you are approved.` }
    case "rejected": return {
      icon: "alert",
      tone: "warning",
      title: "You are not approved yet",
      text: `${reasonOf(o, "rejected", "approval_removed")} ${o.attempt + 1 >= o.maxAttempts ? "You can ask one more time." : `You can ask again. This was request ${o.attempt} of ${o.maxAttempts}.`}`,
    }
    case "closed": return { icon: "ban", tone: "error", title: "Your request is closed", text: `${reasonOf(o, "rejected", "approval_removed")} This was the last request.` }
    case "suspended": return { icon: "ban", tone: "error", title: "Your organizer profile is suspended", text: `${reasonOf(o, "suspended")} You cannot create events for now.` }
    default: return null
  }
}

/** Where the organizer stands, shown above their events until they are approved. */
export function MyOrganizerStatus({ organizer }: { organizer: OtoOrganizer }) {
  const s = state(organizer)
  if (!s) return null
  return (
    <div className="flex flex-col gap-3">
      <Notice icon={s.icon} tone={s.tone} title={s.title}>{s.text}</Notice>
      {organizer.status === "rejected" && <OtoButton asChild className="self-start"><Link href={`${HOST}/profile`}>Edit and ask again</Link></OtoButton>}
    </div>
  )
}

