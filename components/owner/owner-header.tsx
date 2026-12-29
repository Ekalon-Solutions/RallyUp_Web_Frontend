"use client"

import { useTheme } from "next-themes"
import { NotificationCenterModal } from "@/components/modals/notification-center-modal"
import { Icon } from "@/components/nav-icon"
import { iconButton, otoTheme } from "@/components/oto/oto-ui"
import { cn } from "@/lib/utils"
import { isActive, OWNER_GROUPS } from "./owner-nav"

const PAGES = OWNER_GROUPS.flatMap((g) => g.pages)

export function OwnerHeader({ pathname, onOpenMenu }: { pathname: string; onOpenMenu: () => void }) {
  const { resolvedTheme, setTheme } = useTheme()
  const title = PAGES.find((p) => isActive(pathname, p))?.name ?? "Wingman Pro"
  return (
    <header className={cn(otoTheme, "shrink-0 border-b bg-background pt-[env(safe-area-inset-top)]")}>
      <div className="flex h-14 items-center gap-2 px-3 md:h-16 md:px-7">
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={cn(iconButton, "md:hidden")}><Icon name="menu" className="size-5" /></button>
        <p className="min-w-0 flex-1 truncate font-semibold leading-[22px] md:invisible">{title}</p>
        <NotificationCenterModal className={iconButton} icon={<Icon name="bell" className="size-5" />} />
        <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label="Switch between light and dark" className={cn(iconButton, "hidden md:inline-flex")}>
          <Icon name="sun" className="size-5" />
        </button>
      </div>
    </header>
  )
}
