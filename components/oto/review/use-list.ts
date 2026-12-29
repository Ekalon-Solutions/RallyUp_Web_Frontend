"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { categoryLabel } from "../oto-format"
import { ALL_TYPES, type Sort } from "./list-parts"

/** Tab (from the address), type filter and order, shared by the two lists. */
export function useList<T extends { waitingSince: string }>(rows: T[], tabs: { id: string }[], tabOf: (row: T) => string, categoriesOf: (row: T) => string[]) {
  const wanted = useSearchParams().get("tab")
  const tab = tabs.find((t) => t.id === wanted)?.id ?? "pending"
  const [type, setType] = useState(ALL_TYPES)
  const [chosenSort, setSort] = useState<Sort | null>(null)
  // Waiting work reads oldest first, everything else newest first, until the System Owner picks.
  const sort: Sort = chosenSort ?? (["pending", "resubmitted", "flagged"].includes(tab) ? "oldest" : "newest")

  const labels = (row: T) => categoriesOf(row).map(categoryLabel)
  const inTab = rows.filter((row) => tab === "all" || tabOf(row) === tab)
  const shown = inTab
    .filter((row) => type === ALL_TYPES || labels(row).includes(type))
    .sort((a, b) => (sort === "oldest" ? 1 : -1) * (new Date(a.waitingSince).getTime() - new Date(b.waitingSince).getTime()))
  const types = [...new Set(rows.flatMap(labels))].sort()
  return { tab, inTab, shown, filters: { types, type, onType: setType, sort, onSort: setSort } }
}
