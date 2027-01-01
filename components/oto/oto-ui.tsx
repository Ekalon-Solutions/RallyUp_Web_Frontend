import type React from "react"
import Link from "next/link"
import { Hind, Teko } from "next/font/google"
import { Icon } from "@/components/nav-icon"
import { Button, type ButtonProps } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const teko = Teko({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-teko" })
const hind = Hind({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-hind" })

/** Colours and fonts for these screens. Dialogs and menus render in a portal, so they need it too. */
export const otoTheme = cn("oto-theme text-foreground", teko.variable, hind.variable)
export const displayFont = "font-[family-name:var(--font-teko)] font-bold"
export const displaySemi = "font-[family-name:var(--font-teko)] font-semibold"
export const pageTitle = cn(displayFont, "text-[32px] leading-9 tracking-normal md:text-[40px] md:leading-[44px]")
/** 40px square button: header, row menu. */
export const iconButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border bg-transparent transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"

const BUTTONS = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/85",
  secondary: "border border-input bg-transparent text-foreground hover:bg-muted hover:text-foreground",
  danger: "border border-[hsl(var(--oto-error))] bg-transparent text-[hsl(var(--oto-error))] hover:bg-[hsl(var(--oto-error-bg))] hover:text-[hsl(var(--oto-error))]",
  dangerSolid: "bg-destructive text-destructive-foreground hover:bg-destructive/85",
}
export type OtoButtonTone = keyof typeof BUTTONS

export function OtoButton({ tone = "primary", small, className, ...props }: Omit<ButtonProps, "variant" | "size"> & { tone?: OtoButtonTone; small?: boolean }) {
  return (
    <Button
      {...props}
      className={cn("rounded-xl font-semibold", small ? "h-10 px-3.5 text-sm" : "h-12 px-[18px] text-[15px] leading-5", BUTTONS[tone], className)}
    />
  )
}

const TAGS = {
  neutral: "border bg-muted text-foreground",
  warning: "bg-[hsl(var(--oto-warning-bg))] text-[hsl(var(--oto-warning))]",
  error: "bg-[hsl(var(--oto-error-bg))] text-[hsl(var(--oto-error))]",
  success: "bg-[hsl(var(--oto-success-bg))] text-[hsl(var(--oto-success))]",
  solid: "bg-foreground text-background",
  /** On the dark profile card. */
  outline: "border border-current",
}
export interface OtoTagData { tone: keyof typeof TAGS; label: string }

export function OtoTag({ tone, label }: OtoTagData) {
  return (
    <span className={cn("inline-flex min-h-6 w-fit max-w-full items-center rounded-[6px] px-2 py-px [overflow-wrap:break-word] text-[13px] font-semibold leading-[18px]", TAGS[tone])}>{label}</span>
  )
}

export function OtoCard({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-2.5 rounded-[20px] border bg-card p-4", className)}>
      <h2 className={cn(displaySemi, "text-xl leading-[22px]")}>{title}</h2>
      {children}
    </section>
  )
}

export function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 text-[15px] leading-[22px]">
      <dt className="w-[140px] shrink-0 text-muted-foreground max-[340px]:w-[110px]">{label}</dt>
      <dd className="min-w-0 flex-1 whitespace-pre-line [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

const NOTICE = { neutral: "text-muted-foreground", warning: "text-[hsl(var(--oto-warning))]", error: "text-[hsl(var(--oto-error))]", success: "text-[hsl(var(--oto-success))]" }

export function Notice({ icon, tone = "neutral", title, children, ...props }: { icon: string; tone?: keyof typeof NOTICE; title: string; children?: React.ReactNode; role?: string }) {
  return (
    <div {...props} className="flex gap-3 rounded-2xl border bg-card px-4 py-3.5">
      <Icon name={icon} className={cn("size-5", NOTICE[tone])} />
      <div className="min-w-0 space-y-0.5">
        <p className="text-[15px] font-semibold leading-[22px]">{title}</p>
        {children && <p className="whitespace-pre-line text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">{children}</p>}
      </div>
    </div>
  )
}

export const menuContent = cn(otoTheme, "min-w-[228px] rounded-2xl bg-popover p-2 shadow-xl")
export function MenuItem({ icon, danger, href, onSelect, children }: { icon: string; danger?: boolean; href?: string; onSelect?: () => void; children: React.ReactNode }) {
  const className = cn("h-11 cursor-pointer gap-2.5 rounded-[10px] px-3 text-[15px]", danger && "text-[hsl(var(--oto-error))] focus:text-[hsl(var(--oto-error))]")
  const content = <><Icon name={icon} className="size-[18px]" />{children}</>
  return href ? (
    <DropdownMenuItem asChild className={className}><Link href={href}>{content}</Link></DropdownMenuItem>
  ) : (
    <DropdownMenuItem className={className} onSelect={onSelect}>{content}</DropdownMenuItem>
  )
}

/** Error with a way to try again, in place of a page's content. */
export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-[20px] border border-dashed border-[hsl(var(--oto-border-strong))] px-4 py-12 text-center">
      <Icon name="alert" className="size-7" />
      <p className="text-[15px]">{message}</p>
      {onRetry && <OtoButton tone="secondary" small onClick={onRetry}>Try again</OtoButton>}
    </div>
  )
}
