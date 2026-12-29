"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Icon } from "@/components/nav-icon"
import { displaySemi, OtoButton } from "@/components/oto/oto-ui"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { PageHead, SectionTitle, Spinner, TabStrip } from "@/components/owner/parts"
import type { ReportTab, TabId } from "@/components/reports/hub/report-tabs"
import { SystemOwnerClubFilter } from "@/components/reports/SystemOwnerClubFilter"
import { cn } from "@/lib/utils"
import { OwnerReportContext, type OwnerReport } from "./context"

export const groupName = (tab: Pick<ReportTab, "id" | "label" | "title">) => (tab.id === "membership" ? tab.label : tab.title)
export const groupHref = (id: TabId) => `/dashboard/reports?tab=${id}`

const REPORT: OwnerReport = {}

/** A group of reports, for a System Owner: figures and chart (`children`), then a card per report. */
export function OwnerReportsHub({ tabs, tab, period, selectedClubId, onClubChange, exporting, onExportAll, children }: {
  tabs: ReportTab[]
  tab: ReportTab
  period: string
  selectedClubId: string | null
  onClubChange: (clubId: string | null) => void
  exporting: boolean
  onExportAll: () => void
  children: ReactNode
}) {
  const name = groupName(tab)
  return (
    <OwnerPage>
      <OwnerReportContext.Provider value={REPORT}>
        <div className="ra-scope contents">
          <div>
            <p className="text-sm leading-5 text-muted-foreground">Reporting &amp; Analytics</p>
            <PageHead
              title={name}
              subtitle={<>{tab.description}<br />Overview covers {period}. Each report has its own filters.</>}
              actions={
                <>
                  <SystemOwnerClubFilter selectedClubId={selectedClubId} onChange={onClubChange} />
                  <OtoButton tone="secondary" small disabled={exporting} onClick={onExportAll} className="h-auto min-h-10 whitespace-normal">
                    {exporting ? <Spinner /> : <Icon name="download" className="size-[18px]" />}
                    Export all {name} reports (Excel)
                  </OtoButton>
                </>
              }
            />
          </div>
          <TabStrip label="Report groups" active={tab.id} tabs={tabs.map((t) => ({ id: t.id, label: groupName(t), href: groupHref(t.id) }))} />
          {children}
          <section className="flex flex-col gap-3">
            <SectionTitle>Reports</SectionTitle>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {tab.reports.map((r) => (
                <li key={r.id}>
                  <Link href={`/dashboard/reports/${r.id}`} className="flex h-full min-h-16 items-center gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground">
                    <span className={cn(displaySemi, "min-w-0 flex-1 text-xl leading-[22px]")}>{r.label}</span>
                    <Icon name="chev-right" className="size-5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </OwnerReportContext.Provider>
    </OwnerPage>
  )
}
