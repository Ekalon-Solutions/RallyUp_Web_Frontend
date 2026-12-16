'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, Loader2, MapPin, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiClient } from '@/lib/api';
import { GuestPhoneVerification, type GuestVerification } from '@/components/guest-phone-verification';

type SwitchTarget = {
  venueId?: string;
  venueName: string;
  tierId?: string;
  tierName?: string;
  price: number;
  seatsLeft: number;
  /** Present only for cross-event targets — same-event venue targets omit this. */
  eventId?: string;
  eventTitle?: string;
};

type SwitchableTicket = {
  eventId: string;
  eventTitle: string;
  eventStartTime?: string;
  attendeeId: string;
  attendeeName: string;
  currentVenueName: string;
  targets: SwitchTarget[];
};

type Step = 'verify' | 'tickets' | 'targets' | 'done' | 'cancelled';

export default function ClubGuestVenueSwitchPage() {
  const params = useParams();
  const clubSlug = String(params?.slug || '');

  const [step, setStep] = useState<Step>('verify');
  const [loading, setLoading] = useState(false);
  const [auth, setAuth] = useState<GuestVerification | null>(null);
  const [tickets, setTickets] = useState<SwitchableTicket[]>([]);
  const [activeTicket, setActiveTicket] = useState<SwitchableTicket | null>(null);
  const [pendingCancelTicket, setPendingCancelTicket] = useState<SwitchableTicket | null>(null);
  const [result, setResult] = useState<{ venueName?: string; tierName?: string; attendeeName: string } | null>(null);

  /** Loads the caller's tickets, then keeps only the ones the club has actually opened for switching — either to another venue on the same event, or to a different event entirely. */
  const loadSwitchableTickets = async (verification: GuestVerification) => {
    setAuth(verification);
    setLoading(true);
    try {
      const base = {
        clubSlug,
        phoneNumber: verification.phoneDigits,
        countryCode: verification.countryCode,
        guestToken: verification.guestToken,
      };

      const listed = await apiClient.listGuestRefundTickets(base);
      if (!listed.success || !listed.data) {
        toast.error(listed.error || listed.message || 'Could not fetch your tickets');
        return;
      }

      const withOptions = await Promise.all(
        (listed.data.tickets || []).map(async (t) => {
          const [venueOpts, eventOpts] = await Promise.all([
            apiClient.listGuestVenueSwitchOptions({ ...base, eventId: t.eventId, attendeeId: t.attendeeId }),
            apiClient.listGuestEventSwitchOptions({ ...base, eventId: t.eventId, attendeeId: t.attendeeId }),
          ]);

          const venueTargets: SwitchTarget[] =
            venueOpts.success && venueOpts.data ? venueOpts.data.targets : [];
          const eventTargets: SwitchTarget[] =
            eventOpts.success && eventOpts.data
              ? eventOpts.data.targets.map((x) => ({ ...x }))
              : [];

          const targets = [...venueTargets, ...eventTargets];
          if (targets.length === 0) return null;

          const currentVenueName =
            (venueOpts.success && venueOpts.data?.currentVenueName) ||
            (eventOpts.success && eventOpts.data?.currentVenueName) ||
            '';

          return {
            eventId: t.eventId,
            eventTitle: t.eventTitle,
            eventStartTime: t.eventStartTime,
            attendeeId: t.attendeeId,
            attendeeName: t.attendeeName,
            currentVenueName,
            targets,
          } as SwitchableTicket;
        })
      );

      setTickets(withOptions.filter((t): t is SwitchableTicket => t !== null));
      setStep('tickets');
    } catch (err) {
      console.error('Failed to load switch options', err);
      toast.error('Could not load your tickets. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitSwitch = async (target: SwitchTarget) => {
    if (!auth || !activeTicket) return;
    if (!target.eventId && (!target.venueId || !target.tierId)) {
      toast.error('This option is unavailable. Please choose another.');
      return;
    }
    setLoading(true);
    try {
      const base = {
        clubSlug,
        phoneNumber: auth.phoneDigits,
        countryCode: auth.countryCode,
        guestToken: auth.guestToken,
        eventId: activeTicket.eventId,
        attendeeId: activeTicket.attendeeId,
      };

      const res = target.eventId
        ? await apiClient.requestGuestEventSwitch({
            ...base,
            targetEventId: target.eventId,
            targetVenueId: target.venueId,
            targetTierId: target.tierId,
          })
        : await apiClient.requestGuestVenueSwitch({
            ...base,
            targetVenueId: target.venueId!,
            targetTierId: target.tierId!,
          });

      if (res.success && res.data) {
        setResult({
          venueName: res.data.venueName,
          tierName: res.data.tierName,
          attendeeName: res.data.attendeeName,
        });
        setStep('done');
        return;
      }
      toast.error(res.error || res.message || 'Could not switch');
    } finally {
      setLoading(false);
    }
  };

  const submitCancel = async (t: SwitchableTicket) => {
    if (!auth) return;
    setLoading(true);
    try {
      const res = await apiClient.requestGuestRefund({
        clubSlug,
        phoneNumber: auth.phoneDigits,
        countryCode: auth.countryCode,
        guestToken: auth.guestToken,
        items: [{ eventId: t.eventId, attendeeId: t.attendeeId }],
      });

      if (res.success && res.data) {
        setPendingCancelTicket(null);
        setStep('cancelled');
        return;
      }
      toast.error(res.error || res.message || 'Could not cancel this ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="public-theme flex min-h-[100dvh] flex-col bg-zinc-950 text-white overflow-x-hidden">
      <header className="flex items-center gap-2 px-4 py-4 min-w-0">
        <Ticket className="h-6 w-6 text-primary shrink-0" />
        <span className="font-semibold truncate">Change your venue</span>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 sm:px-6 pb-10">
        {step === 'verify' && (
          <GuestPhoneVerification
            heading="Change your venue"
            subheading="Enter the mobile number you used to book your ticket(s)."
            notice="Your ticket's QR code won't change — it'll keep working for entry after you switch."
            checkTicketExists={({ phoneDigits, countryCode }) =>
              apiClient
                .checkGuestTicketExists({ clubSlug, phoneNumber: phoneDigits, countryCode })
                .then((res) => Boolean(res.success && res.data?.exists))
            }
            onVerified={loadSwitchableTickets}
          />
        )}

        {step === 'tickets' && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold">Your tickets</h1>
            {loading ? (
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-zinc-400" />
            ) : tickets.length === 0 ? (
              <p className="text-sm text-zinc-400">
                None of your tickets can be moved right now. If you think this is a mistake, please
                contact the club.
              </p>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => {
                  const key = `${t.eventId}:${t.attendeeId}`;
                  const confirmingCancel = pendingCancelTicket?.attendeeId === t.attendeeId;
                  return (
                    <Card key={key} className="border-zinc-800 bg-zinc-900 p-4">
                      <p className="font-medium">{t.eventTitle}</p>
                      <p className="text-xs text-zinc-400">{t.attendeeName}</p>
                      {t.eventStartTime && (
                        <p className="text-xs text-zinc-500">
                          {new Date(t.eventStartTime).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </p>
                      )}
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
                        <MapPin className="h-3.5 w-3.5" /> Currently at {t.currentVenueName}
                      </p>

                      {confirmingCancel ? (
                        <div className="mt-3 space-y-2 rounded-md border border-red-900/50 bg-red-950/30 p-3">
                          <p className="text-xs text-zinc-300">
                            Cancel {t.attendeeName}&apos;s ticket and request a refund? This can&apos;t be undone.
                          </p>
                          <div className="flex flex-col min-[380px]:flex-row gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="flex-1 text-zinc-400 hover:text-white"
                              disabled={loading}
                              onClick={() => setPendingCancelTicket(null)}
                            >
                              No, go back
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="flex-1 bg-red-600 text-white hover:bg-red-500"
                              disabled={loading}
                              onClick={() => submitCancel(t)}
                            >
                              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Yes, cancel'}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 flex flex-col min-[380px]:flex-row gap-2">
                          <Button
                            type="button"
                            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                            disabled={loading}
                            onClick={() => {
                              setActiveTicket(t);
                              setStep('targets');
                            }}
                          >
                            Switch
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="flex-1 border-red-900/50 text-red-400 hover:bg-red-950/30 hover:text-red-300"
                            disabled={loading}
                            onClick={() => setPendingCancelTicket(t)}
                          >
                            Cancel ticket
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 'targets' && activeTicket && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-semibold">Pick a new venue</h1>
              <p className="mt-1 text-sm text-zinc-400">
                {activeTicket.attendeeName} — currently at {activeTicket.currentVenueName}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Your ticket's QR code won't change — the same one will keep working for entry.
              </p>
            </div>
            <div className="space-y-3">
              {activeTicket.targets.map((target) => (
                <Card
                  key={`${target.eventId ?? 'venue'}:${target.venueId ?? ''}:${target.tierId ?? ''}`}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-zinc-800 bg-zinc-900 p-4"
                >
                  <div className="min-w-0">
                    {target.eventTitle && <p className="text-xs text-primary break-words">{target.eventTitle}</p>}
                    <p className="font-medium break-words">{target.venueName}</p>
                    {target.tierName && <p className="text-xs text-zinc-400">{target.tierName}</p>}
                    <p className="text-xs text-zinc-500">{target.seatsLeft} seats left</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 w-full sm:w-auto shrink-0"
                    disabled={loading}
                    onClick={() => submitSwitch(target)}
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Move here'}
                  </Button>
                </Card>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-zinc-400 hover:text-white"
              disabled={loading}
              onClick={() => setStep('tickets')}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full border-red-900/50 text-red-400 hover:bg-red-950/30 hover:text-red-300"
              disabled={loading}
              onClick={() => {
                setPendingCancelTicket(activeTicket);
                setStep('tickets');
              }}
            >
              Cancel this ticket instead
            </Button>
          </div>
        )}

        {step === 'cancelled' && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            <h1 className="text-xl font-semibold">Cancellation requested</h1>
            <p className="text-sm text-zinc-400">
              Your ticket has been cancelled. We&apos;ll email you a confirmation, and your refund
              will be processed once our admin team confirms the cancellation.
            </p>
          </div>
        )}

        {step === 'done' && result && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            <h1 className="text-xl font-semibold">Venue changed</h1>
            <Card className="border-zinc-800 bg-zinc-900 p-5">
              <p className="text-xs uppercase tracking-wide text-zinc-500">Your new venue</p>
              <p className="mt-1 text-2xl font-semibold text-primary">{result.venueName}</p>
              {result.tierName && (
                <p className="mt-1 text-sm text-zinc-400">
                  {result.tierName} — {result.attendeeName}
                </p>
              )}
            </Card>
            {/* The club is not sending any confirmation message for switches, so this screen is the
                attendee's only record of the new venue — say so plainly rather than implying one is coming. */}
            <p className="text-sm text-zinc-400">
              Please take a screenshot of this screen. Your original ticket QR code still works — keep
              using it for entry, even though it shows the old venue name.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
