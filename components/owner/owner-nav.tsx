"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Icon } from "@/components/nav-icon"
import { displayFont, otoTheme } from "@/components/oto/oto-ui"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { apiClient } from "@/lib/api"
import { cn } from "@/lib/utils"
import { AccountMenu, type AccountProps } from "./owner-account-menu"

type Waiting = { events: number; organizers: number }
/** `also`: other addresses that belong to the page, such as its tabs. */
interface Page { name: string; href: string; count?: keyof Waiting; also?: string[] }

export const OWNER_GROUPS: { name: string; icon: string; pages: Page[] }[] = [
  {
    name: "Clubs",
    icon: "clubs",
    pages: [
      { name: "Club Management", href: "/dashboard/club-management" },
      { name: "Service Matrix", href: "/dashboard/feature-matrix" },
      { name: "Sports", href: "/dashboard/sports" },
      { name: "Billing Auditor", href: "/dashboard/billing-auditor" },
      { name: "Fee Waiver Codes", href: "/dashboard/fee-waivers" },
    ],
  },
  {
    name: "Organizers",
    icon: "org",
    pages: [
      { name: "Event approvals", href: "/dashboard/organizers/events", count: "events" },
      { name: "Profiles", href: "/dashboard/organizers/profiles", count: "organizers" },
    ],
  },
  {
    name: "Content",
    icon: "news",
    pages: [{ name: "News Feed", href: "/dashboard/news-feed" }],
  },
  {
    name: "Integrations",
    icon: "plug",
    pages: [
      { name: "WhatsApp", href: "/dashboard/whatsapp-config", also: ["/dashboard/whatsapp-marketing-logs", "/dashboard/whatsapp-billing", "/dashboard/whatsapp-safety"] },
      { name: "Logistics", href: "/dashboard/logistics" },
    ],
  },
  {
    name: "Insights",
    icon: "chart",
    pages: [
      { name: "Reporting & Analytics", href: "/dashboard/reports" },
      { name: "Audit Logs", href: "/dashboard/admin-audit" },
    ],
  },
]

export const isActive = (pathname: string, { href, also = [] }: Page) => [href, ...also].some((h) => pathname === h || pathname.startsWith(`${h}/`))
const groupOf = (pathname: string) => OWNER_GROUPS.find((g) => g.pages.some((p) => isActive(pathname, p)))?.name

/** Sent after a decision, so the numbers in the menu follow without a reload. */
export const OTO_CHANGED = "oto:changed"

function useWaiting(pathname: string): Waiting | null {
  const [waiting, setWaiting] = useState<Waiting | null>(null)
  useEffect(() => {
    let mounted = true
    const load = () => {
      apiClient.getOtoWaiting().then((res) => {
        if (mounted && res.success && res.data) setWaiting(res.data)
      }).catch(() => {}) // The numbers are a hint; the pages show their own errors.
    }
    load()
    window.addEventListener(OTO_CHANGED, load)
    return () => {
      mounted = false
      window.removeEventListener(OTO_CHANGED, load)
    }
  }, [pathname])
  return waiting
}

function Count({ value }: { value: number }) {
  if (!value) return null
  return (
    <span className="flex h-[22px] min-w-6 items-center justify-center rounded-[11px] border bg-muted px-[7px] text-[13px] font-semibold leading-[18px] text-foreground">
      {value}<span className="sr-only"> waiting</span>
    </span>
  )
}

function Mark({ className }: { className?: string }) {
  return <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-[10px] bg-[#c6ff2e] pt-0.5 text-[22px] leading-none text-[#0a0a0a]", displayFont, className)}>W</span>
}

function Menu({ pathname, waiting, startGroup, onNavigate, account }: { pathname: string; waiting: Waiting | null; startGroup?: string; onNavigate?: () => void; account: AccountProps }) {
  const [open, setOpen] = useState(startGroup ?? groupOf(pathname))
  useEffect(() => { setOpen(startGroup ?? groupOf(pathname)) }, [pathname, startGroup])

  return (
    <div className={cn(otoTheme, "flex h-full min-h-0 flex-col bg-background")}>
      <Link href="/" className="flex shrink-0 items-center gap-2.5 px-5 pb-3.5 pt-[18px]">
        <Mark className="size-8" />
        <span className={cn(displayFont, "pt-0.5 text-2xl leading-7")}>Wingman Pro</span>
      </Link>
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-y-contain px-3 py-1.5 custom-scrollbar">
        {OWNER_GROUPS.map((group) => {
          const expanded = open === group.name
          const total = group.pages.reduce((sum, p) => sum + (p.count && waiting ? waiting[p.count] : 0), 0)
          return (
            <div key={group.name} className="flex shrink-0 flex-col gap-0.5">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? undefined : group.name)}
                className={cn("flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left text-[15px] font-semibold leading-5 transition-colors hover:bg-muted", !expanded && "text-muted-foreground")}
              >
                <Icon name={group.icon} className="size-5" />
                <span className="flex-1">{group.name}</span>
                {!expanded && <Count value={total} />}
                <Icon name={expanded ? "chev-up" : "chev-down"} className="size-[18px]" />
              </button>
              {expanded && group.pages.map((page) => {
                const active = isActive(pathname, page)
                return (
                  <Link
                    key={page.href}
                    href={page.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn("flex h-10 shrink-0 items-center gap-2 rounded-[10px] pl-[42px] pr-2.5 text-[15px] leading-5 transition-colors", active ? "bg-muted font-semibold" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}
                  >
                    <span className="flex-1 truncate">{page.name}</span>
                    {!active && page.count && waiting && <Count value={waiting[page.count]} />}
                  </Link>
                )
              })}
            </div>
          )
        })}
      </nav>
      <div className="shrink-0 p-3 pb-[max(12px,env(safe-area-inset-bottom))]"><AccountMenu {...account} /></div>
    </div>
  )
}

/** The System Owner's menu: a sidebar on desktop, an icon rail on tablet and a drawer from the rail or the phone header. */
export function OwnerNav({ pathname, menuOpen, onMenuOpenChange, account }: { pathname: string; menuOpen: boolean; onMenuOpenChange: (open: boolean) => void; account: AccountProps }) {
  const waiting = useWaiting(pathname)
  const [railGroup, setRailGroup] = useState<string>()
  const close = () => { onMenuOpenChange(false); setRailGroup(undefined) }
  const current = groupOf(pathname)

  return (
    <>
      <aside className="hidden min-h-0 w-[264px] shrink-0 border-r lg:block"><Menu pathname={pathname} waiting={waiting} account={account} /></aside>
      <aside className={cn(otoTheme, "hidden w-[76px] shrink-0 flex-col items-center gap-1.5 border-r bg-background pb-3.5 pt-3.5 md:flex lg:hidden")}>
        <Link href="/" aria-label="Wingman Pro" className="mb-3"><Mark className="size-9" /></Link>
        {OWNER_GROUPS.map((group) => (
          <button
            key={group.name}
            type="button"
            aria-label={group.name}
            title={group.name}
            onClick={() => { setRailGroup(group.name); onMenuOpenChange(true) }}
            className={cn("flex h-14 w-[60px] items-center justify-center rounded-[14px] transition-colors hover:bg-muted", current === group.name ? "bg-muted" : "text-muted-foreground")}
          >
            <Icon name={group.icon} className="size-6" />
          </button>
        ))}
        <div className="mt-auto"><AccountMenu compact {...account} /></div>
      </aside>
      <Sheet open={menuOpen} onOpenChange={(open) => (open ? onMenuOpenChange(true) : close())}>
        <SheetContent side="left" hideCloseButton className="w-[312px] max-w-[85vw] gap-0 border-r p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <Menu pathname={pathname} waiting={waiting} startGroup={railGroup} onNavigate={close} account={account} />
        </SheetContent>
      </Sheet>
    </>
  )
}
