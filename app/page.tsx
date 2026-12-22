"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { BadgeCheck, Check, ChevronDown, Play } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path
import SvgIcon from "@/components/svg-icon"
import { ShareModal } from "@/components/modals/share-modal"

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

type Group = "events" | "activities" | "donations" | "membership"

type Item = {
  id: string
  group: Group
  kind: string
  title: string
  host: string
  badge?: string
  lines: string[] // first line is shown in bold
  price: string
  priceNum: number
  cta: string
  date?: string // ISO, used for sorting only
  closing?: boolean
  image?: string // poster in /public/discovery
  banner?: string // text banner when there is no poster
  desc?: string
}

// TODO: replace with data from your API. Images go in /public/discovery.
const ITEMS: Item[] = [
  { id: "fcb-bengaluru-matchday", group: "events", kind: "Screenings", title: "FCB Bengaluru Matchday", host: "FCB Bengaluru", badge: "Closing soon", lines: ["Event · Wed 18 Dec, 8:00 pm", "Big screen hall, Indiranagar", "Sales close tomorrow"], price: "From ₹650", priceNum: 650, cta: "Book", date: "2024-12-18", closing: true, image: "/club-crowd-fallback.jpg", desc: "Watch the big match live on the big screen at Indiranagar. Sales close tomorrow." },
  { id: "arsenal-hyderabad-final-night", group: "events", kind: "Watch parties", title: "Arsenal Hyderabad Final Night", host: "FCB Bengaluru", badge: "Closing soon", lines: ["Event · Sat 4 Jan, 6:00 am", "Club hall, Banjara Hills", "6 seats left"], price: "From ₹1,100", priceNum: 1100, cta: "Book", date: "2025-01-04", closing: true, image: "/club-crowd-fallback.jpg" },
  { id: "fcb-kolkata-club-night", group: "events", kind: "Watch parties", title: "FCB Kolkata Club Night", host: "LFC Hyderabad", lines: ["Event · Fri 20 Dec, 6:30 pm", "Club house, Park Street"], price: "From ₹250", priceNum: 250, cta: "Book", date: "2024-12-20", image: "/club-crowd-fallback.jpg" },
  { id: "arsenal-bengal-shield-day", group: "events", kind: "Screenings", title: "Arsenal Bengal Shield Day", host: "FCB Bengaluru", badge: "Trending", lines: ["Event · Sat 28 Dec, 9:00 pm", "Big screen, Salt Lake", "35 seats left"], price: "From ₹350", priceNum: 350, cta: "Book", date: "2024-12-28", image: "/club-crowd-fallback.jpg" },
  { id: "arsenal-hyderabad-night", group: "events", kind: "Watch parties", title: "Arsenal Hyderabad Night", host: "Arsenal Kerala SC", lines: ["Event · Mon 23 Dec, 7:00 pm", "Club hall, Jubilee Hills"], price: "Free", priceNum: 0, cta: "Book", date: "2024-12-23", image: "/club-crowd-fallback.jpg" },
  { id: "fcb-kolkata-tifo-workshop", group: "events", kind: "Play meets", title: "FCB Kolkata Tifo Workshop", host: "FCB Kolkata", lines: ["Event · Sun 29 Dec, 11:00 am", "Club house, Park Street"], price: "From ₹150", priceNum: 150, cta: "Book", date: "2024-12-29", image: "/club-crowd-fallback.jpg" },
  { id: "matchday-predictor-contest", group: "activities", kind: "Contests", title: "Matchday Predictor Contest", host: "LFC Hyderabad", badge: "Open now", lines: ["Contest · Closes Sun 22 Dec", "Online · All supporters", "Top 3 win signed shirts"], price: "Free entry", priceNum: 0, cta: "Enter", date: "2024-12-22", banner: "Contest" },
  { id: "five-a-side-club-tournament", group: "activities", kind: "Tournaments", title: "Five-a-side Club Tournament", host: "Arsenal Mumbai SC", badge: "Closing soon", lines: ["Tournament · Sat 28 Dec, 9:00 am", "Turf ground, Powai", "Teams of 5, 16 slots"], price: "₹250 per team", priceNum: 250, cta: "Register", date: "2024-12-28", closing: true, banner: "Tournament" },
  { id: "community-kit-drive", group: "activities", kind: "CSR / Social events", title: "Community Kit Drive", host: "LFC Hyderabad", badge: "New", lines: ["CSR event · Sun 5 Jan, 10:00 am", "Community hall, Bandra", "Bring boots and kits"], price: "Free", priceNum: 0, cta: "Join", date: "2025-01-05", banner: "CSR Event" },
  { id: "amsc-official-2026-27", group: "membership", kind: "Membership Plans", title: "AMSC Official 2026-27", host: "FCB Kolkata", badge: "Closing soon", lines: ["Membership plan · Aug 2026 Jul 2027", "Arsenal Mumbai Supporters' Club", "Book until 31 Dec 2026"], price: "₹1,941.40", priceNum: 1941.4, cta: "Join", closing: true, image: "/club-crowd-fallback.jpg" },
  { id: "fcb-bengaluru-membership", group: "membership", kind: "Membership Plans", title: "FCB Bengaluru Membership", host: "FCB Bengaluru", badge: "Trending", lines: ["Membership plan · Feb 2026 – Jul 2027", "FCB Bengaluru", "Book until 28 Nov 2027"], price: "₹1,083.51", priceNum: 1083.51, cta: "Join", image: "/club-crowd-fallback.jpg" },
  { id: "lfc-hyderabad-26-27-season", group: "membership", kind: "Membership Plans", title: "LFC Hyderabad 26-27 Season", host: "FCB Bengaluru", lines: ["Membership plan · Aug 2026 – Jul 2027", "LFC Hyderabad - OLSC", "Book until 31 Dec 2026"], price: "₹1,083.51", priceNum: 1083.51, cta: "Join", image: "/club-crowd-fallback.jpg" },
  { id: "kit-drive-for-academies", group: "donations", kind: "Donations", title: "Kit Drive for Academies", host: "Official Liverpool SC", badge: "Trending", lines: ["Donation · Arsenal Mumbai", "Boots and kits for 120 young players", "68% of ₹6,00,000 raised"], price: "Any amount", priceNum: 0, cta: "Donate", image: "/club-crowd-fallback.jpg" },
  { id: "matchday-meals-for-all", group: "donations", kind: "Donations", title: "Matchday Meals for All", host: "Arsenal Hyderabad SC", lines: ["Donation · FCB Kolkata", "A hot meal for 500 fans and neighbours", "42% of ₹2,00,000 raised"], price: "Any amount", priceNum: 0, cta: "Donate", image: "/club-crowd-fallback.jpg" },
  { id: "youth-league-fund", group: "donations", kind: "Donations", title: "Youth League Fund", host: "FC Barcelona Pune", lines: ["Donation · Arsenal Bengal", "Entry fees and kits for under-14 teams", "25% of ₹3,00,000 raised"], price: "Any amount", priceNum: 0, cta: "Donate", image: "/club-crowd-fallback.jpg" },
]

const TABS: [string, Group | "all"][] = [
  ["All", "all"],
  ["Events", "events"],
  ["Activities", "activities"],
  ["Donations", "donations"],
  ["Membership Plans", "membership"],
]

const FILTER_TREE: { id: Group; label: string; children: string[] }[] = [
  { id: "events", label: "Events", children: ["Screenings", "Watch parties", "Play meets"] },
  { id: "activities", label: "Activities", children: ["Contests", "Tournaments", "CSR / Social events", "General meetings", "Club events", "Offsite / Trips"] },
  { id: "donations", label: "Donations", children: [] },
  { id: "membership", label: "Membership Plans", children: [] },
]

const SORTS = ["Recommended", "Date Ascending", "Date Descending", "Recently added", "Price: low to high", "Price: high to low", "Closing soon"]
const GROUP_LABEL: Record<Group, string> = { events: "Event", activities: "Activity", donations: "Donation", membership: "Membership" }

const CARD = "rounded-3xl border-[3px] border-paper bg-surface dark:bg-surface"
const PILL = "inline-flex min-h-9 items-center justify-center gap-2 rounded-full border-[1.5px] border-paper px-4 text-xs font-semibold"
const LIME_BTN = "inline-flex items-center justify-center rounded-full border-paper bg-lime font-bold text-on-lime"
const MENU = "absolute left-0 z-30 mt-2 w-[min(19rem,calc(100vw-2.5rem))] rounded-3xl border-2 border-paper bg-ink p-5 shadow-xl dark:bg-[#19171D] md:left-auto md:right-0"

const DARK_BADGES = new Set(["Closing soon", "New", "Open now"])

const getBadgeClass = (badge: string) =>
  DARK_BADGES.has(badge)
    ? "bg-on-lime py-1.5 font-body text-label font-bold leading-none tracking-normal text-lime"
    : "border-2 border-paper bg-lime py-1 font-body text-label font-bold leading-none tracking-normal text-on-lime"

function matches(item: Item, selected: Set<string>) {
  if (selected.size === 0) return true
  const parent = FILTER_TREE.find((g) => g.id === item.group)
  return parent && parent.children.length === 0 ? selected.has(item.group) : selected.has(item.kind)
}

function Check_({ checked, onChange, label, strong }: { checked: boolean; onChange: () => void; label: string; strong?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm text-paper">
      <span className="relative flex h-5 w-5 shrink-0">
        <input type="checkbox" checked={checked} onChange={onChange} className="peer h-5 w-5 appearance-none rounded-[5px] border-2 border-paper bg-transparent checked:bg-paper focus-visible:ring-2 focus-visible:ring-lime" />
        <Check aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto hidden h-3.5 w-3.5 text-ink peer-checked:block" />
      </span>
      <span className={strong ? "font-semibold" : ""}>{label}</span>
    </label>
  )
}

function Poster({ item, className }: { item: Item; className: string }) {
  if (item.image) {
    return (
      <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
        <Image src={item.image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
    )
  }
  return (
    <div className={`flex items-center justify-center bg-surface-2 dark:bg-[#25232C] ${className}`}>
      <span className="font-display text-[1.75rem] font-bold uppercase text-paper">{item.banner}</span>
    </div>
  )
}

export default function LandingPage(): React.JSX.Element {
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tab, setTab] = useState<Group | "all">("all")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sort, setSort] = useState(SORTS[0])
  const [menu, setMenu] = useState<"filter" | "sort" | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [shareOpen, setShareOpen] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => setSlide((s) => (s + 1) % ITEMS.length), 6000)
    return () => clearInterval(timer)
  }, [paused])

  useEffect(() => {
    if (!menu) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(null)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [menu])

  const visible = useMemo(() => {
    const list = ITEMS.filter((i) => (tab === "all" || i.group === tab) && matches(i, selected))
    const byDate = (a: Item, b: Item) => (a.date ?? "9999").localeCompare(b.date ?? "9999")
    switch (sort) {
      case "Date Ascending": return [...list].sort(byDate)
      case "Date Descending": return [...list].sort((a, b) => byDate(b, a))
      case "Recently added": return [...list].reverse()
      case "Price: low to high": return [...list].sort((a, b) => a.priceNum - b.priceNum)
      case "Price: high to low": return [...list].sort((a, b) => b.priceNum - a.priceNum)
      case "Closing soon": return [...list].sort((a, b) => Number(!!b.closing) - Number(!!a.closing))
      default: return list
    }
  }, [tab, selected, sort])

  const count = ITEMS.filter((i) => matches(i, selected)).length

  function toggle(value: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })
  }

  function toggleParent(children: string[]) {
    setSelected((prev) => {
      const next = new Set(prev)
      const all = children.every((c) => next.has(c))
      children.forEach((c) => (all ? next.delete(c) : next.add(c)))
      return next
    })
  }

  async function share(item: Item) {
    try {
      await navigator.share?.({ title: item.title, url: window.location.href })
    } catch {
      /* cancelled */
    }
  }

  const hero = ITEMS[slide]
  const isEvent = hero.group === "events" || hero.group === "activities"
  const heroRows: [string, string][] = isEvent
    ? [["Date", hero.lines[0].split("·")[1]?.trim() ?? hero.lines[0]], ["Venue", hero.lines[1] ?? ""], ["Price", hero.price]]
    : [["Details", hero.lines[0].split("·")[1]?.trim() ?? hero.lines[0]], ["Price", hero.price]]

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-[88rem] px-5 pb-16 md:px-8 md:pb-24 lg:px-12">
        {/* Hero carousel */}
        <section aria-roledescription="carousel" aria-label="Featured" className="pt-6 md:pt-8 lg:grid lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-12 lg:pt-12">
          <div className={`${CARD} relative overflow-hidden`}>
            <div className="absolute left-4 top-4 z-10 flex gap-2">
              {hero.badge && (
                <span className="inline-flex items-center justify-center rounded-full border-2 border-paper bg-lime px-3 py-1 text-center font-body text-label font-bold leading-none tracking-normal text-on-lime">
                  {hero.badge}
                </span>
              )}
              <span className="inline-flex items-center justify-center rounded-full border-2 border-paper bg-ink px-3 py-1 text-center text-[0.6875rem] font-semibold text-paper dark:border-white dark:bg-white/20 dark:backdrop-blur-[8px]">
                {GROUP_LABEL[hero.group]}
              </span>
            </div>
            <Poster item={hero} className="aspect-[4/3] w-full" />
          </div>
          <div className="mt-6 lg:mt-0">
            <h1 className="font-display text-[2rem] font-bold uppercase leading-[1.1] text-paper md:text-[2.5rem] lg:text-[4rem]">{hero.title}</h1>
            {hero.desc && <p className="mt-4 text-base leading-6 lg:max-w-lg">{hero.desc}</p>}
            <dl className="mt-5 space-y-2 text-sm">
              {heroRows.map(([label, value]) => (
                <div key={label} className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-paper bg-lime" />
                  <dt className="w-14 font-semibold text-paper">{label}</dt>
                  <dd className="font-body text-[0.9375rem] font-medium leading-none text-paper dark:text-sm dark:font-normal dark:leading-5 dark:text-muted-text">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex gap-2 sm:gap-3">
              <Link
                href={`/discovery/${hero.id}`}
                className={`${LIME_BTN} min-h-10 flex-auto whitespace-nowrap border-[3px] px-3.5 font-display text-lg leading-none sm:min-h-12 sm:flex-1 sm:px-6 sm:text-[1.4375rem] lg:flex-none`}
              >
                {hero.group === "events" ? "Book tickets" : hero.cta}
              </Link>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex min-h-10 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-paper px-3.5 font-body text-xs font-semibold leading-none text-paper sm:min-h-12 sm:flex-1 sm:gap-2 sm:px-6 sm:text-body sm:font-semibold sm:leading-none lg:flex-none"
              >
                <SvgIcon src="/wingman-final-design/website/icon-share.svg" className="h-5 w-5 bg-current" /> Share with friends
              </button>
            </div>
          </div>
        </section>

        <div className="mt-8 flex items-center gap-2 md:gap-4 lg:mt-12">
          <div className="flex min-w-0 flex-1 gap-1 md:gap-1.5" role="group" aria-label="Slides">
            {ITEMS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === slide}
                onClick={() => setSlide(i)}
                className={`h-1 flex-1 rounded-full ${i === slide ? "bg-paper" : "bg-line"}`}
              />
            ))}
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs text-paper">
            {slide + 1} / {ITEMS.length}
          </span>
          <button
            type="button"
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setPaused((p) => !p)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-paper text-paper"
          >
            {paused ? (
              <Play aria-hidden="true" className="h-4 w-4" />
            ) : (
              <SvgIcon
                src="/wingman-final-design/website/icon-pause.svg"
                className="h-4 w-4 bg-current"
              />
            )}
          </button>
          {([
            [
              "Previous slide",
              "rotate-180",
              () => setSlide((s) => (s - 1 + ITEMS.length) % ITEMS.length),
            ],
            [
              "Next slide",
              "",
              () => setSlide((s) => (s + 1) % ITEMS.length),
            ],
          ] as const).map(([label, extraClass, onClick]) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={onClick}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-paper text-paper"
            >
              <SvgIcon
                src="/wingman-final-design/website/icon-arrow.svg"
                className={`h-4 w-4 bg-current ${extraClass}`}
              />
            </button>
          ))}
        </div>

        {/* Discover */}
        <section className="mt-12 lg:mt-14">
          <div className="flex flex-col items-start gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex min-w-0 flex-col items-start gap-y-2 md:flex-1 md:flex-row md:items-end md:gap-x-4">
              <h2 className="shrink-0 font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.03125rem] text-paper md:text-[3rem] lg:text-[3.875rem] lg:leading-[3.5625rem]">
                Discover
              </h2>
              <p className="min-w-0 font-body text-[0.9375rem] font-medium leading-snug md:pb-1 lg:leading-none">
                Events, membership plans and donations from affiliated clubs
              </p>
            </div>

            <div ref={menuRef} className="relative flex shrink-0 gap-3">
              <div className="md:relative">
                <button
                  type="button"
                  aria-expanded={menu === "filter"}
                  onClick={() => setMenu(menu === "filter" ? null : "filter")}
                  className={`${PILL} text-paper`}
                >
                  <SvgIcon src="/wingman-final-design/website/icon-filter.svg" className="h-3.5 w-3.5 bg-current" /> Filter <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                {menu === "filter" && (
                  <div className={MENU} role="dialog" aria-label="Filter">
                    <div className="flex items-center justify-between border-b border-line pb-3">
                      <h3 className="font-display text-[1.75rem] font-bold uppercase leading-none text-paper">Filter</h3>
                      <button type="button" onClick={() => setSelected(new Set())} className="text-xs font-semibold text-paper underline">Clear all</button>
                    </div>
                    <div className="mt-3 max-h-[60vh] overflow-y-auto">
                      {FILTER_TREE.map((group, index) => (
                        <div key={group.id} className={index > 0 && index < 3 ? "mt-2 border-t border-line pt-2" : index === 3 ? "mt-0" : ""}>
                          {group.children.length > 0 ? (
                            <>
                              <Check_ strong label={group.label} checked={group.children.every((c) => selected.has(c))} onChange={() => toggleParent(group.children)} />
                              <div className="pl-7">
                                {group.children.map((child) => (
                                  <Check_ key={child} label={child} checked={selected.has(child)} onChange={() => toggle(child)} />
                                ))}
                              </div>
                            </>
                          ) : (
                            <Check_ strong label={group.label} checked={selected.has(group.id)} onChange={() => toggle(group.id)} />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex gap-3">
                      <button type="button" onClick={() => setSelected(new Set())} className="min-h-11 flex-1 rounded-full border-2 border-paper text-sm font-semibold text-paper">Reset</button>
                      <button type="button" onClick={() => setMenu(null)} className={`${LIME_BTN} min-h-11 flex-1 border-[3px] text-sm`}>Show {count} results</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="md:relative">
                <button
                  type="button"
                  aria-expanded={menu === "sort"}
                  onClick={() => setMenu(menu === "sort" ? null : "sort")}
                  className={`${PILL} text-paper`}
                >
                  <SvgIcon src="/wingman-final-design/website/icon-sort.svg" className="h-3.5 w-3.5 bg-current" /> Sort <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                {menu === "sort" && (
                  <div className={MENU} role="dialog" aria-label="Sort by">
                    <h3 className="border-b border-line pb-3 font-display text-[1.75rem] font-bold uppercase leading-none text-paper">Sort by</h3>
                    <div role="radiogroup" className="mt-3">
                      {SORTS.map((option) => (
                        <label key={option} className="flex cursor-pointer items-center gap-3 py-2 text-sm text-paper">
                          <input
                            type="radio"
                            name="sort"
                            checked={sort === option}
                            onChange={() => {
                              setSort(option)
                              setMenu(null)
                            }}
                            className="h-5 w-5 shrink-0 appearance-none rounded-full border-2 border-paper bg-transparent checked:border-[6px] focus-visible:ring-2 focus-visible:ring-lime"
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 hidden flex-wrap gap-3 pb-1 md:flex" role="tablist" aria-label="Categories">
            {TABS.map(([label, value]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={`${PILL} shrink-0 ${tab === value ? "bg-paper text-ink" : "text-paper"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {visible.map((item) => (
              <li key={item.id}>
                <article className={`${CARD} flex h-full flex-col overflow-hidden`}>
                  <div className="relative">
                    {item.badge && (
                      <span className={`absolute left-3 top-3 z-10 inline-flex items-center justify-center rounded-full px-3 text-center ${getBadgeClass(item.badge)}`}>
                        {item.badge}
                      </span>
                    )}
                    <Poster item={item} className="aspect-[5/2] w-full" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-[2.4375rem] font-bold uppercase leading-none tracking-[0.01em] text-paper">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex items-center gap-1.5 font-body text-small">
                      Hosted by {item.host}
                      <BadgeCheck aria-label="Verified" className="h-4 w-4 fill-[#1D9BF0] text-white" />
                    </p>
                    <div className="mt-2 space-y-1">
                      {item.lines.map((line, i) => {
                        const lineClass =
                          i === 0
                            ? "font-body text-[0.8125rem] font-semibold leading-5 text-paper"
                            : i === 2 && item.group === "events" && item.lines.length === 3
                              ? "font-body text-label font-bold leading-5 text-paper"
                              : "font-body text-[0.8125rem] font-medium leading-5"
                        return (
                          <p key={line} className={lineClass}>
                            {line}
                          </p>
                        )
                      })}
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <span className="font-body text-[0.9375rem] font-bold leading-none text-paper">
                        {item.price}
                      </span>
                      <Link
                        href={`/discovery/${item.id}`}
                        className={`${LIME_BTN} min-h-9 border-2 px-5 font-display text-lg leading-none tracking-[0.01em]`}
                      >
                        {item.cta}
                      </Link>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          {visible.length === 0 && <p className="mt-10 text-center text-base text-paper">No results match your filters.</p>}
        </section>

        {/* Join an affiliated club */}
        <section className={`${CARD} mt-14 overflow-hidden px-6 py-10 md:px-10 md:py-12 lg:mt-20 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-14`}>
          <div>
            <h2 className="font-display text-[2.5rem] font-bold uppercase leading-[1.1] text-paper md:text-[3.25rem] lg:text-[4rem]">Join an affiliated club</h2>
            <ul className="mt-6 space-y-4 text-sm leading-6">
              <li>Purchase memberships for individual clubs to unlock exclusive perks</li>
              <li>Access member-only pricing and priority ticket windows</li>
              <li>Unlock your personal club dashboard and local leaderboards</li>
            </ul>
            <Link
              href="/affiliations"
              className="mt-8 inline-flex min-h-10 items-center justify-center whitespace-nowrap bg-lime px-4 font-display text-base font-bold uppercase text-on-lime sm:min-h-12 sm:px-6 sm:text-lg"
            >
              Browse Affiliated Clubs
            </Link>
          </div>
          <div
            aria-hidden="true"
            className="relative mx-auto mt-8 flex aspect-[5/4] w-full max-w-[26.75rem] items-center justify-center [container-type:inline-size] lg:mt-0"
          >
            <div className="flex aspect-[12/7] w-[84%] -rotate-[20deg] flex-col justify-between rounded-[6.07cqw] bg-[hsla(207,55%,45%,1)] px-[5.61cqw] pb-[5.14cqw] pt-[5.61cqw] text-white shadow-xl">
              <div className="flex items-center justify-between gap-[1.87cqw]">
                <span className="flex items-center gap-[1.87cqw] whitespace-nowrap font-body text-[length:3.97cqw] font-semibold leading-none">
                  <span className="flex h-[8.41cqw] w-[8.41cqw] shrink-0 items-center justify-center rounded-full border-[1.5px] border-white/60 bg-white font-body text-[length:3.27cqw] font-semibold leading-none text-[hsla(210,67%,37%,1)]">
                    M
                  </span>
                  Mumbai Cityzens
                </span>
                <span className="shrink-0 font-body text-[length:3.04cqw] font-semibold leading-none">
                  Gold
                </span>
              </div>

              <div>
                <p className="font-body text-[length:7.01cqw] font-bold leading-none">
                  Alex Morgan
                </p>
                <div className="mt-[1.87cqw] flex justify-between gap-[1.87cqw] whitespace-nowrap font-body text-[length:3.04cqw] font-normal leading-none">
                  <span>Member ID RU-004821</span>
                  <span>Valid to 31 Mar 2027</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        item={{
          title: "FCB Bengaluru Matchday",
          subtitle: "Event · Wed 18 Dec, 8:00 pm",
          url: "https://wingman-pro.com/events/fcb-bengaluru-matchday",
        }}
      />
    </div>
  )
}