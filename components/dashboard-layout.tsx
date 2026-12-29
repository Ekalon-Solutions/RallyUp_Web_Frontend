"use client"

import { toast } from 'sonner'
import type React from "react"

import { useState, useMemo, useEffect, createContext, useContext, Fragment } from "react"
import { useAuth } from "@/contexts/auth-context"
import { buildAccessibleClubs, reconcileActiveClubId, normalizeClubId } from "@/lib/clubContext"
import { useClubSettings } from "@/hooks/useClubSettings"
import { useDesignSettings } from "@/hooks/useDesignSettings"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import {
  Users,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  Ticket,
  Globe,
  ExternalLink,
  Shield,
  ShieldCheck,
  Newspaper,
  Shirt,
  LayoutDashboard,
  User,
  CreditCard,
  Building2,
  Heart,
  Vote,
  Music,
  ShoppingCart,
  UserCheck,
  ChartNoAxesColumn,
  Tag,
  RotateCcw,
  Trophy,
  Images,
  UserPlus,
  Lock,
  Repeat,
  ScanLine,
  FileBarChart,
  AlertTriangle,
  CalendarPlus,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { useTheme } from "next-themes"
import { Sun, Moon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Image from "next/image"
import { NotificationCenterModal } from "@/components/modals/notification-center-modal"
import { StorageAlertBanner } from "@/components/ui/storage-alert-banner"
import { SubscriptionCancelledModal } from "@/components/modals/subscription-cancelled-modal"
import { apiClient, type StorageAlertStatus } from "@/lib/api"
import { BASE_STORAGE_GB } from "@/lib/storageConstants"
import type { WebsiteSectionKey } from "@/lib/websiteSections"
import { EkalonAttribution } from "@/components/ekalon-attribution"
import { useClubFeatures } from "@/hooks/useClubFeatures"
import { useExistingExternalTicketAccess } from "@/hooks/useExistingExternalTicketAccess"
import { ADMIN_NAV_FEATURE_MAP, FEATURE_LABELS, featureKeyForPath, isFeatureEnabled, type ClubFeatureKey } from "@/lib/clubFeatures"
import { LockedFeaturePage } from "@/components/feature-gate/locked-feature-page"
import { NAV_HREF_TO_PERMISSION_MODULE, permissionModuleForPath } from "@/lib/permissionMatrix"
import { MEMBER_SECTION_TO_FEATURE } from "@/lib/websiteSections"
import { isVendorAllowedPath } from "@/lib/vendorScanTypes"
import type { AdminClubContext } from "@/lib/api"
import { clearFeatureCache } from "@/lib/featureCacheStore"
import { getModuleAccess } from "@/lib/adminPermissions"
import { ClubFeaturesProvider } from "@/contexts/club-features-context"
import { useFcmRegistration } from "@/hooks/useFcmRegistration"
import { ChevronDown, ChevronRight } from "lucide-react"
import { MessageSquare, BadgePercent } from "lucide-react"
import { navIcon } from "@/components/nav-icon"
import { displayFont, otoTheme } from "@/components/oto/oto-ui"

const ROLE_LABELS: Record<string, string> = {
  member: 'Member',
  admin: 'Admin',
  super_admin: 'Super Admin',
  system_owner: 'System Owner',
  vendor: 'Vendor / Crew',
}

const GearIcon = navIcon("gear")

const ROLE_ICONS: Record<string, React.ElementType> = {
  member: User,
  admin: Shield,
  super_admin: ShieldCheck,
  system_owner: navIcon("crown"),
  vendor: ScanLine,
}

function formatRoleLabel(role: string): string {
  if (!role) return 'Member'
  return ROLE_LABELS[role] ?? role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function getRoleIcon(role: string): React.ElementType {
  return ROLE_ICONS[role] ?? User
}

// Derives the effective role for the currently active club.
// An admin whose account-level role is 'super_admin' is only super_admin
// for clubs listed in superAdminClubIds; for all other clubs they are 'admin'.
function getEffectiveRole(user: any, clubId: string | null | undefined): string {
  if (!user) return 'member'
  if (user.role === 'system_owner') return 'system_owner'
  if (user.role === 'vendor' || user.isVendor) return 'vendor'
  if (user.role !== 'super_admin') return user.role || 'member'
  if (!clubId) return 'super_admin'
  const ids: string[] = user.superAdminClubIds ?? []
  return ids.includes(clubId) ? 'super_admin' : 'admin'
}

const USER_PATH_TO_SECTION: Record<string, WebsiteSectionKey> = {
  "/dashboard/user/news": "news",
  "/dashboard/user/events": "events",
  "/dashboard/user/polls": "polls",
  "/dashboard/user/chants": "chants",
  "/dashboard/user/members": "members",
  "/dashboard/user/merchandise": "merchandise",
  "/dashboard/user/gallery": "gallery",
  "/dashboard/user/leaderboard": "leaderboard",
  "/dashboard/user/external-ticketing": "externalTicketing",
  "/dashboard/volunteer": "volunteer",
  "/dashboard/user/guess-the-score": "guessTheScore",
}

const FEED_PATH = "/dashboard/user"

const vendorNavigation = [
  { name: "Quick Scanner", href: "/dashboard/quick-scanner", icon: ScanLine },
  { name: "Attendance Log", href: "/dashboard/vendor-reports", icon: FileBarChart },
  { name: "My Profile", href: "/dashboard/user/profile", icon: User },
]

const adminNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Members", href: "/dashboard/members", icon: Users },
  { name: "Events & Tickets", href: "/dashboard/events", icon: Ticket },
  { name: "Gallery", href: "/dashboard/gallery", icon: Images },
  { name: "News & Updates", href: "/dashboard/content", icon: Newspaper },
  { name: "Merchandise", href: "/dashboard/merchandise", icon: Shirt },
  { name: "External Ticketing", href: "/dashboard/external-ticketing", icon: ExternalLink },
  { name: "Club Chants", href: "/dashboard/chants", icon: Music },
  { name: "Community Forum", href: "/dashboard/forum", icon: MessageSquare },
  { name: "Polls", href: "/dashboard/polls", icon: Vote },
  { name: "Order Management", href: "/dashboard/orders", icon: ShoppingCart },
  // { name: "Logistics", href: "/dashboard/logistics", icon: Truck },
  { name: "Leaderboard", href: "/dashboard/leaderboard", icon: ChartNoAxesColumn },
  { name: "Coupons", href: "/dashboard/coupons", icon: Tag },
  { name: "Group Website", href: "/dashboard/website", icon: Globe },
  { name: "Refunds", href: "/dashboard/admin/refunds", icon: RotateCcw },
  { name: "Volunteer Management", href: "/dashboard/volunteer-management", icon: Heart },
  { name: "Membership Plans", href: "/dashboard/membership-plans", icon: CreditCard },
  { name: "Membership Cards", href: "/dashboard/membership-cards", icon: CreditCard },
  { name: "Reporting & Analytics", href: "/dashboard/reports", icon: FileBarChart },
  { name: "Help", href: "/dashboard/help", icon: HelpCircle },
  { name: "Admin Settings", href: "/dashboard/admin-settings", icon: Settings },
]

const OTO_HREF = "/dashboard/oto-approvals"
const HOST_HREF = "/dashboard/user/host-events"
/** Items that stay highlighted on their sub-pages. */
const PREFIX_HREFS = [OTO_HREF, HOST_HREF]

// Consecutive items with the same `group` share one collapsible heading.
const systemOwnerNavigation = [
  { name: "Club Management", href: "/dashboard/club-management", icon: navIcon("club"), group: "Account Management" },
  { name: "OTO Approvals", href: OTO_HREF, icon: navIcon("logistics"), group: "Account Management" },
  { name: "Service Matrix", href: "/dashboard/feature-matrix", icon: navIcon("matrix"), group: "Account Management" },
  { name: "Sports", href: "/dashboard/sports", icon: navIcon("sports"), group: "Account Management" },
  { name: "Audit Logs", href: "/dashboard/admin-audit", icon: navIcon("audit"), group: "Account Management" },
  { name: "Reporting & Analytics", href: "/dashboard/reports", icon: navIcon("reports") },
  { name: "WhatsApp / AiSensy", href: "/dashboard/whatsapp-config", icon: navIcon("wa"), group: "WhatsApp" },
  { name: "WhatsApp Opt-In Log", href: "/dashboard/whatsapp-marketing-logs", icon: navIcon("wa"), group: "WhatsApp" },
  { name: "WhatsApp Billing", href: "/dashboard/whatsapp-billing", icon: navIcon("billing"), group: "WhatsApp" },
  { name: "WhatsApp Safety Log", href: "/dashboard/whatsapp-safety", icon: navIcon("safety"), group: "WhatsApp" },
  { name: "Billing Auditor", href: "/dashboard/billing-auditor", icon: navIcon("billing"), group: "Billing & Store" },
  { name: "Fee Waiver Codes", href: "/dashboard/fee-waivers", icon: BadgePercent, group: "Billing & Store" },
  { name: "Logistics", href: "/dashboard/logistics", icon: navIcon("logistics"), group: "Billing & Store" },
  { name: "Settings", href: "/dashboard/settings", icon: navIcon("settings") },
  { name: "Help", href: "/dashboard/help", icon: navIcon("help") },
]

const superAdminNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Members", href: "/dashboard/members", icon: Users },
  { name: "Team & Access", href: "/dashboard/elevate-admin", icon: Shield },
  { name: "Events & Tickets", href: "/dashboard/events", icon: Ticket },
  { name: "Gallery", href: "/dashboard/gallery", icon: Images },
  { name: "News & Updates", href: "/dashboard/content", icon: Newspaper },
  { name: "Merchandise", href: "/dashboard/merchandise", icon: Shirt },
  { name: "External Ticketing", href: "/dashboard/external-ticketing", icon: ExternalLink },
  { name: "Club Chants", href: "/dashboard/chants", icon: Music },
  { name: "Community Forum", href: "/dashboard/forum", icon: MessageSquare },
  { name: "Polls", href: "/dashboard/polls", icon: Vote },
  { name: "Order Management", href: "/dashboard/orders", icon: ShoppingCart },
  // { name: "Logistics", href: "/dashboard/logistics", icon: Truck },
  { name: "Leaderboard", href: "/dashboard/leaderboard", icon: ChartNoAxesColumn },
  { name: "Coupons", href: "/dashboard/coupons", icon: Tag },
  { name: "Group Website", href: "/dashboard/website", icon: Globe },
  { name: "Refunds", href: "/dashboard/admin/refunds", icon: RotateCcw },
  { name: "Volunteer Management", href: "/dashboard/volunteer-management", icon: Heart },
  { name: "Membership Plans", href: "/dashboard/membership-plans", icon: CreditCard },
  { name: "Membership Cards", href: "/dashboard/membership-cards", icon: CreditCard },
  { name: "Reporting & Analytics", href: "/dashboard/reports", icon: FileBarChart },
  { name: "Admin Settings", href: "/dashboard/admin-settings", icon: Settings },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
]

const userNavigation = [
  { name: "Feed", href: "/dashboard/user", icon: LayoutDashboard },
  { name: "Events", href: "/dashboard/user/events", icon: Ticket },
  { name: "Host an Event", href: HOST_HREF, icon: CalendarPlus },
  { name: "Wingman Predictor", href: "/dashboard/user/guess-the-score", icon: Trophy },
  { name: "Gallery", href: "/dashboard/user/gallery", icon: Images },
  { name: "Club Chants", href: "/dashboard/user/chants", icon: Music },
  { name: "Community Forum", href: "/dashboard/user/forum", icon: MessageSquare },
  { name: "Leaderboard", href: "/dashboard/user/leaderboard", icon: ChartNoAxesColumn },
  { name: "Merchandise", href: "/dashboard/user/merchandise", icon: Shirt },
  { name: "External Ticketing", href: "/dashboard/user/external-ticketing", icon: ExternalLink },
  { name: "News", href: "/dashboard/user/news", icon: Newspaper },
  { name: "Polls", href: "/dashboard/user/polls", icon: Vote },
  { name: "Volunteer", href: "/dashboard/volunteer", icon: Heart },
  { name: "My Orders", href: "/dashboard/user/orders", icon: ShoppingCart },
  { name: "Browse Plans", href: "/dashboard/user/browse-plans", icon: CreditCard },
  { name: "My Clubs", href: "/dashboard/user/my-clubs", icon: UserCheck },
  { name: "My Settings", href: "/dashboard/user-settings", icon: Settings },
  { name: "Members", href: "/dashboard/user/members", icon: Users },
  { name: "Membership Card", href: "/dashboard/user/membership-card", icon: CreditCard },
  { name: "My Profile", href: "/dashboard/user/profile", icon: User },
]

const FORUM_HREF = "/dashboard/forum"
const FORUM_SUBNAV = [
  { name: "Discussions", href: FORUM_HREF },
  { name: "Moderation Queue", href: `${FORUM_HREF}/moderation` },
  { name: "Sub-topics", href: `${FORUM_HREF}/sub-topics` },
  { name: "Forum Settings", href: `${FORUM_HREF}/settings` },
]
// Discussions also owns thread detail pages (/dashboard/forum/<id>).
const forumSubActive = (pathname: string, href: string) =>
  href === FORUM_HREF ? !FORUM_SUBNAV.slice(1).some((x) => pathname.startsWith(x.href)) : pathname.startsWith(href)

interface DashboardLayoutProps {
  children: React.ReactNode
}

// Tracks whether the dashboard chrome (sidebar + header) is already mounted
// above the current tree. The persistent `app/dashboard/layout.tsx` renders the
// chrome once and sets this to `true`, so any page that still wraps its content
// in <DashboardLayout> renders as a pass-through instead of mounting a second
// sidebar. This keeps the sidebar/header from unmounting & remounting (and
// re-fetching roles/settings/features) on every client-side navigation.
const DashboardChromeContext = createContext(false)

type NavItem = { name: string; href: string; icon: React.ElementType; group?: string }

interface DashboardSidebarProps {
  mobile?: boolean
  navigation: NavItem[]
  addOnNavigation: { name: string; href: string; icon: React.ElementType }[]
  pathname: string
  onCloseMobile?: () => void
  sidebarClubs: { _id: string; name: string; logo?: string }[]
  activeClubId?: string
  settings: any
  onClubSwitch: (clubId: string) => void
  user: any
  onLogout: () => void
  availableRoles: { accountType: 'user' | 'admin' | 'system_owner'; accountId: string; role: string; name: string; clubIds?: string[] }[]
  onRoleSwitch: (accountType: 'user' | 'admin' | 'system_owner', accountId: string) => void
}

function DashboardSidebar({
  mobile = false,
  navigation,
  addOnNavigation,
  pathname,
  onCloseMobile,
  sidebarClubs,
  activeClubId,
  settings,
  onClubSwitch,
  user,
  onLogout,
  availableRoles,
  onRoleSwitch,
}: DashboardSidebarProps) {
  const [addOnsOpen, setAddOnsOpen] = useState(false)

  const role = getEffectiveRole(user, activeClubId)
  // Club roles keep their club's own colours and font; the System Owner uses the platform's.
  const isOwner = role === 'system_owner'

  const sections: { group?: string; items: NavItem[] }[] = []
  for (const item of navigation) {
    const last = sections[sections.length - 1]
    if (last && last.group === item.group) last.items.push(item)
    else sections.push({ group: item.group, items: [item] })
  }

  const RoleIcon = getRoleIcon(role)
  const roleRowClass = "flex w-full items-center gap-2.5 rounded-[10px] px-3.5 py-2.5 text-left"
  const roleRow = (
    <>
      <RoleIcon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold uppercase leading-4 text-muted-foreground">Logged in as</span>
        <span className="mt-px block truncate text-sm font-bold leading-5">{formatRoleLabel(role)}</span>
      </span>
    </>
  )

  const renderItem = (item: NavItem) => {
    const active = item.href === FORUM_HREF || PREFIX_HREFS.includes(item.href) ? pathname.startsWith(item.href) : pathname === item.href
    return (
      <Fragment key={item.name}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-11 w-full shrink-0 items-center gap-3 rounded-lg pr-3.5 text-sm font-semibold leading-5 transition-colors lg:h-[38px]",
            item.group ? "pl-[30px]" : "pl-3.5",
            active
              ? cn("bg-primary", isOwner ? "text-background" : "text-primary-foreground")
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
          onClick={() => mobile && onCloseMobile?.()}
        >
          <item.icon className="size-4 shrink-0" />
          <span className="truncate">{item.name}</span>
        </Link>
        {active && item.href === FORUM_HREF && FORUM_SUBNAV.map((sub) => (
          <Link
            key={sub.href}
            href={sub.href}
            onClick={() => mobile && onCloseMobile?.()}
            className={cn(
              "flex h-11 shrink-0 items-center rounded-lg pl-[42px] pr-3.5 text-sm font-semibold transition-colors lg:h-[38px]",
              forumSubActive(pathname, sub.href) ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            {sub.name}
          </Link>
        ))}
      </Fragment>
    )
  }

  return (
    <div className={cn("flex flex-col h-full min-h-0 w-full max-w-full bg-background", isOwner && otoTheme)}>
      <Link href="/" className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-2 transition-opacity hover:opacity-90 sm:h-16 lg:h-[50px]">
        <div className="relative size-[34px] shrink-0 overflow-hidden rounded-full bg-white">
          <Image
            src="/WingmanPro Logo (White BG).svg"
            alt=""
            fill
            sizes="34px"
            className="object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-col whitespace-nowrap">
          <span className={cn(displayFont, "text-2xl leading-7")}>Wingman Pro</span>
          <span className="text-xs font-bold uppercase leading-4 text-muted-foreground">Platform</span>
        </div>
      </Link>

      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-y-contain px-[19px] py-[21px] custom-scrollbar">
        {sections.map(({ group, items }) => group ? (
          <details key={group} open className="group/nav shrink-0">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3.5 pb-1 pt-3 text-xs font-semibold leading-4 text-muted-foreground/85 hover:text-foreground [&::-webkit-details-marker]:hidden">
              {group}
              <ChevronDown aria-hidden strokeWidth={2.4} className="size-4 -rotate-90 transition-transform group-open/nav:rotate-0" />
            </summary>
            <div className="mt-0.5 flex flex-col gap-0.5">{items.map(renderItem)}</div>
          </details>
        ) : items.map(renderItem))}

        {/* ── Available Add-ons ──────────────────────────────── */}
        {addOnNavigation.length > 0 && (
          <div className="mt-3 pt-3 border-t border-dashed">
            <button
              type="button"
              onClick={() => setAddOnsOpen((v) => !v)}
              className="flex items-center justify-between w-full px-2 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider text-muted-foreground/70 hover:text-muted-foreground transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-amber-500" />
                Available Add-ons
                <span className="tabular-nums bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 rounded-full px-1.5 py-0.5 text-[10px] font-black">
                  {addOnNavigation.length}
                </span>
              </span>
              {addOnsOpen
                ? <ChevronDown className="w-3 h-3" />
                : <ChevronRight className="w-3 h-3" />
              }
            </button>

            {addOnsOpen && (
              <div className="mt-1.5 space-y-1">
                {addOnNavigation.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className="flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-bold w-full text-left text-muted-foreground/60 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all duration-200 group"
                    onClick={() => {
                      mobile && onCloseMobile?.()
                    }}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0 text-muted-foreground/40 group-hover:text-amber-500 transition-colors" />
                    <span className="truncate flex-1 text-xs">{item.name}</span>
                    <Lock className="w-3 h-3 text-amber-500/70 flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      <div className="shrink-0 px-[19px] pb-[max(21px,env(safe-area-inset-bottom))] pt-0.5">
        <div className="space-y-0.5">
          {(() => {
            const matchedClub = activeClubId
              ? sidebarClubs.find((c) => c._id === activeClubId)
              : null
            const staleSelection = Boolean(activeClubId && !matchedClub && sidebarClubs.length > 0)
            const currentClub = matchedClub ?? null
            const settingsLogo = settings ? ((settings as { designSettings?: { logo?: string } }).designSettings?.logo) : undefined
            const displayLogo = settingsLogo || currentClub?.logo
            const hasMultipleClubs = sidebarClubs.length > 1

            if (sidebarClubs.length === 0) return null

            const trigger = currentClub ? (
              <div className="flex items-center gap-2 min-w-0 w-full">
                {displayLogo && (
                  <div className="relative w-6 h-6 rounded-md overflow-hidden flex-shrink-0">
                    <Image
                      src={displayLogo}
                      alt={currentClub.name}
                      fill
                      sizes="24px"
                      className="object-cover"
                    />
                  </div>
                )}
                <p className="text-sm font-bold text-foreground truncate flex-1">{currentClub.name}</p>
                {hasMultipleClubs && (
                  <span className="text-xs text-muted-foreground flex-shrink-0">↗</span>
                )}
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                  Club unavailable — select one
                </p>
                {staleSelection && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Your previous selection is no longer valid.
                  </p>
                )}
              </div>
            )

            if (hasMultipleClubs) {
              return (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label="Switch club"
                      className="cursor-pointer rounded-[10px] px-3.5 py-2.5 transition-colors hover:bg-muted"
                      title="Switch club"
                    >
                      <p className="mb-px text-xs font-bold uppercase leading-4 text-muted-foreground">Selected Club</p>
                      {trigger}
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" side="right" className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-56 p-2 rounded-xl border-2 shadow-xl">
                    {sidebarClubs.map((club) => (
                      <DropdownMenuItem
                        key={club._id}
                        onClick={() => onClubSwitch(club._id)}
                        className={cn(
                          "rounded-lg gap-2 cursor-pointer",
                          activeClubId === club._id && "bg-primary/10 font-bold"
                        )}
                      >
                        {club.logo ? (
                          <div className="relative w-8 h-8 rounded-md overflow-hidden flex-shrink-0">
                            <Image src={club.logo} alt={club.name} fill sizes="32px" className="object-cover" />
                          </div>
                        ) : (
                          <Building2 className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="truncate">{club.name}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            }

            return (
              <div className="px-3.5 py-2.5">
                <p className="mb-px text-xs font-bold uppercase leading-4 text-muted-foreground">Selected Club</p>
                {trigger}
              </div>
            )
          })()}
          {isOwner && availableRoles.length === 0 && <div className={roleRowClass}>{roleRow}</div>}
          {availableRoles.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" title="Switch role" className={cn(roleRowClass, "transition-colors hover:bg-muted")}>
                  {roleRow}
                  <Repeat aria-hidden strokeWidth={1.8} className="size-4 shrink-0 text-gray-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="right" className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-56 p-2 rounded-xl border-2 shadow-xl">
                {availableRoles.map((account) => {
                  const RoleIcon = getRoleIcon(account.role)
                  const isAdmin = account.role === 'admin'
                  const isSuperAdmin = account.role === 'super_admin'
                  const iconColor = isSuperAdmin
                    ? 'text-violet-500'
                    : isAdmin
                    ? 'text-blue-500'
                    : account.accountType === 'system_owner'
                    ? 'text-amber-500'
                    : 'text-muted-foreground'
                  return (
                    <DropdownMenuItem
                      key={`${account.accountType}-${account.accountId}`}
                      onClick={() => onRoleSwitch(account.accountType, account.accountId)}
                      className="rounded-lg gap-2 cursor-pointer"
                    >
                      <RoleIcon className={cn("w-4 h-4 flex-shrink-0", iconColor)} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{formatRoleLabel(account.role)}</p>
                        <p className="text-xs text-muted-foreground truncate">{account.name}</p>
                      </div>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="flex w-full items-center gap-3 rounded-xl border border-muted bg-card px-3 py-2.5 text-left transition-colors hover:border-border">
                <Avatar className="size-9 shrink-0">
                  <AvatarImage src={(user as { profilePicture?: string })?.profilePicture} alt="" className="object-cover" />
                  <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 text-xs font-bold leading-4">
                  <span className="block truncate">{user?.name || 'User Account'}</span>
                  <span className="mt-px block truncate uppercase text-muted-foreground">{formatRoleLabel(role)}</span>
                </span>
                <GearIcon className="text-gray-500" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2 rounded-2xl shadow-2xl border-2">
              <DropdownMenuItem
                onClick={() => (window.location.href = "/dashboard/user/profile")}
                className="rounded-xl h-12 font-bold gap-3"
              >
                <User className="w-5 h-5 text-primary" />
                My Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => (window.location.href = "/dashboard/settings")}
                className="rounded-xl h-12 font-bold gap-3"
              >
                <Settings className="w-5 h-5 text-primary" />
                Settings
              </DropdownMenuItem>
              <div className="my-2 border-t-2" />
              <DropdownMenuItem
                onClick={onLogout}
                className="rounded-xl h-12 font-bold gap-3 text-destructive focus:text-destructive focus:bg-destructive/5"
              >
                <LogOut className="w-5 h-5" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}

function ThemeToggle() {
  const { setTheme, theme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme("light")}>Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  // If the chrome is already provided by an ancestor (the dashboard layout),
  // render children directly so we don't mount a duplicate sidebar/header.
  const chromeAlreadyMounted = useContext(DashboardChromeContext)
  if (chromeAlreadyMounted) {
    return <>{children}</>
  }
  return <DashboardLayoutChrome>{children}</DashboardLayoutChrome>
}

function DashboardLayoutChrome({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout, isAdmin, isVendor, activeClubId, setActiveClubId, switchRole, isLoading: authLoading } = useAuth()
  const [availableRoles, setAvailableRoles] = useState<{ accountType: 'user' | 'admin' | 'system_owner'; accountId: string; role: string; name: string; clubIds?: string[] }[]>([])

  useEffect(() => {
    if (!user) {
      setAvailableRoles([])
      return
    }
    let cancelled = false
    apiClient.getAvailableRoles().then((res) => {
      if (!cancelled && res.success && res.data) {
        setAvailableRoles(res.data.accounts)
      }
    })
    return () => { cancelled = true }
  }, [user])

  const handleRoleSwitch = async (accountType: 'user' | 'admin' | 'system_owner', accountId: string) => {
    const currentClubId = activeClubId || (typeof window !== 'undefined' ? localStorage.getItem('activeClubId') : null) || undefined;
    const result = await switchRole(accountType, accountId, currentClubId)
    if (result.success) {
      if (accountType === 'user') {
        window.location.href = '/dashboard/user'
      } else if (accountType === 'system_owner') {
        window.location.href = '/dashboard/club-management'
      } else {
        window.location.href = '/dashboard'
      }
    } else {
      toast.error(result.error || 'Could not switch role. Please try again.')
    }
  }

  const handleClubSwitch = async (clubId: string) => {
    const currentIsAdmin = user?.role === 'admin' || user?.role === 'super_admin';

    const ownAdminClubIds: string[] = currentIsAdmin
      ? (((user as any)?.clubs ?? [])
          .map((c: any) => normalizeClubId(c))
          .filter((id: string | null): id is string => Boolean(id)))
      : [];

    if (currentIsAdmin && ownAdminClubIds.includes(clubId)) {
      setActiveClubId(clubId);
      router.refresh();
      return;
    }

    const targetAccount =
      availableRoles.find((r) => r.accountType === 'admin' && r.clubIds?.includes(clubId)) ??
      availableRoles.find((r) => r.accountType === 'user' && r.clubIds?.includes(clubId));

    if (targetAccount) {
      const result = await switchRole(targetAccount.accountType, targetAccount.accountId)
      if (result.success) {
        setActiveClubId(clubId)
        if (targetAccount.accountType === 'user') {
          window.location.href = '/dashboard/user'
        } else if (targetAccount.accountType === 'system_owner') {
          window.location.href = '/dashboard/club-management'
        } else {
          window.location.href = '/dashboard'
        }
      } else {
        toast.error(result.error || 'Could not switch club. Please try again.')
      }
    } else {
      setActiveClubId(clubId);
      router.refresh();
    }
  };

  // Prevent body scroll so only the inner <main> scrolls (avoids double scrollbar)
  useEffect(() => {
    document.documentElement.style.overflow = "hidden"
    document.body.style.overflow = "hidden"
    return () => {
      document.documentElement.style.overflow = ""
      document.body.style.overflow = ""
    }
  }, [])

  // Storage alert state (admin/super_admin only)
  const [storageAlertStatus, setStorageAlertStatus] = useState<StorageAlertStatus | null>(null)
  const [storageBannerDismissed, setStorageBannerDismissed] = useState(false)
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false)

  const sidebarClubs = useMemo(() => buildAccessibleClubs(user), [user])

  useEffect(() => {
    if (!user || user.role === "system_owner") return
    if (sidebarClubs.length === 0) return

    const reconciled = reconcileActiveClubId(activeClubId, sidebarClubs)
    if (reconciled !== activeClubId) {
      setActiveClubId(reconciled)
    }
  }, [user, sidebarClubs, activeClubId, setActiveClubId])

  const clubId = useMemo(() => {
    if (!user || user.role === "system_owner" || user.role === "vendor" || (user as { isVendor?: boolean } | null)?.isVendor) return undefined
    const reconciled = reconcileActiveClubId(activeClubId, sidebarClubs)
    return reconciled ?? undefined
  }, [user, activeClubId, sidebarClubs])

  const { isSectionVisible, settings, loading: settingsLoading } = useClubSettings(clubId)
  
  // Apply the same settings snapshot used by the sidebar. Keeping a second
  // useClubSettings instance here caused duplicate requests and stale theme
  // state after the persistent dashboard layout stopped remounting.
  useDesignSettings(clubId, settings)
  const isRegularUser = !user?.role || user.role === "member"
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin'
  const isVendorRole = isVendor || user?.role === 'vendor'
  const isAuthenticated = Boolean(user)

  // Members also need the resolved feature flags so feature-gated nav items
  // (e.g. Wingman Predictor) are hidden when disabled for the club.
  // Uses the member-accessible endpoint; defaults to optimistically allowed while loading.
  const {
    isEnabled: isMemberFeatureEnabled,
    loading: memberFeaturesLoading,
    config: memberFeaturesConfig,
  } = useClubFeatures(
    isRegularUser ? clubId ?? null : null,
    { asMember: true }
  )
  const ticketingEntitled = isRegularUser && isMemberFeatureEnabled("external_ticketing")
  const existingTickets = useExistingExternalTicketAccess(
    isRegularUser ? clubId ?? null : null,
    ticketingEntitled
  )

  const memberPageSection = isRegularUser ? USER_PATH_TO_SECTION[pathname] : undefined
  const memberPageFeatureKey = memberPageSection
    ? (MEMBER_SECTION_TO_FEATURE[memberPageSection] as ClubFeatureKey | undefined)
    : undefined
  const memberSectionVisible = memberPageSection
    ? memberPageSection === "merchandise"
      ? isSectionVisible("merchandise") || isSectionVisible("store")
      : isSectionVisible(memberPageSection)
    : true
  const ticketingInboxOverride =
    memberPageSection === "externalTicketing" &&
    (existingTickets.hasRequests || !existingTickets.loaded)
  const memberEntitlementsKnown = Boolean(memberFeaturesConfig)
  const memberPagePending = Boolean(
    isRegularUser && clubId && memberPageSection && !memberEntitlementsKnown
  )
  const memberPageUnavailable = Boolean(
    isRegularUser &&
      clubId &&
      !settingsLoading &&
      memberEntitlementsKnown &&
      memberPageSection &&
      (!memberSectionVisible ||
        (memberPageFeatureKey &&
          !isMemberFeatureEnabled(memberPageFeatureKey) &&
          !ticketingInboxOverride))
  )

  useEffect(() => {
    if (!memberPageUnavailable || pathname === FEED_PATH) return
    router.replace(FEED_PATH)
  }, [memberPageUnavailable, pathname, router])

  // Shared dashboard shell has no auth check of its own — enforcement was
  // 100% delegated to each page opting into <ProtectedRoute>. Pages that
  // don't wrap themselves rendered the full chrome for logged-out visitors.
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      const hasToken = typeof window !== "undefined" && !!localStorage.getItem("token")
      if (!hasToken) router.replace('/')
    }
  }, [authLoading, isAuthenticated, router])

  useEffect(() => {
    if (!isVendorRole || !pathname) return
    if (!isVendorAllowedPath(pathname)) {
      router.replace('/dashboard/quick-scanner')
    }
  }, [isVendorRole, pathname, router])

  // Register FCM device token for CONFIG_SYNC push notifications
  useFcmRegistration({ isAdmin: isAdminRole, isAuthenticated })
  const { config: clubFeatures, loading: clubFeaturesLoading, isEnabled: isClubFeatureEnabled } = useClubFeatures(
    isAdminRole ? clubId ?? null : null
  )

  const isExpiredMemberForActiveClub = useMemo(() => {
    if (!user || user.role === 'system_owner' || user.role === 'admin' || user.role === 'super_admin' || user.role === 'vendor') {
      return false
    }
    if (!clubId) return false
    const memberships = Array.isArray((user as any).memberships) ? (user as any).memberships : []
    const clubMemberships = memberships.filter((m: any) => {
      if (!m || m.status === 'cancelled') return false
      const id = typeof m.club_id === 'string' ? m.club_id : m.club_id?._id
      return String(id) === String(clubId)
    })
    if (clubMemberships.length === 0) return false

    const hasActiveUnexpired = clubMemberships.some((m: any) => {
      if (m.status === 'cancelled') return false
      const isFutureStart = Boolean(m.start_date && new Date(m.start_date) > new Date())
      if (isFutureStart) return true
      const isExpiredDate = Boolean(m.end_date && new Date(m.end_date) <= new Date())
      if (m.end_date && !isExpiredDate) return true
      if ((m.status === 'active' || m.status === 'pending') && !isExpiredDate) return true
      return false
    })

    return !hasActiveUnexpired
  }, [user, clubId])

  const isExemptFromExpiredOverlay = (path: string) => {
    if (!path) return false
    // Browse plans page
    if (path === '/dashboard/user/browse-plans') return true
    // Feed pages
    if (path === '/dashboard/user' || path.startsWith('/dashboard/user/feed') || path.startsWith('/dashboard/feed')) return true
    // Profile pages & user settings
    if (path.startsWith('/dashboard/user/profile') || path.startsWith('/dashboard/profile') || path.startsWith('/dashboard/user-settings')) return true
    // One-time organizers don't need a club plan
    if (path.startsWith(HOST_HREF)) return true
    // Existing ticket requests stay reachable after the plan lapses.
    if (path.startsWith('/dashboard/user/external-ticketing') && existingTickets.hasRequests) return true
    return false
  }

  const isNavLocked = (href: string) => {
    if (!isAdminRole) return false
    const key = ADMIN_NAV_FEATURE_MAP[href]
    if (!key) return false
    return !isClubFeatureEnabled(key)
  }

  // SERVICE WORKER: listen for CONFIG_SYNC messages from the background push handler.
  // When received, bust the local cache so the next useClubFeatures fetch gets fresh data.
  useEffect(() => {
    if (!isAdminRole || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'CONFIG_SYNC' && event.data.clubId && clubId) {
        if (String(event.data.clubId) === String(clubId)) {
          void clearFeatureCache(clubId)
        }
      }
    }
    navigator.serviceWorker.addEventListener('message', onSwMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage)
  }, [isAdminRole, clubId])

  useEffect(() => {
    setStorageBannerDismissed(false)
    setStorageAlertStatus(null)
    setShowSubscriptionModal(false)
  }, [clubId])

  useEffect(() => {
    if (!isAdminRole) return
    let cancelled = false
    apiClient.getStorageAlertStatus(clubId ?? undefined).then((res) => {
      if (cancelled) return
      if (res.success && res.data) {
        setStorageAlertStatus(res.data)
        if (res.data.showUpgradeModal) {
          setShowSubscriptionModal(true)
        }
      }
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isAdminRole, clubId])

  const getNavigation = () => {
    if (!user) return userNavigation

    // Use per-club effective role so an admin promoted to super_admin only in
    // specific clubs sees the correct nav for the currently active club.
    const effectiveRole = getEffectiveRole(user, clubId)

    let nav = []
    switch (effectiveRole) {
      case 'system_owner':
        nav = systemOwnerNavigation
        break
      case 'vendor':
        nav = vendorNavigation
        break
      case 'super_admin':
        nav = superAdminNavigation
        break
      case 'admin': {
        const contexts = (user as any).clubAdminContexts as AdminClubContext[] | undefined
        if (contexts && contexts.length > 0) {
          // Matches getModuleAccess() in lib/adminPermissions.ts: once an admin
          // has per-club contexts, a club with no matching context (or no matrix
          // entry for a module) denies rather than falling open — nav visibility
          // must agree with the actual page-level gate, or a tab shows that then
          // locks/404s when clicked.
          const ctx = contexts.find(
            (c) => c?.clubId && String(c.clubId) === String(clubId)
          )
          const matrix: Record<string, { view: boolean; edit: boolean }> =
            (ctx as any)?.permissionsMatrix || (ctx as any)?.permissions?._matrix || {}
          nav = adminNavigation.filter((item) => {
            const moduleId = NAV_HREF_TO_PERMISSION_MODULE[item.href]
            if (!moduleId) return true
            return Boolean(matrix[moduleId]?.view)
          })
          break
        }
        nav = adminNavigation
        break
      }
      case 'guest':
        // Signed up without a club, so club pages have nothing to show.
        nav = userNavigation.filter((item) => item.href === HOST_HREF || item.href === "/dashboard/user/profile")
        break
      default:
        nav = userNavigation
    }
    
    const isRegularUser = !user.role || user.role === 'member'
    
    if (effectiveRole === 'admin' || effectiveRole === 'super_admin') {
      nav = nav.filter((item) => {
        const key = ADMIN_NAV_FEATURE_MAP[item.href]
        if (!key) return true
        return isClubFeatureEnabled(key)
      })
    }

    if (isRegularUser && clubId) {
      const canShowSection = (section: Parameters<typeof isSectionVisible>[0]) => {
        if (settingsLoading && !settings) return false
        if (!isSectionVisible(section)) return false
        const featureKey = MEMBER_SECTION_TO_FEATURE[section]
        if (!featureKey) return true
        // Unknown entitlements stay hidden. Showing the link, then a lock
        // screen, is the generic error this gate is meant to avoid.
        if (!memberEntitlementsKnown) return false
        return isMemberFeatureEnabled(featureKey as ClubFeatureKey)
      }

      const filtered = nav.filter(item => {
        if (item.name === 'News') {
          return canShowSection('news')
        }
        if (item.name === 'Events') {
          return canShowSection('events')
        }
        if (item.name === 'Merchandise') {
          return canShowSection('merchandise') || canShowSection('store')
        }
        if (item.name === 'Polls') {
          return canShowSection('polls')
        }
        if (item.name === 'Club Chants') {
          return canShowSection('chants')
        }
        if (item.name === 'Community Forum') {
          return memberEntitlementsKnown && isMemberFeatureEnabled('forum')
        }
        if (item.name === 'Members') {
          return canShowSection('members')
        }
        if (item.name === 'Gallery') {
          return canShowSection('gallery')
        }
        if (item.name === 'Leaderboard') {
          return canShowSection('leaderboard')
        }
        if (item.name === 'External Ticketing') {
          return canShowSection('externalTicketing')
        }
        if (item.name === 'Volunteer') {
          return canShowSection('volunteer')
        }
        if (item.name === 'Wingman Predictor') {
          return canShowSection('guessTheScore')
        }
        return true
      })
      return filtered
    }
    
    return nav
  }

  const allNav = getNavigation()
  const activeNav = isVendorRole
    ? allNav
    : isAdminRole
      ? allNav.filter((item) => !isNavLocked(item.href))
      : allNav

  const currentPageFeatureKey = isAdminRole && !clubFeaturesLoading
    ? featureKeyForPath(pathname)
    : null
  // Hold gated admin pages back until the first feature config arrives.
  const adminFeaturePending = isAdminRole && clubFeaturesLoading && !clubFeatures && Boolean(featureKeyForPath(pathname))
  const currentPageFeatureBlocked = Boolean(
    currentPageFeatureKey && clubFeatures && !isFeatureEnabled(clubFeatures, currentPageFeatureKey)
  )
  const currentPageModuleId = isAdminRole ? permissionModuleForPath(pathname) : undefined
  const currentPagePermissionBlocked = Boolean(
    currentPageModuleId && !getModuleAccess(user, clubId ?? null, currentPageModuleId).canView
  )
  const adminPageUnavailable = currentPageFeatureBlocked || currentPagePermissionBlocked

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <DashboardChromeContext.Provider value={true}>
    {/* h-dvh keeps the shell inside the visible mobile viewport (avoids iOS 100vh jump) */}
    <div className="flex h-dvh max-h-dvh bg-background overflow-hidden w-full max-w-[100vw]">
      <div className="hidden lg:flex lg:flex-col lg:w-[250px] lg:shrink-0 min-h-0">
        <DashboardSidebar
          navigation={activeNav}
          addOnNavigation={[]}
          pathname={pathname}
          sidebarClubs={sidebarClubs}
          activeClubId={activeClubId ?? undefined}
          settings={settings}
          onClubSwitch={handleClubSwitch}
          user={user}
          onLogout={logout}
          availableRoles={availableRoles}
          onRoleSwitch={handleRoleSwitch}
        />
      </div>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="left"
          hideCloseButton
          className="p-0 w-[min(18rem,85vw)] max-w-[85vw] gap-0 border-r"
        >
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <DashboardSidebar
            mobile
            navigation={activeNav}
            addOnNavigation={[]}
            pathname={pathname}
            onCloseMobile={() => setSidebarOpen(false)}
            sidebarClubs={sidebarClubs}
            activeClubId={activeClubId ?? undefined}
            settings={settings}
            onClubSwitch={(id) => { handleClubSwitch(id); setSidebarOpen(false) }}
            user={user}
            onLogout={logout}
            availableRoles={availableRoles}
            onRoleSwitch={(accountType, accountId) => { handleRoleSwitch(accountType, accountId); setSidebarOpen(false) }}
          />
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0 w-full">
        <header className="flex items-center justify-between gap-2 px-3 sm:px-4 border-b lg:px-8 min-h-14 sm:min-h-16 lg:min-h-[50px] lg:max-h-[50px] py-2 bg-background/80 backdrop-blur-md sticky top-0 z-40 shrink-0 w-full" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
            <Button variant="ghost" size="icon" className="lg:hidden h-10 w-10 shrink-0" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-6 h-6" />
              <span className="sr-only">Open sidebar</span>
            </Button>

            <Link href="/" className="flex items-center gap-2 lg:hidden hover:opacity-90 transition-opacity min-w-0">
              <div className="relative w-8 h-8 overflow-hidden rounded-lg bg-white shadow-sm border shrink-0">
                <Image
                  src="/WingmanPro Logo (White BG).svg"
                  alt="Wingman Pro logo"
                  fill
                  sizes="32px"
                  className="object-contain"
                />
              </div>
              <span className="font-bold text-base sm:text-lg tracking-tight truncate">Wingman Pro</span>
            </Link>
          </div>

          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 mr-2 px-3 py-1.5 rounded-full bg-muted/50 border text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {formatRoleLabel(getEffectiveRole(user, clubId))}
            </div>
            <NotificationCenterModal />
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={logout} className="h-9 px-2.5 sm:px-4 font-bold border-2 shrink-0">
              <LogOut className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Logout</span>
              <span className="sr-only sm:hidden">Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-muted/5 relative">
          {/* ClubFeaturesProvider gives all children a single shared config
              so the entire UI updates atomically on CONFIG_SYNC.
              key={clubId} remounts page state when the selected club changes —
              otherwise the persistent dashboard layout keeps the previous
              club's lists, locks, and in-memory caches. */}
          <ClubFeaturesProvider key={clubId ?? "no-club"} clubId={isAdminRole ? clubId : undefined}>
            <div
              inert={isExpiredMemberForActiveClub && !isExemptFromExpiredOverlay(pathname) ? true : undefined}
              className={cn(
              "mx-auto px-3 py-3 sm:px-6 sm:py-6 md:px-8 md:py-8 lg:px-10 lg:py-10 max-w-[1600px] relative min-h-full transition-all duration-300 w-full min-w-0 box-border",
              isExpiredMemberForActiveClub && !isExemptFromExpiredOverlay(pathname) && "pointer-events-none select-none filter blur-md opacity-35"
            )}>
              {isAdminRole && storageAlertStatus?.alertLevel && !storageBannerDismissed && (
                <StorageAlertBanner
                  usagePercent={storageAlertStatus.usagePercent}
                  usedGb={storageAlertStatus.usedGb}
                  totalGb={storageAlertStatus.totalGb}
                  alertLevel={storageAlertStatus.alertLevel}
                  onDismiss={storageAlertStatus.alertLevel !== 'exceeded' ? () => setStorageBannerDismissed(true) : undefined}
                />
              )}
              {memberPageUnavailable || memberPagePending || adminFeaturePending ? null : adminPageUnavailable ? (
                <LockedFeaturePage
                  featureKey={currentPageFeatureKey ?? undefined}
                  featureLabel={
                    currentPageFeatureKey
                      ? FEATURE_LABELS[currentPageFeatureKey]
                      : undefined
                  }
                  clubId={clubId}
                  currentTier={clubFeatures?.billing_tier}
                  reason={
                    currentPagePermissionBlocked && !currentPageFeatureBlocked
                      ? "permission"
                      : "feature"
                  }
                />
              ) : (
                <Fragment key={clubId ?? "no-club"}>{children}</Fragment>
              )}
            </div>
            {isExpiredMemberForActiveClub && !isExemptFromExpiredOverlay(pathname) && (
              <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-background/50 backdrop-blur-md">
                <div className="max-w-md w-full bg-card border border-border shadow-2xl rounded-2xl p-6 md:p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
                  <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20 shadow-inner">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">
                      Membership Plan Expired
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Your membership plan for this club has expired. Please buy a membership plan for this club to proceed and restore full access to club features.
                    </p>
                  </div>

                  <div className="pt-2">
                    <Button
                      size="lg"
                      onClick={() => router.push('/dashboard/user/browse-plans')}
                      className="w-full font-semibold shadow-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
                    >
                      <CreditCard className="w-5 h-5 mr-2" />
                      Buy Membership Plan
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </ClubFeaturesProvider>
        </main>
      </div>
      {isAdminRole && storageAlertStatus && (
        <SubscriptionCancelledModal
          open={showSubscriptionModal}
          onOpenChange={setShowSubscriptionModal}
          overageGb={storageAlertStatus.overageGb}
          usedGb={storageAlertStatus.usedGb}
          baseAllocationGb={BASE_STORAGE_GB}
        />
      )}

    </div>
    </DashboardChromeContext.Provider>
  )
}
