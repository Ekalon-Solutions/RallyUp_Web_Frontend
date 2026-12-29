"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Notice, OtoButton } from "@/components/oto/oto-ui"
import { Field, OwnerDialog, Spinner } from "@/components/owner/parts"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { apiClient, type Admin, type Club } from "@/lib/api"
import { problem } from "./club-utils"

const roleAt = (admin: Admin) => {
  const names = (admin.clubs ?? []).map((c: Club | string) => (typeof c === "string" ? "" : c?.name)).filter(Boolean)
  return `${admin.role === "super_admin" ? "Super Admin" : "Admin"}${names.length ? ` at ${names.join(", ")}` : ""}`
}

export function AssignAdminDialog({ club, current, onClose, onSaved }: { club: Club; current: Admin[]; onClose: () => void; onSaved: () => void }) {
  const [query, setQuery] = useState("")
  /** null until the first search has come back. */
  const [found, setFound] = useState<Admin[] | null>(null)
  const [picked, setPicked] = useState<Admin | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const q = query.trim()

  useEffect(() => {
    setFound(null)
    setPicked(null)
    if (!q) return
    let stale = false
    const timer = setTimeout(async () => {
      const res = await apiClient.searchAdmins(q)
      if (!stale) setFound(res.success && res.data ? res.data : [])
    }, 300)
    return () => { stale = true; clearTimeout(timer) }
  }, [q])

  const assign = async () => {
    if (!picked) return
    setBusy(true)
    setError(null)
    const res = await apiClient.updateStaffForClub(club._id, picked._id, { role: "admin" })
    setBusy(false)
    if (!res.success) return setError(problem(res, "Failed to assign admin"))
    toast.success(`${picked.name} is now an Admin of ${club.name}`)
    onSaved()
  }

  return (
    <OwnerDialog
      title="Assign an existing admin"
      description={`Pick someone who already admins another club. They become an Admin of ${club.name} too.`}
      width="md"
      busy={busy}
      onClose={onClose}
      footer={<>
        <OtoButton tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton disabled={busy || !picked} onClick={assign}>{busy && <Spinner />}Assign as Admin</OtoButton>
      </>}
    >
      <Field label="Search admins">{(props) => <Input {...props} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or phone" autoComplete="off" />}</Field>
      <div aria-live="polite" className="text-sm leading-5 text-muted-foreground">
        {!q ? "Type a name, email or phone number." : !found ? "Searching…" : !found.length && `No admins match "${q}".`}
      </div>
      {found && found.length > 0 && (
        <RadioGroup aria-label="Admins" value={picked?._id ?? ""} onValueChange={(id) => setPicked(found.find((a) => a._id === id) ?? null)} className="gap-2">
          {found.map((admin) => {
            const already = current.some((a) => a._id === admin._id)
            return (
              <label key={admin._id} className="flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 has-[:disabled]:cursor-default has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-muted">
                <RadioGroupItem value={admin._id} disabled={already} className="size-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-[22px]">{admin.name}</span>
                  <span className="block text-[13px] leading-[18px] text-muted-foreground [overflow-wrap:anywhere]">{admin.email} · {already ? "Already in this club" : roleAt(admin)}</span>
                </span>
              </label>
            )
          })}
        </RadioGroup>
      )}
      {picked?.role === "super_admin" && <Notice icon="alert" tone="warning" title={`${picked.name} is a Super Admin`}>Assigning them here changes that account to Admin in every club it manages.</Notice>}
      {error && <Notice role="alert" icon="alert" tone="error" title="Not assigned">{error}</Notice>}
    </OwnerDialog>
  )
}
