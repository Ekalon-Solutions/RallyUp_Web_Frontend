"use client"

import type { Decision } from "@/components/oto/review/decisions"
import { Empty, RowMenu } from "@/components/oto/review/list-parts"
import { asDecision } from "@/components/owner/clubs/club-utils"
import { DataTable } from "@/components/owner/parts"
import { apiClient, type NewsClub, type NewsFollow, type NewsOverride } from "@/lib/api"

type Row = NewsClub & { override: NewsOverride }
export const followText = (f: NewsFollow | null) => (f ? [f.teamName, f.leagueName].filter(Boolean).join(" · ") : null)
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

export function CoverageTab({ clubs, sports, addButton, ask, onEdit }: { clubs: NewsClub[]; sports: { value: string; label: string }[]; addButton: React.ReactNode; ask: (decision: Decision) => void; onEdit: (club: NewsClub) => void }) {
  const rows = clubs.filter((c): c is Row => c.override !== null)
  const sport = (c: Row) => sports.find((s) => s.value === c.override.sport)?.label ?? c.override.sport
  const menu = (c: Row) => (
    <RowMenu label={`Actions for ${c.name}`} actions={[
      { label: "Edit", icon: "edit", onSelect: () => onEdit(c) },
      { label: "Remove override", icon: "trash", danger: true, onSelect: () => ask({
        title: "Remove this override?",
        text: c.assigned ? `${c.name} goes back to its assigned team, ${followText(c.assigned)}.` : `${c.name} has no assigned team, so its members see general sports news until it gets one.`,
        confirm: "Remove override",
        danger: true,
        done: `Override removed for ${c.name}.`,
        run: async () => asDecision(await apiClient.removeNewsOverride(c.id)),
      }) },
    ]} />
  )

  if (!rows.length) return <Empty title="No overrides yet" text="Every club’s feed follows its assigned team from Club Management. Add an override when a club needs a different sport, league or team.">{addButton}</Empty>
  return (
    <>
      <p className="text-[15px] leading-[22px] text-muted-foreground">Clubs without an override follow their assigned team from Club Management › Sports &amp; team. An override changes the sport, league and team a club’s feed follows.</p>
      <DataTable
        label="Overrides"
        rows={rows}
        rowKey={(c) => c.id}
        columns={[
          { id: "club", label: "Club", cell: (c) => <span className="font-semibold">{c.name}</span> },
          { id: "sport", label: "Sport", cell: sport },
          { id: "league", label: "League", cell: (c) => c.override.leagueName },
          { id: "team", label: "Team", cell: (c) => c.override.teamName },
          { id: "changed", label: "Changed", cell: (c) => day(c.override.changedAt), className: "whitespace-nowrap" },
          { id: "actions", label: "Actions", hideLabel: true, cell: menu, className: "w-14 text-right" },
        ]}
        phone={(c) => (
          <>
            <div className="flex items-center gap-3"><p className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{c.name}</p>{menu(c)}</div>
            <p>{sport(c)} · {c.override.leagueName}</p>
            <p className="text-muted-foreground">Follows {c.override.teamName} · changed {day(c.override.changedAt)}</p>
          </>
        )}
      />
    </>
  )
}
