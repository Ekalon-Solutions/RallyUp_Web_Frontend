import { Icon } from "@/components/nav-icon"
import { displaySemi, iconButton } from "@/components/oto/oto-ui"
import { cn } from "@/lib/utils"

/** OtoCard with a button at the right of its title. */
export function ActionCard({ title, action, children }: { title: string; action: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2.5 rounded-[20px] border bg-card p-4">
      <div className="flex items-center gap-3">
        <h2 className={cn(displaySemi, "min-w-0 flex-1 text-xl leading-[22px]")}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function RefreshButton({ label, busy, onClick }: { label: string; busy?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={busy} onClick={onClick} className={cn(iconButton, "disabled:opacity-50")}>
      <Icon name="retry" className={cn("size-5", busy && "animate-spin")} />
    </button>
  )
}

const DOTS = { success: "bg-[hsl(var(--oto-success))]", warning: "bg-[hsl(var(--oto-warning))]", error: "bg-[hsl(var(--oto-error))]", neutral: "bg-muted-foreground" }
export type DotTone = keyof typeof DOTS

export function StatusLine({ tone, children }: { tone: DotTone; children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2.5 text-[15px] font-semibold leading-[22px]">
      <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", DOTS[tone])} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </p>
  )
}

export const smallText = "text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]"
