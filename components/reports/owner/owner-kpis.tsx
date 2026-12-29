"use client"

import { Kpis, type Kpi } from "@/components/oto/review/list-parts"
import { Skeleton } from "@/components/ui/skeleton"

export function OwnerKpis({ items, loading, count = 4 }: { items: Kpi[]; loading?: boolean; count?: number }) {
  if (!loading) return <Kpis phone items={items} />
  return (
    <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-28 rounded-[20px]" />)}
    </div>
  )
}
