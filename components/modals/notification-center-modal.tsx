"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { Bell, CheckCheck, ExternalLink, Settings } from "lucide-react"
import { useRouter } from "next/navigation"
import { formatDistanceToNow } from "date-fns"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { apiClient, type InAppNotification } from "@/lib/api"
import { cn } from "@/lib/utils"

import { useAuth } from "@/contexts/auth-context"

type NotificationsResponse = {
  notifications: InAppNotification[]
  pagination: { page: number; limit: number; total: number; pages: number }
}

export function NotificationCenterModal() {
  const router = useRouter()
  const { user, activeClubId } = useAuth()
  const [open, setOpen] = useState(false)

  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingList, setLoadingList] = useState(false)
  const [loadingCount, setLoadingCount] = useState(false)
  const [items, setItems] = useState<InAppNotification[]>([])

  const fetchUnreadCount = useCallback(async () => {
    try {
      setLoadingCount(true)
      const res = await apiClient.getUnreadNotificationsCount(activeClubId ?? undefined)
      if (res.success && res.data) {
        setUnreadCount(res.data.unreadCount || 0)
      }
    } finally {
      setLoadingCount(false)
    }
  }, [activeClubId])

  const fetchNotifications = useCallback(async () => {
    try {
      setLoadingList(true)
      const res = await apiClient.getMyNotifications({ page: 1, limit: 30, clubId: activeClubId ?? undefined })
      const data = (res.success ? res.data : null) as unknown as NotificationsResponse | null
      if (data?.notifications) {
        let list = data.notifications
        if (user?.role === 'vendor') {
          const ADMIN_TYPES = [
            "event_created",
            "system_alert",
            "new_poll",
            "news_published",
            "ticketing",
            "volunteering",
            "event_update",
            "refund_request",
          ]
          list = list.filter((n) => {
            const type = (n.type || "").toLowerCase()
            const title = (n.title || "").toLowerCase()
            if (ADMIN_TYPES.some((at) => type.includes(at))) return false
            if (
              title.includes("event created") ||
              title.includes("system alert") ||
              title.includes("new poll") ||
              title.includes("news published")
            ) {
              return false
            }
            return true
          })
        }
        setItems(list)
      } else {
        setItems([])
      }
    } finally {
      setLoadingList(false)
    }
  }, [user?.role, activeClubId])

  useEffect(() => {
    fetchUnreadCount()
    const t = setInterval(fetchUnreadCount, 30_000)
    return () => clearInterval(t)
  }, [fetchUnreadCount])

  useEffect(() => {
    if (open) {
      fetchNotifications()
      fetchUnreadCount()
    }
  }, [open, fetchNotifications, fetchUnreadCount])

  const markAllRead = useCallback(async () => {
    const res = await apiClient.markAllInAppNotificationsRead()
    if (res.success) {
      setUnreadCount(0)
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })))
    }
  }, [])

  const onClickNotification = useCallback(
    async (n: InAppNotification, targetUrl?: string) => {
      if (!n.readAt) {
        try {
          await apiClient.markInAppNotificationRead(n._id)
          setUnreadCount((c) => Math.max(0, c - 1))
          setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, readAt: new Date().toISOString() } : x)))
        } catch (e) {
          // Don't block navigation on a failed mark-as-read.
          console.error('markInAppNotificationRead failed:', e)
        }
      }

      const url = targetUrl || n.cta?.url
      if (url) {
        setOpen(false)
        if (url.startsWith("http://") || url.startsWith("https://")) {
          window.location.href = url
        } else {
          router.push(url)
        }
      }
    },
    [router]
  )

  const headerRight = useMemo(() => {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          onClick={() => router.push("/dashboard/user-settings")}
          title="Manage notification preferences"
        >
          <Settings className="h-4 w-4 mr-2" />
          Preferences
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          title="Mark all notifications as read"
        >
          <CheckCheck className="h-4 w-4 mr-2" />
          Mark all read
        </Button>
      </div>
    )
  }, [markAllRead, router, unreadCount])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 bg-background hover:bg-muted/40 transition-colors"
          aria-label="Open notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold flex items-center justify-center">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-[100vw] sm:w-[420px] sm:max-w-[420px] p-0 flex flex-col gap-0">
        <div className="p-6 pb-4">
          <SheetHeader className="space-y-2">
            {/* pr-6 keeps the action buttons clear of the sheet's absolute close (X) button */}
            <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
              <div className="space-y-1">
                <SheetTitle className="text-xl font-black tracking-tight">Notifications</SheetTitle>
                <p className="text-sm text-muted-foreground">
                  {loadingCount ? "Checking…" : unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </p>
              </div>
              {headerRight}
            </div>
          </SheetHeader>
        </div>

        <Separator />

        {/* Radix wraps content in a display:table div that grows past the sheet width; force block so cards fit and text truncates */}
        <ScrollArea className="flex-1 min-h-0 [&_[data-radix-scroll-area-viewport]>div]:!block">
          <div className="p-4 space-y-2">
            {loadingList ? (
              <div className="p-6 text-sm text-muted-foreground">Loading notifications…</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">No notifications yet.</div>
            ) : (
              items.map((n) => {
                const created = n.createdAt ? new Date(n.createdAt) : null
                const age = created ? formatDistanceToNow(created, { addSuffix: true }) : ""
                const isUnread = !n.readAt

                return (
                  <div
                    key={n._id}
                    className={cn(
                      "w-full rounded-2xl border p-4",
                      isUnread ? "border-primary/30 bg-primary/5" : "border-border bg-background"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        <div className={cn("h-2.5 w-2.5 rounded-full", isUnread ? "bg-red-600" : "bg-muted")} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-bold leading-snug truncate">{n.title}</p>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">{age}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{n.message}</p>

                        {(n.cta?.url || n.metadata?.declineUrl) && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {n.cta?.url && (
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 text-xs font-bold"
                                onClick={() => onClickNotification(n, n.cta?.url)}
                              >
                                {n.cta.label || "Open"}
                              </Button>
                            )}
                            {n.type === "admin_invitation" && n.metadata?.declineUrl && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs font-bold border-destructive text-destructive hover:bg-destructive/10"
                                onClick={() => onClickNotification(n, n.metadata.declineUrl)}
                              >
                                Decline
                              </Button>
                            )}
                            {n.cta?.url && n.type !== "admin_invitation" && (
                              <ExternalLink className="h-3.5 w-3.5 text-primary" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}

