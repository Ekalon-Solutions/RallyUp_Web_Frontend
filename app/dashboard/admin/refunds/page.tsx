'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { DashboardLayout } from '@/components/dashboard-layout'
import { ProtectedRoute } from '@/components/protected-route'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RefundDetailsModal } from '@/components/modals/refund-details-modal'
import { apiClient } from '@/lib/api'
import { ChevronLeft, ChevronRight, Eye, CheckCircle, BarChart3 } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useRequiredClubId } from '@/hooks/useRequiredClubId'
import { useClubFeatures } from '@/hooks/useClubFeatures'
import { useAdminModulePermission } from '@/hooks/useAdminModulePermission'

interface RefundRequest {
  _id: string
  sourceType: 'event_ticket' | 'store_order'
  user?: {
    first_name: string
    last_name: string
    email: string
    phoneNumber: string
  }
  guestName?: string
  guestPhone?: string
  guestEmail?: string
  eventId?: {
    title: string
    startTime: string
    venue?: string
  }
  orderId?: {
    orderNumber: string
    total: number
  }
  currency: string
  estimatedRefund: number
  breakdown: {
    grossPaid: number
    taxesExcluded: number
    platformFeesExcluded: number
    paymentGatewayFeesExcluded: number
  }
  status: 'requested' | 'processed' | 'rejected'
  requestedAt: string
  processedAt?: string
  adminNotes?: string
}

function RefundsPageInner() {
  const { user } = useAuth()
  const clubId = useRequiredClubId()
  const router = useRouter()
  const searchParams = useSearchParams()

  const urlTab = searchParams.get('tab')
  const validTabs = new Set(['requests', 'rules'])
  const [activeTab, setActiveTab] = useState(
    urlTab && validTabs.has(urlTab) && urlTab !== 'rules' ? urlTab : 'requests'
  )

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', tab)
    params.delete('eventId')
    params.delete('eventTitle')
    router.replace(`/dashboard/admin/refunds?${params.toString()}`)
  }
  const [refunds, setRefunds] = useState<RefundRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const eventIdFilter = searchParams.get('eventId') || ''
  const eventTitleFilter = searchParams.get('eventTitle') || ''
  const clearEventFilter = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('eventId')
    params.delete('eventTitle')
    router.replace(`/dashboard/admin/refunds?${params.toString()}`)
  }
  const [selectedRefund, setSelectedRefund] = useState<RefundRequest | null>(null)
  const [recalculated, setRecalculated] = useState<{ recalculatedRefund: number; percentage: number; differs: boolean } | null>(null)
  const [policyText, setPolicyText] = useState('')
  const [policyTextSaving, setPolicyTextSaving] = useState(false)
  const [grandfatherPurchasedRefunds, setGrandfatherPurchasedRefunds] = useState(true)
  const [grandfatherSaving, setGrandfatherSaving] = useState(false)
  const [policyAnalytics, setPolicyAnalytics] = useState<{
    totalOpens: number
    periodDays: number
    topEvents: Array<{ eventId: string; count: number; eventTitle?: string }>
    bySource: Array<{ source: string; count: number }>
  } | null>(null)
  const [policyAnalyticsLoading, setPolicyAnalyticsLoading] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    setPage(1)
  }, [statusFilter, debouncedSearch, eventIdFilter])

  useEffect(() => {
    fetchRefunds()
  }, [page, statusFilter, clubId, debouncedSearch, eventIdFilter])

  useEffect(() => {
    if (!clubId) return
    const loadPolicyMeta = async () => {
      setPolicyAnalyticsLoading(true)
      try {
        const [textRes, analyticsRes] = await Promise.all([
          apiClient.getRefundPolicyText(clubId),
          apiClient.getRefundPolicyModalAnalytics({ clubId, days: 30 }),
        ])
        if (textRes.success && textRes.data) {
          setPolicyText(textRes.data.customCancellationText || '')
          setGrandfatherPurchasedRefunds(textRes.data.grandfatherPurchasedRefunds !== false)
        }
        if (analyticsRes.success && analyticsRes.data) {
          setPolicyAnalytics(analyticsRes.data)
        }
      } catch {
        toast.error('Failed to load refund policy details')
      } finally {
        setPolicyAnalyticsLoading(false)
      }
    }
    loadPolicyMeta()
  }, [clubId])

  useEffect(() => {
    if (!selectedRefund || selectedRefund.status !== 'requested') {
      setRecalculated(null)
      return
    }
    let cancelled = false
    const fetchRecalc = async () => {
      try {
        const res = await apiClient.getRefundRecalculate(selectedRefund._id, clubId ?? undefined)
        if (!cancelled && res.success && res.data?.differs) {
          setRecalculated({
            recalculatedRefund: res.data.recalculatedRefund,
            percentage: res.data.percentage,
            differs: res.data.differs
          })
        } else if (!cancelled) {
          setRecalculated(null)
        }
      } catch {
        if (!cancelled) setRecalculated(null)
      }
    }
    fetchRecalc()
    return () => { cancelled = true }
  }, [selectedRefund?._id, selectedRefund?.status, clubId])

  const saveGrandfathering = async (enabled: boolean) => {
    if (!clubId) return
    const previous = grandfatherPurchasedRefunds
    setGrandfatherPurchasedRefunds(enabled)
    try {
      setGrandfatherSaving(true)
      const res = await apiClient.updateRefundGrandfathering(clubId, enabled)
      if (res.success) {
        toast.success('Refund grandfathering preference saved')
      } else {
        setGrandfatherPurchasedRefunds(previous)
        toast.error(res.message || res.error || 'Failed to update grandfathering setting')
      }
    } catch {
      setGrandfatherPurchasedRefunds(previous)
      toast.error('Failed to update grandfathering setting')
    } finally {
      setGrandfatherSaving(false)
    }
  }

  const savePolicyText = async () => {
    if (!clubId) return
    try {
      setPolicyTextSaving(true)
      const res = await apiClient.updateRefundPolicyText(clubId, policyText)
      if (res.success) {
        toast.success('Cancellation policy text saved')
      } else {
        toast.error(res.message || res.error || 'Failed to save policy text')
      }
    } catch {
      toast.error('Failed to save policy text')
    } finally {
      setPolicyTextSaving(false)
    }
  }

  const fetchRefunds = async () => {
    try {
      setLoading(true)
      const res = await apiClient.listRefundsAdmin({
        page,
        limit: 20,
        status: statusFilter,
        ...(clubId ? { clubId } : {}),
        ...(eventIdFilter ? { eventId: eventIdFilter } : {}),
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      })

      if (res.success && res.data) {
        setRefunds(res.data.refunds)
        setTotalPages(res.data.pagination.totalPages)
      } else {
        toast.error(res.message || res.error || 'Failed to fetch refunds')
      }
    } catch (err) {
      console.error('Failed to fetch refunds:', err)
      toast.error('Failed to fetch refunds')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkProcessed = async (refundId: string, adminNotes: string) => {
    try {
      const res = await apiClient.markRefundProcessed(refundId, adminNotes, clubId ?? undefined)

      if (res.success) {
        toast.success('Refund marked as processed')
        fetchRefunds()
        setSelectedRefund(null)
        setRecalculated(null)
      } else {
        toast.error(res.message || res.error || 'Failed to process refund')
      }
    } catch (err) {
      toast.error('Failed to process refund')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'requested':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Requested</Badge>
      case 'processed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Refund Processed</Badge>
      case 'rejected':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Refund Requests</h1>
          <p className="text-muted-foreground">Manage and process refund requests</p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="requests">Refund Requests</TabsTrigger>
            <TabsTrigger value="rules">Policy Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="rules" className="mt-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Policy modal engagement
                </CardTitle>
                <CardDescription>
                  How often members opened the refund policy modal before purchasing (last 30 days).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {policyAnalyticsLoading ? (
                  <p className="text-sm text-muted-foreground">Loading analytics…</p>
                ) : policyAnalytics ? (
                  <div className="space-y-4">
                    <p className="text-3xl font-bold">{policyAnalytics.totalOpens}</p>
                    <p className="text-sm text-muted-foreground">Total policy modal opens</p>
                    {policyAnalytics.bySource?.length > 0 && (
                      <ul className="text-sm space-y-1">
                        {policyAnalytics.bySource.map((s) => (
                          <li key={s.source} className="flex justify-between max-w-xs">
                            <span className="capitalize">{s.source.replace('_', ' ')}</span>
                            <span className="font-medium">{s.count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {policyAnalytics.topEvents?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                          Top events
                        </p>
                        <ul className="text-sm space-y-1">
                          {policyAnalytics.topEvents.slice(0, 5).map((e) => (
                            <li key={e.eventId} className="flex justify-between gap-4">
                              <span className="truncate">{e.eventTitle || e.eventId}</span>
                              <span className="font-medium shrink-0">{e.count}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No data yet.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mid-event refund grandfathering</CardTitle>
                <CardDescription>
                  When an admin disables refunds on a live event, members who purchased while refunds
                  were allowed may still cancel if this setting is enabled.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="space-y-1">
                    <Label htmlFor="grandfather-refunds">Grandfather purchased refunds</Label>
                    <p className="text-sm text-muted-foreground">
                      Protect ticket holders who bought under the previous refundable terms.
                    </p>
                  </div>
                  <Switch
                    id="grandfather-refunds"
                    checked={grandfatherPurchasedRefunds}
                    disabled={grandfatherSaving}
                    onCheckedChange={saveGrandfathering}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Club cancellation policy (member-facing)</CardTitle>
                <CardDescription>
                  Custom text shown in the refund policy modal. Leave empty to use the Wingman Pro standard template.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={policyText}
                  onChange={(e) => setPolicyText(e.target.value)}
                  placeholder="Describe your club's cancellation and refund terms for ticket buyers…"
                  rows={6}
                  maxLength={8000}
                />
                <Button onClick={savePolicyText} disabled={policyTextSaving}>
                  {policyTextSaving ? 'Saving…' : 'Save policy text'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="requests" className="mt-4">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Refunds</CardTitle>
                <CardDescription>View and manage all refund requests</CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search event, member or order…"
                className="w-full sm:w-[240px]"
              />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="requested">Requested</SelectItem>
                  <SelectItem value="processed">Processed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              </div>
            </div>
            {eventIdFilter && (
              <div className="mt-2">
                <Badge variant="secondary" className="gap-1 pr-1">
                  Event: {eventTitleFilter || refunds.find((r) => typeof r.eventId === 'object' && r.eventId)?.eventId?.title || eventIdFilter}
                  <button type="button" onClick={clearEventFilter} aria-label="Clear event filter" className="ml-1 rounded-sm px-1 hover:bg-muted">×</button>
                </Badge>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : refunds.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No refund requests found
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Event / Order</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Refund</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {refunds.map((refund) => (
                        <TableRow key={refund._id}>
                          <TableCell className="text-sm">
                            {new Date(refund.requestedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {refund.user
                                ? `${refund.user.first_name} ${refund.user.last_name}`
                                : (refund.guestName || 'Guest')}
                              {!refund.user && (
                                <Badge variant="outline" className="ml-2 text-[10px]">Guest</Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {refund.user ? refund.user.email : (refund.guestPhone || '')}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            {refund.sourceType === 'event_ticket' ? 'Event Ticket' : 'Store Order'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {refund.sourceType === 'event_ticket' ? (
                              refund.eventId && typeof refund.eventId === 'object' && refund.eventId.title ? (
                                <div className="space-y-0.5">
                                  <div className="font-medium">{refund.eventId.title}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {new Date(refund.eventId.startTime).toLocaleString(undefined, {
                                      dateStyle: 'medium',
                                      timeStyle: 'short'
                                    })}
                                  </div>
                                  {refund.eventId.venue && (
                                    <div className="text-xs text-muted-foreground">{refund.eventId.venue}</div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">Event details unavailable</span>
                              )
                            ) : (
                              <>#{refund.orderId?.orderNumber ?? '—'}</>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {refund.currency} {refund.breakdown.grossPaid.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right text-sm font-semibold text-green-600">
                            {refund.currency} {refund.estimatedRefund.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1 items-start">
                              {getStatusBadge(refund.status)}
                              {refund.status === 'requested' && refund.adminNotes?.includes('GATEWAY REFUND FAILED') && (
                                <Badge variant="destructive" className="text-[10px]" title={refund.adminNotes}>Gateway failed — retry needed</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {refund.status === 'requested' && (
                                <Button
                                  onClick={() => setSelectedRefund(refund)}
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  Process
                                </Button>
                              )}
                              <Button
                                onClick={() => setSelectedRefund(refund)}
                                size="sm"
                                variant="outline"
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      variant="outline"
                      size="sm"
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      variant="outline"
                      size="sm"
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
          </TabsContent>
        </Tabs>
      </div>

      <RefundDetailsModal
        refund={selectedRefund}
        recalculated={recalculated}
        onClose={() => { setSelectedRefund(null); setRecalculated(null) }}
        onMarkProcessed={handleMarkProcessed}
      />
    </DashboardLayout>
  )
}

function RefundsAccessGate() {
  const clubId = useRequiredClubId()
  const { isEnabled, loading } = useClubFeatures(clubId ?? null)
  const access = useAdminModulePermission('refunds')
  if (!access.canView || (!loading && !isEnabled('refunds'))) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Refunds are not available for your account or club.</p>
      </DashboardLayout>
    )
  }
  return <RefundsPageInner />
}

export default function RefundsPage() {
  return (
    <ProtectedRoute requireAdmin>
      <Suspense>
        <RefundsAccessGate />
      </Suspense>
    </ProtectedRoute>
  )
}
