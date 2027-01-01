"use client"

import { Suspense } from "react"
import { NewsFeed } from "@/components/owner/news/news-feed"
import { ProtectedRoute } from "@/components/protected-route"

export default function NewsFeedPage() {
  return (
    <ProtectedRoute requireSystemOwner>
      <Suspense><NewsFeed /></Suspense>
    </ProtectedRoute>
  )
}
