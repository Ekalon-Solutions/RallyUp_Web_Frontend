import { NextRequest, NextResponse } from 'next/server'
import { isAuthorizedClubAdmin } from '@/lib/server/requireAdminClub'

// Must match the backend STORAGE_PRICING table (INR); the plan is chosen here, never by the browser.
const STORAGE_PRICING_INR: Record<string, Record<string, number>> = {
  '50': { monthly: 159, quarterly: 449, annual: 1699 },
  '100': { monthly: 299, quarterly: 889, annual: 3199 },
  '300': { monthly: 749, quarterly: 2299, annual: 7999 },
}
const PLAN_PERIOD: Record<string, { period: string; interval: number }> = {
  monthly: { period: 'monthly', interval: 1 },
  quarterly: { period: 'monthly', interval: 3 },
  annual: { period: 'yearly', interval: 1 },
}

const TOTAL_COUNT: Record<string, number> = {
  monthly: 120,   // 10 years
  quarterly: 40,  // 10 years
  annual: 10,     // 10 years
}

export async function POST(request: NextRequest) {
  try {
    const { billingCycle, clubId, storageGb } = await request.json()

    const priceInr = STORAGE_PRICING_INR[String(storageGb)]?.[String(billingCycle)]
    if (!priceInr) {
      return NextResponse.json({ error: 'Valid storageGb and billingCycle are required' }, { status: 400 })
    }
    if (!await isAuthorizedClubAdmin(request, clubId)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET

    if (!keyId || !keySecret) {
      return NextResponse.json({ error: 'Razorpay credentials not configured' }, { status: 500 })
    }

    const credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64')

    const plansRes = await fetch('https://api.razorpay.com/v1/plans?count=100', {
      headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' },
    })
    if (!plansRes.ok) {
      return NextResponse.json({ error: 'Could not load Razorpay plans' }, { status: 502 })
    }
    const { period, interval } = PLAN_PERIOD[String(billingCycle)]
    const candidates = ((await plansRes.json()).items ?? []).filter(
      (p: any) =>
        Number(p?.item?.amount) === priceInr * 100 &&
        String(p?.item?.currency || 'INR').toUpperCase() === 'INR' &&
        p?.period === period &&
        Number(p?.interval) === interval
    )
    // Prefer a plan explicitly tagged for this tier (plan notes), else the only price+period match.
    const matched =
      candidates.find((p: any) => String(p?.notes?.storageGb ?? '') === String(storageGb)) ?? candidates[0]
    if (!matched) {
      return NextResponse.json(
        { error: `No Razorpay plan found for ${storageGb} GB (${billingCycle}). Check the Razorpay dashboard.` },
        { status: 404 }
      )
    }

    const body = {
      plan_id: matched.id,
      total_count: TOTAL_COUNT[billingCycle] ?? 120,
      quantity: 1,
      notes: {
        storageGb: String(storageGb ?? ''),
        billingCycle,
        clubId: clubId ?? '',
      },
    }

    const response = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const err = await response.json()
      return NextResponse.json(
        { error: err?.error?.description || 'Failed to create subscription' },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json({ subscriptionId: data.id, status: data.status })
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : '') || 'Failed to create subscription' }, { status: 500 })
  }
}
