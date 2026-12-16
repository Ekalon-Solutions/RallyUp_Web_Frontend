"use client"

import { useAuth } from '@/contexts/auth-context'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Building2, Users, Calendar, MapPin, CreditCard, Crown, Star, Shield } from 'lucide-react'
import { apiClient } from '@/lib/api'
import { formatDisplayDate } from '@/lib/utils'
import { toast } from 'sonner'
import { useState, useMemo } from 'react'

/**
 * This gets the user's active membership for their currently active club
 * by matching the club id (from context) with membership.club_id.
 */
function getActiveClubMembershipForUser(user: any, activeClubId: string | null) {
  if (!user || user.role === 'system_owner') return null

  const memberships: any[] = Array.isArray(user.memberships) ? user.memberships : []

  const isRelevant = (m: any) => m && (m.club_id || m.club) && m.status !== 'cancelled'

  if (activeClubId) {
    const clubMemberships = memberships.filter(m => {
      if (!isRelevant(m)) return false
      const clubId = typeof m.club_id === 'string' ? m.club_id : (m.club_id?._id || (typeof m.club === 'string' ? m.club : m.club?._id))
      return String(clubId) === String(activeClubId)
    })

    if (clubMemberships.length > 0) {
      const activeUnexpiredMatch = clubMemberships.find(m => {
        const isExpiredDate = Boolean(m.end_date && new Date(m.end_date) <= new Date())
        return !isExpiredDate
      })
      return activeUnexpiredMatch || clubMemberships[0]
    }
  }

  const activeMatch = memberships.find(m => isRelevant(m) && (!m.end_date || new Date(m.end_date) > new Date()))
  return activeMatch || memberships.find(isRelevant) || null
}

/** Trusts the actual end_date over the stored `status` field, which only updates on save/cron. */
function isMembershipExpired(membership: { status?: string; start_date?: string; end_date?: string } | null | undefined): boolean {
  if (!membership || membership.status === 'cancelled') return false
  if (membership.start_date && new Date(membership.start_date) > new Date()) return false
  if (membership.end_date && new Date(membership.end_date) > new Date()) return false
  if (membership.status === 'active' && (!membership.end_date || new Date(membership.end_date) > new Date())) return false
  return Boolean(membership.status === 'expired' || (membership.end_date && new Date(membership.end_date) <= new Date()))
}

export function MembershipStatus({ showMembershipCardButton = true }: { showMembershipCardButton?: boolean } = {}) {
  const { user, activeClubId, setActiveClubId, checkAuth } = useAuth()
  const [leaving, setLeaving] = useState(false)

  // Efficiently re-select membership and club info when user or activeClubId changes
  const { activeMembership, userClub } = useMemo(() => {
    const am = getActiveClubMembershipForUser(user, activeClubId)
    // am?.club_id may be a club object or club id string
    return {
      activeMembership: am,
      userClub: (am && typeof am.club_id === 'object' && am.club_id) || null,
    }
  }, [user, activeClubId])

  const isUpcoming = Boolean(activeMembership?.start_date && new Date(activeMembership.start_date) > new Date())
  const isExpired = isMembershipExpired(activeMembership)

  const handleLeaveClub = async () => {
    if (!userClub?._id) return

    try {
      setLeaving(true)
      const response = await apiClient.leaveClub(userClub._id, activeMembership?._id)
      if (response.success) {
        toast.success(response.message || 'Successfully cancelled current membership plan')
        if (typeof window !== 'undefined') {
          localStorage.removeItem('activeClubId')
        }
        setActiveClubId(null)
        await checkAuth()
      } else {
        toast.error(response.error || response.message || 'Failed to leave club')
      }
    } catch (error: unknown) {
      toast.error((error instanceof Error && error.message) || 'An error occurred while leaving the club')
    } finally {
      setLeaving(false)
    }
  }

  const getPlanIcon = (planName?: string) => {
    if (!planName) return <Calendar className="w-4 h-4" />

    const lowerPlan = planName.toLowerCase()
    if (lowerPlan.includes('premium') || lowerPlan.includes('gold')) return <Crown className="w-4 h-4" />
    if (lowerPlan.includes('basic') || lowerPlan.includes('standard')) return <Shield className="w-4 h-4" />
    if (lowerPlan.includes('advanced') || lowerPlan.includes('pro')) return <Star className="w-4 h-4" />
    return <Calendar className="w-4 h-4" />
  }

  const getPlanBadgeVariant = (planName?: string) => {
    if (!planName) return "secondary"

    const lowerPlan = planName.toLowerCase()
    if (lowerPlan.includes('premium') || lowerPlan.includes('gold')) return "default"
    if (lowerPlan.includes('basic') || lowerPlan.includes('standard')) return "secondary"
    if (lowerPlan.includes('advanced') || lowerPlan.includes('pro')) return "outline"
    return "secondary"
  }

  const getStatusClassName = (status?: string) => {
    switch ((status || "").toLowerCase()) {
      case "active":
        return "bg-green-500 text-white hover:bg-green-600 border-transparent"
      case "expired":
        return "bg-red-500 text-white hover:bg-red-600 border-transparent"
      case "transferred":
        return "bg-yellow-400 text-black hover:bg-yellow-500 border-transparent"
      default:
        return "bg-gray-400 text-white hover:bg-gray-500 border-transparent"
    }
  }

  if (!activeMembership || !userClub) {
    return (
      <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-muted-foreground">
            <Building2 className="w-5 h-5" />
            No Club Membership
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            You are not currently a member of any club. Please contact your club admin or support to get access.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          Club Membership
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upcoming Plan Notice Banner */}
        {isUpcoming && (
          <div className="bg-blue-500/10 border border-blue-500/20 text-blue-900 dark:text-blue-100 rounded-xl p-3.5 text-sm font-medium flex items-center gap-2.5 shadow-sm">
            <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Your membership plan will start on <strong>{formatDisplayDate(activeMembership.start_date)}</strong>.</span>
          </div>
        )}

        {/* Club Info Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-foreground">{userClub.name}</h3>
            <p className="text-muted-foreground text-sm max-w-md">
              {userClub.description || 'No description available'}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge
              variant="default"
              className={
                isUpcoming
                  ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
                  : isExpired
                  ? "bg-red-100 text-red-800 hover:bg-red-200"
                  : "bg-green-100 text-green-800 hover:bg-green-200"
              }
            >
              {isUpcoming ? "Upcoming Membership" : isExpired ? "Membership Expired" : "Active Member"}
            </Badge>
            {activeMembership.membership_level_id && (
              <Badge variant={getPlanBadgeVariant(activeMembership.membership_level_id.name)} className="text-xs">
                {getPlanIcon(activeMembership.membership_level_id.name)}
                <span className="ml-1">{activeMembership.membership_level_id.name}</span>
              </Badge>
            )}
          </div>
        </div>

        {/* Membership Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-4">
            <div className="bg-background/50 rounded-lg p-4 border border-border/50">
              <h4 className="font-medium text-sm text-muted-foreground mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Membership Details
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Member since:</span>
                  <span className="font-medium">{formatDisplayDate(activeMembership.start_date)}</span>
                </div>
                {activeMembership.membership_level_id && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Plan price:</span>
                    <span className="font-medium">
                      {activeMembership.membership_level_id.currency} {activeMembership.membership_level_id.price}
                    </span>
                  </div>
                )}
                {activeMembership.end_date && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{isExpired ? "Expired on:" : "Expires:"}</span>
                    <span className={isExpired ? "font-medium text-red-600" : "font-medium"}>
                      {formatDisplayDate(activeMembership.end_date)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            <div className="bg-background/50 rounded-lg p-4 border border-border/50">
              <h4 className="font-medium text-sm text-muted-foreground mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Club Status
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Club status:</span>
                  <Badge variant="outline" className={getStatusClassName(userClub.status)}>
                    {userClub.status}
                  </Badge>
                </div>
                {activeMembership.membership_level_id && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Plan features:</span>
                    <span className="font-medium text-xs text-muted-foreground max-w-32 text-right">
                      {activeMembership.membership_level_id.description}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-border/50">
          {isExpired && (
            <Button
              variant="default"
              size="sm"
              className="flex-1 sm:flex-none font-semibold shadow bg-primary text-primary-foreground hover:bg-primary/90"
              asChild
            >
              <a href="/dashboard/user/browse-plans">
                <CreditCard className="w-4 h-4 mr-2" />
                Buy Membership Plan
              </a>
            </Button>
          )}
          {!isExpired && showMembershipCardButton && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
              asChild
            >
              <a href="/dashboard/user/membership-card">
                <CreditCard className="w-4 h-4 mr-2" />
                View Membership Card
              </a>
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                className="flex-1 sm:flex-none"
                disabled={leaving}
              >
                {leaving ? 'Leaving...' : 'Leave Club'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Leave Club</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to leave {userClub.name}? This action cannot be undone and you will lose access to all club features, events, and benefits. You will need to rejoin and pay membership fees again if you want to return.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={leaving}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleLeaveClub}
                  disabled={leaving}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {leaving ? 'Leaving...' : 'Yes, Leave Club'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}
