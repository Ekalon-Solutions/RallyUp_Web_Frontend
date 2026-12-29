"use client"

import { useTheme } from "next-themes"
import { Icon } from "@/components/nav-icon"
import { menuContent, MenuItem } from "@/components/oto/oto-ui"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { cn } from "@/lib/utils"

type AccountType = "user" | "admin" | "system_owner"
export interface AccountProps {
  user: { name?: string; email?: string; profilePicture?: string } | null
  roles: { accountType: AccountType; accountId: string; role: string; name: string }[]
  roleLabel: (role: string) => string
  onRoleSwitch: (accountType: AccountType, accountId: string) => void
  onLogout: () => void
}

const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "SO"
const sectionLabel = "px-3 pb-1 pt-2.5 text-[13px] font-semibold leading-[18px] text-muted-foreground"

function Face({ user, className }: { user: AccountProps["user"]; className?: string }) {
  return (
    <Avatar className={cn("size-9 shrink-0", className)}>
      <AvatarImage src={user?.profilePicture} alt="" className="object-cover" />
      <AvatarFallback className="bg-muted text-sm font-semibold text-foreground">{initials(user?.name)}</AvatarFallback>
    </Avatar>
  )
}

/** Name card at the bottom of the menu (just the picture on the tablet rail). */
export function AccountMenu({ user, roles, roleLabel, onRoleSwitch, onLogout, compact }: AccountProps & { compact?: boolean }) {
  const { theme, setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {compact ? (
          <button type="button" aria-label="Account menu" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"><Face user={user} /></button>
        ) : (
          <button type="button" className="flex w-full items-center gap-2.5 rounded-2xl border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted">
            <Face user={user} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold leading-5">{user?.name || "Account"}</span>
              <span className="block text-[13px] leading-[18px] text-muted-foreground">System Owner</span>
            </span>
            <Icon name="chev-up" className="size-[18px]" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className={cn(menuContent, "max-h-[var(--radix-dropdown-menu-content-available-height)] w-72 overflow-y-auto")}>
        <div className="flex items-center gap-3 px-2 pb-2.5 pt-2">
          <Face user={user} className="size-10" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-5">{user?.name}</p>
            <p className="truncate text-[13px] leading-[18px] text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <DropdownMenuSeparator className="my-0 bg-border" />
        <MenuItem icon="user" href="/dashboard/user/profile">My profile</MenuItem>
        <MenuItem icon="settings" href="/dashboard/settings">Settings</MenuItem>
        <MenuItem icon="help" href="/dashboard/help">Help</MenuItem>
        {roles.length > 0 && <DropdownMenuLabel className={sectionLabel}>Switch profile</DropdownMenuLabel>}
        {roles.map((account) => (
          <MenuItem key={`${account.accountType}-${account.accountId}`} icon="swap" onSelect={() => onRoleSwitch(account.accountType, account.accountId)}>
            <span className="truncate">{roleLabel(account.role)}{account.name && account.name !== user?.name ? ` · ${account.name}` : ""}</span>
          </MenuItem>
        ))}
        <DropdownMenuLabel className={sectionLabel}>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme} className="mx-1 mb-2 flex rounded-xl border bg-card p-1">
          {["light", "dark", "system"].map((value) => (
            <DropdownMenuPrimitive.RadioItem
              key={value}
              value={value}
              onSelect={(e) => e.preventDefault()}
              className="flex h-9 flex-1 cursor-pointer items-center justify-center rounded-lg text-sm capitalize text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground data-[state=checked]:bg-foreground data-[state=checked]:font-semibold data-[state=checked]:text-background"
            >
              {value}
            </DropdownMenuPrimitive.RadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator className="my-0 bg-border" />
        <MenuItem icon="logout" onSelect={onLogout}>Log out</MenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
