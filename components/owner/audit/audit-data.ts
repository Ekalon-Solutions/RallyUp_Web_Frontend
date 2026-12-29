import { apiClient } from "@/lib/api"
import { CONSTRAINT_KEYS, CONSTRAINT_LABELS } from "@/lib/billingConstraints"
import { CLUB_FEATURE_KEYS, FEATURE_LABELS } from "@/lib/clubFeatures"
import { ACTION_LABELS, REASON_LABELS, ROLE_LABELS } from "./audit-labels"

export type AuditTab = "changes" | "requests" | "actions"
export interface AuditFilters { search: string; days: string; kind: string; risk: string }

/** One line of any of the three logs. */
export interface AuditRow {
  id: string; at: string; actor: string; role: string; club?: string; title: string; description?: string
  oldValue: string; newValue: string; reason?: string; ip?: string; userAgent?: string
  tag?: { tone: "error" | "warning" | "neutral"; label: string }
}
export interface AuditPage { rows: AuditRow[]; page: number; pages: number; total: number }

type ClubRef = { _id: string; name?: string } | string | null
interface FeatureEntry { _id: string; club: ClubRef; actorId: string; actorType: string; actorName?: string; featureKey: string; oldValue: string; newValue: string; reasonCode?: string; summary: string; ipAddress?: string; userAgent?: string; createdAt: string }
interface ActionEntry { _id: string; club?: ClubRef; actorId: string; actorType: string; actorName?: string; action: string; oldState: string; newState: string; summary?: string; riskLevel: "low" | "medium" | "high"; ipAddress?: string; deviceInfo?: { userAgent?: string }; metadata?: Record<string, unknown>; createdAt: string }
interface LimitRequest { _id: string; clubId: { _id: string; name: string } | null; featureKey: string; currentLimit: number; requestedLimit: number; justification: string; createdAt: string }

export const PAGE_SIZE = 50
export const PERIODS = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"]].map(([value, label]) => ({ value, label }))
const label = (labels: Record<string, string>, key: string) => labels[key] ?? key.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())
export const keyLabel = (key: string) => ({ billing_tier: "Billing tier", bulk_update: "Bulk update" })[key] ?? CONSTRAINT_LABELS[key] ?? label(FEATURE_LABELS, key)
const options = (all: string, keys: readonly string[], text: (key: string) => string) => [{ value: "all", label: all }, ...keys.map((k) => ({ value: k, label: text(k) }))]
export const KINDS: Record<AuditTab, { value: string; label: string }[]> = {
  changes: [{ value: "all", label: "All changes" }, { value: "alerts", label: "Security alerts only" }, ...options("", CLUB_FEATURE_KEYS, keyLabel).slice(1)],
  requests: options("All features and limits", [...CLUB_FEATURE_KEYS, ...CONSTRAINT_KEYS], keyLabel),
  actions: options("All actions", Object.keys(ACTION_LABELS), (k) => ACTION_LABELS[k]),
}
export const RISKS = [["all", "All risk levels"], ["high", "High risk"], ["medium", "Medium risk"], ["low", "Low risk"]].map(([value, text]) => ({ value, label: text }))

const day = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10)
const clubName = (club?: ClubRef) => (club && typeof club === "object" ? club.name : undefined)

/** Stored values are plain text or JSON such as {"enabled":true,"state":"trial"}. */
export function valueText(raw: string): string {
  if (!raw) return "—"
  try {
    const value = JSON.parse(raw)
    if (value === null || typeof value !== "object") return String(value)
    if (value.enabled === undefined) return JSON.stringify(value)
    const state = value.state && !["active", "inactive"].includes(value.state) ? ` (${String(value.state).replace(/_/g, " ")})` : ""
    return `${value.enabled ? "On" : "Off"}${state}`
  } catch {
    return /^[a-z]+(_[a-z]+)*$/.test(raw) ? label({}, raw) : raw
  }
}

const isAlert = (e: FeatureEntry) => e.featureKey === "wa_marketing" && valueText(e.newValue).startsWith("On")
const role = (type: string) => ROLE_LABELS[type] ?? "Admin"

const featureRow = (e: FeatureEntry): AuditRow => ({
  id: e._id, at: e.createdAt, actor: e.actorName || `Account ${e.actorId.slice(-8)}`, role: role(e.actorType), club: clubName(e.club), title: keyLabel(e.featureKey), description: e.summary,
  oldValue: valueText(e.oldValue), newValue: valueText(e.newValue), reason: e.reasonCode && label(REASON_LABELS, e.reasonCode), ip: e.ipAddress, userAgent: e.userAgent,
  tag: isAlert(e) ? { tone: "error", label: "Security alert" } : undefined,
})
const limitRow = (r: LimitRequest): AuditRow => ({
  id: `limit-${r._id}`, at: r.createdAt, actor: "Club admin", role: "Admin", club: r.clubId?.name, title: keyLabel(r.featureKey), description: r.justification,
  oldValue: String(r.currentLimit), newValue: String(r.requestedLimit), reason: "Limit increase", tag: { tone: "neutral", label: "Limit increase" },
})
const RISK_TAGS: Record<string, AuditRow["tag"]> = { high: { tone: "error", label: "High risk" }, medium: { tone: "warning", label: "Medium risk" } }
const actionRow = (e: ActionEntry): AuditRow => ({
  id: e._id, at: e.createdAt, actor: e.actorName || `Account ${e.actorId.slice(-8)}`, role: role(e.actorType), club: clubName(e.club), title: label(ACTION_LABELS, e.action), description: e.summary,
  oldValue: valueText(e.oldState), newValue: valueText(e.newState), reason: typeof e.metadata?.reason === "string" ? e.metadata.reason.trim() || undefined : undefined, ip: e.ipAddress, userAgent: e.deviceInfo?.userAgent,
  tag: RISK_TAGS[e.riskLevel],
})

interface Body<T> { data?: T[]; pagination?: { page: number; pages: number; total: number } }
interface Reply { success: boolean; data?: unknown; error?: string; message?: string }
function read<T>(res: unknown, message: string): Required<Body<T>> {
  const reply = res as Reply
  if (!reply.success) throw new Error(reply.error || reply.message || message)
  const body = reply.data as Body<T> | T[] | undefined
  const data = Array.isArray(body) ? body : body?.data ?? []
  return { data, pagination: (Array.isArray(body) ? undefined : body?.pagination) ?? { page: 1, pages: 1, total: data.length } }
}

const slicePage = (rows: AuditRow[], page: number): AuditPage => ({ rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, pages: Math.max(1, Math.ceil(rows.length / PAGE_SIZE)), total: rows.length })
const chosen = (value: string) => (value === "all" ? undefined : value)
const range = (f: AuditFilters) => ({ search: f.search.trim() || undefined, startDate: day(Number(f.days)), endDate: day(0) })

async function loadChanges(f: AuditFilters, page: number): Promise<AuditPage> {
  if (f.kind === "alerts") {
    // ponytail: the server cannot filter on the new value, so alerts come from the 200 newest marketing changes.
    const { data } = read<FeatureEntry>(await apiClient.getClubFeatureAuditLog({ ...range(f), featureKey: "wa_marketing", page: 1, limit: 200 }), "Could not load the audit log")
    return slicePage(data.filter(isAlert).map(featureRow), page)
  }
  const { data, pagination } = read<FeatureEntry>(await apiClient.getClubFeatureAuditLog({ ...range(f), featureKey: chosen(f.kind), page, limit: PAGE_SIZE }), "Could not load the audit log")
  return { rows: data.map(featureRow), ...pagination }
}

/** Feature inquiries and limit requests are two lists on the server; here they are one, newest first. */
async function loadRequests(f: AuditFilters, page: number): Promise<AuditPage> {
  const isLimit = (CONSTRAINT_KEYS as readonly string[]).includes(f.kind)
  const [audit, limits] = await Promise.all([
    isLimit ? null : apiClient.getClubFeatureAuditLog({ ...range(f), featureKey: chosen(f.kind), reasonCode: "UPGRADE_INQUIRY", page: 1, limit: 200 }),
    apiClient.getAllLimitRequests(),
  ])
  const features = audit ? read<FeatureEntry>(audit, "Could not load the requests").data.map((e) => ({ ...featureRow(e), tag: { tone: "warning" as const, label: "Feature upgrade" } })) : []
  const search = f.search.trim().toLowerCase()
  const from = new Date(day(Number(f.days))).getTime()
  const increases = read<LimitRequest>(limits, "Could not load the requests").data
    .filter((r) => new Date(r.createdAt).getTime() >= from && (f.kind === "all" || r.featureKey === f.kind))
    .filter((r) => !search || [r.clubId?.name, keyLabel(r.featureKey), r.featureKey, r.justification].some((text) => text?.toLowerCase().includes(search)))
  return slicePage([...features, ...increases.map(limitRow)].sort((a, b) => b.at.localeCompare(a.at)), page)
}

async function loadActions(f: AuditFilters, page: number): Promise<AuditPage> {
  const { data, pagination } = read<ActionEntry>(await apiClient.getAdminActionsAuditLog({ ...range(f), action: chosen(f.kind), riskLevel: chosen(f.risk), page, limit: PAGE_SIZE }), "Could not load the admin actions")
  return { rows: data.map(actionRow), ...pagination }
}

export const loadAudit = (tab: AuditTab, filters: AuditFilters, page: number) => ({ changes: loadChanges, requests: loadRequests, actions: loadActions })[tab](filters, page)

export interface AuditStats { total: number; today: string; clubs: string; alerts: number }
/** Figures above the club changes. ponytail: counted from the 200 newest records; ask the server for totals if a month outgrows that. */
export async function loadStats(): Promise<AuditStats> {
  const [all, month, marketing] = await Promise.all([
    apiClient.getClubFeatureAuditLog({ startDate: "2020-01-01", limit: 1 }),
    apiClient.getClubFeatureAuditLog({ startDate: day(30), limit: 200 }),
    apiClient.getClubFeatureAuditLog({ startDate: day(30), featureKey: "wa_marketing", limit: 200 }),
  ].map(async (request) => read<FeatureEntry>(await request, "Could not load the figures")))
  const today = new Date().toDateString()
  const count = (n: number, capped: boolean) => `${n.toLocaleString()}${capped ? "+" : ""}`
  const todayCount = month.data.filter((e) => new Date(e.createdAt).toDateString() === today).length
  const clubs = new Set(month.data.map((e) => (typeof e.club === "string" ? e.club : e.club?._id)).filter(Boolean)).size
  return { total: all.pagination.total, today: count(todayCount, todayCount === 200), clubs: count(clubs, month.pagination.total > 200), alerts: marketing.data.filter(isAlert).length }
}

/** Opens the server's print page, from which the browser saves a PDF. */
export async function openComplianceReport(f: AuditFilters): Promise<"opened" | "blocked" | "failed"> {
  // The tab has to open inside the click, or the browser blocks it.
  const tab = window.open("", "_blank")
  const html = await apiClient.fetchAuditReportHtml({ ...range(f), featureKey: f.kind === "alerts" ? "wa_marketing" : chosen(f.kind) })
  if (!html) { tab?.close(); return "failed" }
  if (!tab) return "blocked"
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
  tab.location.href = url
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
  return "opened"
}

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
export const shortDate = (iso: string) => `${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(new Date(iso).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) })}, ${time(iso)}`
export const fullDate = (iso: string) => `${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${time(iso)}`
export function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`
  const days = Math.floor(minutes / 1440)
  return days === 1 ? "Yesterday" : days < 60 ? `${days} days ago` : `${Math.floor(days / 30)} months ago`
}
