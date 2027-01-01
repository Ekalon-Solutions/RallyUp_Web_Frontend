"use client"

import { useId } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { Icon } from "@/components/nav-icon"
import { displayFont, displaySemi, OtoButton, otoTheme, pageTitle } from "@/components/oto/oto-ui"
import { BackLink, Chip } from "@/components/oto/review/list-parts"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/* Building blocks of the System Owner pages (Figma "SO" components). Page frame: OwnerPage in oto/review/list-parts. */
export { Chip }

/** Title row. `actions` sit on the right from tablet up and under the text on a phone. */
export function PageHead({ title, subtitle, back, tag, actions }: { title: string; subtitle?: React.ReactNode; back?: { href: string; label: string }; tag?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:gap-4">
      <div className="min-w-0 flex-1">
        {back && <div className="mb-2"><BackLink href={back.href}>{back.label}</BackLink></div>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className={cn(pageTitle, "min-w-0 [overflow-wrap:anywhere]")}>{title}</h1>
          {tag}
        </div>
        {subtitle && <p className="mt-0.5 text-[15px] leading-[22px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">{actions}</div>}
    </header>
  )
}

const tabClass = (active: boolean) =>
  cn("-mb-px flex h-11 shrink-0 items-center border-b-2 px-3 text-[15px] leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground", active ? "border-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground")

export interface TabItem { id: string; label: string; href?: string }

/** Underlined tabs: links when the items carry an href, buttons otherwise. */
export function TabStrip({ label, tabs, active, onSelect }: { label: string; tabs: TabItem[]; active: string; onSelect?: (id: string) => void }) {
  // The list opens on the chosen tab; on a phone it may start outside the strip.
  const reveal = (el: HTMLElement | null) => { if (el?.parentElement) el.parentElement.scrollLeft = Math.max(0, el.offsetLeft - el.parentElement.offsetLeft - 60) }
  return (
    <nav aria-label={label} className="flex shrink-0 overflow-x-auto border-b [scrollbar-width:none] md:gap-1">
      {tabs.map((t) => {
        const on = t.id === active
        const shared = { "aria-current": on ? ("page" as const) : undefined, className: tabClass(on), ref: on ? reveal : undefined }
        return t.href
          ? <Link key={t.id} href={t.href} {...shared}>{t.label}</Link>
          : <button key={t.id} type="button" onClick={() => onSelect?.(t.id)} {...shared}>{t.label}</button>
      })}
    </nav>
  )
}

const chip = "flex h-9 items-center gap-1.5 rounded-[18px] border border-input px-3.5 text-sm leading-5 transition-colors"

export function SearchChip({ value, onChange, label, onEnter, className }: { value: string; onChange: (value: string) => void; label: string; onEnter?: () => void; className?: string }) {
  return (
    <label className={cn(chip, "w-52 max-w-full focus-within:ring-2 focus-within:ring-foreground", className)}>
      <Icon name="search" className="size-[18px]" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") onEnter?.() }}
        placeholder={label}
        // 16px on phones, or iOS zooms the page in on focus.
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  )
}

/** Pick-one pills, such as All · 13, Active · 10. */
export function ToggleChips({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={cn(chip, "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2", o.value === value ? "border-foreground bg-foreground font-semibold text-background" : "hover:bg-muted")}>{o.label}</button>
      ))}
    </div>
  )
}

const METER = { neutral: "bg-foreground", success: "bg-[hsl(var(--oto-success))]", warning: "bg-[hsl(var(--oto-warning))]", error: "bg-[hsl(var(--oto-error))]" }
export function Meter({ value, max, tone = "neutral", label, className }: { value: number; max: number; tone?: keyof typeof METER; label: string; className?: string }) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} className={cn("h-2 overflow-hidden rounded bg-muted", className)}>
      {percent > 0 && <div className={cn("h-full min-w-3 rounded", METER[tone])} style={{ width: `${percent}%` }} />}
    </div>
  )
}

export interface Column<T> { id: string; label: string; cell: (row: T) => React.ReactNode; className?: string; hideLabel?: boolean }

/**
 * Table from tablet up, one block per row on a phone (`phone`).
 * With a `toolbar` or `footer` the phone rows sit together in one panel; without, each is its own card.
 */
export function DataTable<T>({ label, columns, rows, rowKey, phone, toolbar, footer, inset }: { label: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; phone: (row: T) => React.ReactNode; toolbar?: React.ReactNode; footer?: React.ReactNode; inset?: boolean }) {
  const joined = Boolean(toolbar || footer)
  const surface = cn("overflow-hidden rounded-[20px] border", !inset && "bg-card")
  return (
    <div className={joined ? surface : undefined}>
      {toolbar && <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">{toolbar}</div>}
      <div className={cn("hidden overflow-x-auto md:block", joined ? toolbar && "border-t" : surface)}>
        <table aria-label={label} className="w-full text-left text-[15px] leading-[22px]">
          <thead>
            <tr>{columns.map((c) => <th key={c.id} scope="col" className={cn("px-2 py-2.5 text-[13px] font-semibold leading-[18px] text-muted-foreground first:pl-4 last:pr-4", c.className)}>{c.hideLabel ? <span className="sr-only">{c.label}</span> : c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => <tr key={rowKey(row)} className="border-t">{columns.map((c) => <td key={c.id} className={cn("px-2 py-3 align-middle [overflow-wrap:anywhere] first:pl-4 last:pr-4", c.className)}>{c.cell(row)}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <ul aria-label={label} className={cn("flex flex-col md:hidden", !joined && "gap-2.5")}>
        {rows.map((row) => <li key={rowKey(row)} className={cn("relative flex flex-col gap-1.5 px-4 py-3.5 text-sm leading-5", joined ? "border-t first:border-t-0" : surface, joined && toolbar && "first:border-t")}>{phone(row)}</li>)}
      </ul>
      {footer && <div className="flex flex-wrap items-center gap-2 border-t px-4 py-2.5">{footer}</div>}
    </div>
  )
}

/** Bold first line with a small muted one below, for table cells. */
export function TwoLines({ title, sub }: { title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="font-semibold [overflow-wrap:anywhere]">{title}</div>
      {sub && <div className="text-[13px] leading-[18px] text-muted-foreground [overflow-wrap:anywhere]">{sub}</div>}
    </div>
  )
}

/** For a DataTable's footer. */
export function Pager({ page, pages, onPage, busy }: { page: number; pages: number; onPage: (page: number) => void; busy?: boolean }) {
  return (
    <>
      <p className="flex-1 text-sm leading-5 text-muted-foreground">Page {page} of {Math.max(1, pages)}</p>
      <OtoButton tone="secondary" small disabled={busy || page <= 1} onClick={() => onPage(page - 1)}>Previous</OtoButton>
      <OtoButton tone="secondary" small disabled={busy || page >= pages} onClick={() => onPage(page + 1)}>Next</OtoButton>
    </>
  )
}

const WIDTHS = { sm: "max-w-[480px]", md: "max-w-[640px]", lg: "max-w-[720px]" }

/** Pop-up with a fixed title and a bar of buttons; the middle scrolls. Wrap it in a <form> through `onSubmit`. */
export function OwnerDialog({ title, description, tag, width = "sm", busy, onClose, onSubmit, footer, children }: { title: string; description?: React.ReactNode; tag?: React.ReactNode; width?: keyof typeof WIDTHS; busy?: boolean; onClose: () => void; onSubmit?: React.FormEventHandler<HTMLFormElement>; footer?: React.ReactNode; children?: React.ReactNode }) {
  const Body = (onSubmit ? "form" : "div") as "form"
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent hideCloseButton {...(description ? {} : { "aria-describedby": undefined })} className={cn(otoTheme, "flex w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden rounded-3xl bg-background p-0 sm:rounded-3xl sm:p-0", WIDTHS[width])}>
        <Body {...(onSubmit ? { onSubmit, noValidate: true } : {})} className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-start gap-3 px-6 pt-[22px]">
            <DialogTitle className={cn(displayFont, "min-w-0 flex-1 text-[28px] leading-[30px] tracking-normal [overflow-wrap:anywhere]")}>{title}</DialogTitle>
            {tag}
            <DialogClose type="button" disabled={busy} aria-label="Close" className="rounded-[6px] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"><Icon name="x" className="size-6" /></DialogClose>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 pb-[22px] pt-3.5">
            {description && <DialogDescription className="text-[15px] leading-[22px] [overflow-wrap:anywhere]">{description}</DialogDescription>}
            {children}
          </div>
          {footer && <div className="flex shrink-0 justify-end gap-2.5 border-t px-6 py-3.5 max-sm:flex-wrap max-sm:[&>*]:flex-1">{footer}</div>}
        </Body>
      </DialogContent>
    </Dialog>
  )
}

export function Spinner() {
  return <Loader2 aria-hidden className="size-4 animate-spin" />
}

/** Label, control, and its hint or error. `children` gets the ids to put on the control. */
export function Field({ label, hint, error, className, children }: { label: string; hint?: React.ReactNode; error?: string; className?: string; children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode }) {
  const id = useId()
  const help = error || hint
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold leading-5">{label}</label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": help ? `${id}-help` : undefined })}
      {help && <p id={`${id}-help`} role={error ? "alert" : undefined} className={cn("text-[13px] leading-[18px]", error ? "text-[hsl(var(--oto-error))]" : "text-muted-foreground")}>{help}</p>}
    </div>
  )
}

export function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn(displaySemi, "text-[22px] leading-6", className)}>{children}</h2>
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-2.5">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-16 rounded-[20px]" />)}
    </div>
  )
}
