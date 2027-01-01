"use client"

import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { displaySemi, OtoButton } from "@/components/oto/oto-ui"
import type { Decision } from "@/components/oto/review/decisions"
import { DecisionBar } from "@/components/oto/review/list-parts"
import { asDecision } from "@/components/owner/clubs/club-utils"
import { Switch } from "@/components/ui/switch"
import { apiClient, type NewsClub, type NewsSettings, type NewsSignal } from "@/lib/api"
import { cn } from "@/lib/utils"
import { LivePreview } from "./live-preview"

const SIGNALS: { value: NewsSignal; label: string }[] = [{ value: "url", label: "Canonical URL" }, { value: "entities", label: "Entities" }, { value: "time", label: "Time window" }, { value: "title", label: "Title" }]
const times = (n: number) => `×${n}`
const onOff = (on: boolean) => (on ? "on" : "off")
const signalText = (signals: NewsSignal[]) => SIGNALS.filter((s) => signals.includes(s.value)).map((s) => s.label).join(", ")

/** What changed, in words. Also the one list of what each setting is called. */
function changesOf(a: NewsSettings, b: NewsSettings) {
  const all: [string, string, string][] = [
    ["Followed club", times(a.club), times(b.club)],
    ["Followed league", times(a.league), times(b.league)],
    ["General sports", times(a.general), times(b.general)],
    ["Merging stories", onOff(a.merge), onOff(b.merge)],
    ["Duplicate signals", signalText(a.signals), signalText(b.signals)],
    ["Sport filter chips", onOff(a.guestChips), onOff(b.guestChips)],
    ["Follow prompt", onOff(a.guestPrompt), onOff(b.guestPrompt)],
    ["Stories per page", String(a.pageSize), String(b.pageSize)],
    ["Cache", `${a.cacheSeconds}s`, `${b.cacheSeconds}s`],
  ]
  return all.filter(([, from, to]) => from !== to)
}

export function RankingBar({ saved, draft, clubs, ask, onReset }: { saved: NewsSettings; draft: NewsSettings; clubs?: number; ask: (decision: Decision) => void; onReset: () => void }) {
  const changes = changesOf(saved, draft)
  const clean = !changes.length
  const save = () => ask({
    title: "Save for every club?",
    text: `${changes.map(([name, from, to]) => `${name} moves from ${from} to ${to}.`).join(" ")} ${clubs ? `All ${clubs} clubs’` : "All clubs’"} member feeds re-rank on their next load. This is logged in Audit Logs.`,
    confirm: "Save changes",
    done: "Ranking saved. Every club’s feed re-ranks on its next load.",
    run: async () => asDecision(await apiClient.saveNewsSettings(draft)),
  })
  const reset = () => ask({
    title: "Reset your changes?",
    text: `${changes.map(([name, from]) => `${name} goes back to ${from}.`).join(" ")} Nothing has been saved yet, so members see no change.`,
    confirm: "Reset changes",
    done: "Changes reset.",
    run: async () => { onReset(); return { success: true } },
  })
  return (
    <DecisionBar text={clean ? "No unsaved changes. Changes apply to every club’s feed on its next load." : `${changes.length} unsaved ${changes.length === 1 ? "change" : "changes"}: ${changes.map(([name, from, to]) => `${name} ${from} → ${to}`).join("; ")}. Saving re-ranks every club’s feed and is logged.`}>
      <OtoButton tone="secondary" disabled={clean} onClick={reset}>Reset</OtoButton>
      <OtoButton disabled={clean} onClick={save}>Save changes</OtoButton>
    </DecisionBar>
  )
}

function Card({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1 rounded-[20px] border bg-card px-4 pb-3 pt-4">
      <h2 className={cn(displaySemi, "text-xl leading-6")}>{title}</h2>
      {text && <p className="text-[13px] leading-[18px] text-muted-foreground">{text}</p>}
      <div className="flex flex-col gap-1 [&>*+[data-setting]]:border-t">{children}</div>
    </section>
  )
}

function Setting({ name, text, children }: { name: string; text?: string; children?: React.ReactNode }) {
  return (
    <div data-setting className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold leading-[22px]">{name}</p>
        {text && <p className="text-[13px] leading-[18px] text-muted-foreground">{text}</p>}
      </div>
      {children}
    </div>
  )
}

function Stepper({ label, value, min, max, step = 1, format = String, onChange }: { label: string; value: number; min: number; max: number; step?: number; format?: (n: number) => string; onChange: (n: number) => void }) {
  const button = (name: string, icon: string, next: number) => (
    // The tap area is taller than the square that is drawn.
    <button type="button" aria-label={name} disabled={next < min || next > max} onClick={() => onChange(next)} className="relative flex size-7 items-center justify-center rounded-lg bg-muted transition-colors after:absolute after:-inset-2 hover:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground disabled:opacity-40">
      <Icon name={icon} />
    </button>
  )
  return (
    <div role="group" aria-label={label} className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-input px-[5px]">
      {button(`Lower ${label}`, "minus", value - step)}
      <output className="w-10 text-center text-[15px] font-semibold leading-[22px]">{format(value)}</output>
      {button(`Raise ${label}`, "plus", value + step)}
    </div>
  )
}

export function RankingTab({ settings: s, clubs, onChange }: { settings: NewsSettings; clubs: NewsClub[]; onChange: (settings: NewsSettings) => void }) {
  const set = (change: Partial<NewsSettings>) => onChange({ ...s, ...change })
  const weight = (key: "club" | "league" | "general", label: string) => <Stepper label={label} value={s[key]} min={1} max={5} format={times} onChange={(n) => set({ [key]: n })} />
  const toggle = (key: "merge" | "guestChips" | "guestPrompt", label: string) => <Switch checked={s[key]} onCheckedChange={(on) => set({ [key]: on })} aria-label={label} />
  const toggleSignal = (signal: NewsSignal) => {
    const signals = s.signals.includes(signal) ? s.signals.filter((x) => x !== signal) : [...s.signals, signal]
    // The time alone says nothing about two stories being the same.
    if (!signals.some((x) => x !== "time")) return toast.error("Keep Canonical URL, Entities or Title on, or turn merging off.")
    set({ signals })
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="min-w-0 lg:order-2"><LivePreview settings={s} clubs={clubs} /></div>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-3">
        <Card title="Ranking weights" text="A followed club always outranks a followed league.">
          <Setting name="Followed club" text="Stories about the member’s club">{weight("club", "Followed club")}</Setting>
          <Setting name="Followed league" text="Stories from the member’s league">{weight("league", "Followed league")}</Setting>
          <Setting name="General sports" text="Everything else, newest first">{weight("general", "General sports")}</Setting>
        </Card>
        <Card title="Duplicate detection">
          <Setting name="Merge near-identical stories" text="Shows one card listing every source.">{toggle("merge", "Merge near-identical stories")}</Setting>
          <div role="group" aria-label="What makes two stories the same" className="flex flex-wrap gap-2 py-1">
            {SIGNALS.map(({ value, label }) => {
              const on = s.signals.includes(value)
              return (
                <button key={value} type="button" aria-pressed={on} disabled={!s.merge} onClick={() => toggleSignal(value)} className={cn("flex h-9 items-center gap-1.5 rounded-[18px] border px-3.5 text-sm leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50", on ? "border-foreground bg-foreground text-background" : "border-input hover:bg-muted")}>
                  {on && <Icon name="check" className="size-[18px]" />}
                  {label}
                </button>
              )
            })}
          </div>
        </Card>
        <Card title="Guest fallback order" text="For guests who have not chosen a team. Stops at the first step with stories.">
          <Setting name="1. The club’s team" />
          <Setting name="2. The club’s sport" />
          <Setting name="3. Trending across sports" />
          <Setting name="Show sport filter chips to guests">{toggle("guestChips", "Show sport filter chips to guests")}</Setting>
          <Setting name="Prompt guests to follow teams">{toggle("guestPrompt", "Prompt guests to follow teams")}</Setting>
        </Card>
        <Card title="Pages and cache">
          <Setting name="Stories per page"><Stepper label="Stories per page" value={s.pageSize} min={5} max={50} step={5} onChange={(pageSize) => set({ pageSize })} /></Setting>
          <Setting name="Cache" text="Seconds before a feed refreshes"><Stepper label="Cache" value={s.cacheSeconds} min={0} max={600} step={30} format={(n) => `${n}s`} onChange={(cacheSeconds) => set({ cacheSeconds })} /></Setting>
        </Card>
      </div>
    </div>
  )
}
