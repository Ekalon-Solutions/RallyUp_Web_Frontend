"use client"

/**
 * ReportFilters — Reusable filter bar component for reports (Pattern v2.0).
 *
 * Pattern v2.0 Rules:
 *   1. Search: Auto-filters while typing with 400ms debounce. Pressing Enter searches immediately.
 *   2. Date Filters: Changing From Date or To Date immediately refreshes the report.
 *   3. Dropdown Filters: Changing a dropdown immediately refreshes the report.
 *   4. Reset: Clears search, dates, dropdowns, and triggers an immediate report refresh.
 */

import { useState, useEffect, useRef, ReactNode } from "react"
import { Search, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useOwnerReport } from "./owner/context"
import type { ReportFiltersState, FilterSelectOption } from "./types"

interface ReportFiltersProps {
  /** Initial filter state */
  initialFilters?: ReportFiltersState
  /** Status options list if status dropdown is enabled */
  statusOptions?: FilterSelectOption[]
  /** Label for status filter (default: "Status") */
  statusLabel?: string
  /** Placeholder for search input (if enabled) */
  searchPlaceholder?: string
  /** Whether to show date inputs (default: true) */
  showDateRange?: boolean
  /** Whether to show search input (default: true) */
  showSearch?: boolean
  /** Additional custom filter controls */
  children?: ReactNode
  /** Called when user submits filters */
  onApplyFilters: (filters: ReportFiltersState) => void
  /** Called when user resets filters */
  onResetFilters?: () => void
  /** Loading state during refetch */
  loading?: boolean
}

export function ReportFilters({
  initialFilters = {},
  statusOptions,
  statusLabel = "Status",
  searchPlaceholder = "Search...",
  showDateRange = true,
  showSearch = true,
  children,
  onApplyFilters,
  onResetFilters,
  loading = false,
}: ReportFiltersProps) {
  const [filters, setFilters] = useState<ReportFiltersState>(initialFilters)
  const [searchValue, setSearchValue] = useState<string>(initialFilters.search || "")
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
  const isFirstRender = useRef(true)
  const filtersRef = useRef(filters)
  filtersRef.current = filters

  // Sync initialFilters search value if updated externally
  useEffect(() => {
    if (initialFilters.search !== undefined && initialFilters.search !== searchValue) {
      setSearchValue(initialFilters.search || "")
    }
  }, [initialFilters.search])

  // Debounced search trigger (400ms)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      const current = filtersRef.current
      const updatedSearch = searchValue.trim() || undefined
      if (updatedSearch !== current.search) {
        const nextFilters = { ...current, search: updatedSearch }
        setFilters(nextFilters)
        onApplyFilters(nextFilters)
      }
    }, 400)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [searchValue])

  // Immediate search on Enter keypress
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      const updatedSearch = searchValue.trim() || undefined
      const nextFilters = { ...filters, search: updatedSearch }
      setFilters(nextFilters)
      onApplyFilters(nextFilters)
    }
  }

  // Immediate Date change handler
  const handleDateChange = (field: "startDate" | "endDate", value: string) => {
    const nextValue = value || undefined
    const nextFilters = { ...filters, [field]: nextValue }
    // To Date can't precede From Date: pull the other bound along (ISO yyyy-mm-dd compares lexically)
    if (nextFilters.startDate && nextFilters.endDate && nextFilters.startDate > nextFilters.endDate) {
      nextFilters[field === "startDate" ? "endDate" : "startDate"] = nextValue
    }
    setFilters(nextFilters)
    onApplyFilters(nextFilters)
  }

  // Status change handler — auto-applies immediately
  const handleStatusChange = (value: string) => {
    const newStatus = value === "all" ? undefined : value
    const nextFilters = { ...filters, status: newStatus }
    setFilters(nextFilters)
    onApplyFilters(nextFilters)
  }

  const handleReset = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    setSearchValue("")
    const emptyState: ReportFiltersState = {}
    setFilters(emptyState)
    if (onResetFilters) {
      onResetFilters()
    } else {
      onApplyFilters(emptyState)
    }
  }

  const ownerReset = useOwnerReport()?.reset
  if (ownerReset) ownerReset.current = handleReset

  return (
    <div className="ra-filters flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-end gap-3 sm:gap-4 text-sm owner:max-w-full owner:flex-row owner:flex-wrap owner:items-center owner:gap-2 owner:sm:items-center owner:sm:gap-2">
      {/* Date Range Filters (Immediate refresh on selection) */}
      {showDateRange && (
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:contents owner:contents">
          <div className="space-y-1.5 min-w-0">
            <Label htmlFor="report-filter-from" className="text-xs text-muted-foreground">From Date</Label>
            <Input
              id="report-filter-from"
              type="date"
              value={filters.startDate || ""}
              max={filters.endDate}
              onChange={(e) => handleDateChange("startDate", e.target.value)}
              className="w-full sm:w-38"
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <Label htmlFor="report-filter-to" className="text-xs text-muted-foreground">To Date</Label>
            <Input
              id="report-filter-to"
              type="date"
              value={filters.endDate || ""}
              min={filters.startDate}
              onChange={(e) => handleDateChange("endDate", e.target.value)}
              className="w-full sm:w-38"
            />
          </div>
        </div>
      )}

      {/* Status Filter */}
      {statusOptions && statusOptions.length > 0 && (
        <div className="space-y-1.5 w-full sm:w-auto min-w-0">
          <Label id="report-filter-status-label" className="text-xs text-muted-foreground">{statusLabel}</Label>
          <Select
            value={filters.status || "all"}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger aria-labelledby="report-filter-status-label" className="w-full sm:w-44">
              <SelectValue placeholder={`All ${statusLabel}`} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All {statusLabel}</SelectItem>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Search Input (Debounced auto-search + immediate Enter search) */}
      {showSearch && (
        <div className="space-y-1.5 flex-1 min-w-0 sm:min-w-[200px] w-full owner:order-first">
          <Label htmlFor="report-filter-search" className="text-xs text-muted-foreground owner:sr-only">Search</Label>
          <div className="relative owner:flex owner:items-center owner:gap-1.5">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground owner:static owner:shrink-0 owner:text-foreground" />
            <Input
              id="report-filter-search"
              type="search"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="pl-9 w-full"
            />
          </div>
        </div>
      )}

      {/* Custom Extra Filters — stretched to full width on phones */}
      {children && (
        <div className="contents max-sm:[&>*]:w-full max-sm:[&_button[role=combobox]]:w-full">
          {children}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 sm:ml-auto w-full sm:w-auto owner:w-auto owner:sm:ml-0">
        <Button type="button" variant="ghost" size="sm" onClick={handleReset} className="flex-1 sm:flex-none owner:h-9 owner:rounded-[18px] owner:border owner:border-input">
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
          Reset
        </Button>
      </div>
    </div>
  )
}
