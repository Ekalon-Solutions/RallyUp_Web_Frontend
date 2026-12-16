'use client'

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

interface RefundEstimate {
  eligible: boolean
  cutoff: string | null
  estimatedRefund: number
  currency: string
  breakdown?: {
    grossPaid?: number
    taxesExcluded?: number
    platformFeesExcluded?: number
    paymentGatewayFeesExcluded?: number
    ticketPriceBase?: number
    earlyBirdDiscountAmt?: number
    couponDiscount?: number
    pointsDiscount?: number
  } | null
}

interface RefundConfirmationModalProps {
  estimate: RefundEstimate
  sourceType: 'event_ticket' | 'store_order'
  loading: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function RefundConfirmationModal({
  estimate,
  sourceType,
  loading,
  error,
  onConfirm,
  onCancel
}: RefundConfirmationModalProps) {
  const { estimatedRefund, currency, breakdown } = estimate

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="flex w-[calc(100vw-1.5rem)] max-w-md sm:max-w-lg max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
        <DialogHeader className="text-left pr-8">
          <DialogTitle>Confirm Refund Request</DialogTitle>
          <DialogDescription>
            Review the refund breakdown before confirming
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-3">
            {(breakdown?.ticketPriceBase ?? 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span>Ticket Price:</span>
                <span>{currency} {(breakdown!.ticketPriceBase!).toFixed(2)}</span>
              </div>
            )}
            {(breakdown?.earlyBirdDiscountAmt ?? 0) > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Early Bird Discount:</span>
                <span>- {currency} {(breakdown!.earlyBirdDiscountAmt!).toFixed(2)}</span>
              </div>
            )}
            {(breakdown?.couponDiscount ?? 0) > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Coupon Discount:</span>
                <span>- {currency} {(breakdown!.couponDiscount!).toFixed(2)}</span>
              </div>
            )}
            {(breakdown?.pointsDiscount ?? 0) > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Points Discount:</span>
                <span>- {currency} {(breakdown!.pointsDiscount!).toFixed(2)}</span>
              </div>
            )}

            <div className={`flex justify-between text-sm font-semibold ${(breakdown?.earlyBirdDiscountAmt ?? 0) > 0 || (breakdown?.couponDiscount ?? 0) > 0 || (breakdown?.pointsDiscount ?? 0) > 0 ? 'pt-2 border-t border-border' : ''}`}>
              <span>Amount Paid:</span>
              <span>{currency} {(breakdown?.grossPaid ?? 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-sm text-destructive">
              <span>Platform Fees (excluded):</span>
              <span>- {currency} {(breakdown?.platformFeesExcluded ?? 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-sm text-destructive">
              <span>Payment Gateway Fees (excluded):</span>
              <span>- {currency} {(breakdown?.paymentGatewayFeesExcluded ?? 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-sm text-destructive">
              <span>Taxes (excluded):</span>
              <span>- {currency} {(breakdown?.taxesExcluded ?? 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between pt-3 border-t-2 border-border">
              <span className="font-bold">Estimated Refund:</span>
              <span className="font-bold text-green-600 dark:text-green-500">
                {currency} {(estimatedRefund ?? 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg p-4">
            <div className="flex gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200 space-y-2">
                <p>
                  {sourceType === 'event_ticket'
                    ? 'The selected ticket will be cancelled and the refund will be processed in 5-7 working days excluding the platform fees, payment gateway fees and taxes. Other tickets in your registration will remain active.'
                    : 'Your order will be cancelled and the refund will be processed in 5-7 working days excluding the platform fees, payment gateway fees and taxes.'}
                </p>
                <p className="text-xs">
                  Please refer to the refund policy for more details.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} disabled={loading} variant="outline" className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={loading || !estimate.eligible} variant="destructive" className="w-full sm:w-auto">
            {loading ? 'Processing...' : 'Confirm Refund Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
