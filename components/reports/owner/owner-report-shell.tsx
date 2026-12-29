"use client"

import { useRef, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { authorizeReportAccess } from "@/hooks/useReportAuthorization"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { PageHead, TabStrip } from "@/components/owner/parts"
import { REPORT_TABS } from "@/components/reports/hub/report-tabs"
import { OwnerReportContext } from "./context"
import { groupHref, groupName } from "./owner-hub"

/** One report, for a System Owner: head, the group's reports as tabs, figures, filters, table panel. */
export function OwnerReportShell({ title, description, filters, summary, actions, children }: { title: string; description?: string; filters?: ReactNode; summary?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { user } = useAuth()
  const id = usePathname().split("/").filter(Boolean).pop() ?? ""
  const group = REPORT_TABS.find((t) => t.reports.some((r) => r.id === id))
  const reports = group?.reports.filter((r) => authorizeReportAccess(r.id, user, null).authorized) ?? []
  const reset = useRef<() => void>()

  return (
    <OwnerPage>
      <OwnerReportContext.Provider value={{ actions, reset: filters ? reset : undefined }}>
        <div className="ra-scope contents">
          <PageHead
            title={title}
            subtitle={description}
            back={group ? { href: groupHref(group.id), label: groupName(group) } : { href: "/dashboard/reports", label: "Reporting & Analytics" }}
          />
          {reports.length > 1 && <TabStrip label="Reports in this group" active={id} tabs={reports.map((r) => ({ id: r.id, label: r.label, href: `/dashboard/reports/${r.id}` }))} />}
          {summary}
          {filters && <div className="flex flex-col items-start gap-2.5">{filters}</div>}
          <div className="overflow-hidden rounded-[20px] border bg-card">{children}</div>
        </div>
      </OwnerReportContext.Provider>
    </OwnerPage>
  )
}
