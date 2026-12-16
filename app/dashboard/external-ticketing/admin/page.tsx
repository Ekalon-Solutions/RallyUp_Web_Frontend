"use client"

import React, { useEffect, useState } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { apiClient, ExternalTicketRequest, Event } from '@/lib/api'
import { useAuth } from '@/contexts/auth-context'
import { toast } from 'sonner'
import { triggerBlobDownload, formatDisplayDate } from '@/lib/utils'
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Pause, 
  UserX,
  Download,
  Filter,
  RefreshCw,
  CheckSquare,
  Square
} from 'lucide-react'
import { ProtectedRoute } from '@/components/protected-route'
import { Label } from '@/components/ui/label'
import { useRequiredClubId } from '@/hooks/useRequiredClubId'
import { useClubFeatures } from '@/hooks/useClubFeatures'
import { isFeatureEnabled } from '@/lib/clubFeatures'
import { LockedFeaturePage } from '@/components/feature-gate'

// Radix Select rejects value=""; use a sentinel for the "all" option.
const ALL = '__all__'
const fromSelect = (v: string) => (v === ALL ? '' : v)

const STATUS_OPTIONS = [
  { value: ALL, label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'on_hold', label: 'Event Rescheduled (On Hold)' },
  { value: 'cancelled_by_member', label: 'Cancelled by Member' },
  { value: 'unfulfilled', label: 'Unfulfilled' }
] as const

const STATUS_COLORS: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  fulfilled: { 
    bg: 'bg-green-100', 
    text: 'text-green-800', 
    icon: <CheckCircle className="w-3 h-3 mr-1" />
  },
  rejected: { 
    bg: 'bg-red-100', 
    text: 'text-red-800', 
    icon: <XCircle className="w-3 h-3 mr-1" />
  },
  on_hold: { 
    bg: 'bg-yellow-100', 
    text: 'text-yellow-800', 
    icon: <Pause className="w-3 h-3 mr-1" />
  },
  pending: { 
    bg: 'bg-blue-100', 
    text: 'text-blue-800', 
    icon: <Clock className="w-3 h-3 mr-1" />
  },
  cancelled_by_member: { 
    bg: 'bg-gray-100', 
    text: 'text-gray-800', 
    icon: <UserX className="w-3 h-3 mr-1" />
  },
  unfulfilled: { 
    bg: 'bg-orange-100', 
    text: 'text-orange-800', 
    icon: <Clock className="w-3 h-3 mr-1" />
  }
}

export default function AdminExternalTicketsPage() {
  const { user, isAdmin } = useAuth()
  const clubId = useRequiredClubId()
  const { config: clubFeatureConfig } = useClubFeatures(clubId ?? null)
  const [requests, setRequests] = useState<ExternalTicketRequest[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const canExport = isFeatureEnabled(clubFeatureConfig, 'reporting')
  const [bulkUpdating, setBulkUpdating] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [fixtureFilter, setFixtureFilter] = useState<string>('')
  const [competitionFilter, setCompetitionFilter] = useState<string>('')
  
  // Get unique competitions from requests
  const uniqueCompetitions = Array.from(new Set(
    requests
      .map(r => r.competition)
      .filter((c): c is string => !!c)
  )).sort()

  useEffect(() => {
    if (clubId && isAdmin) {
      fetchRequests()
      fetchEvents()
    }
  }, [clubId, isAdmin, statusFilter, fixtureFilter, competitionFilter])

  const fetchRequests = async () => {
    if (!clubId) return
    try {
      setLoading(true)
      const resp = await apiClient.listExternalTicketRequestsForClub(clubId, { 
        limit: 500,
        status: statusFilter || undefined,
        fixtureId: fixtureFilter || undefined,
        competition: competitionFilter || undefined
      })
      
      if (resp.success && resp.data) {
        const payload = resp.data as ExternalTicketRequest[] | { data?: ExternalTicketRequest[] }
        const arr = Array.isArray(payload) ? payload : (payload.data || payload)
        if (Array.isArray(arr)) {
          setRequests(arr)
          // Clear selections when data changes
          setSelectedIds(new Set())
        } else {
          toast.error('Failed to load requests')
        }
      } else {
        toast.error('Failed to load requests')
      }
    } catch (error: unknown) {
      toast.error('Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  const fetchEvents = async () => {
    if (!clubId) return
    try {
      const resp = await apiClient.getEventsByClub(clubId)
      if (resp.success && resp.data) {
        setEvents(resp.data || [])
      }
    } catch (error) {
      // Silently fail - events are optional for filtering
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(requests.map(r => r._id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds)
    if (checked) {
      newSelected.add(id)
    } else {
      newSelected.delete(id)
    }
    setSelectedIds(newSelected)
  }

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedIds.size === 0) {
      toast.error('Please select at least one request')
      return
    }

    try {
      setBulkUpdating(true)
      const resp = await apiClient.bulkUpdateExternalTicketRequestStatus(
        Array.from(selectedIds),
        status as ExternalTicketRequest['status']
      )
      
      if (resp.success) {
        toast.success(`Updated ${selectedIds.size} request(s) status`)
        setSelectedIds(new Set())
        fetchRequests()
      } else {
        toast.error('Failed to update requests')
      }
    } catch (error: unknown) {
      toast.error('Failed to update requests')
    } finally {
      setBulkUpdating(false)
    }
  }

  const handleExport = async (format: 'csv' | 'xlsx' = 'xlsx') => {
    if (!clubId) {
      toast.error('Missing club id')
      return
    }
    if (!canExport) {
      toast.error('Export requires the Reporting add-on')
      return
    }
    
    try {
      setExporting(true)
      const result = await apiClient.exportExternalTicketRequests(clubId, {
        status: statusFilter || undefined,
        fixtureId: fixtureFilter || undefined,
        competition: competitionFilter || undefined,
        format
      })
      
      if (!result.success) throw new Error(result.error || 'Export failed')
      const blob = result.blob as Blob | undefined
      if (!blob) throw new Error('No file returned')
      
      const filename = result.filename || `external_ticket_requests_${clubId}_${Date.now()}.${format}`
      triggerBlobDownload(blob, filename)
      toast.success('Download started')
    } catch (err: unknown) {
      toast.error('Failed to export requests')
    } finally {
      setExporting(false)
    }
  }

  const formatDate = (dateString: string) => formatDisplayDate(dateString)

  const getStatusBadge = (status: string) => {
    const config = STATUS_COLORS[status] || STATUS_COLORS.pending
    const displayStatus = STATUS_OPTIONS.find(opt => opt.value === status)?.label || status
    return (
      <Badge className={`${config.bg} ${config.text}`}>
        {config.icon}
        {displayStatus}
      </Badge>
    )
  }

  const allSelected = requests.length > 0 && selectedIds.size === requests.length
  const someSelected = selectedIds.size > 0 && selectedIds.size < requests.length

  if (!clubId || !isAdmin) {
    return (
      <ProtectedRoute requireAdmin={true}>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="text-center py-8">
              <h3 className="text-lg font-medium text-gray-900">Access Denied</h3>
              <p className="text-gray-500">You need admin privileges to access this page.</p>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (!isFeatureEnabled(clubFeatureConfig, 'external_ticketing')) {
    return (
      <ProtectedRoute requireAdmin={true}>
        <DashboardLayout>
          <LockedFeaturePage
            featureKey="external_ticketing"
            featureLabel="External Ticketing"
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
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">External Ticket Requests - Admin</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Manage all ticket applications with filters and bulk actions
              </p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <Button 
                variant="outline" 
                onClick={() => handleExport('csv')} 
                disabled={exporting || !canExport}
              >
                <Download className="w-4 h-4 mr-2" />
                {exporting ? 'Exporting…' : 'Export CSV'}
              </Button>
              <Button 
                variant="default" 
                onClick={() => handleExport('xlsx')} 
                disabled={exporting || !canExport}
              >
                <Download className="w-4 h-4 mr-2" />
                {exporting ? 'Exporting…' : 'Export XLSX'}
              </Button>
            </div>
          </div>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filters
              </CardTitle>
              <CardDescription>
                Filter requests by status, fixture, or competition
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status-filter">Approval Status</Label>
                  <Select value={statusFilter || ALL} onValueChange={(v) => setStatusFilter(fromSelect(v))}>
                    <SelectTrigger id="status-filter">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fixture-filter">Fixture</Label>
                  <Select value={fixtureFilter || ALL} onValueChange={(v) => setFixtureFilter(fromSelect(v))}>
                    <SelectTrigger id="fixture-filter">
                      <SelectValue placeholder="All Fixtures" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All Fixtures</SelectItem>
                      {events.map(event => (
                        <SelectItem key={event._id} value={event._id}>
                          {event.title} - {formatDate(event.startTime)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="competition-filter">Competition</Label>
                  <Select value={competitionFilter || ALL} onValueChange={(v) => setCompetitionFilter(fromSelect(v))}>
                    <SelectTrigger id="competition-filter">
                      <SelectValue placeholder="All Competitions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All Competitions</SelectItem>
                      {uniqueCompetitions.map(comp => (
                        <SelectItem key={comp} value={comp}>
                          {comp}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(statusFilter || fixtureFilter || competitionFilter) && (
                <div className="mt-4 flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('')
                      setFixtureFilter('')
                      setCompetitionFilter('')
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Clear Filters
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {requests.length} request(s) found
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bulk Actions */}
          {selectedIds.size > 0 && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-blue-900">
                      {selectedIds.size} request(s) selected
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                    <span className="text-sm text-blue-700 shrink-0">Change status to:</span>
                    <Select 
                      onValueChange={handleBulkStatusUpdate}
                      disabled={bulkUpdating}
                    >
                      <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.filter(opt => opt.value !== ALL).map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedIds(new Set())}
                      disabled={bulkUpdating}
                      className="w-full sm:w-auto"
                    >
                      Clear Selection
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Data Grid */}
          <Card>
            <CardHeader>
              <CardTitle>Ticket Requests</CardTitle>
              <CardDescription>
                Select requests to perform bulk actions or export filtered data
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                  <div>Loading requests...</div>
                </div>
              ) : requests.length === 0 ? (
                <div className="text-center py-8">
                  <h3 className="text-lg font-medium text-gray-900">No ticket requests found</h3>
                  <p className="text-gray-500">
                    {statusFilter || fixtureFilter || competitionFilter
                      ? 'Try adjusting your filters'
                      : 'No ticket requests have been submitted yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <div className="inline-block min-w-full align-middle px-4 sm:px-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <Checkbox
                              checked={allSelected}
                              onCheckedChange={handleSelectAll}
                              aria-label="Select all"
                            />
                          </TableHead>
                          <TableHead className="min-w-[150px]">User Name</TableHead>
                          <TableHead className="min-w-[120px]">Preferred Date</TableHead>
                          <TableHead className="min-w-[100px]">Tickets</TableHead>
                          <TableHead className="min-w-[120px]">Status</TableHead>
                          <TableHead className="min-w-[150px]">Phone</TableHead>
                          <TableHead className="min-w-[150px]">Competition</TableHead>
                          <TableHead className="min-w-[150px]">Fixture</TableHead>
                          <TableHead className="min-w-[200px]">Comments</TableHead>
                          <TableHead className="text-right min-w-[150px]">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {requests.map((r) => {
                          const isSelected = selectedIds.has(r._id)
                          const fixture = typeof r.fixture_id === 'object' && r.fixture_id ? r.fixture_id : null
                          return (
                            <TableRow key={r._id} className={isSelected ? 'bg-blue-50' : ''}>
                              <TableCell>
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={(checked) => handleSelectOne(r._id, checked as boolean)}
                                  aria-label={`Select ${r.user_name}`}
                                />
                              </TableCell>
                              <TableCell className="font-medium">
                                {r.user_name}
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {formatDate(r.preferred_date)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium">
                                  {r.tickets}
                                </div>
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(r.status)}
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {r.countryCode ? `${r.countryCode} ${r.phone}` : r.phone}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {r.competition || '—'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {fixture ? fixture.title : '—'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm text-muted-foreground max-w-[200px] truncate" title={r.comments}>
                                  {r.comments || '—'}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <Select
                                  value={r.status}
                                  onValueChange={async (newStatus) => {
                                    try {
                                      const resp = await apiClient.updateExternalTicketRequestStatus(r._id, newStatus as ExternalTicketRequest['status'])
                                      if (resp.success) {
                                        toast.success('Status updated')
                                        fetchRequests()
                                      } else {
                                        toast.error(resp.error || resp.message || 'Failed to update status')
                                      }
                                    } catch (error) {
                                      toast.error('Failed to update status')
                                    }
                                  }}
                                >
                                  <SelectTrigger className="w-full sm:w-[150px]">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {STATUS_OPTIONS.filter(opt => opt.value !== ALL).map(opt => (
                                      <SelectItem key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
