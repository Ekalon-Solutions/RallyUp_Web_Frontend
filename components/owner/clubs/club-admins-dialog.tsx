"use client"

import { useCallback, useState } from "react"
import { Icon } from "@/components/nav-icon"
import { firstName } from "@/components/oto/oto-format"
import { LoadError, OtoButton, OtoTag } from "@/components/oto/oto-ui"
import { useDecision } from "@/components/oto/review/decision-dialog"
import { RowMenu, type RowAction } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { ListSkeleton, OwnerDialog, TwoLines } from "@/components/owner/parts"
import { apiClient, type Admin, type Club } from "@/lib/api"
import { AdminFormDialog } from "./admin-form-dialog"
import { AssignAdminDialog } from "./assign-admin-dialog"
import { asDecision, initials } from "./club-utils"

/** One pop-up at a time: the list steps aside for the one it opens. */
export function ClubAdminsDialog({ club, onClose, onChanged }: { club: Club; onClose: () => void; onChanged: () => void }) {
  const { data, error, load } = useLoad(useCallback(() => apiClient.getStaffByClub(club._id, { limit: 100 }), [club._id]))
  const [view, setView] = useState<"list" | "assign" | "create" | Admin>("list")
  const back = () => setView("list")
  const saved = () => { back(); load(); onChanged() }
  const { ask, dialog } = useDecision(saved)
  const admins = [...(data?.staff ?? [])].sort((a, b) => Number(b.role === "super_admin") - Number(a.role === "super_admin"))

  const makeSuperAdmin = (admin: Admin) => ask({
    title: `Make ${firstName(admin.name)} the Super Admin?`,
    text: `A club has one Super Admin. ${admin.name} (${admin.email}) takes over ${club.name}, and the current Super Admin loses access to it. You can hand it back later.`,
    confirm: "Make Super Admin",
    done: `${admin.name} is now the Super Admin of ${club.name}`,
    run: () => apiClient.assignSuperAdmin(club._id, admin._id).then(asDecision),
  })
  const remove = (admin: Admin) => ask({
    title: `Remove ${admin.name}?`,
    text: `${firstName(admin.name)} loses access to ${club.name} straight away. If this is their only club, their admin account is switched off.`,
    confirm: "Remove admin",
    danger: true,
    done: `${admin.name} removed`,
    run: () => apiClient.deleteStaffForClub(club._id, admin._id).then(asDecision),
  })
  // The Super Admin is replaced, not removed: a club always has one.
  const actions = (admin: Admin): RowAction[] => {
    const edit = { label: "Edit details", icon: "edit", onSelect: () => setView(admin) }
    return admin.role === "super_admin" ? [edit] : [
      { label: "Make Super Admin", icon: "crown", onSelect: () => makeSuperAdmin(admin) },
      edit,
      { label: "Remove admin", icon: "trash", danger: true, onSelect: () => remove(admin) },
    ]
  }

  if (dialog) return dialog
  if (view === "assign") return <AssignAdminDialog club={club} current={admins} onClose={back} onSaved={saved} />
  if (view === "create") return <AdminFormDialog clubId={club._id} onClose={back} onSaved={saved} />
  if (view !== "list") return <AdminFormDialog clubId={club._id} admin={view} onClose={back} onSaved={saved} />

  return (
    <OwnerDialog
      title="Manage admins"
      description={`${club.name} · one Super Admin, any number of Admins. The Super Admin sets permissions in Team & Access.`}
      width="md"
      onClose={onClose}
      footer={<OtoButton tone="secondary" onClick={onClose}>Close</OtoButton>}
    >
      <div className="flex flex-wrap gap-2">
        <OtoButton tone="secondary" small disabled={!data} onClick={() => setView("assign")}>Assign existing admin</OtoButton>
        <OtoButton small onClick={() => setView("create")}><Icon name="userplus" className="size-[18px]" />Create new admin</OtoButton>
      </div>
      {error && !data ? <LoadError message={error} onRetry={load} /> : !data ? <ListSkeleton rows={3} /> : !admins.length ? (
        <p className="py-6 text-center text-[15px] text-muted-foreground">No admins yet. Assign or create one.</p>
      ) : (
        <ul aria-label="Admins" className="flex flex-col divide-y">
          {admins.map((admin) => (
            <li key={admin._id} className="flex items-center gap-3 py-2.5">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-[13px] font-semibold">{initials(admin.name)}</span>
              <div className="min-w-0 flex-1"><TwoLines title={admin.name} sub={`${admin.email} · ${admin.isActive ? "Active" : "Inactive"}`} /></div>
              <OtoTag tone={admin.role === "super_admin" ? "solid" : "neutral"} label={admin.role === "super_admin" ? "Super Admin" : "Admin"} />
              <RowMenu label={`Actions for ${admin.name}`} actions={actions(admin)} />
            </li>
          ))}
        </ul>
      )}
    </OwnerDialog>
  )
}
