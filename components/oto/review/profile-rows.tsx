import Link from "next/link"
import type { OtoOrganizerRow } from "@/lib/api"
import { categoryLabels, place } from "../oto-format"
import { OtoTag } from "../oto-ui"
import { PROFILES_HREF } from "./event-state"
import { RowMenu, type RowAction } from "./list-parts"
import { profileTag, updatedText } from "./profile-state"

const COLUMNS = "md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)_100px_40px] md:items-center md:gap-4"

/** A table from tablet up, cards on a phone. */
export function ProfileRows({ rows, actionsFor }: { rows: OtoOrganizerRow[]; actionsFor: (row: OtoOrganizerRow) => RowAction[] }) {
  return (
    <div className="md:overflow-hidden md:rounded-[20px] md:border md:bg-card">
      <div aria-hidden className={`${COLUMNS} hidden px-4 py-2.5 text-[13px] font-semibold leading-[18px] text-muted-foreground`}>
        <span>Organizer</span><span>Wants to run</span><span>Status</span><span>Updated</span>
      </div>
      <ul className="flex flex-col gap-2.5 md:gap-0">
        {rows.map((row) => (
          <li key={row._id} className={`${COLUMNS} relative flex flex-col gap-1.5 rounded-[20px] border bg-card px-4 py-3.5 md:rounded-none md:border-0 md:border-t md:py-3`}>
            <div className="min-w-0 max-md:flex max-md:min-h-10 max-md:items-center max-md:pr-12">
              <Link href={`${PROFILES_HREF}/${row._id}`} className="block truncate text-base font-semibold leading-[22px] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-foreground md:text-[15px]">{row.name}</Link>
              <p className="hidden truncate text-[13px] leading-[18px] text-muted-foreground md:block">{place(row)}</p>
            </div>
            <div className="min-w-0 text-sm leading-5 max-md:text-muted-foreground md:text-[15px] md:leading-[22px]">
              <p className="md:truncate">{categoryLabels(row.wantsToRun) || "Not given"}</p>
              {row.clubOrTeam && <p className="hidden truncate text-[13px] leading-[18px] text-muted-foreground md:block">{row.clubOrTeam}</p>}
            </div>
            <p className="text-sm leading-5 text-muted-foreground md:hidden">{[place(row), row.clubOrTeam].filter(Boolean).join(" · ")}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <OtoTag {...profileTag(row)} />
              {row.trusted && <OtoTag tone="solid" label="Trusted" />}
              <span className="ml-0.5 text-sm leading-5 text-muted-foreground md:hidden">{updatedText(row)}</span>
            </div>
            <span className="hidden text-[15px] leading-[22px] md:block">{updatedText(row)}</span>
            <div className="z-10 max-md:absolute max-md:right-4 max-md:top-3.5"><RowMenu label={`Actions for ${row.name}`} actions={actionsFor(row)} /></div>
          </li>
        ))}
      </ul>
    </div>
  )
}
