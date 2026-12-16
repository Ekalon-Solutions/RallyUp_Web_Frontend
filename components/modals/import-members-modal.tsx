"use client"

import React, { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/auth-context'
import { getApiUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'
import { triggerBlobDownload } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { asLooseUser, clubIdOf } from "@/lib/loose-types"

function normalizeCsvHeader(value: string): string {
  return value.toLowerCase().replace(/^\ufeff/, '').replace(/[\s_-]+/g, '')
}

function getClubMemberIdFromRow(row: Record<string, unknown>): string {
  const direct =
    row['Club Membership ID'] ??
    row.club_membership_id ??
    row.clubMembershipId ??
    row['Membership ID'] ??
    row.membership_id ??
    row.membershipId ??
    row.club_member_id ??
    row['Club Member ID'] ??
    row.user_membership_id ??
    row.userMembershipId ??
    row.clubMemberId
  if (direct != null && String(direct).trim()) return String(direct).trim()

  for (const [key, value] of Object.entries(row)) {
    const normalized = normalizeCsvHeader(key)
    if (
      normalized === 'clubmembershipid' ||
      normalized === 'membershipid' ||
      normalized === 'clubmemberid' ||
      normalized === 'usermembershipid' ||
      normalized === 'memberid'
    ) {
      const text = String(value ?? '').trim()
      if (text) return text
    }
  }
  return ''
}

interface ImportMembersModalProps {
  trigger?: React.ReactNode
  onImported?: (entries?: Array<{ email: string; name: string; status: 'added' | 'updated' | 'already_member' }>) => void
  clubId?: string | null
  clubName?: string | null
}

/** Membership plan fields read by the import flow. */
interface ImportPlan {
  _id: string
  name: string
  duration?: number
  price?: number
  currency?: string
}

interface RegErrorDetails {
  statusCode?: number
  errors?: string[]
  validationErrors?: string[]
  message?: string
}

type UserRegisterArg = Parameters<typeof apiClient.userRegister>[0]

export function ImportMembersModal({ trigger, onImported, clubId: clubIdProp, clubName: clubNameProp }: ImportMembersModalProps) {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const [plans, setPlans] = useState<ImportPlan[]>([])
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [processing, setProcessing] = useState(false)
  const [results, setResults] = useState<{
    success: number
    failed: number
    errors: Array<{ row: number; error: string }>
    entries: Array<{ row: number; email: string; name: string; status: 'added' | 'updated' | 'already_member' }>
  } | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [fetchedClubName, setFetchedClubName] = useState<string>("")
  const resolvedClubName = clubNameProp || asLooseUser(user)?.club?.name || fetchedClubName

  const clubId = clubIdProp ?? asLooseUser(user)?.club?._id ?? clubIdOf(asLooseUser(user)?.clubs?.[0])

  useEffect(() => {
    if (!clubId) return
    let cancelled = false
    apiClient.getClubById(clubId).then((resp) => {
      if (cancelled) return
      type ClubEnvelope = { name?: string; data?: ClubEnvelope }
      const res = resp as ClubEnvelope
      const club = res?.data?.data || res?.data || res
      const name = club?.name || res?.data?.name || res?.name
      if (name) setFetchedClubName(name)
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [clubId])

  useEffect(() => {
    if (open && clubId) {
      fetchPlans()
    }
    if (!open) {
        setFile(null)
        setResults(null)
        setCurrentPage(1)
    }
  }, [open, clubId])

  const fetchPlans = async () => {
    try {
      const res = await apiClient.getMembershipPlans(clubId);
      if (res.error) return
      const data = res.data
      setPlans(((data as { data?: ImportPlan[] })?.data || data || []) as ImportPlan[])
    } catch (e) {
      console.error('Failed to fetch membership plans:', e)
    }
  }

  const handleFileChange = (f?: File) => {
    setFile(f || null)
    setResults(null)
  }

  const handleDownloadSample = async () => {
    try {
      const csvHeaders = 'Email,First Name,Last Name,Phone Number,Country Code,Club Membership ID,Username,Date of Birth,Gender,Address Line 1,City,State/Province,Zip Code,Country,ID Proof Type,ID Proof Number'
      const csvContent = `${csvHeaders}
alice.smith@example.com,Alice,Smith,9876543210,+91,MEM-1001,alice_smith,1990-05-12,female,12 Lotus Street,Mumbai,Maharashtra,400001,India,Aadhar,1234-5678-9012
bob.johnson@example.com,Bob,Johnson,9123456780,+91,MEM-1002,bob_johnson,1985-11-03,male,45 River Road,Delhi,Delhi,110001,India,Passport,P1234567
charlie.brown@example.com,Charlie,Brown,9234567890,+91,MEM-1003,charlie_brown,1992-08-20,male,78 Park Avenue,Bangalore,Karnataka,560001,India,Aadhar,9876-5432-1098`

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      triggerBlobDownload(blob, 'sample-members.csv')
      toast.success('Sample CSV downloaded successfully')
    } catch (error) {
      toast.error('Failed to download sample CSV')
    }
  }

  const parseCSV = async (f: File) => {
    const text = await f.text()
    const lines = text.split(/\r?\n/).filter(Boolean)
    if (lines.length === 0) return []
    
    const parseCSVLine = (line: string): string[] => {
      const result: string[] = []
      let current = ''
      let inQuotes = false
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        const nextChar = line[i + 1]
        
        if (char === '"') {
          if (inQuotes && nextChar === '"') {
            current += '"'
            i++
          } else {
            inQuotes = !inQuotes
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim())
          current = ''
        } else {
          current += char
        }
      }
      result.push(current.trim())
      return result
    }
    
    const headers = parseCSVLine(lines[0]).map(h => h.replace(/^"|"$/g, '').trim())
    
    const rows = lines.slice(1).map(line => {
      const cols = parseCSVLine(line).map(col => col.replace(/^"|"$/g, '').trim())
      const obj: Record<string, string> = {}
      headers.forEach((h, i) => { 
        obj[h] = (cols[i] || '').trim() 
      })
      return obj
    })
    return rows
  }

  const handleImport = async () => {
    if (!file) return toast.error('Please select a CSV file')
    if (!plans || plans.length === 0) return toast.error('No membership plans found for this club')
    if (!selectedPlanId) return toast.error('Please select a membership plan to assign')

    setProcessing(true)
    setResults(null)
    setCurrentPage(1)
    const errors: Array<{ row: number; error: string }> = []
    const entries: Array<{ row: number; email: string; name: string; status: 'added' | 'updated' | 'already_member' }> = []
    let successCount = 0
    let failCount = 0

    try {
      const rows = await parseCSV(file)
      for (const [idx, row] of rows.entries()) {
        const convertScientificNotation = (value: string): string => {
          if (!value) return ''
          const trimmed = value.trim()
          if (/^[\d.]+[eE][+-]?\d+$/.test(trimmed)) {
            const num = parseFloat(trimmed)
            if (!isNaN(num)) {
              // Excel drops digits in E+ notation (9.87654E+09); rounding would invent a wrong number, so reject it.
              const [mantissa, exp] = trimmed.toLowerCase().split('e')
              if (mantissa.replace(/\D/g, '').length <= Number(exp)) return ''
              return Math.round(num).toString()
            }
          }
          return trimmed
        }

        const email = (row.email || row.Email || '').trim()
        const first_name = (row.first_name || row.firstName || row['First Name'] || '').trim()
        const last_name = (row.last_name || row.lastName || row['Last Name'] || '').trim()
        let phoneNumber = (row.phoneNumber || row.phone || row.phone_nu || row['Phone Number'] || '').trim()
        phoneNumber = convertScientificNotation(phoneNumber)
        phoneNumber = phoneNumber.replace(/[^\d]/g, '')
        
        const countryCode = (row.countryCode || row.country_code || row.countryCo || row['Country Code'] || '+91').trim()
        const normalizedCountryCode = countryCode.startsWith('+') ? countryCode : `+${countryCode}`
        const user_membership_id = getClubMemberIdFromRow(row)
        const username = (row.username || row.Username || email?.split('@')?.[0] || `user${Date.now()}${idx}`).trim()
        
        if (!email) {
          failCount++
          errors.push({ row: idx + 2, error: 'email is required' })
          continue
        }
        if (!first_name) {
          failCount++
          errors.push({ row: idx + 2, error: 'first_name is required' })
          continue
        }
        if (!last_name) {
          failCount++
          errors.push({ row: idx + 2, error: 'last_name is required' })
          continue
        }
        if (!phoneNumber) {
          failCount++
          errors.push({ row: idx + 2, error: 'phoneNumber is required' })
          continue
        }

        const normalizeGender = (gender: string): string => {
          const normalized = gender.toLowerCase().trim()
          if (normalized === 'male' || normalized === 'm') return 'male'
          if (normalized === 'female' || normalized === 'f') return 'female'
          if (normalized === 'non-binary' || normalized === 'nonbinary' || normalized === 'nb') return 'non-binary'
          return 'male'
        }

        // Never invent an ID type: unknown/missing stays undefined.
        const normalizeIdProofType = (idProofType: string): string | undefined => {
          const normalized = idProofType.trim()
          if (/^aadha?r$/i.test(normalized)) return 'Aadhar'
          if (/^voter\s*(id)?$/i.test(normalized) || normalized.toLowerCase() === 'voterid') return 'Voter ID'
          if (/^passport$/i.test(normalized)) return 'Passport'
          if (/^driver['\s]?s?\s*(license|licence)$/i.test(normalized) || normalized.toLowerCase() === 'driving license' || normalized.toLowerCase() === 'drivers license') return 'Driver License'
          return undefined
        }

        const rawIdProofType = (row.id_proof_type || row['ID Proof Type'] || '').trim()
        const rawGender = (row.gender || row.Gender || 'male').trim()

        // Keep the ZIP as given; the per-row validation below rejects bad ones.
        const zip_code = (row.zip_code || row.zip || row.zipCode || row['Zip Code'] || '').trim()

        const rawDob = (row.date_of_birth || row.date_of_bi || row['Date of Birth'] || '').trim()
        // Never invent a date of birth: missing/unparseable stays undefined.
        let date_of_birth: string | undefined
        if (rawDob) {
        try {
          const parts = rawDob.split(/[\/\-\.]/)
          if (parts.length === 3) {
            const p1 = parseInt(parts[0], 10)
            const p2 = parseInt(parts[1], 10)
            const p3 = parseInt(parts[2], 10)
            if (!isNaN(p1) && !isNaN(p2) && !isNaN(p3)) {
              if (p1 > 1000) {
                date_of_birth = `${p1}-${String(p2).padStart(2, '0')}-${String(p3).padStart(2, '0')}`
              } else if (p3 > 1000) {
                if (p1 > 12 && p2 >= 1 && p2 <= 12) {
                  date_of_birth = `${p3}-${String(p2).padStart(2, '0')}-${String(p1).padStart(2, '0')}`
                } else if (p2 > 12 && p1 >= 1 && p1 <= 12) {
                  date_of_birth = `${p3}-${String(p1).padStart(2, '0')}-${String(p2).padStart(2, '0')}`
                } else if (p1 >= 1 && p1 <= 31 && p2 >= 1 && p2 <= 12) {
                  date_of_birth = `${p3}-${String(p2).padStart(2, '0')}-${String(p1).padStart(2, '0')}`
                }
              }
            }
          } else if (/^\d+$/.test(rawDob)) {
            const numValue = parseInt(rawDob, 10)
            if (numValue > 0 && numValue < 100000) {
              const excelEpoch = new Date(Date.UTC(1899, 11, 30))
              const date = new Date(excelEpoch.getTime() + numValue * 86400000)
              date_of_birth = date.toISOString().split('T')[0]
            }
          } else {
            const d = new Date(rawDob)
            if (!isNaN(d.getTime())) {
              date_of_birth = d.toISOString().split('T')[0]
            }
          }
        } catch (e) {
          date_of_birth = undefined
        }
        }

        const payload = {
          username,
          email,
          first_name,
          last_name,
          phoneNumber,
          countryCode: normalizedCountryCode,
          date_of_birth,
          gender: normalizeGender(rawGender),
          address_line1: (row.address_line1 || row.address_li || row['Address Line 1'] || 'Not provided').trim(),
          address_line2: (row.address_line2 || row['Address Line 2'] || '').trim(),
          city: (row.city || row.City || 'Not provided').trim(),
          state_province: (row.state_province || row.state_prov || row.state || row['State/Province'] || 'Not provided').trim(),
          zip_code,
          country: (row.country || row.Country || 'India').trim(),
          id_proof_type: normalizeIdProofType(rawIdProofType),
          id_proof_number: (row.id_proof_number || row.id_proof_r || row['ID Proof Number'] || `TEMP${Date.now()}${idx}`).trim()
        }

        try {
          if (!phoneNumber || phoneNumber.length < 9 || phoneNumber.length > 15) {
            failCount++
            errors.push({ row: idx + 2, error: `Invalid phone number (${phoneNumber || 'empty'})` })
            continue
          }

          if (zip_code.length > 10) {
            failCount++
            errors.push({ row: idx + 2, error: `Zip code too long (${zip_code.length} characters)` })
            continue
          }

          if (/^[a-zA-Z\s]+$/.test(zip_code) && zip_code.length > 5) {
            failCount++
            errors.push({ row: idx + 2, error: `Zip code appears to be a state/city name: "${zip_code}"` })
            continue
          }

          let existingUser = null
          let userId = null

          try {
            const findUserResp = await apiClient.findUserByEmailOrPhone({
              email: email,
              phoneNumber: phoneNumber,
              countryCode: normalizedCountryCode
            })

            if (findUserResp.success && findUserResp.data?.user) {
              existingUser = findUserResp.data.user
              // If the user exists but is marked deleted, attempt to re-register (reactivate) them
              if ((existingUser as { is_deleted?: boolean }).is_deleted) {
                try {
                  const reactResp = await apiClient.userRegister({ ...payload, clubId } as unknown as UserRegisterArg)
                  if (reactResp.success) {
                    const created = (reactResp.data && (reactResp.data.user || reactResp.data)) || null
                    userId = (created as { _id?: string } | null)?._id || (reactResp.data as { _id?: string })?._id
                  } else {
                    // registration failed for deleted user
                    userId = null
                  }
                } catch (e) {
                  console.error('Reactivating deleted user failed:', e)
                  userId = null
                }
              } else if (
                existingUser.email &&
                String(existingUser.email).toLowerCase() !== email.toLowerCase()
              ) {
                // Matched by phone only; don't attach the membership to a different person.
                failCount++
                errors.push({ row: idx + 2, error: `Phone ${phoneNumber} already belongs to an account with a different email; row skipped` })
                continue
              } else {
                userId = existingUser._id
              }
            }
          } catch (err) {
            console.error('findUserByEmailOrPhone failed:', err)
          }

          if (!userId) {
            const regResp = await apiClient.userRegister({ ...payload, clubId } as unknown as UserRegisterArg)
            if (!regResp.success) {
              failCount++
              const errorDetails = (regResp as { errorDetails?: RegErrorDetails }).errorDetails || {}
              const errorMsg = regResp.error || regResp.message || 'Unknown registration error'
              const statusCode = errorDetails.statusCode || (regResp as { statusCode?: number }).statusCode || 'Unknown'
              const validationErrors = errorDetails.errors || errorDetails.validationErrors || []
              const validationMsg = validationErrors.length > 0 ? ` Validation errors: ${validationErrors.join(', ')}.` : ''
              const cleanError = errorMsg.startsWith('registration failed - ') ? errorMsg.replace('registration failed - ', '') : errorMsg
              errors.push({ row: idx + 2, error: `User registration failed for ${email}: ${cleanError}. Status: ${statusCode}.${validationMsg} ${errorDetails.message ? `Details: ${errorDetails.message}.` : ''}` })
              continue
            }

            const createdUser = (regResp.data && (regResp.data.user || regResp.data)) || null
            userId = (createdUser as { _id?: string } | null)?._id || (regResp.data as { _id?: string })?._id

            if (!userId) {
              failCount++
              errors.push({ row: idx + 2, error: `User registration succeeded for ${email} but user ID is missing from server response. Please contact support with this error.` })
              continue
            }
          }

          const plan = plans.find(p => p._id === selectedPlanId)
          if (!plan) {
            failCount++
            errors.push({ row: idx + 2, error: `Selected membership plan (ID: ${selectedPlanId}) not found. The plan may have been deleted. Please select a different plan and try again.` })
            continue
          }

          const startDate = new Date()
          let endDate: Date | null = null
          if (plan && plan.duration && plan.duration > 0) {
            endDate = new Date(startDate)
            endDate.setMonth(endDate.getMonth() + plan.duration)
          }

          const membershipData: Record<string, unknown> = {
            user_id: userId,
            membership_level_id: selectedPlanId,
            level_name: plan?.name || '',
            club_id: clubId,
            start_date: startDate,
            duration_days: endDate ? Math.round((endDate.getTime() - startDate.getTime()) / 86400000) : undefined,
          }
          if (user_membership_id) membershipData.club_member_id = user_membership_id
          if (endDate) membershipData.end_date = endDate

          const memResp = await fetch(getApiUrl('/user-memberships'), {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(membershipData)
          })

          if (!memResp.ok) {
            const err = await memResp.json().catch(() => ({}))
            const errorMessage = err.message || memResp.statusText || 'Unknown error'
            const statusCode = memResp.status || 'Unknown'
            const errorDetails = err.errorDetails || err.details || {}
            const validationErrors = errorDetails.errors || errorDetails.validationErrors || []
            const validationMsg = validationErrors.length > 0 ? ` Validation errors: ${validationErrors.join(', ')}.` : ''
            
            if (errorMessage.includes('already has an active membership')) {
              successCount++
              const memberName = `${first_name} ${last_name}`.trim() || email
              entries.push({ row: idx + 2, email, name: memberName, status: 'already_member' })
            } else {
              failCount++
              errors.push({ row: idx + 2, error: `Membership creation failed for user ${email} (Plan: "${plan.name}"): ${errorMessage}. Status: ${statusCode}.${validationMsg} ${errorDetails.message ? `Details: ${errorDetails.message}.` : ''} Please check the membership plan and user details.` })
            }
            continue
          }

          const memberName = `${first_name} ${last_name}`.trim() || email
          successCount++
          entries.push({
            row: idx + 2,
            email,
            name: memberName,
            status: existingUser ? 'updated' : 'added'
          })
        } catch (e: unknown) {
          failCount++
          const err = e as { message?: string; status?: number; response?: { data?: RegErrorDetails; status?: number }; data?: RegErrorDetails }
          const errorMessage = err?.message || 'Unknown error occurred'
          const errorDetails: RegErrorDetails = err?.response?.data || err?.data || {}
          const statusCode = err?.response?.status || err?.status || 'Unknown'
          const validationErrors = errorDetails.errors || []
          const validationMsg = validationErrors.length > 0 ? ` Validation errors: ${validationErrors.join(', ')}.` : ''
          errors.push({ row: idx + 2, error: `Error processing row ${idx + 2} for ${email || 'unknown email'}: ${errorMessage}. Status: ${statusCode}.${validationMsg} ${errorDetails.message ? `Details: ${errorDetails.message}.` : ''} Please check the row data and try again.` })
        }
      }

      setResults({ success: successCount, failed: failCount, errors, entries })
      if (successCount > 0) {
        toast.success(`${successCount} members imported successfully`)
        onImported?.(entries.map(({ row: _r, ...e }) => e))
      }
      if (failCount > 0) {
        toast.error(`${failCount} rows failed. See details.`)
      }
    } catch (err) {
      toast.error('Failed to process file')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button>Import Members in Bulk</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Members in Bulk</DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple members at once. All members will be assigned to the selected membership plan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Membership Plan</Label>
            {plans.length === 0 ? (
              <p className="text-sm text-muted-foreground">No membership plans found for this club. Please create one before importing.</p>
            ) : (
              <Select onValueChange={(v) => setSelectedPlanId(v)} value={selectedPlanId || undefined}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map(p => <SelectItem key={p._id} value={p._id}>{p.name} — {p.price} {p.currency}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

            <div>
              <Label>CSV File</Label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : undefined)}
                  className="text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSample}
                  className="text-sm"
                >
                  Download example CSV
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Required CSV headers: email, first_name, last_name, phoneNumber, countryCode
                <br/>
                Optional: Club Membership ID, username, date_of_birth, gender, address_line1, city, state_province, zip_code, country, id_proof_type, id_proof_number
              </p>
            </div>

          {results && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-muted rounded-lg">
                <div className="space-y-1">
                  <div className="text-sm font-medium">Import Results</div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <span className="text-green-600 font-semibold">Imported: {results.success}</span>
                    <span className="text-red-600 font-semibold">Failed: {results.failed}</span>
                  </div>
                </div>
              </div>

              {results.entries && results.entries.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="px-4 py-2 bg-muted/50 border-b text-sm font-medium">Added / Updated entries</div>
                  <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-16">Row</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {results.entries.map((entry, i) => (
                          <TableRow key={`${entry.email}-${entry.row}-${i}`}>
                            <TableCell className="font-medium">{entry.row}</TableCell>
                            <TableCell>{entry.name}</TableCell>
                            <TableCell>{entry.email}</TableCell>
                            <TableCell>
                              <Badge
                                variant={entry.status === 'added' ? 'default' : 'secondary'}
                                className={
                                  entry.status === 'added'
                                    ? 'bg-green-600 hover:bg-green-700'
                                    : entry.status === 'updated'
                                    ? 'bg-blue-600 hover:bg-blue-700'
                                    : ''
                                }
                              >
                                {entry.status === 'added' ? 'Added' : entry.status === 'updated' ? 'Updated' : 'Already a member'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              
              {results.errors.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-20">Row #</TableHead>
                          <TableHead>Error Message</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {results.errors
                          .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                          .map((error, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-medium">{error.row}</TableCell>
                              <TableCell className="text-red-600">{error.error}</TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                  
                  {results.errors.length > itemsPerPage && (
                    <div className="flex items-center justify-between p-4 border-t">
                      <div className="text-sm text-muted-foreground">
                        Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, results.errors.length)} of {results.errors.length} errors
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <div className="text-sm">
                          Page {currentPage} of {Math.ceil(results.errors.length / itemsPerPage)}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(Math.ceil(results.errors.length / itemsPerPage), prev + 1))}
                          disabled={currentPage >= Math.ceil(results.errors.length / itemsPerPage)}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <div className="flex gap-2 w-full">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleImport} disabled={processing || plans.length === 0}>
              {processing ? 'Processing...' : 'Import'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ImportMembersModal
