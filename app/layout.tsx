import type React from "react"
import type { Metadata } from "next"
import { Poppins, Purple_Purse } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeColorMeta } from "@/components/theme-color-meta"
import { AuthProvider } from "@/contexts/auth-context"
import { CartProvider } from "@/contexts/cart-context"
import { CurrencyProvider } from "@/contexts/currency-context"
import { SocketWrapper } from "@/components/socket-wrapper"
import { Toaster } from "sonner"
import Analytics from "@/components/Analytics"
import { AntiScrapingProtection } from "@/components/anti-scraping-protection"
import { EkalonBranding } from "@/components/ekalon-branding"
import { DashboardThemeProvider } from "@/components/dashboard-theme-provider"
import { AppUpdateWatcher } from "@/components/app-update-watcher"
import Script from "next/script"
import { CANONICAL_ORIGIN } from "@/lib/canonical-host"
import { Teko, Hind } from "next/font/google" // merge with your existing import

// new final website
const teko = Teko({ subsets: ["latin"], weight: ["700"], variable: "--font-teko" })
const hind = Hind({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-hind" })
// 
const poppins = Poppins({
  subsets: ["latin"],
  display: 'swap',
  preload: true,
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-poppins',
})

const purplePurse = Purple_Purse({
  subsets: ["latin"],
  weight: "400",
  variable: '--font-purple-purse',
})

export const metadata: Metadata = {
  // Always the production origin, never the deploy URL: NEXT_PUBLIC_SITE_URL
  // points at the Vercel deployment, which would make every canonical and OG
  // URL advertise that host to search engines.
  metadataBase: new URL(CANONICAL_ORIGIN),
  // Self-referencing canonical on every page, so the copies served from deploy
  // URLs point back at wingman-pro.com instead of competing with it.
  alternates: {
    canonical: './',
  },
  title: {
    default: "Wingman Pro - Intelligent Sports Club Management Software",
    template: "%s | Wingman Pro"
  },
  description: "The world's first AI-enhanced platform built exclusively for Supporter Groups and Sports Clubs. Revolutionize your club management with intelligent membership management, ticketing, and fan engagement.",
  keywords: [
    "sports club management",
    "supporter group software",
    "membership management",
    "sports ticketing",
    "fan engagement platform",
    "club administration",
    "sports organization software",
    "AI-powered club management",
    "sports ecommerce",
    "member management system"
  ],
  authors: [{ name: "RallyUp Solutions" }],
  creator: "RallyUp Solutions Private Limited",
  publisher: "RallyUp Solutions Private Limited",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Wingman Pro",
    title: "Wingman Pro - Revolutionize Your Sports Club Management",
    description: "The world's first AI-enhanced platform built exclusively for Supporter Groups and Sports Clubs. Replace spreadsheets and fragmented tools with one powerful, secure Operating System.",
    images: [
      {
        url: "/Webpage Assets 01.png",
        width: 1200,
        height: 630,
        alt: "Wingman Pro - Global Sports Community Management Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wingman Pro - Revolutionize Your Sports Club Management",
    description: "The world's first AI-enhanced platform for Supporter Groups and Sports Clubs. Intelligent membership management, ticketing, and fan engagement.",
    images: ["/Webpage Assets 01.png"],
    creator: "@WingmanPro",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/WingmanPro Logo (White BG).svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
  category: 'technology',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/WingmanPro Logo (White BG).svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#0ea5e9" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover" />
      </head>

      <body className={`${poppins.className} ${poppins.variable} ${purplePurse.variable} ${teko.variable} ${hind.variable} bg-background text-foreground min-h-screen`} suppressHydrationWarning>
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-SRLNL9FQ0G"}`}
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-SRLNL9FQ0G"}');
          `}
        </Script>
        <AppUpdateWatcher />
        <Analytics />
        <AntiScrapingProtection />
        {/* <DashboardThemeProvider /> */}
        <ThemeProvider
          defaultTheme="dark"
          // forcedTheme="dark"
          attribute="class"
          // defaultTheme="system"
          // enableSystem
          disableTransitionOnChange
        >
          <ThemeColorMeta />
          <AuthProvider>
            <SocketWrapper>
              <CartProvider>
                <CurrencyProvider>
                {children}
                <EkalonBranding />
                <Toaster />
                </CurrencyProvider>
              </CartProvider>
            </SocketWrapper>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
