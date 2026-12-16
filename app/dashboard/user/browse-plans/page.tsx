"use client"

import React, { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Check, Star, CreditCard, Calendar, Users, Building2, ArrowUp, ArrowDown, Info, Loader2, AlertTriangle, UserCheck } from "lucide-react"
import { toast } from "sonner"
import { apiClient, MembershipPlan } from "@/lib/api"
import { formatDisplayDate } from "@/lib/utils"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"
import { useRequiredClubId } from "@/hooks/useRequiredClubId"
import { JoinMembershipModal } from "@/components/modals/join-membership-modal"
import { PlanDetailsModal } from "@/components/modals/plan-details-modal"
import { calculateTransactionFees, computeMembershipPlanCharge } from "@/lib/transactionFees"
import { planBenefits } from "@/lib/membershipPlanConfig"

import type { CaughtError, LooseMembership } from '@/lib/caught-error'
type PlanExtras = { club?: { platformFeePercent?: number }; bookingStartDate?: string; bookingEndDate?: string }
type MembershipView = LooseMembership & { startDate?: string; endDate?: string }

export default function BrowseMembershipPlansPage() {
  const [plans, setPlans] = useState<MembershipPlan[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isAssigning, setIsAssigning] = useState<string | null>(null)
  const [currentMembership, setCurrentMembership] = useState<any>(null)
  const [joinModalOpen, setJoinModalOpen] = useState(false)
  const [selectedPlanId, setSelectedPlanId] = useState<string | undefined>(undefined)
  const [detailsPlan, setDetailsPlan] = useState<MembershipPlan | null>(null)
  const { user, checkAuth } = useAuth()
  const clubId = useRequiredClubId()

  const [referralPhone, setReferralPhone] = useState("")
  const [referralStatus, setReferralStatus] = useState<"idle" | "checking" | "found" | "not-found" | "not-member" | "self">("idle")
  const [referralName, setReferralName] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [couponCode, setCouponCode] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [isAutoAppliedCoupon, setIsAutoAppliedCoupon] = useState(false)
  const [autoCouponRemoved, setAutoCouponRemoved] = useState(false)

  const handleValidateCoupon = async () => {
    if (!couponCode.trim() || !clubId) return
    try {
      setValidatingCoupon(true)
      const res = await apiClient.validateCoupon(couponCode.trim().toUpperCase(), {
        clubId,
        purchaseType: 'membership',
      })
      if (res.success && res.data?.coupon) {
        setAppliedCoupon(res.data.coupon)
        setIsAutoAppliedCoupon(false)
        toast.success("Coupon applied successfully!")
      } else {
        setAppliedCoupon(null)
        toast.error(res.error || res.message || "Invalid coupon code")
      }
    } catch (errRaw: unknown) {
      const err = errRaw as CaughtError
      setAppliedCoupon(null)
      toast.error(err?.message || "Failed to validate coupon")
    } finally {
      setValidatingCoupon(false)
    }
  }

  const removeCoupon = () => {
    setCouponCode("")
    setAppliedCoupon(null)
    setAutoCouponRemoved(true)
    setIsAutoAppliedCoupon(false)
  }

  useEffect(() => {
    if (!clubId || autoCouponRemoved || appliedCoupon) return
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.getHighestEligibleAutoCoupon({
          clubId,
          phone: user?.phoneNumber || undefined,
          email: user?.email || undefined,
          purchaseType: 'membership',
        })
        if (res.success && res.data?.coupon) {
          setAppliedCoupon({ ...res.data.coupon, code: res.data.coupon.code ?? '' })
          setCouponCode(res.data.coupon.code ?? '')
          setIsAutoAppliedCoupon(true)
        }
      } catch {
        // Auto-apply is best effort
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [clubId, user?.phoneNumber, user?.email, autoCouponRemoved, appliedCoupon])

  useEffect(() => {
    const digits = referralPhone.replace(/\D/g, "")
    if (digits.length === 0) {
      setReferralStatus("idle")
      setReferralName(null)
      return
    }
    if (digits.length < 8) {
      setReferralStatus("idle")
      setReferralName(null)
      return
    }
    if (digits.length !== 8) {
      setReferralStatus("idle")
      setReferralName(null)
      return
    }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setReferralStatus("checking")
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await apiClient.checkReferralPhone(digits, {
          clubId: clubId ?? undefined,
          refereePhone: user?.phoneNumber?.replace(/\D/g, ""),
        })
        if (res.success && res.data) {
          if (res.data.isSelf) {
            setReferralStatus("self")
            setReferralName(null)
          } else if (res.data.exists && res.data.isMember === false) {
            setReferralStatus("not-member")
            setReferralName(res.data.name ?? null)
          } else if (res.data.exists) {
            setReferralStatus("found")
            setReferralName(res.data.name ?? null)
          } else {
            setReferralStatus("not-found")
            setReferralName(null)
          }
        } else {
          setReferralStatus("idle")
        }
      } catch {
        setReferralStatus("idle")
      }
    }, 600)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [referralPhone, clubId, user?.phoneNumber])

  useEffect(() => {
    if (clubId) {
      setCurrentMembership(null)
      loadCurrentMembership(clubId)
      loadPlans(clubId)
    } else {
      setIsLoading(false)
      setPlans([])
      setCurrentMembership(null)
    }
  }, [clubId, user])

  const loadCurrentMembership = async (clubId: string) => {
    try {
      if (user && 'memberships' in user && user.memberships) {
        
        const clubMemberships = user.memberships.filter((m: any) => 
          String(typeof m.club_id === 'string' ? m.club_id : m.club_id?._id) === clubId && m.status === 'active'
        )
        
        let membership = null
        if (clubMemberships.length > 0) {
          membership = clubMemberships.reduce((latest: any, current: any) => {
            const latestDate = new Date(getMembershipStartDate(latest))
            const currentDate = new Date(getMembershipStartDate(current))
            return currentDate > latestDate ? current : latest
          })
        }
        
        setCurrentMembership(membership)
      }
    } catch (error) {
      console.error("Failed to resolve current membership:", error)
    }
  }

  const loadPlans = async (clubId?: string) => {
    try {
      setIsLoading(true)
      
      
      const response = await apiClient.getMembershipPlans(clubId)
      
      if (response.success && response.data) {
        const plansData = Array.isArray(response.data) ? response.data : ((response.data as any)?.data || [])
        const activePlans = plansData
          .filter((plan: any) => plan.isActive)
          .sort((a: any, b: any) => a.price - b.price)
        setPlans(activePlans)
      } else {
        toast.error(response.error || "Failed to load membership plans")
      }
    } catch (error) {
      toast.error("Failed to load membership plans")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectPlan = async (plan: MembershipPlan) => {
    if (!user?._id) {
      toast.error("Please log in to select a plan")
      return
    }
    const salesState = getPlanSalesState(plan)
    if (!salesState.isOpen) {
      if (salesState.closed && currentMembership && isMembershipExpired()) {
        toast.error("Contact Club Admin")
      } else if (salesState.closed) {
        toast.error("Membership Closed")
      } else {
        toast.error("Membership sales are not open yet for this plan")
      }
      return
    }

    setSelectedPlanId(plan._id)
    setJoinModalOpen(true)
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(price)
  }

  const formatDate = (dateString: string) => (dateString ? formatDisplayDate(dateString) : 'N/A')

  const getMembershipStartDate = (m: MembershipView) => m?.start_date ?? m?.startDate ?? ''
  const getMembershipEndDate = (m: MembershipView) => m?.end_date ?? m?.endDate ?? ''

  const formatDuration = (duration: number) => {
    if (duration === 0) return "Lifetime"
    if (duration === 1) return "1 month"
    if (duration < 12) return `${duration} months`
    const years = Math.floor(duration / 12)
    const months = duration % 12
    if (months === 0) return `${years} year${years > 1 ? 's' : ''}`
    return `${years} year${years > 1 ? 's' : ''} ${months} month${months > 1 ? 's' : ''}`
  }

  const getPlanDurationMonths = (plan: MembershipPlan & { duration_days?: number }) => {
    if (plan.duration != null && plan.duration > 0) return plan.duration
    const start = plan.planStartDate ? new Date(plan.planStartDate).getTime() : 0
    const end = plan.planEndDate ? new Date(plan.planEndDate).getTime() : 0
    if (start && end && end > start) {
      const months = Math.round((end - start) / (30.44 * 24 * 60 * 60 * 1000))
      return months > 0 ? months : 0
    }
    if (plan.duration_days != null && plan.duration_days > 0) {
      return Math.round(plan.duration_days / 30.44)
    }
    return 0
  }

  const getPlanDateRangeLabel = (plan: MembershipPlan) => {
    if (plan.planStartDate && plan.planEndDate) {
      return `${formatDate(plan.planStartDate)} – ${formatDate(plan.planEndDate)}`
    }
    return formatDuration(getPlanDurationMonths(plan))
  }

  const getMostPopularPlan = () => {
    const eligible = plans.filter((plan) => !isCurrentPlan(plan) && !isPlanDisabled(plan))
    if (eligible.length === 0) return null
    const sortedByPrice = [...eligible].sort((a: any, b: any) => a.price - b.price)
    return sortedByPrice[Math.floor(sortedByPrice.length / 2)]?._id
  }

  const isUpgradePlan = (plan: MembershipPlan) => {
    if (!currentMembership?.membership_level_id) return false
    const currentPlan = currentMembership.membership_level_id
    return plan.price > currentPlan.price
  }

  const isDowngradePlan = (plan: MembershipPlan) => {
    if (!currentMembership?.membership_level_id) return false
    const currentPlan = currentMembership.membership_level_id
    return plan.price < currentPlan.price
  }

  const isMembershipExpired = () => {
    const endDateStr = getMembershipEndDate(currentMembership)
    if (!endDateStr) return false
    const endDate = new Date(endDateStr)
    const now = new Date()
    return endDate <= now
  }

  /** What a plan costs, including the applied coupon. The join modal re-validates the coupon and
   *  computes the amount actually sent to Razorpay. */
  const getPlanCharge = (plan: MembershipPlan) => {
    const currentPlanPrice = currentMembership?.membership_level_id?.price ?? 0
    const isUpgradeEligible = Boolean(currentMembership && !isMembershipExpired())
    const platformFeePercent = Number((plan as typeof plan & PlanExtras)?.club?.platformFeePercent)
    const feePercent = Number.isFinite(platformFeePercent) ? platformFeePercent : undefined
    const charge = computeMembershipPlanCharge({
      planPrice: plan.price,
      currentPlanPrice,
      isUpgradeEligible,
      platformFeePercent: feePercent,
    })
    if (!appliedCoupon || charge.baseAmount <= 0) return charge
    const raw = appliedCoupon.discountType === 'flat'
      ? Number(appliedCoupon.discountValue)
      : (charge.baseAmount * Number(appliedCoupon.discountValue)) / 100
    const discount = Math.min(Number.isFinite(raw) ? Math.max(raw, 0) : 0, charge.baseAmount)
    return { isUpgrade: charge.isUpgrade, ...calculateTransactionFees(charge.baseAmount - discount, feePercent) }
  }

  const isCurrentPlan = (plan: MembershipPlan) => {
    if (!currentMembership?.membership_level_id) return false
    const isCurrent = currentMembership.membership_level_id._id === plan._id
    return isCurrent
  }

  const isPlanDisabled = (plan: MembershipPlan) => {
    const salesState = getPlanSalesState(plan)
    if (!salesState.isOpen) return true
    if (isCurrentPlan(plan)) {
      return true
    }
    
    const expired = isMembershipExpired()
    const isDowngrade = isDowngradePlan(plan)
    const isUpgrade = isUpgradePlan(plan)
    
    if (currentMembership && !expired) {
      const disabled = isDowngrade || !isUpgrade
      return disabled
    }
    
    return false
  }

  const getButtonText = (plan: MembershipPlan) => {
    const salesState = getPlanSalesState(plan)
    if (!salesState.isOpen) {
      return salesState.closed ? "Membership Closed" : "Unavailable"
    }
    if (isCurrentPlan(plan)) {
      return 'Your Current Plan'
    }
    
    if (currentMembership && !isMembershipExpired()) {
      if (isUpgradePlan(plan)) {
        return 'Upgrade to This Plan'
      }
      return 'Upgrade Required'
    } else {
      if (isUpgradePlan(plan)) {
        return 'Upgrade to This Plan'
      } else if (isDowngradePlan(plan)) {
        return 'Downgrade to This Plan'
      }
      return 'Purchase Plan'
    }
  }

  const getPlanSalesState = (plan: MembershipPlan) => {
    const now = Date.now()
    const planBooking = plan as typeof plan & PlanExtras
    const bookingStartMs = planBooking.bookingStartDate ? new Date(planBooking.bookingStartDate).getTime() : null
    const bookingEndMs = planBooking.bookingEndDate ? new Date(planBooking.bookingEndDate).getTime() : null
    const notStarted = Boolean(bookingStartMs && now < bookingStartMs)
    const closed = Boolean(bookingEndMs && now > bookingEndMs)
    return { isOpen: !notStarted && !closed, closed, notStarted }
  }

  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading membership plans...</p>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold">Choose Your Membership Plan</h1>
            <p className="text-lg text-muted-foreground">
              Select the perfect plan that suits your needs and unlock exclusive benefits
            </p>
          </div>

          {!clubId && !isLoading && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <Building2 className="mx-auto h-8 w-8 text-muted-foreground" />
                  <h3 className="text-lg font-semibold">Select a Club</h3>
                  <p className="text-muted-foreground">
                    Please select a club to view available membership plans.
                  </p>
                  <div className="pt-2">
                    <Button onClick={() => (window.location.href = "/splash")}>Go to Club Selection</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Display current membership info */}
          {currentMembership && (
            <Card className={`${
              isMembershipExpired() 
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
                : 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800'
            }`}>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <Check className={`w-5 h-5 ${
                      isMembershipExpired() 
                        ? 'text-red-600 dark:text-red-400' 
                        : 'text-blue-600 dark:text-blue-400'
                    }`} />
                    <p className={`${
                      isMembershipExpired() 
                        ? 'text-red-900 dark:text-red-100' 
                        : 'text-blue-900 dark:text-blue-100'
                    }`}>
                      <span className="font-semibold">
                        {isMembershipExpired() ? 'Expired Plan: ' : 'Current Plan: '}
                      </span>
                      {currentMembership.membership_level_id?.name} - {formatPrice(currentMembership.membership_level_id?.price || 0, currentMembership.membership_level_id?.currency || 'INR')}
                    </p>
                  </div>
                  <div className="text-center text-sm space-y-1">
                    {getMembershipStartDate(currentMembership) && (
                      <p className={isMembershipExpired() ? 'text-red-700 dark:text-red-300' : 'text-blue-700 dark:text-blue-300'}>
                        Member since {formatDate(getMembershipStartDate(currentMembership))}
                      </p>
                    )}
                    {isMembershipExpired() ? (
                      getMembershipEndDate(currentMembership) && (
                        <p className="text-red-700 dark:text-red-300">
                          Expired on {formatDate(getMembershipEndDate(currentMembership))}. You can now upgrade or downgrade to any plan.
                        </p>
                      )
                    ) : (
                      getMembershipEndDate(currentMembership) ? (
                        <p className="text-blue-700 dark:text-blue-300">
                          Active until {formatDate(getMembershipEndDate(currentMembership))}. You can upgrade to a higher-tier plan anytime.
                        </p>
                      ) : (
                        <p className="text-blue-700 dark:text-blue-300">
                          Active (lifetime). You can upgrade to a higher-tier plan anytime.
                        </p>
                      )
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Referral field */}
          {clubId && plans.some((p) => p.referralReward?.enabled) && (
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="referralPhone" className="text-sm font-medium">
                        Referral Mobile Number
                      </Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            Enter the registered mobile number of the member who referred you to earn them points!
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <span className="text-xs text-muted-foreground">(Optional)</span>
                    </div>
                    <div className="relative">
                      <Input
                        id="referralPhone"
                        type="tel"
                        placeholder="Enter 8-digit mobile number"
                        value={referralPhone}
                        onChange={(e) => setReferralPhone(e.target.value.replace(/\D/g, "").slice(0, 8))}
                        className={
                          referralStatus === "found" ? "border-green-500 pr-9" :
                          referralStatus === "self" || referralStatus === "not-found" || referralStatus === "not-member" ? "border-amber-400 pr-9" :
                          "pr-9"
                        }
                        maxLength={8}
                        inputMode="numeric"
                        pattern="[0-9]{8}"
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                        {referralStatus === "checking" && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                        {referralStatus === "found" && <UserCheck className="w-4 h-4 text-green-600" />}
                        {(referralStatus === "not-found" || referralStatus === "self" || referralStatus === "not-member") && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                      </div>
                    </div>

                    {referralStatus === "found" && referralName && (
                      <p className="text-xs text-green-600 font-medium">
                        ✓ Referral confirmed — {referralName} will earn points when you subscribe!
                      </p>
                    )}
                    {referralStatus === "found" && !referralName && (
                      <p className="text-xs text-green-600 font-medium">
                        ✓ Referral confirmed — your friend will earn points when you subscribe!
                      </p>
                    )}
                    {referralStatus === "not-found" && (
                      <p className="text-xs text-amber-600">
                        Member not found. Please check the number to ensure your friend gets their points.
                      </p>
                    )}
                    {referralStatus === "not-member" && (
                      <p className="text-xs text-amber-600">
                        {referralName ? `${referralName} is registered but not an active member of this club.` : "This number is not an active member of this club."}
                      </p>
                    )}
                    {referralStatus === "self" && (
                      <p className="text-xs text-destructive font-medium">
                        You cannot refer yourself.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Coupon field */}
          {clubId && (
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="membershipCoupon" className="text-sm font-medium">
                        Coupon or Promo Code
                      </Label>
                      <span className="text-xs text-muted-foreground">(Optional)</span>
                    </div>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-green-500/10 border border-green-500/30">
                        <div className="truncate">
                          <p className="text-sm font-semibold text-green-700 dark:text-green-300">{appliedCoupon.name || appliedCoupon.code}</p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            {appliedCoupon.code}{isAutoAppliedCoupon ? " · Auto-applied" : " · Applied"} · {appliedCoupon.discountType === 'flat' ? `₹${appliedCoupon.discountValue} Off` : `${appliedCoupon.discountValue}% Off`}
                          </p>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={removeCoupon} className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-100">
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          id="membershipCoupon"
                          type="text"
                          placeholder="Enter coupon code (e.g. RENEWAL50)"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              void handleValidateCoupon()
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleValidateCoupon()}
                          disabled={validatingCoupon || !couponCode.trim()}
                        >
                          {validatingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {clubId && plans.length === 0 && !isLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <CreditCard className="mx-auto h-8 w-8 text-muted-foreground" />
                  <h3 className="text-lg font-semibold">No Plans Available</h3>
                  <p className="text-muted-foreground">
                    There are currently no membership plans available for this club. Please check back later.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : clubId && plans.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan) => {
                const isPopular = plan._id === getMostPopularPlan()
                const isUpgrade = isUpgradePlan(plan)
                const isDowngrade = isDowngradePlan(plan)
                const isCurrent = isCurrentPlan(plan)
                const isDisabled = isPlanDisabled(plan)
                const buttonText = getButtonText(plan)
                const salesState = getPlanSalesState(plan)
                const benefits = planBenefits(plan)
                
                return (
                  <Card 
                    key={plan._id} 
                    className={`relative ${
                      isCurrent 
                        ? 'border-green-500 shadow-md' 
                        : isPopular 
                        ? 'border-primary shadow-lg' 
                        : isDisabled
                        ? 'opacity-60'
                        : ''
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge variant="default" className="bg-green-600 text-white">
                          <Check className="w-3 h-3 mr-1" />
                          Current Plan
                        </Badge>
                      </div>
                    )}
                    {!isCurrent && isPopular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge variant="default" className="bg-primary text-primary-foreground">
                          <Star className="w-3 h-3 mr-1" />
                          Most Popular
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center pb-2">
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      {!salesState.isOpen && (
                        <div className="pt-1">
                          <Badge variant="secondary">
                            {salesState.closed ? "Membership Closed" : "Unavailable"}
                          </Badge>
                        </div>
                      )}
                      <CardDescription className="text-sm">
                        {plan.description}
                      </CardDescription>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="text-center">
                        <div className="text-3xl font-bold">
                          {formatPrice(getPlanCharge(plan).finalAmount, plan.currency)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {getPlanCharge(plan).isUpgrade ? 'Upgrade price, ' : ''}all-inclusive
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {getPlanDateRangeLabel(plan)}
                        </div>
                      </div>

                      {benefits.length > 0 && (
                        <ul className="space-y-1.5 text-sm text-muted-foreground text-left">
                          {benefits.slice(0, 4).map((b) => (
                            <li key={b.key} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                              <span className="leading-snug">{b.title}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <Button 
                        className="w-full" 
                        variant={isCurrent ? "outline" : isPopular ? "default" : "outline"}
                        onClick={() => handleSelectPlan(plan)}
                        disabled={isAssigning === plan._id || isDisabled}
                      >
                        {isCurrent ? (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            Your Current Plan
                          </>
                        ) : isAssigning === plan._id ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                            {isUpgrade ? 'Upgrading...' : isDowngrade ? 'Downgrading...' : 'Selecting...'}
                          </>
                        ) : isUpgrade ? (
                          <>
                            <ArrowUp className="w-4 h-4 mr-2" />
                            {buttonText}
                          </>
                        ) : isDowngrade ? (
                          <>
                            <ArrowDown className="w-4 h-4 mr-2" />
                            {buttonText}
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            {buttonText}
                          </>
                        )}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setDetailsPlan(plan)}
                        className="inline-flex w-full items-center justify-center gap-1 text-sm font-semibold text-primary hover:underline"
                      >
                        View Plan Details
                      </button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : null}

          <PlanDetailsModal
            open={Boolean(detailsPlan)}
            onOpenChange={(open) => { if (!open) setDetailsPlan(null) }}
            plan={detailsPlan}
            displayPrice={detailsPlan ? getPlanCharge(detailsPlan).finalAmount : undefined}
          />

          {joinModalOpen && clubId && (
            <JoinMembershipModal
              open={joinModalOpen}
              onOpenChange={setJoinModalOpen}
              clubId={clubId}
              plans={plans as any}
              initialPlanId={selectedPlanId}
              initialReferralPhone={referralStatus === "found" ? referralPhone : undefined}
              initialCoupon={appliedCoupon?.code || undefined}
              mode={currentMembership ? "upgrade" : "subscribe"}
              isDashboard={true}
            />
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
