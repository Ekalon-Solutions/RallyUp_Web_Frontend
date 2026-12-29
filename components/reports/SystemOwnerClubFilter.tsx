"use client"

/**
 * SystemOwnerClubFilter
 *
 * A self-contained club scope picker rendered exclusively for System Owner users.
 * Admins, Financial Admins, and Super Admins never see this component.
 *
 * Behaviour:
 *   - "All clubs" → selectedClubId = null → backend uses all-clubs scope
 *   - Selecting a club → selectedClubId = "<id>" → backend uses club scope
 *   - Selection is session-persisted via useSystemOwnerReportScope
 *
 * Usage in a report page:
 *   const { selectedClubId, setSelectedClubId, isSystemOwner } = useSystemOwnerReportScope()
 *
 *   {isSystemOwner && (
 *     <SystemOwnerClubFilter
 *       selectedClubId={selectedClubId}
 *       onChange={setSelectedClubId}
 *     />
 *   )}
 */

import { useState } from "react"
import { Icon } from "@/components/nav-icon"
import { menuContent } from "@/components/oto/oto-ui"
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useSystemOwnerClubs } from "@/hooks/useSystemOwnerClubs"
import { cn } from "@/lib/utils"

interface SystemOwnerClubFilterProps {
  /** Currently selected club ID, or null for "All clubs" */
  selectedClubId: string | null
  /** Called with the new clubId, or null when "All clubs" is selected */
  onChange: (clubId: string | null) => void
}

// The id keeps clubs with the same name apart; only the name is searched.
const byName = (value: string, search: string) =>
  value.slice(0, value.lastIndexOf("|")).toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0

export function SystemOwnerClubFilter({
  selectedClubId,
  onChange,
}: SystemOwnerClubFilterProps) {
  const { clubs, loading, error } = useSystemOwnerClubs()
  const [open, setOpen] = useState(false)

  const options: { id: string | null; name: string }[] = [{ id: null, name: "All clubs" }, ...clubs]
  const current = options.find((o) => o.id === selectedClubId)?.name ?? (loading ? "Loading clubs…" : "Selected club")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={loading}
        aria-label={`Club scope: ${current}`}
        className="flex h-9 max-w-full items-center gap-1.5 rounded-[18px] border border-input px-3.5 text-sm leading-5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground disabled:opacity-50"
      >
        <Icon name="clubs" className="size-[18px]" />
        <span className="truncate">{current}</span>
        <Icon name="chev-down" className="size-[18px]" />
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(menuContent, "w-[300px] max-w-[calc(100vw-2rem)]")}>
        <Command filter={byName} className="bg-transparent [&_[cmdk-input-wrapper]]:mb-1 [&_[cmdk-input-wrapper]]:h-10 [&_[cmdk-input-wrapper]]:rounded-[20px] [&_[cmdk-input-wrapper]]:border [&_[cmdk-input-wrapper]]:border-input">
          <CommandInput placeholder="Search clubs" className="text-base md:text-[15px]" />
          <CommandList>
            <CommandEmpty>No clubs found</CommandEmpty>
            {options.map((o) => (
              <CommandItem
                key={o.id ?? "all"}
                value={`${o.name}|${o.id ?? ""}`}
                onSelect={() => { onChange(o.id); setOpen(false) }}
                className="min-h-11 cursor-pointer rounded-[10px] px-3 text-[15px]"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{o.name}</span>
                {o.id === selectedClubId && <><Icon name="check" className="size-[18px]" /><span className="sr-only">Selected</span></>}
              </CommandItem>
            ))}
          </CommandList>
          {error && <p role="alert" className="px-3 py-2 text-sm text-[hsl(var(--oto-error))]">{error}</p>}
        </Command>
      </PopoverContent>
    </Popover>
  )
}
