"use client"

import type React from "react"
import Link from "next/link"
import { Icon } from "@/components/nav-icon"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { displaySemi, iconButton, menuContent, MenuItem, otoTheme, pageTitle } from "../oto-ui"

/** Body of an organizer page, with an optional bar of decisions along the bottom. */
export function OwnerPage({ footer, children }: { footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-owner-page className={cn(otoTheme, "flex min-w-0 flex-1 flex-col bg-background")}>
      <div className="flex w-full min-w-0 flex-1 flex-col gap-4 px-4 pb-8 pt-4 md:gap-5 md:px-6 md:pt-7 lg:px-8">{children}</div>
      {footer}
    </div>
  )
}

export function DecisionBar({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 flex flex-col gap-2.5 border-t bg-background px-4 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] md:flex-row md:items-center md:px-6 lg:px-8">
      <p className="min-w-0 flex-1 text-sm leading-5 text-muted-foreground">{text}</p>
      <div className="flex flex-wrap gap-2.5 max-md:[&>*]:flex-1">{children}</div>
    </div>
  )
}

export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h1 className={pageTitle}>{title}</h1>
      <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">{subtitle}</p>
    </div>
  )
}

export interface Kpi { label: string; value: string | number; hint?: string; tone?: "error" | "success" | "warning"; active?: boolean; onClick?: () => void }
const KPI_TONES = { error: "text-[hsl(var(--oto-error))]", success: "text-[hsl(var(--oto-success))]", warning: "text-[hsl(var(--oto-warning))]" }

/** `onClick` turns a figure into a filter. `phone` keeps them on a phone, two to a row; without it they start at tablet. */
export function Kpis({ items, phone }: { items: Kpi[]; phone?: boolean }) {
  return (
    <dl className={cn("grid-cols-2 gap-3", items.length === 3 ? "md:grid-cols-3" : "xl:grid-cols-4", phone ? "grid" : "hidden md:grid")}>
      {items.map(({ label, value, hint, tone, active, onClick }) => (
        <div key={label} className={cn("relative flex min-w-0 flex-col gap-0.5 rounded-[20px] border bg-card p-4", onClick && "transition-colors hover:border-foreground", active && "border-foreground")}>
          <dt className="text-sm leading-5 text-muted-foreground">{label}</dt>
          <dd className="contents">
            <span className={cn(displaySemi, "text-[28px] leading-8 [overflow-wrap:anywhere] md:text-[34px] md:leading-9", tone && KPI_TONES[tone])}>{value}</span>
            {hint && <span className="text-[13px] leading-[18px] text-muted-foreground">{hint}</span>}
            {onClick && <button type="button" aria-label={`Filter by ${label}`} aria-pressed={active} onClick={onClick} className="absolute inset-0 rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground" />}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Tabs({ label, base, tabs, active, counts }: { label: string; base: string; tabs: { id: string; label: string }[]; active?: string; counts: Record<string, number> }) {
  return (
    <nav aria-label={label} className="flex shrink-0 overflow-x-auto border-b [scrollbar-width:none] md:gap-1">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={`${base}?tab=${tab.id}`}
          aria-current={tab.id === active ? "page" : undefined}
          // The list opens on the chosen tab; on a phone it may start outside the strip.
          ref={(el) => { if (tab.id === active && el?.parentElement) el.parentElement.scrollLeft = Math.max(0, el.offsetLeft - el.parentElement.offsetLeft - 60) }}
          className={cn("-mb-px flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-[15px] leading-5 transition-colors", tab.id === active ? "border-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground")}
        >
          {tab.label}
          {counts[tab.id] > 0 && (
            <span className="flex h-[22px] min-w-6 items-center justify-center rounded-[11px] border bg-muted px-[7px] text-[13px] font-semibold leading-[18px] text-foreground">{counts[tab.id]}</span>
          )}
        </Link>
      ))}
    </nav>
  )
}

export function Chip({ label, icon, value, options, onChange }: { label: string; icon?: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label} className="flex h-9 items-center gap-1.5 rounded-[18px] border border-input px-3.5 text-sm leading-5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground">
        {icon && <Icon name={icon} className="size-[18px]" />}
        {options.find((o) => o.value === value)?.label}
        <Icon name="chev-down" className="size-[18px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={cn(menuContent, "max-h-[min(420px,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto")}>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value} className="h-11 cursor-pointer rounded-[10px] text-[15px]">{o.label}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const ALL_TYPES = "all"
export type Sort = "oldest" | "newest"

export function Filters({ types, type, onType, sort, onSort }: { types: string[]; type: string; onType: (v: string) => void; sort: Sort; onSort: (v: Sort) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Chip label="Event type" icon="filter" value={type} onChange={onType} options={[{ value: ALL_TYPES, label: "All event types" }, ...types.map((t) => ({ value: t, label: t }))]} />
      <Chip label="Order" value={sort} onChange={(v) => onSort(v as Sort)} options={[{ value: "oldest", label: "Oldest first" }, { value: "newest", label: "Newest first" }]} />
    </div>
  )
}

export function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[296px] flex-col items-center justify-center gap-2.5 rounded-[20px] border border-dashed border-[hsl(var(--oto-border-strong))] px-4 py-10 text-center">
      <Icon name="inbox" className="size-7" />
      <p className={cn(displaySemi, "text-[22px] leading-6")}>{title}</p>
      <p className="max-w-[400px] text-[15px] leading-[22px] text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

export interface RowAction { label: string; icon: string; danger?: boolean; href?: string; onSelect?: () => void }

export function RowMenu({ label, actions }: { label: string; actions: RowAction[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label} className={iconButton}><Icon name="more" className="size-5" /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuContent}>
        {actions.map(({ label: text, ...action }) => <MenuItem key={text} {...action}>{text}</MenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex w-fit items-center gap-1.5 text-sm font-semibold leading-5 hover:underline">
      <Icon name="back" className="size-[18px]" />
      {children}
    </Link>
  )
}
