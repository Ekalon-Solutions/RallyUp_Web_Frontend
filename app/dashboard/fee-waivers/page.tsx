"use client"

import { toast } from "sonner"
import { plural } from "@/components/oto/oto-format"
import { LoadError } from "@/components/oto/oto-ui"
import { Empty, OwnerPage } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { problem } from "@/components/owner/clubs/club-utils"
import { WaiverForm } from "@/components/owner/clubs/waiver-form"
import { DataTable, ListSkeleton, PageHead, SectionTitle, type Column } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"
import { Switch } from "@/components/ui/switch"
import { apiClient, type PlatformFeeWaiver } from "@/lib/api"
import { formatDisplayDate } from "@/lib/utils"

const loadCodes = () => apiClient.getFeeWaivers()
const used = (w: PlatformFeeWaiver) => (w.maxUses ? `${w.uses} of ${plural(w.maxUses, "drive")}` : w.uses ? plural(w.uses, "drive") : "Not used yet")

/** System Owner: codes that cut the platform fee on CSR and donation drives. */
function FeeWaivers() {
  const { data: codes, error, load } = useLoad(loadCodes)

  const toggle = async (w: PlatformFeeWaiver, isActive: boolean) => {
    const res = await apiClient.setFeeWaiverActive(w._id, isActive)
    if (!res.success) return void toast.error(problem(res, "Failed to update"))
    load()
  }
  const active = (w: PlatformFeeWaiver) => <Switch checked={w.isActive} onCheckedChange={(v) => toggle(w, v)} aria-label={`${w.code} active`} />
  const name = (w: PlatformFeeWaiver) => <><span className="font-semibold">{w.code}</span>{w.clubId && <span className="block text-[13px] leading-[18px] text-muted-foreground">Only {w.clubId.name}</span>}</>

  const columns: Column<PlatformFeeWaiver>[] = [
    { id: "code", label: "Code", cell: name },
    { id: "off", label: "Fee off", cell: (w) => `${w.percentOff}%` },
    { id: "used", label: "Used", cell: used },
    { id: "expires", label: "Expires", cell: (w) => (w.expiresAt ? formatDisplayDate(w.expiresAt) : "No expiry") },
    { id: "active", label: "Active", cell: active },
  ]

  return (
    <OwnerPage>
      <PageHead title="Fee Waiver Codes" subtitle="Clubs apply these on CSR and donation drives to lower the platform fee." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Codes" className="flex min-w-0 flex-col gap-3 max-lg:order-last">
          <SectionTitle>Codes</SectionTitle>
          {!codes ? (error ? <LoadError message={error} onRetry={load} /> : <ListSkeleton rows={3} />) : codes.length ? (
            <DataTable label="Codes" columns={columns} rows={codes} rowKey={(w) => w._id} phone={(w) => (
              <>
                <div className="flex items-center gap-3"><div className="min-w-0 flex-1 text-[15px]">{name(w)}</div>{active(w)}</div>
                <p className="text-muted-foreground">{w.percentOff}% off · {used(w)} · {w.expiresAt ? `expires ${formatDisplayDate(w.expiresAt)}` : "no expiry"}</p>
              </>
            )} />
          ) : <Empty title="No codes yet" text="Create one with the form. Clubs type it when they set up a CSR or donation drive." />}
        </section>
        <WaiverForm onCreated={load} />
      </div>
    </OwnerPage>
  )
}

export default function FeeWaiversPage() {
  return <ProtectedRoute requireSystemOwner><FeeWaivers /></ProtectedRoute>
}
