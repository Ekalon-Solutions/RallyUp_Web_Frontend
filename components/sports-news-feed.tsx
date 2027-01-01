"use client"

import { useEffect, useState } from "react"
import { ExternalLink, Newspaper } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient, type ClubNewsFeed } from "@/lib/api"
import { formatLocalDate } from "@/lib/timezone"

/** Outside sports news, ranked for one club's members. */
export function SportsNewsFeed({ clubId }: { clubId: string | null }) {
  // A new club starts a new list.
  return clubId ? <Feed key={clubId} clubId={clubId} /> : <Message title="No club selected" text="Choose a club to see its sports news" />
}

function Message({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex min-h-64 flex-col items-center justify-center p-6 text-center">
        <Newspaper className="mb-4 h-12 w-12 text-muted-foreground" />
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-muted-foreground">{text}</p>
        {children}
      </CardContent>
    </Card>
  )
}

function Feed({ clubId }: { clubId: string }) {
  const [feed, setFeed] = useState<ClubNewsFeed | null>(null)
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let current = true
    setLoading(true)
    setError("")
    apiClient.getClubNewsFeed(clubId, page).then((res) => {
      if (!current) return
      setLoading(false)
      if (!res.success || !res.data) return setError(res.message || res.error || "Sports news could not be loaded")
      const next = res.data
      // The ranking can move between two pages, so a story may come back.
      setFeed((old) => (old && page > 1 ? { ...next, stories: [...old.stories, ...next.stories.filter((s) => !old.stories.some((o) => o.id === s.id))] } : next))
    })
    return () => { current = false }
  }, [clubId, page, attempt])

  const retry = <Button variant="outline" className="mt-4" disabled={loading} onClick={() => setAttempt((n) => n + 1)}>Try again</Button>

  if (!feed) {
    if (error) return <Message title="Something went wrong" text={error}>{retry}</Message>
    return <div role="status" aria-label="Loading sports news" className="space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 rounded-lg" />)}</div>
  }
  if (!feed.stories.length) return <Message title="No sports news yet" text="Check back later for the latest stories" />

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{feed.teamName ? `Stories about ${feed.teamName} come first.` : "The latest stories from every sport."} They open on the publisher’s site.</p>
      <ul className="space-y-4">
        {feed.stories.map((story) => (
          <li key={story.id}>
            <Card className="relative transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted/50">
              <CardContent className="flex gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <h3 className="font-semibold leading-snug [overflow-wrap:anywhere]">
                    <a href={story.url} target="_blank" rel="noopener noreferrer" className="outline-none after:absolute after:inset-0">{story.title}<span className="sr-only"> (opens in a new tab)</span></a>
                  </h3>
                  {story.summary && <p className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{story.summary}</p>}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <Badge variant={story.tag === "Your club" ? "default" : "secondary"}>{story.tag}</Badge>
                    <span>{story.sources.join(", ")}</span>
                    <span aria-hidden>·</span>
                    <span>{formatLocalDate(story.publishedAt, "relative")}</span>
                    <ExternalLink aria-hidden className="h-3 w-3" />
                  </div>
                </div>
                {story.imageUrl && (
                  <img src={story.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.hidden = true }} className="h-20 w-28 shrink-0 rounded-md object-cover sm:h-24 sm:w-40" />
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      {error ? <div role="alert" className="text-center text-sm"><p>{error}</p>{retry}</div>
        : page < feed.pages && <Button variant="outline" className="w-full" disabled={loading} onClick={() => setPage((n) => n + 1)}>{loading ? "Loading..." : "Show more"}</Button>}
    </div>
  )
}
