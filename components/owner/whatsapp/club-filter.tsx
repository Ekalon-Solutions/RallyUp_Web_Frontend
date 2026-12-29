"use client"

import { OtoButton } from "@/components/oto/oto-ui"
import { SearchChip } from "../parts"
import { isClubId } from "./format"

export const badClubId = (id: string) => Boolean(id.trim()) && !isClubId(id.trim())

export function ClubIdChip({ value, onChange, onEnter }: { value: string; onChange: (value: string) => void; onEnter: () => void }) {
  // The design has no magnifier on this one.
  return <SearchChip label="Club ID" value={value} onChange={onChange} onEnter={onEnter} className={value ? "w-60 [&>span:first-child]:hidden" : "w-28 [&>span:first-child]:hidden"} />
}

export function ClubIdError() {
  return <p role="alert" className="text-sm leading-5 text-[hsl(var(--oto-error))]">That is not a Club ID. It has 24 letters and numbers; press a club&apos;s name in the list to use its ID.</p>
}

/** Club name that narrows the list to that club, so nobody has to look an ID up. */
export function ClubName({ name, onPick }: { name?: string; onPick: () => void }) {
  return (
    <button type="button" title="Show only this club" onClick={onPick} className="rounded-[6px] text-left font-semibold [overflow-wrap:anywhere] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground">
      {name || "Unnamed club"}
    </button>
  )
}

export function ApplyButton({ onClick }: { onClick: () => void }) {
  return <OtoButton tone="secondary" small onClick={onClick}>Apply</OtoButton>
}
