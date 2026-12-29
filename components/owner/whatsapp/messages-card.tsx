"use client"

import { useCallback, useEffect, useState } from "react"
import { LoadError, OtoTag, type OtoTagData } from "@/components/oto/oto-ui"
import { useSocket } from "@/contexts/socket-context"
import { apiClient, type WhatsAppMessageLogEntry } from "@/lib/api"
import { DataTable, ListSkeleton } from "../parts"
import { ActionCard, RefreshButton, smallText } from "./bits"
import { shortTime } from "./format"

const TAGS: Record<WhatsAppMessageLogEntry["status"], OtoTagData> = {
  queued: { tone: "warning", label: "Queued" },
  sent: { tone: "neutral", label: "Sent" },
  delivered: { tone: "success", label: "Delivered" },
  read: { tone: "success", label: "Read" },
  failed: { tone: "error", label: "Failed" },
  suppressed: { tone: "neutral", label: "Suppressed" },
}

function StatusTag({ message: m }: { message: WhatsAppMessageLogEntry }) {
  const tag = TAGS[m.status] ?? { tone: "neutral", label: m.status }
  return <span title={m.metaErrorMessage}><OtoTag tone={tag.tone} label={m.status === "failed" && m.metaErrorCode ? `Failed · Meta ${m.metaErrorCode}` : tag.label} /></span>
}

/** "+9198200 •••12": members' numbers are not shown in full. */
const masked = (phone: string) => (phone?.length > 7 ? `${phone.slice(0, -5)} •••${phone.slice(-2)}` : phone)

export function MessagesCard() {
  const { socket } = useSocket()
  const [messages, setMessages] = useState<WhatsAppMessageLogEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)

  const load = useCallback(async () => {
    setBusy(true)
    const res = await apiClient.listWhatsAppMessages({ limit: 25 })
    if (res.success && res.data) setMessages(res.data.messages)
    setError(res.success ? null : res.error || "The messages could not be loaded.")
    setBusy(false)
  }, [])
  useEffect(() => { load() }, [load])

  // Delivery updates from the webhook listener, as they come in.
  useEffect(() => {
    if (!socket) return
    const onStatus = (data: { messageId: string; status: string; metaErrorCode?: string }) =>
      setMessages((prev) => prev && prev.map((m) => (m.messageId === data.messageId ? { ...m, status: data.status as WhatsAppMessageLogEntry["status"], metaErrorCode: data.metaErrorCode } : m)))
    socket.on("whatsapp:message-status", onStatus)
    return () => { socket.off("whatsapp:message-status", onStatus) }
  }, [socket])

  return (
    <ActionCard title="Recent messages" action={<RefreshButton label="Refresh messages" busy={busy} onClick={load} />}>
      {error ? <LoadError message={error} onRetry={load} /> : !messages ? <ListSkeleton rows={3} /> : messages.length === 0 ? <p className={smallText}>No messages yet.</p> : (
        <DataTable
          inset
          label="Recent messages"
          rows={messages}
          rowKey={(m) => m._id}
          columns={[
            { id: "template", label: "Template", cell: (m) => <span className="font-semibold">{m.templateName}</span> },
            { id: "recipient", label: "Recipient", cell: (m) => masked(m.recipientPhone) },
            { id: "status", label: "Status", cell: (m) => <StatusTag message={m} /> },
            { id: "time", label: "Time", className: "whitespace-nowrap", cell: (m) => shortTime(m.createdAt) },
          ]}
          phone={(m) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">{m.templateName}</span>
                <span className="shrink-0"><StatusTag message={m} /></span>
              </div>
              <p className="text-muted-foreground">{masked(m.recipientPhone)} · {shortTime(m.createdAt)}</p>
            </>
          )}
        />
      )}
    </ActionCard>
  )
}
