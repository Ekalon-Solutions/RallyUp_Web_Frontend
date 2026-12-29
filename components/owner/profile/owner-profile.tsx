"use client"

import { useState } from "react"
import { displayFont, OtoTag } from "@/components/oto/oto-ui"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { PageHead } from "@/components/owner/parts"
import type { SystemOwner } from "@/lib/api"
import { cn } from "@/lib/utils"
import { ContactDialog } from "./contact-dialog"
import type { ContactKind } from "./contact-codes"
import { CurrencyCard } from "./currency-card"
import { NameDialog } from "./name-dialog"
import { ProfilePhoto } from "./profile-photo"

function Row({ label, action, onAction, children }: { label: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <dt className="text-sm leading-5 text-muted-foreground">{label}</dt>
        <dd className="flex flex-wrap items-center gap-2 text-[15px] leading-[22px] [overflow-wrap:anywhere]">{children}</dd>
      </div>
      {action && <button type="button" aria-label={`${action} ${label.toLowerCase()}`} onClick={onAction} className="rounded-[6px] py-2 text-[15px] font-semibold underline underline-offset-2 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground">{action}</button>}
    </div>
  )
}

/** My profile for a System Owner; everyone else keeps the shared page. */
export function OwnerProfile({ user }: { user: SystemOwner }) {
  const [editing, setEditing] = useState<ContactKind | "name" | null>(null)
  const since = user.createdAt && new Date(user.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  const close = () => setEditing(null)

  return (
    <OwnerPage>
      <PageHead title="My profile" subtitle="Your details, and how money is shown." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-label="Your details" className="min-w-0 overflow-hidden rounded-[20px] border bg-card">
          <div className="flex items-center gap-4 p-5">
            <ProfilePhoto name={user.name} src={user.profilePicture} />
            <div className="min-w-0 space-y-1.5">
              <h2 className={cn(displayFont, "text-[32px] leading-9 [overflow-wrap:anywhere]")}>{user.name}</h2>
              <OtoTag tone="neutral" label="System Owner" />
              {since && <p className="text-sm leading-5 text-muted-foreground">On Wingman Pro since {since}</p>}
            </div>
          </div>
          <dl>
            <Row label="Full name" action="Change" onAction={() => setEditing("name")}>{user.name}</Row>
            <Row label="Email" action="Change" onAction={() => setEditing("email")}>{user.email}</Row>
            <Row label="Phone" action="Change" onAction={() => setEditing("phone")}>
              {user.countryCode} {user.phoneNumber}
              {user.isPhoneVerified ? <OtoTag tone="success" label="Verified" /> : <><OtoTag tone="warning" label="Not verified" /><button type="button" onClick={() => setEditing("verify")} className="font-semibold underline underline-offset-2">Verify</button></>}
            </Row>
            <Row label="Account type">System Owner</Row>
            <Row label="Status">{user.isActive === false ? "Inactive" : "Active"}</Row>
          </dl>
        </section>
        <CurrencyCard />
      </div>
      {editing === "name" && <NameDialog name={user.name} onClose={close} />}
      {editing && editing !== "name" && <ContactDialog kind={editing} current={{ email: user.email, phoneNumber: user.phoneNumber, countryCode: user.countryCode }} onClose={close} />}
    </OwnerPage>
  )
}
