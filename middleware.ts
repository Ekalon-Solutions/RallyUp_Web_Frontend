import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isCanonicalHost } from '@/lib/canonical-host'
import { checkDistributedRateLimit } from '@/lib/distributed-rate-limit'
import { VERIFIED_COOKIE, verifyBrowserCookie } from '@/lib/verified-cookie'

const BLOCKED_USER_AGENTS = [
  'wget',
  'curl',
  'python-requests',
  'scrapy',
  'beautifulsoup',
  'selenium',
  'playwright',
  'puppeteer',
  'phantomjs',
  'headless',
  'bot',
  'crawler',
  'spider',
  'scraper',
  'axios',
  'node-fetch',
  'got',
  'httpx',
  'aiohttp',
]

const ALLOWED_BOTS = [
  'googlebot',
  'bingbot',
  'slackbot',
  'twitterbot',
  'facebookexternalhit',
  'linkedinbot',
  'whatsapp',
  'telegrambot',
]

const RATE_LIMITS = {
  default: {
    windowMs: 60 * 1000,
    maxRequests: 100,
  },
  api: {
    windowMs: 60 * 1000,
    maxRequests: 60,
  },
  dashboard: {
    windowMs: 60 * 1000,
    maxRequests: 400,
  },
  // RSC/prefetch headers are client-controlled, so these requests are limited too, at 5x the normal cap.
  rsc: {
    windowMs: 60 * 1000,
    maxRequests: 500,
  },
  rscDashboard: {
    windowMs: 60 * 1000,
    maxRequests: 2000,
  },
} as const

function isBlockedUserAgent(userAgent: string): boolean {
  const ua = userAgent.toLowerCase()
  
  if (ALLOWED_BOTS.some(bot => ua.includes(bot))) {
    return false
  }
  
  return BLOCKED_USER_AGENTS.some(blocked => ua.includes(blocked))
}

function getClientIp(request: NextRequest): string | null {
  const headers = [
    request.headers.get('x-vercel-forwarded-for'),
    request.headers.get('cf-connecting-ip'),
    request.headers.get('x-forwarded-for'),
    request.headers.get('x-real-ip'),
  ]

  for (const value of headers) {
    const ip = value?.split(',')[0]?.trim()
    if (ip) return ip
  }
  return null
}

async function checkRateLimit(
  ip: string | null,
  bucket: keyof typeof RATE_LIMITS,
): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const { windowMs, maxRequests } = RATE_LIMITS[bucket]
  // Never merge unrelated visitors into a single "unknown" bucket. Hosting
  // platforms normally provide one of the trusted forwarding headers above.
  if (!ip) return { allowed: true, retryAfterMs: windowMs }

  // Version the namespace so a deploy is not held hostage by stale counters
  // created before the expiry-repair logic was added.
  const result = await checkDistributedRateLimit(`web:v2:${bucket}:${ip}`, windowMs, maxRequests)
  return { allowed: result.allowed, retryAfterMs: result.retryAfterMs }
}

function hasValidBrowserHeaders(request: NextRequest): boolean {
  const headers = request.headers
  
  const hasAcceptLanguage = headers.has('accept-language')
  const hasAcceptEncoding = headers.has('accept-encoding')
  const hasAccept = headers.has('accept')
  
  return hasAcceptLanguage && hasAcceptEncoding && hasAccept
}

function isSuspiciousRequest(request: NextRequest): boolean {
  const userAgent = request.headers.get('user-agent') || ''

  if (!userAgent) {
    return true
  }

  if (userAgent.includes('HeadlessChrome') || userAgent.includes('Headless')) {
    return true
  }

  if (userAgent.length < 20) {
    return true
  }

  if (!hasValidBrowserHeaders(request)) {
    return true
  }

  return false
}

function isNextJsNavigationRequest(request: NextRequest): boolean {
  return (
    request.headers.has('rsc') ||
    request.headers.has('next-router-prefetch') ||
    request.headers.get('purpose') === 'prefetch'
  )
}

function isProtectedPath(pathname: string): boolean {
  return (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/system-owner-login') ||
    pathname.startsWith('/admin')
  )
}

function isDashboardPath(pathname: string): boolean {
  return pathname.startsWith('/dashboard')
}

function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/')
}

const PUBLIC_BYPASS_PATHS = new Set([
  '/',
  '/about',
  '/affiliations',
  '/delete-account',
  '/challenge',
  '/privacy',
  '/terms',
  '/contact',
  '/faqs',
  '/refund',
  '/child-safety',
  '/splash',
  '/clubs',
  '/merchandise',
  '/membership-plans',
  '/events',
  '/ppsa',
  '/robots.txt',
  '/sitemap.xml',
  '/site.webmanifest',
])

const STATIC_ASSET_RE =
  /\.(ico|png|jpg|jpeg|svg|gif|webp|css|js|json|webmanifest|xml|txt|map|woff|woff2|ttf)$/i

function isStaticOrInternalPath(pathname: string): boolean {
  return (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    STATIC_ASSET_RE.test(pathname)
  )
}

/**
 * Deploy URLs (*.vercel.app, previews, staging) serve the same pages as
 * production, so search engines index them as a duplicate site. Telling them
 * `noindex` on every non-canonical host gets those URLs dropped from the index.
 * Note this deliberately does *not* go in robots.txt: a `Disallow` would stop
 * crawlers fetching the page at all, so they would never see the noindex and
 * already-indexed URLs would linger as bare links in the results.
 */
function blockIndexing(response: NextResponse): NextResponse {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet')
  return response
}

// Club sites live at <slug>.<ROOT_DOMAIN> (e.g. democlub.wingman-pro.com). Unset = path URLs only (local dev).
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.toLowerCase()
const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
// Pages that exist under app/clubs/[slug]; every other path on a club subdomain (login, _next, ...) is served as-is.
const CLUB_SITE_PATH_RE = /^\/(?:$|events\/|membership(?:\/|$)|refunds$|venue-switch$)/

function clubSlugFromHost(request: NextRequest): string | null {
  if (!ROOT_DOMAIN) return null
  const host = (request.headers.get('host') || '').toLowerCase()
  if (!host.endsWith(`.${ROOT_DOMAIN}`)) return null
  const slug = host.slice(0, -ROOT_DOMAIN.length - 1)
  return slug !== 'www' && DNS_LABEL_RE.test(slug) ? slug : null
}

/** /clubs/democlub/events/x on any host -> 308 to democlub.<ROOT_DOMAIN>/events/x */
function legacyClubPathRedirect(request: NextRequest): NextResponse | null {
  if (!ROOT_DOMAIN) return null
  const match = request.nextUrl.pathname.match(/^\/clubs\/([^/]+)(\/.*)?$/)
  const slug = match?.[1].toLowerCase()
  // Slugs that aren't valid DNS labels keep working on the old path until ops renames them.
  if (!slug || !DNS_LABEL_RE.test(slug)) return null
  const proto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '')
  const target = new URL(`${proto}://${slug}.${ROOT_DOMAIN}${match![2] || '/'}`)
  target.search = request.nextUrl.search
  return NextResponse.redirect(target, 308)
}

export async function middleware(request: NextRequest) {
  const redirect = legacyClubPathRedirect(request)
  if (redirect) return redirect

  const clubSlug = clubSlugFromHost(request)
  const clubPath = clubSlug && CLUB_SITE_PATH_RE.test(request.nextUrl.pathname)
    ? `/clubs/${clubSlug}${request.nextUrl.pathname === '/' ? '' : request.nextUrl.pathname}`
    : null
  // Everything below checks the real app path; `pass()` serves the club page when on a club subdomain.
  const pathname = clubPath ?? request.nextUrl.pathname
  const pass = () => {
    if (!clubPath) return NextResponse.next()
    const url = request.nextUrl.clone()
    url.pathname = clubPath
    return NextResponse.rewrite(url)
  }
  const onCanonicalHost = isCanonicalHost(
    request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  )
  const finalize = (response: NextResponse) =>
    onCanonicalHost || clubSlug ? response : blockIndexing(response)

  const ip = getClientIp(request)
  if (isApiPath(pathname)) {
    const limit = await checkRateLimit(ip, 'api')
    if (!limit.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil(limit.retryAfterMs / 1000))
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Retry-After': String(retryAfterSec) },
      })
    }

    // API clients are not browsers, so they must not be sent through the
    // browser-header challenge or user-agent filtering below.
    return finalize(applySecurityHeaders(pass(), pathname))
  }

  // Public pages + static assets skip bot checks and rate limiting entirely.
  if (PUBLIC_BYPASS_PATHS.has(pathname) || isStaticOrInternalPath(pathname)) {
    return finalize(applySecurityHeaders(pass(), pathname))
  }

  const challengeSecret = process.env.CHALLENGE_COOKIE_SECRET?.trim()
  const browserVerified = challengeSecret
    ? await verifyBrowserCookie(request.cookies.get(VERIFIED_COOKIE)?.value, challengeSecret)
    : false
  const userAgent = request.headers.get('user-agent') || ''
  
  if (!browserVerified && isBlockedUserAgent(userAgent)) {
    return new NextResponse('Access Denied', { status: 403 })
  }
  
  if (!browserVerified && isProtectedPath(pathname) && isSuspiciousRequest(request)) {
    return finalize(NextResponse.redirect(new URL('/challenge', request.url)))
  }

  {
    const dash = isDashboardPath(pathname)
    const bucket = isNextJsNavigationRequest(request)
      ? (dash ? 'rscDashboard' : 'rsc')
      : (dash ? 'dashboard' : 'default')
    const limit = await checkRateLimit(ip, bucket)
    if (!limit.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil(limit.retryAfterMs / 1000))
      return new NextResponse('Too Many Requests', { 
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSec),
        }
      })
    }
  }
  
  return finalize(applySecurityHeaders(pass(), pathname))
}

function cameraPermissionsPolicy(pathname: string): string {
  if (
    pathname.startsWith('/dashboard/events/scanner') ||
    pathname.startsWith('/dashboard/quick-scanner') ||
    pathname.startsWith('/vendor/login') ||
    pathname.startsWith('/vendor/onboarding')
  ) {
    return 'camera=(self), geolocation=(self)'
  }
  return 'camera=()'
}

function applySecurityHeaders(response: NextResponse, pathname = '') {
  // X-Frame-Options, X-Content-Type-Options, Referrer-Policy, HSTS and CSP are set
  // for every route in next.config.mjs headers(); don't set them here too.
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set(
    'Permissions-Policy',
    `${cameraPermissionsPolicy(pathname)}, microphone=(), interest-cohort=()`
  )
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
