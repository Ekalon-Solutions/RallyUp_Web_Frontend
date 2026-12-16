// Returns a URL safe to navigate to, or null. Allowed: a single-slash relative path,
// same-origin URL, or https URL on NEXT_PUBLIC_NOTIFICATION_LINK_ALLOWED_HOSTS (comma list).
export function safeNotificationUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const url = raw.trim()
  if (/^\/(?![\/\\])/.test(url)) return url
  if (typeof window === "undefined") return null
  try {
    const parsed = new URL(url)
    if (parsed.origin === window.location.origin) return parsed.href
    const allowed = (process.env.NEXT_PUBLIC_NOTIFICATION_LINK_ALLOWED_HOSTS || "")
      .split(",").map((h) => h.trim().toLowerCase()).filter(Boolean)
    return parsed.protocol === "https:" && allowed.includes(parsed.host.toLowerCase()) ? parsed.href : null
  } catch {
    return null
  }
}
