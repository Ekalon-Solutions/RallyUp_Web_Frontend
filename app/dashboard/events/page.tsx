"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar, Search, MoreHorizontal, Edit, Copy, Trash2, MapPin, Clock, Users, Filter, Ban, CheckCircle, Radio, ScanLine, ShieldCheck, ShieldOff, BarChart3, XOctagon, RotateCcw, ChevronDown, Send, Lock, HandHeart, Ticket, Award } from "lucide-react"
import Link from "next/link"
import { listingEditHref, listingPublicHref, listingTypeLabel, listingTypeOf } from "@/lib/listings"
import { money } from "@/components/listings/listing-preview"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { EventRegistrationModal } from "@/components/modals/event-registration-modal"
import { apiClient, Event } from "@/lib/api"
import { EventImage } from "@/components/events/event-image"
import { eventVariantUrl } from "@/lib/eventImageCache"
import { formatDisplayDate } from "@/lib/utils"
import { toast } from "sonner"
import { useAuth } from "@/contexts/auth-context"
import { Suspense, useEffect, useRef, useState } from "react"
import { useRequiredClubId } from "@/hooks/useRequiredClubId"
import { useAdminModulePermission } from "@/hooks/useAdminModulePermission"
import { useRouter, useSearchParams } from "next/navigation"
import { JointScreeningDisplay } from "@/components/events/joint-screening-display"
import { EventScheduleMeta } from "@/components/events/event-schedule-meta"
import { WaitlistDisplay } from "@/components/events/waitlist-display"
import { formatEventPriceDisplay, isEventPaid, getEventVenueDisplay, hasVenueTierMatrix, getEventCapacity } from "@/lib/event-display-price"
import { isUserRegisteredForEvent as isUserRegisteredOnEvent, getUserRegistrationStatus } from "@/lib/event-registration"
import { RefundPolicyToggle } from "@/components/admin/refund-policy-toggle"
import { EventRefundPolicyImpactDialog } from "@/components/admin/event-refund-policy-impact-dialog"
import { EventCancelDialog, EventCancelIntent } from "@/components/admin/event-cancel-dialog"
import { useClubFeatures } from "@/hooks/useClubFeatures"
import { isFeatureEnabled } from "@/lib/clubFeatures"
import { LockedFeaturePage, FeatureUnavailableOverlay } from "@/components/feature-gate"

import type { LooseResponse } from '@/lib/caught-error'
function EventsPageContent() {
  const router = useRouter()
  const { isAdmin, user } = useAuth()
  const { canEdit: canEditEvents } = useAdminModulePermission('events')
  const clubId = useRequiredClubId()
  const { config: clubFeatureConfig } = useClubFeatures(clubId ?? null)
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [timeFilter, setTimeFilter] = useState<string>("all")
  const searchParams = useSearchParams()
  // ponytail: tab UI removed; ?tab=listings still deep-links from the activity/donation wizards
  const [tab] = useState<"events" | "listings">(searchParams.get("tab") === "listings" ? "listings" : "events")
  const [clubSlug, setClubSlug] = useState<string | null>(null)

  const [registrationModalOpen, setRegistrationModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [userRegistrations, setUserRegistrations] = useState<Map<string, any>>(new Map())
  const [refundPolicyEvent, setRefundPolicyEvent] = useState<Event | null>(null)
  const [refundPolicyModalOpen, setRefundPolicyModalOpen] = useState(false)
  const [showPolicyImpactDialog, setShowPolicyImpactDialog] = useState(false)
  const [pendingPolicyChange, setPendingPolicyChange] = useState<{ eventId: string; newPolicy: boolean; reason: string } | null>(null)
  const [policyChangeLoading, setPolicyChangeLoading] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<{ event: Event; intent: EventCancelIntent } | null>(null)
  const [cancelLoading, setCancelLoading] = useState(false)

  const fetchSeqRef = useRef(0)

  // ponytail: debounce keystrokes; seq guard drops out-of-order responses
  useEffect(() => {
    const t = setTimeout(() => {
      fetchEvents()
      if (user && !isAdmin) {
        fetchUserRegistrations()
      }
    }, searchTerm ? 300 : 0)
    return () => clearTimeout(t)
  }, [searchTerm, categoryFilter, statusFilter, timeFilter, user, isAdmin, clubId, tab])

  useEffect(() => {
    if (!clubId) return
    // Public endpoint: the authed one 403s for admins whose club access isn't on `club`/`clubs`.
    apiClient.getClubById(clubId, true).then((res) => setClubSlug(res.data?.slug ?? null))
  }, [clubId])

  const fetchEvents = async () => {
    const seq = ++fetchSeqRef.current
    try {
      setLoading(true)
      if (!clubId) {
        setEvents([])
        setLoading(false)
        return
      }
      // Time tab is filtered and sorted by the backend, same rules as the app.
      const status = timeFilter === "live" ? "active" : timeFilter === "all" ? undefined : (timeFilter as "upcoming" | "past" | "cancelled")
      const response = await apiClient.getEventsByClub(clubId, status)
      if (seq !== fetchSeqRef.current) return

      if (response.success && response.data) {
        // All listing types (events, contests, donation drives, drafts) share this table.
        let filteredEvents = response.data

        if (searchTerm) {
          filteredEvents = filteredEvents.filter(event =>
            event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (event.venue ? getEventVenueDisplay(event) : "").toLowerCase().includes(searchTerm.toLowerCase())
          )
        }

        if (categoryFilter !== "all") {
          filteredEvents = filteredEvents.filter(event => event.category === categoryFilter)
        }

        if (statusFilter !== "all") {
          filteredEvents = filteredEvents.filter(event => {
            if (statusFilter === "draft" || statusFilter === "closed") return event.publishStatus === statusFilter
            return statusFilter === "active" ? event.isActive : !event.isActive
          })
        }

        setEvents(filteredEvents)
      } else {
        toast.error("Failed to fetch events")
      }
    } catch {
      if (seq === fetchSeqRef.current) toast.error("Error fetching events")
    } finally {
      if (seq === fetchSeqRef.current) setLoading(false)
    }
  }

  const fetchUserRegistrations = async () => {
    try {
      const response = await apiClient.getUserEventRegistrations()
      if (response.success && response.data) {
        const registrationsMap = new Map()
        response.data.forEach((reg) => {
          registrationsMap.set(reg.eventId, reg.registration)
        })
        setUserRegistrations(registrationsMap)
      }
    } catch {
      // non-critical
    }
  }

  const handleDeleteEvent = async (eventId: string) => {
    try {
      const response = await apiClient.deleteEvent(eventId)
      if (response.success) {
        toast.success("Event deleted successfully")
        fetchEvents()
      } else if ((response as LooseResponse).status === 409 || (response as LooseResponse).data?.error === 'EVENT_HAS_TICKETS') {
        toast.error("This event cannot be deleted — tickets have already been purchased for it.")
      } else {
        toast.error(response.error || "Failed to delete event")
      }
    } catch {
      toast.error("Error deleting event")
    }
  }

  const handleCancelEvent = async (event: Event, mode: 'cancel' | 'cancel_refund', reason?: string, venueIds?: string[], refundBasis: 'policy' | 'full' = 'policy') => {
    try {
      const response = await apiClient.cancelEvent(event._id, mode, reason, venueIds, refundBasis)
      if (response.success) {
        const d = response.data?.data
        const failed = d?.refunds?.failed ?? 0
        const what = d?.venueIds ? 'Venue' : 'Event'
        if (failed > 0) toast.warning(`${what} cancelled — ${failed} refund(s) failed at the gateway. See refund requests.`)
        else toast.success(mode === 'cancel_refund' ? `${what} cancelled and refunds processed` : `${what} cancelled`)
        fetchEvents()
      } else {
        toast.error(response.error || 'Failed to cancel event')
      }
    } catch {
      toast.error('Error cancelling event')
    }
  }

  const confirmCancelDialog = async ({ mode, reason, venueIds, refundBasis }: { mode?: 'cancel' | 'cancel_refund'; reason?: string; venueIds?: string[]; refundBasis?: 'policy' | 'full' }) => {
    if (!cancelTarget) return
    const { event, intent } = cancelTarget
    setCancelLoading(true)
    try {
      if (intent.kind === 'delete') await handleDeleteEvent(event._id)
      else if (intent.kind === 'refund_all') await handleRefundAll(event, refundBasis)
      else await handleCancelEvent(event, mode ?? intent.mode, reason, venueIds, refundBasis)
    } finally {
      setCancelLoading(false)
      setCancelTarget(null)
    }
  }

  const handleRefundAll = async (event: Event, refundBasis: 'policy' | 'full' = 'policy') => {
    try {
      const response = await apiClient.refundAllEventTickets(event._id, refundBasis)
      if (response.success) {
        const d = response.data?.data
        if (d?.failed) toast.warning(`${d.processed} refunded, ${d.failed} failed at the gateway. See refund requests.`)
        else toast.success('All tickets refunded')
        fetchEvents()
      } else {
        toast.error(response.error || 'Failed to process refunds')
      }
    } catch {
      toast.error('Error processing refunds')
    }
  }

  const handleLifecycle = async (event: Event, action: "publish" | "close") => {
    const res = action === "publish" ? await apiClient.publishEvent(event._id) : await apiClient.closeEvent(event._id)
    if (!res.success) return void toast.error(res.message || res.error || `Failed to ${action}`)
    toast.success(action === "publish" ? `"${event.title}" is live` : `"${event.title}" closed — existing entries are kept`)
    fetchEvents()
  }

  const handleToggleStatus = async (eventId: string, currentStatus: boolean) => {
    try {
      const response = await apiClient.toggleEventStatus(eventId, !currentStatus)
      if (response.success) {
        toast.success(`Event ${!currentStatus ? "activated" : "deactivated"} successfully`)
        fetchEvents()
      } else if (currentStatus && ((response as LooseResponse).status === 409 || (response as LooseResponse).data?.error === 'EVENT_HAS_TICKETS')) {
        // currentStatus=true means we tried to deactivate
        toast.error("This event cannot be deactivated — tickets have already been purchased for it.")
      } else {
        toast.error(response.error || "Failed to update event status")
      }
    } catch {
      toast.error("Error updating event status")
    }
  }

  const isUserRegistered = (eventId: string) => {
    const registration = userRegistrations.get(eventId)
    if (registration) {
      if (registration.status === 'pending') return true
      if (registration.status === 'confirmed') {
        if (typeof registration.activeTicketCount === 'number') {
          return registration.activeTicketCount > 0
        }
        return true
      }
    }
    const event = events.find((e) => e._id === eventId)
    return event ? isUserRegisteredOnEvent(event, user?._id, userRegistrations) : false
  }

  const getRegistrationStatus = (eventId: string) => {
    const registration = userRegistrations.get(eventId)
    if (registration) return registration.status
    const event = events.find((e) => e._id === eventId)
    return event ? getUserRegistrationStatus(event, user?._id) : null
  }

  if (!isFeatureEnabled(clubFeatureConfig, 'events')) {
    return (
      <ProtectedRoute requireAdmin={true}>
        <DashboardLayout>
          <LockedFeaturePage
            featureKey="events"
            featureLabel="Events"
            clubId={clubId ?? ""}
            currentTier={clubFeatureConfig?.billing_tier}
          />
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requireAdmin={true}>
      <DashboardLayout>
        <div className="relative space-y-6">
          {clubId && (
            <FeatureUnavailableOverlay featureKey="events" featureLabel="Events" clubId={clubId} />
          )}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Events Management</h1>
              <p className="text-muted-foreground text-sm sm:text-base">Create and manage events for your supporter group</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button variant="outline" onClick={() => router.push("/dashboard/events/scanner")} className="flex-1 sm:flex-none">
                <ScanLine className="w-4 h-4 mr-2" />
                Scanner
              </Button>
              {canEditEvents && (
              <div className="flex flex-1 sm:flex-none">
                <Button onClick={() => router.push("/dashboard/events/create")} className="flex-1 rounded-r-none">
                  Create
                </Button>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button className="rounded-l-none border-l border-primary-foreground/20 px-2" aria-label="Choose what to create">
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80 p-2">
                    {[
                      { href: "/dashboard/events/create", Icon: Calendar, title: "Create Event", desc: "Ticketed or free events for your club" },
                      { href: "/dashboard/events/activity", Icon: Ticket, title: "Create Activity", desc: "Contests, workshops and meetups" },
                      { href: "/dashboard/events/donation", Icon: Award, title: "Create Donation Drive", desc: "Collect contributions for a cause" },
                    ].map(({ href, Icon, title, desc }) => (
                      <DropdownMenuItem key={href} onClick={() => router.push(href)} className="items-start gap-3 p-3">
                        <Icon className="w-4 h-4 mt-1 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{title}</div>
                          <div className="text-sm text-muted-foreground">{desc}</div>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              )}
            </div>
          </div>

          {refundPolicyEvent && (
            <RefundPolicyToggle
              event={refundPolicyEvent}
              open={refundPolicyModalOpen}
              onClose={() => { setRefundPolicyModalOpen(false); setRefundPolicyEvent(null) }}
              onSuccess={(updated) => {
                setEvents(prev => prev.map(e => e._id === updated._id ? updated : e))
                setRefundPolicyModalOpen(false)
                setRefundPolicyEvent(null)
              }}
              onNeedAck={(newPolicy, reason) => {
                setPendingPolicyChange({ eventId: refundPolicyEvent!._id, newPolicy, reason })
                setShowPolicyImpactDialog(true)
              }}
            />
          )}

          <EventCancelDialog
            open={Boolean(cancelTarget)}
            onOpenChange={(o) => { if (!o) setCancelTarget(null) }}
            eventTitle={cancelTarget?.event.title ?? ''}
            venues={cancelTarget?.event.venues}
            intent={cancelTarget?.intent ?? null}
            loading={cancelLoading}
            onConfirm={confirmCancelDialog}
          />

          <EventRefundPolicyImpactDialog
            open={showPolicyImpactDialog}
            onOpenChange={setShowPolicyImpactDialog}
            changingToNonRefundable={!pendingPolicyChange?.newPolicy}
            loading={policyChangeLoading}
            onConfirm={async () => {
              if (!pendingPolicyChange) return
              setPolicyChangeLoading(true)
              try {
                const res = await apiClient.updateEvent(pendingPolicyChange.eventId, {
                  isRefundAllowed: pendingPolicyChange.newPolicy,
                  is_refund_allowed: pendingPolicyChange.newPolicy,
                  refund_policy_change_reason: pendingPolicyChange.reason.trim() || undefined,
                  acknowledgeLivePolicyImpact: true,
                })
                if (res.success && res.data) {
                  const updatedEvent = res.data.event
                  toast.success(`Refund policy updated to ${pendingPolicyChange.newPolicy ? "Refundable" : "Non-Refundable"}.`)
                  setEvents(prev => prev.map(e => e._id === updatedEvent._id ? updatedEvent : e))
                  setShowPolicyImpactDialog(false)
                  setPendingPolicyChange(null)
                } else {
                  const code = (res as LooseResponse).data?.code
                  if (code === "CANNOT_MODIFY_HISTORICAL_POLICIES_CODE") {
                    toast.error("Cannot Modify Historical Policies", {
                      description: "This event has already completed. Refund policy cannot be changed.",
                    })
                  } else {
                    toast.error((res as LooseResponse).error || "Failed to update refund policy")
                  }
                }
              } catch {
                toast.error("Failed to update refund policy")
              } finally {
                setPolicyChangeLoading(false)
              }
            }}
          />

          {/* Event Registration Modal (member-facing) */}
          <EventRegistrationModal
            isOpen={registrationModalOpen}
            onClose={() => {
              setRegistrationModalOpen(false)
              setSelectedEvent(null)
            }}
            onSuccess={() => {
              fetchEvents()
              if (user && !isAdmin) fetchUserRegistrations()
            }}
            event={selectedEvent}
            isRegistered={selectedEvent ? isUserRegistered(selectedEvent._id) : false}
            registrationStatus={selectedEvent ? getRegistrationStatus(selectedEvent._id) : undefined}
          />

          {/* Filters and Search */}
          <Card>
            <CardHeader>
              <CardTitle>Events</CardTitle>
              <CardDescription>Search and filter your events, contests and drives</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search events..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="screenings">📺 Screenings</SelectItem>
                    <SelectItem value="footy-meets">⚽ Footy Meets</SelectItem>
                    <SelectItem value="tournaments">🏆 Tournaments</SelectItem>
                    <SelectItem value="auctions">🔨 Auctions</SelectItem>
                    <SelectItem value="club-events">🎪 Club Events</SelectItem>
                    <SelectItem value="social-events">🎉 Social Events</SelectItem>
                    <SelectItem value="csr-events">🤝 CSR Events</SelectItem>
                    <SelectItem value="watch-parties">📺 Watch Parties</SelectItem>
                    <SelectItem value="travel-days">🚌 Travel Days</SelectItem>
                    <SelectItem value="workshops">🎓 Workshops</SelectItem>
                    <SelectItem value="general-meeting">👥 General Meeting</SelectItem>
                    <SelectItem value="matchday">⚽ Matchday</SelectItem>
                    <SelectItem value="others">📅 Others</SelectItem>
                    <SelectItem value="contests">🏅 Contests</SelectItem>
                    <SelectItem value="offsite-trips">🧭 Offsite/Trips</SelectItem>
                    <SelectItem value="donations">💝 Donation Drives</SelectItem>
                    <SelectItem value="csr-events">📦 CSR Drives</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={timeFilter} onValueChange={setTimeFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <Clock className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="live">🔴 Live Now</SelectItem>
                    <SelectItem value="past">Past</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[200px]">Event</TableHead>
                      <TableHead className="min-w-[120px]">Category</TableHead>
                      <TableHead className="min-w-[150px]">Date & Time</TableHead>
                      <TableHead className="min-w-[150px]">Location</TableHead>
                      <TableHead className="min-w-[120px]">Attendance</TableHead>
                      <TableHead className="min-w-[100px]">Status</TableHead>
                      <TableHead className="text-right min-w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          Loading events...
                        </TableCell>
                      </TableRow>
                    ) : events.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          No events found
                        </TableCell>
                      </TableRow>
                    ) : (
                      events.map((event) => {
                        const capacity = getEventCapacity(event)
                        const isDonation = listingTypeOf(event) === "donation"
                        const isDraft = event.publishStatus === "draft"
                        const isClosed = event.publishStatus === "closed"
                        const thumbnail = (
                          <EventImage
                            eventId={event._id}
                            imageVersion={event.imageVersion}
                            size="list"
                            directUrl={eventVariantUrl(event, "list")}
                            alt={event.title}
                            aspectClassName="aspect-video"
                            className="w-24 shrink-0 rounded-md border"
                          />
                        )
                        return (
                        <TableRow key={event._id}>
                          <TableCell>
                            <div className="flex items-start gap-3">
                              {clubSlug && !isDraft ? (
                                <Link
                                  href={listingPublicHref(clubSlug, event)}
                                  target="_blank"
                                  title="Open the event page"
                                  aria-label={`Open ${event.title} event page`}
                                  className="shrink-0 rounded-md transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  {thumbnail}
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  className="shrink-0 cursor-help"
                                  title={isDraft ? "Publish this draft to open its event page" : "Loading club link…"}
                                  onClick={() => toast.info(isDraft ? "Publish this draft to open its event page" : "Loading club link…")}
                                >
                                  {thumbnail}
                                </button>
                              )}
                              <div className="min-w-[200px]">
                                <div className="font-medium break-words">{event.title}</div>
                                <div className="text-sm text-muted-foreground line-clamp-2 break-words">
                                  {event.description}
                                </div>
                                {isEventPaid(event) && (() => {
                                  const priceLabel = formatEventPriceDisplay(event, { fromPrefix: hasVenueTierMatrix(event) })
                                  return priceLabel ? (
                                    <p className="text-sm font-medium text-primary mt-1">{priceLabel}</p>
                                  ) : null
                                })()}
                                {hasVenueTierMatrix(event) && (
                                  <Badge variant="outline" className="mt-1 text-xs">Multi-venue</Badge>
                                )}
                                <JointScreeningDisplay
                                  jointScreening={event.jointScreening}
                                  variant="badge"
                                  className="mt-1"
                                />
                                <WaitlistDisplay waitlist={event.waitlist} variant="badge" className="mt-1" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <Badge variant="secondary" className={`${PILL} w-28`}>
                                {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
                              </Badge>
                              {listingTypeOf(event) !== "event" && (
                                <span className="text-xs text-muted-foreground">{listingTypeLabel(event)}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span className="text-sm">{event.startTime ? formatDisplayDate(event.startTime) : "Ongoing"}</span>
                            </div>
                            {event.endTime && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                <span>Ends: {formatDisplayDate(event.endTime)}</span>
                              </div>
                            )}
                            <EventScheduleMeta
                              bookingStartTime={event.bookingStartTime}
                              bookingEndTime={event.bookingEndTime}
                              attendancePoints={event.attendancePoints}
                              compact
                              className="mt-1"
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-start gap-1 min-w-[150px]">
                              <MapPin className="w-3 h-3 flex-shrink-0 mt-0.5" />
                              <span className="text-sm break-words">{isDonation ? "—" : getEventVenueDisplay(event)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {isDonation ? (
                              <div className="text-sm">
                                {event.category !== "csr-events" && (
                                  <p className="font-medium">{money(event.donation?.raisedAmount ?? 0, event.currency)} raised</p>
                                )}
                                <p className="text-xs text-muted-foreground">
                                  {event.donation?.donationCount ?? 0} {event.category === "csr-events" ? "pledges" : "donations"}
                                </p>
                              </div>
                            ) : (
                            <div className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              <span className="text-sm">
                                {capacity.count}
                                {capacity.max ? ` / ${capacity.max}` : ""}
                                {capacity.max != null && capacity.count >= capacity.max && (
                                  <span className="text-red-600 font-medium"> (FULL)</span>
                                )}
                              </span>
                            </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {event.cancellation ? (
                                <Badge variant="destructive" className={`${PILL} w-28`}>{event.cancellation.status === 'refunded' ? 'Cancelled · Refunded' : 'Cancelled'}</Badge>
                              ) : isDraft ? (
                                <Badge variant="outline" className={`${PILL} w-28`}>Draft</Badge>
                              ) : isClosed ? (
                                <Badge variant="secondary" className={`${PILL} w-28`}>Closed</Badge>
                              ) : !event.isActive && (
                                <Badge variant="secondary" className={`${PILL} w-28`}>Inactive</Badge>
                              )}
                              {!isDraft && !isClosed && event.startTime && (() => {
                                const now = new Date()
                                const start = new Date(event.startTime)
                                const end = event.endTime ? new Date(event.endTime) : null
                                return start <= now && (!end || end > now) ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600">
                                    <Radio className="w-3 h-3" />
                                    LIVE
                                  </span>
                                ) : null
                              })()}
                              {!isDonation && (() => {
                                const refundable = event.isRefundAllowed !== false && event.is_refund_allowed !== false
                                return (
                                  <span className={`inline-flex items-center gap-1 text-xs font-medium ${refundable ? 'text-blue-600' : 'text-muted-foreground'}`}>
                                    {refundable ? <ShieldCheck className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                                    {refundable ? 'Refundable' : 'No Refunds'}
                                  </span>
                                )
                              })()}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {!isAdmin && event.isActive && (
                                <Button
                                  size="sm"
                                  variant={isUserRegistered(event._id) ? "outline" : "default"}
                                  onClick={() => { setSelectedEvent(event); setRegistrationModalOpen(true) }}
                                  disabled={capacity.max != null && capacity.count >= capacity.max}
                                >
                                  {isUserRegistered(event._id) ? (userRegistrations.get(event._id)?.status === 'pending' ? "Payment pending" : "Registered") : "Register"}
                                </Button>
                              )}

                              {isAdmin && (
                                <DropdownMenu modal={false}>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {canEditEvents && isDraft && (
                                    <DropdownMenuItem onClick={() => handleLifecycle(event, "publish")}>
                                      <Send className="w-4 h-4 mr-2" />
                                      Publish
                                    </DropdownMenuItem>
                                    )}
                                    {canEditEvents && (
                                    <DropdownMenuItem onClick={() => router.push(listingEditHref(event))}>
                                      <Edit className="w-4 h-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    )}
                                    {isDonation && (
                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/orders?tab=donations&eventId=${event._id}`)}>
                                      <HandHeart className="w-4 h-4 mr-2" />
                                      View {event.category === "csr-events" ? "pledges" : "donations"}
                                    </DropdownMenuItem>
                                    )}
                                    {canEditEvents && !isDraft && !isClosed && !event.cancellation && (
                                    <DropdownMenuItem onClick={() => handleLifecycle(event, "close")}>
                                      <Lock className="w-4 h-4 mr-2" />
                                      Close
                                    </DropdownMenuItem>
                                    )}
                                    {canEditEvents && listingTypeOf(event) === "event" && (
                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/events/create?duplicate=${event._id}`)}>
                                      <Copy className="w-4 h-4 mr-2" />
                                      Duplicate
                                    </DropdownMenuItem>
                                    )}
                                    {!isDonation && (
                                    <>
                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/events/scanner?eventId=${event._id}`)}>
                                      <ScanLine className="w-4 h-4 mr-2" />
                                      Scan QR
                                    </DropdownMenuItem>
                                    {!isDraft && (
                                    <>
                                    <DropdownMenuItem
                                      disabled={!canEditEvents || Boolean(event.cancellation)}
                                      onClick={() => setCancelTarget({ event, intent: { kind: 'cancel', mode: 'cancel' } })}
                                    >
                                      <XOctagon className="w-4 h-4 mr-2" />
                                      Cancel Venue/Event
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      disabled={!canEditEvents || event.cancellation?.status === 'refunded'}
                                      onClick={() => setCancelTarget({ event, intent: event.cancellation ? { kind: 'refund_all' } : { kind: 'cancel', mode: 'cancel_refund' } })}
                                    >
                                      <RotateCcw className="w-4 h-4 mr-2" />
                                      {event.cancellation ? 'Process Refund for All Tickets' : 'Cancel and Refund All Tickets'}
                                    </DropdownMenuItem>
                                    </>
                                    )}
                                    </>
                                    )}
                                    {canEditEvents && !event.cancellation && !isDraft && !isClosed && (
                                    <DropdownMenuItem onClick={() => handleToggleStatus(event._id, event.isActive)}>
                                      {event.isActive ? (
                                        <>
                                          <Ban className="w-4 h-4 mr-2" />
                                          Deactivate
                                        </>
                                      ) : (
                                        <>
                                          <CheckCircle className="w-4 h-4 mr-2" />
                                          Activate
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    )}
                                    {!isDonation && (
                                    <>
                                    {canEditEvents && (
                                    <DropdownMenuItem onClick={() => { setRefundPolicyEvent(event); setRefundPolicyModalOpen(true) }}>
                                      {event.isRefundAllowed !== false && event.is_refund_allowed !== false ? (
                                        <>
                                          <ShieldOff className="w-4 h-4 mr-2" />
                                          Disable Refunds
                                        </>
                                      ) : (
                                        <>
                                          <ShieldCheck className="w-4 h-4 mr-2" />
                                          Enable Refunds
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/admin/refunds?tab=event-log&eventId=${event._id}&eventTitle=${encodeURIComponent(event.title)}`
                                        )
                                      }
                                    >
                                      <BarChart3 className="w-4 h-4 mr-2" />
                                      Refund Report
                                    </DropdownMenuItem>
                                    </>
                                    )}
                                    {canEditEvents && (
                                    <DropdownMenuItem onClick={() => setCancelTarget({ event, intent: { kind: 'delete' } })}>
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

// Fixed-width pills: centered text, long labels wrap instead of stretching the pill.
const PILL = "justify-center text-center whitespace-normal"

export default function EventsPage() {
  return (
    <Suspense fallback={null}>
      <EventsPageContent />
    </Suspense>
  )
}
