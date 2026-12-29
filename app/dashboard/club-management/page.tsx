"use client"

import { useEffect, useState } from "react"
import { Icon } from "@/components/nav-icon"
import { LoadError, OtoButton } from "@/components/oto/oto-ui"
import { Empty, OwnerPage, type RowAction } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { ClubAdminsDialog } from "@/components/owner/clubs/club-admins-dialog"
import { ClubCard } from "@/components/owner/clubs/club-card"
import { ClubDetailsDialog } from "@/components/owner/clubs/club-details-dialog"
import { ClubTeamDialog } from "@/components/owner/clubs/club-team-dialog"
import { CLUB_STATUSES, loadClubs } from "@/components/owner/clubs/club-utils"
import { CreateClubDialog } from "@/components/owner/clubs/create-club-dialog"
import { DeleteClubDialog } from "@/components/owner/clubs/delete-club-dialog"
import { EditClubDialog } from "@/components/owner/clubs/edit-club-dialog"
import { PageHead, SearchChip, ToggleChips } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type Club } from "@/lib/api"

const cards = "grid gap-3 md:grid-cols-2 xl:grid-cols-3"
type Open = { view: "create" } | { view: "details" | "admins" | "team" | "edit" | "delete"; club: Club } | null

function ClubManagement() {
  const { data: clubs, error, load } = useLoad(loadClubs)
  const [members, setMembers] = useState<Record<string, number | null>>({})
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [open, setOpen] = useState<Open>(null)
  const close = () => setOpen(null)
  const saved = () => { close(); load() }

  useEffect(() => {
    let stale = false
    clubs?.forEach(async ({ _id }) => {
      const res = await apiClient.getClubStats(_id)
      if (!stale) setMembers((all) => ({ ...all, [_id]: res.success && res.data ? res.data.totalMembers : null }))
    })
    return () => { stale = true }
  }, [clubs])

  const q = search.trim().toLowerCase()
  const shown = (clubs ?? []).filter((c) => (status === "all" || c.status === status) && (!q || [c.name, c.slug, c.description, c.contactEmail].some((v) => v?.toLowerCase().includes(q))))
  const filtered = Boolean(q) || status !== "all"
  const clear = () => { setSearch(""); setStatus("all") }
  const chips = [
    { value: "all", label: `All · ${clubs?.length ?? 0}` },
    ...CLUB_STATUSES.map((s) => ({ value: s.value, label: `${s.label} · ${clubs?.filter((c) => c.status === s.value).length ?? 0}` })),
  ]
  const actions = (club: Club): RowAction[] => [
    { label: "View details", icon: "eye", onSelect: () => setOpen({ view: "details", club }) },
    { label: "Manage admins", icon: "users", onSelect: () => setOpen({ view: "admins", club }) },
    { label: "Sports & team", icon: "trophy", onSelect: () => setOpen({ view: "team", club }) },
    { label: "Edit club", icon: "edit", onSelect: () => setOpen({ view: "edit", club }) },
    { label: "Delete club", icon: "trash", danger: true, onSelect: () => setOpen({ view: "delete", club }) },
  ]

  return (
    <OwnerPage>
      <PageHead title="Club Management" subtitle="Every club on Wingman Pro and its Super Admin." actions={<OtoButton className="max-md:w-full" onClick={() => setOpen({ view: "create" })}><Icon name="plus" className="size-5" />Create club</OtoButton>} />
      {!clubs ? (
        error ? <LoadError message={error} onRetry={load} /> : <div role="status" aria-label="Loading clubs" className={cards}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[196px] rounded-[20px]" />)}</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SearchChip label="Search clubs" value={search} onChange={setSearch} />
            <ToggleChips label="Club status" options={chips} value={status} onChange={setStatus} />
          </div>
          {shown.length ? (
            <ul aria-label="Clubs" className={cards}>{shown.map((club) => <ClubCard key={club._id} club={club} members={members[club._id]} actions={actions(club)} />)}</ul>
          ) : filtered ? (
            <Empty title={`No ${status === "all" ? "" : `${status} `}clubs${q ? ` match "${search.trim()}"` : ""}`} text={`Try another name or clear the filters to see all ${clubs.length} clubs.`}>
              <OtoButton tone="secondary" small onClick={clear}>Clear filters</OtoButton>
            </Empty>
          ) : <Empty title="No clubs yet" text="Create the first club to get started." />}
        </>
      )}
      {open?.view === "create" && <CreateClubDialog onClose={close} onCreated={saved} />}
      {open?.view === "details" && <ClubDetailsDialog club={open.club} onClose={close} />}
      {open?.view === "admins" && <ClubAdminsDialog club={open.club} onClose={close} onChanged={load} />}
      {open?.view === "team" && <ClubTeamDialog club={open.club} onClose={close} />}
      {open?.view === "edit" && <EditClubDialog club={open.club} onClose={close} onSaved={saved} />}
      {open?.view === "delete" && <DeleteClubDialog club={open.club} onClose={close} onDeleted={saved} />}
    </OwnerPage>
  )
}

export default function ClubManagementPage() {
  return <ProtectedRoute requireSystemOwner><ClubManagement /></ProtectedRoute>
}
