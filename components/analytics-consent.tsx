"use client"

import { useEffect, useState } from "react"
import Script from "next/script"
import { Button } from "@/components/ui/button"
import { GOOGLE_ANALYTICS_MEASUREMENT_ID } from "@/lib/analytics-config"

const KEY = "analytics-consent"

// Loads Google Analytics only after the visitor accepts; default is no tracking.
export function AnalyticsConsent() {
  const [choice, setChoice] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    setChoice(localStorage.getItem(KEY))
  }, [])

  const decide = (value: "accepted" | "declined") => {
    localStorage.setItem(KEY, value)
    setChoice(value)
  }

  if (choice === "accepted") {
    return (
      <>
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_MEASUREMENT_ID}`}
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ANALYTICS_MEASUREMENT_ID}');
          `}
        </Script>
      </>
    )
  }
  if (choice !== null) return null // still reading storage, or declined

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] mx-auto max-w-xl rounded-lg border bg-background p-4 shadow-lg sm:left-auto">
      <p className="text-sm text-muted-foreground">
        We use analytics cookies to understand how the site is used. Allow them?
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => decide("declined")}>Decline</Button>
        <Button size="sm" onClick={() => decide("accepted")}>Accept</Button>
      </div>
    </div>
  )
}
