"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { LoadError } from "@/components/oto/oto-ui"
import { OwnerPage } from "@/components/oto/review/list-parts"
import { useLoad } from "@/components/oto/review/use-load"
import { ClubFeatures } from "@/components/owner/clubs/club-features"
import { MatrixList } from "@/components/owner/clubs/matrix-list"
import { loadMatrix, MATRIX_HREF } from "@/components/owner/clubs/matrix-utils"
import { ListSkeleton, PageHead } from "@/components/owner/parts"
import { ProtectedRoute } from "@/components/protected-route"

/** All clubs, or one of them with ?club=<id>. */
function ServiceMatrix() {
  const clubId = useSearchParams().get("club")
  const { data, error, load } = useLoad(loadMatrix)
  const club = data?.clubs.find((c) => c.clubId === clubId)

  if (!data || (clubId && !club)) {
    return (
      <OwnerPage>
        <PageHead title="Service Matrix" subtitle="Which features each club gets, and its contract terms." back={clubId ? { href: MATRIX_HREF, label: "Service Matrix" } : undefined} />
        {error ? <LoadError message={error} onRetry={load} /> : data ? <LoadError message="This club was not found. It may have been deleted." /> : <ListSkeleton rows={6} />}
      </OwnerPage>
    )
  }
  return club ? <ClubFeatures key={club.clubId} club={club} labels={data.labels} onSaved={load} /> : <MatrixList clubs={data.clubs} labels={data.labels} onChanged={load} />
}

export default function FeatureMatrixPage() {
  return <ProtectedRoute requireSystemOwner><Suspense><ServiceMatrix /></Suspense></ProtectedRoute>
}
