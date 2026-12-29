import type React from "react"
import { Hind, Teko } from "next/font/google"
import { cn } from "@/lib/utils"

const teko = Teko({ subsets: ["latin"], weight: "700", variable: "--font-teko" })
const hind = Hind({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind" })

/** Colours and fonts for these screens. Dialogs and menus render in a portal, so they need it too. */
export const otoTheme = cn("oto-theme text-foreground", teko.variable, hind.variable)
export const displayFont = "font-[family-name:var(--font-teko)] font-bold"
export const outlineButton = "border-[hsl(var(--oto-border-strong))] bg-card font-semibold"

const TONES = {
  warning: "bg-[hsl(var(--oto-warning-bg))] text-[hsl(var(--oto-warning))]",
  error: "bg-[hsl(var(--oto-error-bg))] text-[hsl(var(--oto-error))]",
  success: "bg-[hsl(var(--oto-success-bg))] text-[hsl(var(--oto-success))]",
  neutral: "bg-[hsl(var(--oto-tag))] text-muted-foreground",
}
export type OtoTone = keyof typeof TONES

export function Pill({ tone, children }: { tone: OtoTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold", TONES[tone])}>
      {tone !== "neutral" && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className={cn("inline-flex w-fit shrink-0 rounded-md px-2 py-[3px] text-xs font-medium", TONES.neutral)}>{children}</span>
}

export function Banner({ tone, label, children }: { tone: "warning" | "error"; label: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col items-start gap-x-3 gap-y-2 rounded-[10px] border border-current px-4 py-3 md:flex-row md:items-center", TONES[tone])}>
      <Pill tone={tone}>{label}</Pill>
      <p className="text-xs text-foreground">{children}</p>
    </div>
  )
}

export function OtoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3.5 rounded-xl border bg-card p-4 sm:p-[21px]">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  )
}

/** Label and value. `stacked` puts the label on top; otherwise it stacks on mobile only. */
export function Field({ label, stacked, children }: { label: string; stacked?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", !stacked && "sm:flex-row sm:gap-3")}>
      <dt className={cn("text-xs font-medium text-muted-foreground", !stacked && "sm:w-[130px] sm:shrink-0 sm:pt-0.5")}>{label}</dt>
      <dd className="min-w-0 whitespace-pre-line break-words text-sm font-medium">{children}</dd>
    </div>
  )
}
