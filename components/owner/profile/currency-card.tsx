"use client"

import { OtoCard } from "@/components/oto/oto-ui"
import { Field } from "@/components/owner/parts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCurrency } from "@/contexts/currency-context"

const AUTO = "AUTO"

export function CurrencyCard() {
  const { session, preferredCurrency, locked, supported, setPreferredCurrency } = useCurrency()
  return (
    <OtoCard title="Display currency">
      <Field label="Show money in" hint={locked ? "Locked while a cart or checkout is open." : "Money for all clubs shows in this currency. Each club keeps its own currency in its own reports."}>
        {({ id, "aria-describedby": help }) => (
          <Select value={preferredCurrency || AUTO} disabled={locked} onValueChange={(next) => void setPreferredCurrency(next === AUTO ? null : next)}>
            <SelectTrigger id={id} aria-describedby={help}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTO}>{preferredCurrency ? "Auto" : `Auto · ${session.currency}`}</SelectItem>
              {supported.map((c) => <SelectItem key={c.code} value={c.code}>{c.code} · {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </Field>
    </OtoCard>
  )
}
