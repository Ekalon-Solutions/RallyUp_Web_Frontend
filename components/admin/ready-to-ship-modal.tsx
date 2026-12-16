'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Loader2,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Package,
  Zap,
  DollarSign,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';

interface Courier {
  courier_company_id: number;
  courier_name: string;
  rate: number;
  etd: string;
  estimated_delivery_days?: number;
}

interface ResolvedPickupLocation {
  id: number;
  name: string;
  pinCode: string;
  city?: string;
  matchedBy: 'configured' | 'club_pincode' | 'default';
}

interface Props {
  open: boolean;
  onClose: () => void;
  orderId: string;
  orderNumber: string;
  shiprocketShipmentId?: number;
  deliveryPincode?: string;
  clubId?: string | null;
  onSuccess: (updatedOrder: any) => void;
}

/** Tomorrow as YYYY-MM-DD in the user's local timezone. */
function localTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ReadyToShipModal({
  open,
  onClose,
  orderId,
  orderNumber,
  shiprocketShipmentId,
  deliveryPincode,
  clubId,
  onSuccess,
}: Props) {
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [pickupLocation, setPickupLocation] = useState<ResolvedPickupLocation | null>(null);
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [sortBy, setSortBy] = useState<'cost' | 'speed'>('cost');
  const [selectedCourierId, setSelectedCourierId] = useState<string>('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('10:00');

  const [courierBusyAlert, setCourierBusyAlert] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    manifestUrl?: string;
    labelUrl?: string;
    awbCode?: string;
    courierName?: string;
  } | null>(null);

  const loadCouriers = useCallback(async () => {
    if (!shiprocketShipmentId) return;
    setLoadingCouriers(true);
    setCourierBusyAlert(null);
    try {
      // Pickup pin / warehouse is resolved server-side from the order's club.
      const res = await apiClient.getFulfillmentCouriers(orderId, { sort: sortBy }, clubId ?? undefined);
      if (res.success) {
        const list = (res.data as Courier[]) ?? [];
        setCouriers(list);
        const resolved = (res as { pickupLocation?: unknown }).pickupLocation as ResolvedPickupLocation | null;
        if (resolved) setPickupLocation(resolved);
        // Keep the current pick only if it is still offered; otherwise default to the first.
        setSelectedCourierId((prev) =>
          list.some((c) => String(c.courier_company_id) === prev)
            ? prev
            : list.length > 0 ? String(list[0].courier_company_id) : ''
        );
      }
    } catch {
      toast.error('Failed to load couriers');
    } finally {
      setLoadingCouriers(false);
    }
  }, [orderId, shiprocketShipmentId, sortBy, clubId]);

  useEffect(() => {
    if (!open) return;
    // Default pickup date to tomorrow
    setPickupDate(localTomorrow());
    setCouriers([]);
    setPickupLocation(null);
    setSelectedCourierId('');
    setSuccessData(null);
    setCourierBusyAlert(null);
  }, [open]);

  useEffect(() => {
    if (open) loadCouriers();
  }, [open, sortBy, loadCouriers]);

  const selectedCourier = couriers.find((c) => String(c.courier_company_id) === selectedCourierId);

  const handleSubmit = async () => {
    if (!selectedCourierId) { toast.error('Select a courier'); return; }
    if (!pickupDate) { toast.error('Select a pickup date'); return; }
    const courierId = Number(selectedCourierId);
    if (!Number.isFinite(courierId)) { toast.error('Select a courier'); return; }

    const pickupDateTime = `${pickupDate} ${pickupTime}`;

    setSubmitting(true);
    setCourierBusyAlert(null);

    try {
      const res = await apiClient.triggerReadyToShip(orderId, {
        courierId,
        pickupDate: pickupDateTime,
      }, clubId ?? undefined);

      if (res.success) {
        const data = res as { manifestUrl?: string; labelUrl?: string; awbCode?: string; courierName?: string; data?: unknown };
        setSuccessData({
          manifestUrl: data.manifestUrl,
          labelUrl: data.labelUrl,
          awbCode: data.awbCode,
          courierName: data.courierName,
        });
        toast.success(`Manifest generated — pickup via ${data.courierName}`);
        onSuccess(data.data);
      } else if ((res as { code?: string }).code === 'COURIER_BUSY') {
        // Find the next best courier
        const currentIdx = couriers.findIndex((c) => String(c.courier_company_id) === selectedCourierId);
        const next = couriers[currentIdx + 1];
        setCourierBusyAlert(
          next
            ? `${selectedCourier?.courier_name} is unavailable. Suggested alternative: ${next.courier_name} (₹${next.rate})`
            : `${selectedCourier?.courier_name} is unavailable. No alternative found — try a different date.`
        );
        if (next) setSelectedCourierId(String(next.courier_company_id));
      } else {
        toast.error(res.message || 'Fulfillment failed');
      }
    } catch {
      toast.error('Failed to trigger fulfillment');
    } finally {
      setSubmitting(false);
    }
  };

  const minDateStr = localTomorrow();

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Ready to Ship — {orderNumber}
          </DialogTitle>
          <DialogDescription>
            Select a courier and schedule a pickup. Manifest and label will be generated automatically.
          </DialogDescription>
        </DialogHeader>

        {successData ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-green-600 font-medium">
              <CheckCircle2 className="h-5 w-5" />
              Manifest Generated &amp; Pickup Scheduled
            </div>
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
              {successData.courierName && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Courier:</span>
                  <span className="font-medium">{successData.courierName}</span>
                </div>
              )}
              {successData.awbCode && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">AWB:</span>
                  <span className="font-mono">{successData.awbCode}</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {successData.labelUrl && (
                <Button asChild variant="default" size="sm" className="flex-1">
                  <a href={successData.labelUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Download Label
                  </a>
                </Button>
              )}
              {successData.manifestUrl && (
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <a href={successData.manifestUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Manifest
                  </a>
                </Button>
              )}
            </div>
            <DialogFooter>
              <Button onClick={onClose} className="w-full">Close</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-5 py-1">
            {courierBusyAlert && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                {courierBusyAlert}
              </div>
            )}

            {/* Courier sort */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Courier</Label>
                <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as 'cost' | 'speed')}>
                  <TabsList className="h-7 text-xs">
                    <TabsTrigger value="cost" className="px-2 h-6 text-xs gap-1">
                      <DollarSign className="h-3 w-3" /> Cost
                    </TabsTrigger>
                    <TabsTrigger value="speed" className="px-2 h-6 text-xs gap-1">
                      <Zap className="h-3 w-3" /> Speed
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {loadingCouriers ? (
                <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading couriers…
                </div>
              ) : couriers.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">
                  No couriers available. Check that the order is pushed to Shiprocket.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {couriers.map((c) => (
                    <button
                      key={c.courier_company_id}
                      type="button"
                      onClick={() => setSelectedCourierId(String(c.courier_company_id))}
                      className={`w-full text-left rounded-lg border p-3 text-sm transition-colors ${
                        selectedCourierId === String(c.courier_company_id)
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium flex items-center gap-2">
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          {c.courier_name}
                        </span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            ₹{c.rate}
                          </Badge>
                          {c.etd && (
                            <span className="text-xs text-muted-foreground">{c.etd}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Pickup location — bound to the club warehouse at order-create time (read-only) */}
            <div className="space-y-1.5">
              <Label>Pickup Location (Club Warehouse)</Label>
              {pickupLocation ? (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    <Package className="h-3.5 w-3.5 text-muted-foreground" />
                    {pickupLocation.name}
                    {pickupLocation.matchedBy === 'default' && (
                      <Badge variant="outline" className="text-[10px]">default</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {pickupLocation.city ? `${pickupLocation.city} · ` : ''}PIN {pickupLocation.pinCode}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Resolving warehouse from club settings…
                </p>
              )}
            </div>

            {/* Pickup date + time */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pickup-date">Pickup Date</Label>
                <Input
                  id="pickup-date"
                  type="date"
                  min={minDateStr}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pickup-time">Time Slot</Label>
                <Select value={pickupTime} onValueChange={setPickupTime}>
                  <SelectTrigger id="pickup-time">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="09:00">09:00 AM</SelectItem>
                    <SelectItem value="10:00">10:00 AM</SelectItem>
                    <SelectItem value="11:00">11:00 AM</SelectItem>
                    <SelectItem value="12:00">12:00 PM</SelectItem>
                    <SelectItem value="14:00">02:00 PM</SelectItem>
                    <SelectItem value="15:00">03:00 PM</SelectItem>
                    <SelectItem value="16:00">04:00 PM</SelectItem>
                    <SelectItem value="17:00">05:00 PM</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={submitting || !selectedCourierId || loadingCouriers}>
                {submitting ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Scheduling…</>
                ) : (
                  <><Truck className="h-4 w-4 mr-2" />Schedule Pickup</>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
