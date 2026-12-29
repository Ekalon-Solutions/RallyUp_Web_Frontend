"use client"

import { createContext, useContext, type MutableRefObject, type ReactNode } from "react"

/**
 * Set around reports a System Owner looks at; null for admins and super admins, whose
 * layout stays as it is. Shared report parts read it to pick the System Owner look.
 */
export interface OwnerReport {
  /** Export button, shown in the table's toolbar */
  actions?: ReactNode
  /** ReportFilters puts its reset here, for the empty table's button */
  reset?: MutableRefObject<(() => void) | undefined>
}

export const OwnerReportContext = createContext<OwnerReport | null>(null)
export const useOwnerReport = () => useContext(OwnerReportContext)
