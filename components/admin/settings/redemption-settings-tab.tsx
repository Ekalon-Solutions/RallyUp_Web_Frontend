"use client"

import React, { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/auth-context'

// Stored ISO (UTC) -> 'YYYY-MM-DDTHH:mm' in local time, as datetime-local requires.
function isoToLocalInput(iso?: string): string {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

type RedemptionForm = {
  points: string | number
  currencyAmount: string | number
  currency: string
  expiryPolicy: string
  expiryCustomEndDate: string
  expiryMonths: string | number
  expiryMonthDay: { month: string | number; day: string | number }
}

export default function RedemptionSettingsTab() {
  // Point value is platform-wide; the backend only accepts changes from the system owner.
  const { user } = useAuth()
  const canEdit = (user as { role?: string } | null)?.role === 'system_owner'
  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState<unknown>(null)
  const [onePointValue, setOnePointValue] = useState<number>(0)
  const [form, setForm] = useState<RedemptionForm>({ points: 100, currencyAmount: 0, currency: 'INR', expiryPolicy: 'never', expiryCustomEndDate: '', expiryMonths: '', expiryMonthDay: { month: '', day: '' } })
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [affectedCount, setAffectedCount] = useState<number | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
      const resp = await apiClient.getRedemptionSettings()
      if (resp.success && resp.data) {
        setSettings(resp.data.settings)
        setOnePointValue(resp.data.onePointValue)
        setForm({
          points: resp.data.settings?.points || 100,
          currencyAmount: resp.data.settings?.currencyAmount || 0,
          currency: resp.data.settings?.currency || 'INR',
          expiryPolicy: resp.data.settings?.expiryPolicy || 'never',
          expiryMonths: resp.data.settings?.expiryMonths || '',
          expiryMonthDay: resp.data.settings?.expiryMonthDay || { month: '', day: '' },
          expiryCustomEndDate: isoToLocalInput(resp.data.settings?.expiryCustomEndDate)
        })
      } else {
        toast.error('Failed to load redemption settings')
      }
      } catch {
        toast.error('Failed to load redemption settings')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (confirmFlag = false) => {
    if (saving) return
    try {
      setSaving(true)
      const points = Number(form.points)
      const currencyAmount = Number(form.currencyAmount)
      if (!Number.isFinite(points) || !Number.isFinite(currencyAmount)) {
        toast.error('Points and currency amount must be valid numbers')
        return
      }
      const payload: Record<string, unknown> = {
        points,
        currencyAmount,
        currency: form.currency,
        expiryPolicy: form.expiryPolicy
      }
      if (form.expiryPolicy === 'months') {
        const expiryMonths = Number(form.expiryMonths)
        if (!Number.isFinite(expiryMonths)) {
          toast.error('Expiry months must be a valid number')
          return
        }
        payload.expiryMonths = expiryMonths
      }
      if (form.expiryPolicy === 'annual_date') payload.expiryMonthDay = form.expiryMonthDay
      if (form.expiryPolicy === 'custom_date' && form.expiryCustomEndDate) {
        const dt = new Date(form.expiryCustomEndDate)
        if (!Number.isNaN(dt.getTime())) payload.expiryCustomEndDate = dt.toISOString()
      }
      if (confirmFlag) payload.confirm = true

      const resp = await apiClient.updateRedemptionSettings(payload)
      if (resp.success) {
        toast.success('Redemption settings saved')
        setSettings(resp.data?.settings || resp.data)
        setOnePointValue(resp.data?.onePointValue || 0)
        setAffectedCount(null)
        setConfirming(false)
      } else if (resp.status === 409 && resp.data && (resp.data as unknown as { affectedCount?: number }).affectedCount) {
        const count = (resp.data as unknown as { affectedCount: number }).affectedCount
        setAffectedCount(count)
        setConfirming(true)
        toast.warning(`Retroactive expiry will affect ${count} batches. Confirm to apply.`)
      } else {
        toast.error(resp.error || resp.message || 'Failed to save settings')
      }
    } catch (e: unknown) {
      toast.error((e instanceof Error && e.message) || 'Error saving settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 p-2">
      {!canEdit && (
        <p className="text-sm text-muted-foreground">These settings apply to every club and can only be changed by the platform owner.</p>
      )}
      <fieldset disabled={!canEdit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border rounded p-4">
          <Label>Points per conversion</Label>
          <Input value={form.points} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, points: e.target.value })} />
          <Label className="mt-2">Currency amount for points</Label>
          <Input value={form.currencyAmount} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, currencyAmount: e.target.value })} />
          <Label className="mt-2">Currency</Label>
          <Input value={form.currency} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, currency: e.target.value })} />
          <p className="text-sm text-muted-foreground mt-2">One point value: {onePointValue.toFixed(4)} {form.currency}</p>
        </div>

        <div className="border rounded p-4">
          <Label>Expiry Policy</Label>
          <Select value={form.expiryPolicy} onValueChange={(v) => setForm({ ...form, expiryPolicy: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never expire</SelectItem>
                <SelectItem value="months">Expire after N months</SelectItem>
                <SelectItem value="annual_date">Expire on annual date</SelectItem>
                <SelectItem value="custom_date">Expire until custom end date</SelectItem>
              </SelectContent>
            </Select>
            {form.expiryPolicy === 'custom_date' && (
              <div className="mt-2">
                <Label>Custom end date (local)</Label>
                <Input
                  type="datetime-local"
                  value={form.expiryCustomEndDate || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, expiryCustomEndDate: e.target.value })}
                />
              </div>
            )}
          {form.expiryPolicy === 'months' && (
            <div className="mt-2">
              <Label>Expiry months</Label>
              <Input value={form.expiryMonths} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, expiryMonths: e.target.value })} />
            </div>
          )}
          {form.expiryPolicy === 'annual_date' && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <Label>Month (1-12)</Label>
                <Input value={form.expiryMonthDay.month} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, expiryMonthDay: { ...form.expiryMonthDay, month: e.target.value } })} />
              </div>
              <div>
                <Label>Day (1-31)</Label>
                <Input value={form.expiryMonthDay.day} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, expiryMonthDay: { ...form.expiryMonthDay, day: e.target.value } })} />
              </div>
            </div>
          )}
        </div>
      </div>

      {canEdit && (
      <div className="flex items-center gap-3">
        <Button disabled={saving} onClick={() => handleSave(false)}>Save</Button>
        {confirming && (
          <>
            <Button variant="destructive" disabled={saving} onClick={() => handleSave(true)}>Confirm Retroactive Expiry ({affectedCount})</Button>
            <Button onClick={() => { setConfirming(false); setAffectedCount(null); }}>Cancel</Button>
          </>
        )}
      </div>
      )}
      </fieldset>
    </div>
  )
}
