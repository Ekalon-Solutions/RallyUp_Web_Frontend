"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { HostPage, HostShell, useMine } from "@/components/oto/host-page"
import { HOST, isApproved, MyOrganizerStatus } from "@/components/oto/oto-my-status"
import { OtoOrganizerForm } from "@/components/oto/oto-organizer-form"

function OrganizerProfile() {
  const router = useRouter()
  const { data: mine, error, load } = useMine()
  const organizer = mine?.organizer ?? null
  const approved = isApproved(organizer)
  const editable = !organizer || approved || organizer.status === "rejected"

  return (
    <HostPage
      back
      title={approved ? "Your details" : "Become an organizer"}
      subtitle={approved ? undefined : "Our team checks each request before you can create events."}
      loading={!mine}
      error={mine ? null : error}
      onRetry={load}
    >
      {organizer && <MyOrganizerStatus organizer={organizer} />}
      {editable && (
        <OtoOrganizerForm
          saved={organizer}
          hasLiveEvents={Boolean(mine?.applications.some((a) => a.status === "approved" || a.status === "flagged"))}
          onCancel={() => router.push(HOST)}
          onSaved={() => {
            toast.success(approved ? "Your details are saved." : "Your request is sent. We will email you our decision.")
            router.push(HOST)
          }}
        />
      )}
    </HostPage>
  )
}

export default function OrganizerProfilePage() {
  return <HostShell><OrganizerProfile /></HostShell>
}
