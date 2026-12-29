"use client"

import type { ReactNode } from "react"
import type { ReportColumn } from "@/components/reports/types"

type Row = Record<string, unknown>
const IS_TAG = /status$|^riskLevel$/i
/** Lines shown before "More details" */
const LINES = 4

function Line<T extends Row>({ col, children }: { col: ReportColumn<T>; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-[120px] shrink-0 text-muted-foreground">{col.header}</dt>
      <dd className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/** Report rows on a phone: first column with the status beside it, then a few lines; the rest folds away. */
export function PhoneRows<T extends Row>({ columns, rows, rowKey, cell, onRowClick }: { columns: ReportColumn<T>[]; rows: T[]; rowKey: (row: T, index: number) => string; cell: (row: T, col: ReportColumn<T>, index: number) => ReactNode; onRowClick?: (row: T) => void }) {
  const tag = columns.find((c) => IS_TAG.test(c.key))
  const [title, ...rest] = columns.filter((c) => c !== tag)
  if (!title) return null
  const line = (row: T, index: number) => (col: ReportColumn<T>) => <Line key={col.key} col={col}>{cell(row, col, index)}</Line>

  return (
    <ul className="border-t md:hidden">
      {rows.map((row, index) => (
        <li key={rowKey(row, index)} className="ra-cell flex flex-col gap-1.5 border-t px-4 py-3.5 text-sm leading-5 first:border-t-0">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px] [overflow-wrap:anywhere]">
              {onRowClick ? <button type="button" onClick={() => onRowClick(row)} className="text-left underline underline-offset-4">{cell(row, title, index)}</button> : cell(row, title, index)}
            </div>
            {tag && <div className="shrink-0">{cell(row, tag, index)}</div>}
          </div>
          <dl className="flex flex-col gap-1">{rest.slice(0, LINES).map(line(row, index))}</dl>
          {rest.length > LINES && (
            <details>
              <summary className="w-fit cursor-pointer py-1 font-semibold">More details</summary>
              <dl className="flex flex-col gap-1 pt-1">{rest.slice(LINES).map(line(row, index))}</dl>
            </details>
          )}
        </li>
      ))}
    </ul>
  )
}

/** The table's headers are hidden on a phone, so sorting moves to a chip. */
export function PhoneSort<T>({ columns, sort, onSortChange }: { columns: ReportColumn<T>[]; sort?: { field: string; direction: "asc" | "desc" }; onSortChange?: (sort: { field: string; direction: "asc" | "desc" }) => void }) {
  const sortable = columns.filter((c) => c.sortable)
  if (!onSortChange || !sortable.length) return null
  const value = sort ? `${sort.field}:${sort.direction}` : ""
  const options = sortable.flatMap((c) => [
    { value: `${c.key}:asc`, label: `${c.header}, ascending` },
    { value: `${c.key}:desc`, label: `${c.header}, descending` },
  ])
  if (!options.some((o) => o.value === value)) options.unshift({ value, label: "Default order" })
  return (
    <select
      aria-label="Sort"
      value={value}
      onChange={(e) => {
        const [field, direction] = e.target.value.split(":")
        if (field) onSortChange({ field, direction: direction === "asc" ? "asc" : "desc" })
      }}
      className="h-10 max-w-[200px] rounded-xl border border-input bg-transparent px-3 text-base md:hidden"
    >
      {options.map((o) => <option key={o.value} value={o.value} className="bg-popover text-popover-foreground">{o.label}</option>)}
    </select>
  )
}
