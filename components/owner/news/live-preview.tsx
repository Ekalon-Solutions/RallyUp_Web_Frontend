"use client"

import { useEffect, useMemo, useState } from "react"
import { Icon } from "@/components/nav-icon"
import { displaySemi, menuContent, OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { Chip } from "@/components/oto/review/list-parts"
import { ago } from "@/components/owner/audit/audit-data"
import { problem } from "@/components/owner/clubs/club-utils"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type NewsClub, type NewsPreview, type NewsSettings, type NewsViewer } from "@/lib/api"
import { cn } from "@/lib/utils"

const VIEWERS: { value: NewsViewer; label: string }[] = [{ value: "member", label: "Member of a club" }, { value: "guest", label: "Guest with teams" }, { value: "no-team", label: "Guest, no team" }]

/** The top of the feed with the settings on screen, saved or not. */
export function LivePreview({ settings, clubs }: { settings: NewsSettings; clubs: NewsClub[] }) {
  const teams = useMemo(() => {
    const found = clubs.map((c) => c.override ?? c.assigned).filter((f) => f?.teamId).map((f) => [f!.teamId!, f!.teamName] as const)
    return [...new Map(found)].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
  }, [clubs])
  const [viewer, setViewer] = useState<NewsViewer>("member")
  const [clubId, setClubId] = useState(() => (clubs.find((c) => c.override ?? c.assigned) ?? clubs[0])?.id ?? "")
  const [teamIds, setTeamIds] = useState(() => teams.slice(0, 2).map((t) => t.value))
  const [preview, setPreview] = useState<NewsPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    setLoading(true)
    // Waits for a pause in the clicks.
    const timer = setTimeout(async () => {
      const res = await apiClient.previewNews({ settings, viewer, clubId, teamIds })
      if (!current) return
      setLoading(false)
      if (res.success && res.data) { setPreview(res.data); setError(null) } else setError(problem(res, "The preview could not be loaded"))
    }, 300)
    return () => { current = false; clearTimeout(timer) }
  }, [settings, viewer, clubId, teamIds, attempt])

  const prefix = viewer === "no-team" ? "Club: " : ""
  const following = teams.filter((t) => teamIds.includes(t.value)).map((t) => t.label).join(", ")

  return (
    <section className="flex flex-col items-start gap-1 rounded-[20px] border bg-card px-4 pb-3 pt-4">
      <h2 className={cn(displaySemi, "text-xl leading-6")}>Live preview</h2>
      <div role="group" aria-label="Who is looking" className="flex max-w-full flex-wrap gap-0.5 rounded-[14px] border p-[3px]">
        {VIEWERS.map((v) => (
          <button key={v.value} type="button" aria-pressed={viewer === v.value} onClick={() => setViewer(v.value)} className={cn("h-10 rounded-[11px] px-3.5 text-sm leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground", viewer === v.value ? "bg-foreground font-semibold text-background" : "text-muted-foreground hover:text-foreground")}>{v.label}</button>
        ))}
      </div>
      {viewer !== "guest" ? (
        clubs.length > 0 && <Chip label="Club" value={clubId} onChange={setClubId} options={clubs.map((c) => ({ value: c.id, label: `${prefix}${c.name}` }))} />
      ) : teams.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Teams the guest follows" className="flex h-9 max-w-full items-center gap-1.5 rounded-[18px] border border-input px-3.5 text-sm leading-5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground">
            <span className="truncate">Following: {following || "no teams"}</span><Icon name="chev-down" className="size-[18px]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className={cn(menuContent, "max-h-[min(420px,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto")}>
            {teams.map((t) => <DropdownMenuCheckboxItem key={t.value} checked={teamIds.includes(t.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={(on) => setTeamIds((ids) => (on ? [...ids, t.value] : ids.filter((id) => id !== t.value)))} className="h-11 cursor-pointer rounded-[10px] text-[15px]">{t.label}</DropdownMenuCheckboxItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {error ? (
        <div role="alert" className="flex w-full flex-col items-start gap-2.5 border-t py-4 text-sm leading-5"><p>{error}</p><OtoButton tone="secondary" small disabled={loading} onClick={() => setAttempt((n) => n + 1)}>Try again</OtoButton></div>
      ) : !preview ? (
        <div role="status" aria-label="Loading the preview" className="w-full space-y-2.5 py-2.5">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[52px] rounded-xl" />)}</div>
      ) : (
        <div aria-busy={loading} className={cn("w-full transition-opacity", loading && "opacity-60")}>
          {preview.note && <p className="pb-1 text-[13px] leading-[18px] text-muted-foreground">{preview.note}</p>}
          {preview.stories.length ? (
            <ol>
              {preview.stories.map((story) => (
                <li key={story.id} className="flex items-start gap-3 border-t py-3">
                  <p className="flex size-[52px] shrink-0 flex-col items-center justify-center rounded-xl border">
                    <span className={cn(displaySemi, "text-[22px] leading-[22px]")}>{story.score}</span>
                    <span className="text-xs leading-[14px] text-muted-foreground">score</span>
                  </p>
                  <div className="min-w-0 flex-1 space-y-1">
                    <a href={story.url} target="_blank" rel="noopener noreferrer" className="block text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere] hover:underline">{story.title}</a>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0"><OtoTag tone="neutral" label={story.tag} /></span>
                      <p className="min-w-0 text-[13px] leading-[18px] text-muted-foreground">{[ago(story.publishedAt), story.sources.join(", "), story.merged > 0 && `+${story.merged} merged`].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className="border-t py-4 text-sm leading-5 text-muted-foreground">No stories yet. They appear here after the first fetch.</p>}
        </div>
      )}
    </section>
  )
}
