"use client"

import { useState, useEffect, type ComponentType, type ReactNode } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiClient, Event } from "@/lib/api"
import { EventImage } from "@/components/events/event-image"
import { eventVariantUrl } from "@/lib/eventImageCache"
import { formatDisplayDate, slugify } from "@/lib/utils"
import {
  setStoredPurchaseIntent,
  getStoredPurchaseIntent,
  clearStoredPurchaseIntent,
} from "@/components/modals/purchase-flow-modal"
import { toast } from "sonner"
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Ticket,
  Home,
  CalendarClock,
  Award,
  CreditCard,
  Package,
} from "lucide-react"
import Link from "next/link"
import { DonateForm } from "@/components/donations/donate-form"
import { PledgeForm, toRoman } from "@/components/donations/pledge-form"
import {
  formatEventPriceDisplay,
  formatTierPrice,
  getBookingWindowClosedLabel,
  getEventBuyCtaLabel,
  getEventCapacity,
  getEventTicketRows,
  getEventVenueDisplay,
  hasVenueTierMatrix,
  isBookingWindowOpen,
  isEventPaid,
  normalizeEventVenues,
} from "@/lib/event-display-price"
import { VenueTierCartModal } from "@/components/modals/venue-tier-cart-modal"
import { RefundPolicyBadge } from "@/components/refund-policy-badge"
import { JointScreeningDisplay } from "@/components/events/joint-screening-display"
import { useSocket } from "@/contexts/socket-context"
import { formatBookingWindow } from "@/components/events/event-schedule-meta"
import { WaitlistDisplay } from "@/components/events/waitlist-display"

// Consistent icon + title + value row used throughout the sidebar card.
function InfoRow({
  icon: Icon,
  label,
  primaryColor,
  children,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  primaryColor: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3.5 sm:gap-4">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${primaryColor}18`, color: primaryColor }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 pt-0.5">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        <p className="text-base font-semibold mt-1 leading-snug break-words">{children}</p>
      </div>
    </div>
  )
}

interface ClubSettings {
  websiteSetup: {
    title: string
    isPublished: boolean
  }
  designSettings: {
    primaryColor: string
    logo: string | null
  }
}

interface Club {
  _id: string
  name: string
  logo?: string
}

function isActivelyRegistered(data: {
  isRegistered?: boolean
  registrationStatus?: string
  status?: string
  registration?: { status?: string }
}) {
  const regStatus = (data.registrationStatus || data.status || data.registration?.status || '').toLowerCase()
  if (!regStatus) return Boolean(data.isRegistered)
  if (regStatus === 'pending' || ['cancelled', 'canceled', 'refunded'].includes(regStatus)) return false
  return regStatus === 'confirmed' || Boolean(data.isRegistered)
}

function ActivityExtras({ activity, currency }: { activity: NonNullable<Event["activity"]>; currency?: string }) {
  return (
    <>
      {activity.mode === "online" && activity.onlineUrl && (
        <section className="rounded-2xl border border-border/80 bg-muted/25 px-5 py-6 sm:px-7 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Online</h2>
          <a href={activity.onlineUrl} target="_blank" rel="noopener noreferrer" className="break-all font-medium underline underline-offset-4">
            {activity.onlineUrl}
          </a>
        </section>
      )}
      {!!activity.inclusions?.length && (
        <section className="rounded-2xl border border-border/80 bg-muted/25 px-5 py-6 sm:px-7 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">What's included</h2>
          <ul className="list-disc space-y-1 pl-5">
            {activity.inclusions.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      )}
      {!!activity.addOns?.length && (
        <section className="rounded-2xl border border-border/80 bg-muted/25 px-5 py-6 sm:px-7 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Add-ons</h2>
          <ul className="space-y-2">
            {activity.addOns.map((a) => (
              <li key={a.name} className="flex justify-between gap-3 rounded-lg border border-border/60 bg-background/80 px-4 py-3">
                <span className="font-medium">{a.name}</span>
                <span className="font-semibold">{formatTierPrice(a.price, currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/** Open / closed / not-yet state for a drive's Donate button; the form itself lives in the dialog. */
function DonateCta({ event, primaryColor, onDonate }: { event: Event; primaryColor: string; onDonate: () => void }) {
  const d = event.donation ?? {}
  const now = Date.now()
  const notStarted = event.startTime && new Date(event.startTime).getTime() > now
  const ended = event.publishStatus === "closed" || (event.endTime && new Date(event.endTime).getTime() <= now)
  return (
    <div className="space-y-3">
      {event.category !== "csr-events" && (d.raisedAmount ?? 0) > 0 && (
        <p className="text-sm text-muted-foreground">
          <span className="text-xl font-bold text-foreground">{formatTierPrice(d.raisedAmount ?? 0, event.currency)}</span> raised from {d.donationCount} donations
        </p>
      )}
      {ended ? (
        <p className="rounded-lg bg-muted px-4 py-3 text-center text-sm font-medium">This drive has closed. Thank you to everyone who gave!</p>
      ) : notStarted ? (
        <p className="rounded-lg bg-muted px-4 py-3 text-center text-sm font-medium">Opens on {formatDisplayDate(event.startTime)}</p>
      ) : (
        <Button className="h-12 w-full rounded-xl text-base font-bold" style={{ backgroundColor: primaryColor, color: "white" }} onClick={onDonate}>
          Donate
        </Button>
      )}
    </div>
  )
}

function DonationDialog({ event, clubId, primaryColor, open, onOpenChange }: { event: Event; clubId: string; primaryColor: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const d = event.donation ?? {}
  // While Razorpay Checkout is up the dialog must not trap focus or close on outside clicks.
  const [locked, setLocked] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!locked) onOpenChange(o) }} modal={!locked}>
      <DialogContent
        className="flex max-w-xl flex-col gap-0 overflow-hidden p-0 sm:p-0"
        onInteractOutside={(e) => { if (locked) e.preventDefault() }}
        onEscapeKeyDown={(e) => { if (locked) e.preventDefault() }}
      >
        <DialogHeader className="space-y-1 px-4 pb-4 pt-5 pr-12 text-left sm:px-6 sm:pt-6">
          <DialogTitle className="flex items-center gap-2.5 text-xl font-bold">
            <CreditCard className="h-5 w-5" aria-hidden />
            Make a Donation
          </DialogTitle>
          <DialogDescription>{event.title}</DialogDescription>
        </DialogHeader>
        {event.category === "csr-events" ? (
          <PledgeForm clubId={clubId} eventId={event._id} donation={d} primaryColor={primaryColor} />
        ) : (
          <DonateForm
            clubId={clubId}
            eventId={event._id}
            title={event.title}
            presetAmounts={d.presetAmounts ?? []}
            minAmount={d.minAmount ?? 1}
            currency={event.currency}
            allowCustom={d.amountMode === "custom"}
            primaryColor={primaryColor}
            feeHandlingType={event.feeHandlingType}
            platformFeePercent={(event.platformFeePercent ?? 5) * (1 - (d.waiverPercent ?? 0) / 100)}
            onBusyChange={setLocked}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function EventDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const eventSlug = params.eventSlug as string

  const [loading, setLoading] = useState(true)
  const [club, setClub] = useState<Club | null>(null)
  const [settings, setSettings] = useState<ClubSettings | null>(null)
  const [event, setEvent] = useState<Event | null>(null)

  const [showVenueTierCartModal, setShowVenueTierCartModal] = useState(false)
  const [donateOpen, setDonateOpen] = useState(false)

  const { socket } = useSocket()

  useEffect(() => {
    loadData()
  }, [slug, eventSlug])

  // Sync refund policy in real-time when admin changes it mid-event
  useEffect(() => {
    if (!socket || !event?._id) return
    const handler = (payload: { eventId: string; is_refund_allowed: boolean }) => {
      if (String(payload.eventId) !== String(event._id)) return
      setEvent((prev) =>
        prev
          ? { ...prev, isRefundAllowed: payload.is_refund_allowed, is_refund_allowed: payload.is_refund_allowed }
          : prev
      )
    }
    socket.on("event:refund-policy-updated", handler)
    return () => { socket.off("event:refund-policy-updated", handler) }
  }, [socket, event?._id])

  // Resume purchase after login/register redirect
  useEffect(() => {
    const resume = searchParams.get("resumePurchase")
    if (resume !== "1" || !club?._id || !event) return
    const intent = getStoredPurchaseIntent()
    if (!intent || intent.type !== "event" || intent.clubId !== club._id || intent.eventId !== event._id) return

    const finish = () => {
      setShowVenueTierCartModal(true)
      clearStoredPurchaseIntent()
      const url = new URL(window.location.href)
      url.searchParams.delete("resumePurchase")
      window.history.replaceState({}, "", url.pathname + url.search)
    }

    apiClient.checkEventRegistration(event._id).then((checkResult) => {
      if (checkResult.success && checkResult.data) {
        const { isMember, ...registrationCheck } = checkResult.data as any
        if (isMember && isActivelyRegistered(registrationCheck)) {
          toast.error("You are already registered for this event")
          clearStoredPurchaseIntent()
          const url = new URL(window.location.href)
          url.searchParams.delete("resumePurchase")
          window.history.replaceState({}, "", url.pathname + url.search)
          return
        }
      }
      finish()
    }).catch(finish)
  }, [searchParams, club?._id, event])

  const loadData = async () => {
    try {
      setLoading(true)
      const [clubRes, settingsRes] = await Promise.all([
        apiClient.getClubById(slug, true),
        apiClient.getClubSettings(slug, true),
      ])

      if (clubRes.success && clubRes.data) setClub(clubRes.data)
      if (settingsRes.success && settingsRes.data) {
        const actual = settingsRes.data.data || settingsRes.data
        setSettings(actual)
      }

      if (clubRes.success && clubRes.data) {
        const findIn = async (includeHistory: boolean) => {
          const res = await apiClient.getPublicEvents(clubRes.data!._id, { includeHistory })
          const raw = (res.success && res.data ? res.data : []) as Event[] | { events?: Event[] }
          const list = Array.isArray(raw) ? raw : raw.events ?? []
          return list.find((e) => slugify(e.title) === eventSlug)
        }
        // The default list is upcoming + bookable only; past/inactive/closed listings (e.g. an
        // admin opening one from the dashboard) need the history list, which requires sign-in.
        const found = (await findIn(false)) ?? (await findIn(true))
        if (found?._id) {
          const fullRes = await apiClient.getPublicEventById(found._id)
          // The list response includes club-derived checkout fields such as
          // platformFeePercent. Preserve them when hydrating with event detail
          // data so public checkout always uses the club's configured fee.
          const loaded = fullRes.success && fullRes.data
            ? { ...found, ...fullRes.data, platformFeePercent: found.platformFeePercent ?? (fullRes.data as Event).platformFeePercent }
            : found
          setEvent(normalizeEventVenues(loaded))
        }
      }
    } catch (err) {
      console.error("Failed to load event", err)
      toast.error("Could not load this event. Please refresh and try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleBuyTickets = async () => {
    if (!event) return
    const { count, max } = getEventCapacity(event)
    const isFull = max != null && count >= max
    if (isFull || !isBookingWindowOpen(event)) return

    try {
      const checkResult = await apiClient.checkEventRegistration(event._id)
      if (checkResult.success && checkResult.data) {
        const { isMember, ...registrationCheck } = checkResult.data as any
        if (isMember && isActivelyRegistered(registrationCheck)) {
          toast.error("You are already registered for this event")
          return
        }
      }
    } catch (err) {
      // Best-effort pre-check; the backend re-validates on purchase.
      console.warn("Registration pre-check failed", err)
    }

    setShowVenueTierCartModal(true)
  }

  const primaryColor = settings?.designSettings?.primaryColor || "#3b82f6"
  const title = settings?.websiteSetup?.title || club?.name || ""
  const logo = settings?.designSettings?.logo || club?.logo

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  if (!event || !club) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="text-center space-y-6 max-w-md">
          <p className="text-xl font-semibold text-muted-foreground">Event not found.</p>
          <Button variant="outline" className="px-6" onClick={() => router.push(`/clubs/${slug}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Club
          </Button>
        </div>
      </div>
    )
  }

  const { count: capacityCount, max: capacityMax } = getEventCapacity(event)
  const isEventFull = capacityMax != null && capacityCount >= capacityMax
  const hasEnded = new Date(event.endTime || event.startTime).getTime() <= Date.now()
  const bookingOpen =
    isBookingWindowOpen(event) && event.isActive !== false && event.publishStatus !== "closed" && !hasEnded
  const isPaid = isEventPaid(event)
  const multiVenue = hasVenueTierMatrix(event)
  const venueDisplay = getEventVenueDisplay(event)
  const ticketRows = getEventTicketRows(event)
  const displayPrice = formatEventPriceDisplay(event, {
    fromPrefix: multiVenue,
    includeFees: true,
  })
  const bookingWindow = formatBookingWindow(event.bookingStartTime, event.bookingEndTime)
  const rewardPointsNum = Number(event.attendancePoints)
  const rewardPoints = Number.isFinite(rewardPointsNum) && rewardPointsNum > 0 ? rewardPointsNum : null
  const returnPath = `/clubs/${slug}/events/${eventSlug}`
  const isDonationDrive = event.listingType === "donation"

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b shadow-sm">
        <div className="container mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {logo && (
              <img src={logo} alt={title} className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 object-contain rounded-lg" />
            )}
            <span className="font-black text-sm sm:text-lg tracking-tight leading-tight min-w-0 break-words [overflow-wrap:anywhere] line-clamp-2">{title}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => router.push(`/clubs/${slug}`)}
              className="font-semibold px-2 sm:px-4"
            >
              <ArrowLeft className="sm:mr-1.5 h-4 w-4" />
              <span className="hidden min-[360px]:inline">Back</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground mb-6 sm:mb-10"
        >
          <Link href="/" className="inline-flex items-center hover:text-foreground transition-colors shrink-0">
            <Home className="h-4 w-4" />
          </Link>
          <span className="text-muted-foreground/60" aria-hidden>/</span>
          <Link href={`/clubs/${slug}`} className="hover:text-foreground transition-colors truncate max-w-[40vw] sm:max-w-none">
            {title}
          </Link>
          <span className="text-muted-foreground/60" aria-hidden>/</span>
          <span className="text-foreground font-medium truncate min-w-0">{event.title}</span>
        </nav>

        {/* Full-width 1080px hero banner — lazy-loaded + cached */}
        <EventImage
          eventId={event._id}
          imageVersion={event.imageVersion}
          size="full"
          priority
          directUrl={eventVariantUrl(event, "full")}
          primaryColor={primaryColor}
          alt={event.title}
          aspectClassName="aspect-[21/9]"
          className="mb-8 sm:mb-10 rounded-2xl border shadow-sm"
        />

        <div className="grid gap-8 sm:gap-10 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:items-start">
          {/* Main content */}
          <div className="min-w-0 space-y-6 sm:space-y-8 order-2 lg:order-1">
            {/* Title */}
            <header>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight leading-[1.15] text-balance">
                {event.title}
              </h1>
            </header>

            <Separator className="my-2 sm:my-0" />

            {/* Description */}
            {isDonationDrive ? (
              <section className="rounded-2xl border-2 bg-background px-5 py-6 sm:px-8 sm:py-7 space-y-3">
                <h2 className="text-lg font-semibold">About this event</h2>
                {event.description && (
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-wrap">{event.description}</p>
                )}
                <div className="pt-2 lg:hidden">
                  <DonateCta event={event} primaryColor={primaryColor} onDonate={() => setDonateOpen(true)} />
                </div>
              </section>
            ) : event.description ? (
              <section className="rounded-2xl border border-border/80 bg-muted/25 px-5 py-6 sm:px-7 sm:py-8 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                  About this event
                </h2>
                <p className="text-base sm:text-[1.0625rem] text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </p>
              </section>
            ) : null}

            {event.activity && <ActivityExtras activity={event.activity} currency={event.currency} />}

            {ticketRows.length > 0 && !isDonationDrive && (multiVenue || isPaid) && (
              <section className="rounded-2xl border border-border/80 bg-muted/25 px-5 py-6 sm:px-7 sm:py-8 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <Ticket className="h-4 w-4" />
                  Tickets
                </h2>
                <ul className="space-y-2">
                  {ticketRows.map((row, i) => (
                    <li
                      key={`${row.venue}-${row.tier}-${i}`}
                      className="flex items-start justify-between gap-3 rounded-lg bg-background/80 border border-border/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        {multiVenue && (event.venues?.length ?? 0) > 1 && (
                          <p className="text-xs text-muted-foreground">{row.venue}</p>
                        )}
                        <p className="font-semibold">{row.tier}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold" style={{ color: primaryColor }}>
                          {formatTierPrice(row.price, event.currency)}
                        </p>
                        {row.seats != null && row.seats > 0 && (
                          <p className="text-xs text-muted-foreground">{row.seats} seats</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className={`${isDonationDrive ? "order-2" : "order-1"} lg:order-2 lg:sticky lg:top-[4.5rem]`}>
            {isDonationDrive ? (
            <Card className="overflow-hidden rounded-2xl bg-muted/50 shadow-none">
              <CardContent className="p-5 sm:p-6 lg:p-7 space-y-6">
                <div className="space-y-5 sm:space-y-6">
                  {event.endTime && (
                    <InfoRow icon={Calendar} label="End date" primaryColor={primaryColor}>
                      {formatDisplayDate(event.endTime)}
                    </InfoRow>
                  )}
                  {rewardPoints != null && (
                    <InfoRow icon={Award} label="Reward points" primaryColor={primaryColor}>
                      {rewardPoints}
                    </InfoRow>
                  )}
                  {event.category === "csr-events" && !!event.donation?.items?.length && (
                    <InfoRow icon={Package} label="Items accepted for donation" primaryColor={primaryColor}>
                      {event.donation.items.map((item, i) => (
                        <span key={item.name} className="block">{toRoman(i + 1)}. {item.name}</span>
                      ))}
                    </InfoRow>
                  )}
                </div>
                <div className="hidden space-y-6 lg:block">
                  <Separator />
                  <DonateCta event={event} primaryColor={primaryColor} onDonate={() => setDonateOpen(true)} />
                </div>
              </CardContent>
            </Card>
            ) : (
            <Card className="border-2 shadow-md overflow-hidden">
              <CardContent className="p-5 sm:p-6 lg:p-7 space-y-6">
                <div className="space-y-5 sm:space-y-6">
                  {(event.eventDate || event.startTime) && (
                    <InfoRow icon={Calendar} label="Date" primaryColor={primaryColor}>
                      {formatDisplayDate(event.eventDate || event.startTime)}
                    </InfoRow>
                  )}

                  {(event.eventTime || event.startTime) && (
                    <InfoRow icon={Clock} label="Time" primaryColor={primaryColor}>
                      {event.eventTime ||
                        new Date(event.startTime).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      {event.endTime && (
                        <span>
                          {" "}– {new Date(event.endTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </InfoRow>
                  )}

                  {venueDisplay !== "—" && (
                    <InfoRow
                      icon={MapPin}
                      label={multiVenue && (event.venues?.length ?? 0) > 1 ? "Venues" : "Venue"}
                      primaryColor={primaryColor}
                    >
                      {venueDisplay}
                    </InfoRow>
                  )}

                  <JointScreeningDisplay
                    jointScreening={event.jointScreening}
                    variant="detail"
                    className="mx-0"
                  />

                  {bookingWindow && (
                    <InfoRow icon={CalendarClock} label="Booking window" primaryColor={primaryColor}>
                      {bookingWindow}
                    </InfoRow>
                  )}

                  {rewardPoints != null && (
                    <InfoRow icon={Award} label="Reward Points" primaryColor={primaryColor}>
                      {rewardPoints} <span className="text-muted-foreground">(Member Only)</span>
                    </InfoRow>
                  )}

                  <WaitlistDisplay
                    waitlist={event.waitlist}
                    variant="row"
                    primaryColor={primaryColor}
                    className="px-0.5"
                  />

                  {capacityMax != null && (
                    <InfoRow icon={Users} label="Capacity" primaryColor={primaryColor}>
                      {capacityCount} / {capacityMax} registered
                    </InfoRow>
                  )}

                  {isPaid && (
                    <div className="space-y-2">
                      <InfoRow icon={Ticket} label="Ticket Price" primaryColor={primaryColor}>
                        {displayPrice}
                      </InfoRow>
                      <div className="pl-[3.625rem]">
                        <RefundPolicyBadge eventId={event._id} source="event_detail" />
                      </div>
                    </div>
                  )}
                </div>

                <Separator className="my-1" />

                <Button
                  className="w-full h-12 sm:h-[3.25rem] text-base font-bold rounded-xl mt-1"
                  style={isEventFull || !bookingOpen ? undefined : { backgroundColor: primaryColor, color: "white" }}
                  variant={isEventFull || !bookingOpen ? "secondary" : "default"}
                  disabled={isEventFull || !bookingOpen}
                  onClick={handleBuyTickets}
                >
                  {isEventFull
                    ? "Event Full"
                    : !bookingOpen
                    ? getBookingWindowClosedLabel(event)
                    : isPaid
                    ? getEventBuyCtaLabel(event)
                    : "Register Now"}
                </Button>
              </CardContent>
            </Card>
            )}
          </aside>
        </div>
      </main>

      {isDonationDrive && (
        <DonationDialog event={event} clubId={club._id} primaryColor={primaryColor} open={donateOpen} onOpenChange={setDonateOpen} />
      )}

      {/* Modals — mount only when open to avoid render crashes from partial event payloads */}
      {showVenueTierCartModal && (
      <VenueTierCartModal
        isOpen={showVenueTierCartModal}
        onClose={() => setShowVenueTierCartModal(false)}
        event={event}
        onSuccess={() => {
          setShowVenueTierCartModal(false)
          loadData()
        }}
        onFailure={() => {}}
        onSignup={(guest) => {
          if (!club._id) return
          setShowVenueTierCartModal(false)
          const signupReturnUrl = returnPath + (returnPath.includes("?") ? "&" : "?") + "resumePurchase=1"
          setStoredPurchaseIntent({
            type: "event",
            clubId: club._id,
            slug,
            eventId: event._id,
            event,
            attendees: [{ name: guest.name, phone: `${guest.countryCode}${guest.phone}` }],
            returnPath: signupReturnUrl,
          })
          router.push(`/?tab=user-register&next=${encodeURIComponent(signupReturnUrl)}`)
        }}
      />
      )}
    </div>
  )
}
