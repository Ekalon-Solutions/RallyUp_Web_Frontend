import { getApiUrl } from './config';
import { triggerBlobDownload } from './utils';
import { patchEventResponseData } from './eventDisplayAdjustments';
import {
  CLUB_FEATURE_DISABLED_EVENT,
  MEMBER_ENTITLEMENTS_CHANGED_EVENT,
  type ClubFeatureKey,
} from './clubFeatures';
import type { PlanAttributes, PlanMemberDiscount } from './membershipPlanConfig';
import type { BackgroundMode, FieldPositions } from './membershipCardFields';
import type { ForumComment, ForumSettings, MemberOverview, ReactionRow, ReactionType, Report, SubTopic, Thread, ThreadPatch } from '../types/forum';

const API_BASE_URL = getApiUrl('');

/** Dispatched on any 401 response from an authenticated request, so listeners can force-logout. */
export const SESSION_EXPIRED_EVENT = 'rallyup:session-expired';

// Endpoints where a 401 is an expected outcome, not a sign the session expired:
// pre-auth OTP/login calls, the account-switch call itself, and the profile
// endpoints checkAuth() probes in a discovery loop (trying user/admin/system-owner
// profiles in turn, expecting most of them to 401).
const SESSION_EXPIRY_EXEMPT_ENDPOINTS = [
  '/otp/send',
  '/otp/verify',
  '/otp/verify-email-otp',
  '/otp/resend',
  '/users/login',
  '/users/register',
  '/users/sso-exchange',
  '/admin/login',
  '/system-owner/login',
  '/system-owner/register',
  '/role-switch/switch',
  '/role-switch/available',
  '/users/profile',
  '/admin/profile',
  '/system-owner/profile',
];

export interface Comment {
  _id: string;
  user?: { _id: string; name: string; avatar?: string; role?: string };
  author?: { _id: string; name: string; avatar?: string; role?: string };
  authorName?: string;
  authorModel?: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  likesCount?: number;
  likes?: string[];
  isLiked?: boolean;
  isDeleted?: boolean;
  isEdited?: boolean;
  deletedAt?: string;
  replies?: Comment[];
  parentCommentId?: string;
}

export interface CommentResponse {
  comments: Comment[];
  totalComments?: number;
  page?: number;
  totalPages?: number;
  pagination?: { pages?: number; total?: number; limit?: number; page?: number };
}

export interface ClubPickupAddress {
  _id: string;
  label: string;
  pickupLocation: string;
  name: string;
  email?: string;
  phone: string;
  street: string;
  address2?: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  shiprocketId?: number;
  isDefault?: boolean;
}

export interface GTSLeagueOption {
  idLeague: string;
  name: string;
  badge: string;
  members: number;
  joined: boolean;
}

export interface GTSJoinedLeague {
  competitionId: string;
  idLeague: string;
  name: string;
  badge: string;
  season: string;
  status: 'active' | 'left' | null;
  syncStatus: 'ok' | 'degraded';
  lastSyncedAt: string | null;
}

export type GTSFixtureStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled' | 'abandoned';

export interface GTSLeagueFixture {
  idEvent: string;
  strEvent: string;
  strHomeTeam: string;
  strAwayTeam: string;
  strHomeTeamBadge?: string | null;
  strAwayTeamBadge?: string | null;
  dateEvent: string;
  strTime: string;
  strTimestamp?: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  strStatus: string;
  strLeague?: string | null;
  status: GTSFixtureStatus;
  round: number | null;
  matchdayKey: string;
  locked: boolean;
}

export interface GTSLeaguePrediction {
  _id: string;
  fixtureId: string;
  homeScore: number;
  awayScore: number;
  pointsEarned?: number | null;
  result?: 'exact' | 'close' | 'correct_outcome' | 'incorrect' | null;
}

export interface GTSBoardEntry {
  userId: string;
  firstName: string;
  lastName: string;
  clubName: string;
  points: number;
  exact: number;
  close: number;
  correct: number;
  rank: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errorDetails?: {
    status?: number;
    statusText?: string;
    endpoint?: string;
    url?: string;
    details?: any;
    type?: string;
    errors?: string[];
    validationErrors?: string[];
  };
  status?: number;
}

export interface WhatsAppMarketingTerms {
  version: string;
  title: string;
  ratePerMessage: number;
  gstPercent: number;
  paragraphs: string[];
}

export interface WhatsAppBulkPreview {
  audienceRequested: number;
  eligible: number;
  excluded: { optedOut: number; blocked: number; cooldown: number; invalidPhone: number };
  ratePerMessage: number;
  gstPercent: number;
  baseCost: number;
  gstAmount: number;
  totalCost: number;
}

export interface WhatsAppBulkSendResult {
  result: 'sent' | 'partial' | 'rejected';
  eligible: number;
  sent: number;
  failed: number;
  queued: number;
  suppressed: { optedOut: number; blocked: number; cooldown: number; invalidPhone: number };
  estimatedCostInr: number;
}

export interface WhatsAppTemplateButton {
  type: string;
  text: string;
  url?: string;
  phoneNumber?: string;
  example?: string;
  index: number;
  urlIndex?: number;
}

export interface WhatsAppMarketingTemplate {
  name: string;
  status: string;
  category: string;
  type?: string;
  headerFormat?: string;
  bodyPreview?: string;
  footerPreview?: string;
  buttons?: WhatsAppTemplateButton[];
  variableIndexes: number[];
}

export interface WhatsAppSafetyLogEntry {
  _id: string;
  clubId: string;
  clubName?: string;
  triggeredByName?: string;
  triggeredByRole?: string;
  templateName: string;
  result: 'sent' | 'partial' | 'rejected';
  rejectionReason?: string;
  audienceRequested: number;
  eligible: number;
  sent: number;
  failed: number;
  suppressed: { optedOut: number; blockedMember: number; cooldown: number; invalidPhone: number };
  estimatedCostInr: number;
  userBlocksReported: number;
  spamReports: number;
  createdAt: string;
}

export interface WhatsAppBillingRunStatus {
  periodLabel: string;
  status: 'running' | 'completed' | 'failed';
  totalClubs: number;
  processedClubs: number;
  totalMessages: number;
  totalRevenue: number;
  currency: string;
  progressPercent: number;
  error?: string;
  startedAt: string;
  completedAt?: string;
}

export interface WhatsAppBillingInvoice {
  _id: string;
  clubId: string;
  clubName?: string;
  invoiceNumber: string;
  periodLabel: string;
  marketingMessageCount: number;
  ratePerMessage: number;
  baseAmount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  currency: string;
  zeroBill: boolean;
  proratedFrom?: string;
  prorationNote?: string;
  settlementNote: string;
  status: 'draft' | 'issued';
  locked: boolean;
  createdAt: string;
}

export interface WhatsAppCreditDebitNote {
  _id: string;
  invoiceId: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  createdByName?: string;
  createdAt: string;
}

export interface WhatsAppStatusCardWarning {
  type: 'low_tier' | 'billing' | 'api_disconnected' | 'not_configured' | 'plan_limit';
  severity: 'warning' | 'error';
  message: string;
}

export interface WhatsAppStatusCard {
  serviceActive: boolean;
  tcAccepted: boolean;
  enabled: boolean;
  apiConnected: boolean;
  connectionStatus: 'active' | 'error' | 'unconfigured';
  ratePerMessage: number;
  gstPercent: number;
  usage: { marketing: number; utility: number; authentication: number; month: string };
  /** Total messages sent this month, across all categories — matches Club plan usage. */
  planUsed: number;
  /** Monthly WhatsApp message cap from the club's billing plan (null = no plan cap). */
  planLimit: number | null;
  approvedTemplates: number | null;
  totalTemplates: number | null;
  metaTier: string;
  tierLimit: number;
  warnings: WhatsAppStatusCardWarning[];
  sparkline: number[];
  supportUrl: string;
  messagingUrl: string;
}

export interface WhatsAppMarketingStatus {
  enabled: boolean;
  tcAccepted: boolean;
  currentVersion: string;
  acceptedVersion: string | null;
  needsAcceptance: boolean;
  ratePerMessage: number;
  gstPercent: number;
  lastAcceptedByName: string | null;
  lastAcceptedAt: string | null;
}

export interface WhatsAppServiceEmailRecipient {
  email: string;
  role: 'primary_owner' | 'sub_admin';
  delivered: boolean;
  openedAt?: string;
  openCount: number;
}

export interface WhatsAppServiceEmailEntry {
  _id: string;
  clubId: string;
  type: 'activation' | 'deactivation';
  ticketId: string;
  recipients: WhatsAppServiceEmailRecipient[];
  status: 'sent' | 'partial' | 'failed';
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  createdAt: string;
}

export type WhatsAppOptInAction =
  | 'enabled'
  | 'disabled'
  | 're_enabled'
  | 'system_override_disabled'
  | 'reset_role_change'
  | 'communication_error';

export interface WhatsAppOptInLogEntry {
  _id: string;
  clubId: string;
  clubName?: string;
  action: WhatsAppOptInAction;
  previousEnabled: boolean;
  newEnabled: boolean;
  actorId?: string;
  actorName?: string;
  actorModel: 'Admin' | 'SystemOwner' | 'User';
  source: 'mobile_app' | 'web_dashboard' | 'system';
  tcVersion?: string;
  ipAddress?: string;
  note?: string;
  createdAt: string;
}

export interface WhatsAppOptInCurrentStatus {
  enabled: boolean;
  activeSince: string | null;
  consecutiveDaysActive: number;
  lastAction: WhatsAppOptInAction | null;
  lastChangeAt: string | null;
  lastChangeBy: string | null;
}

export type WhatsAppMetaTier = 'TIER_250' | 'TIER_1K' | 'TIER_10K' | 'TIER_100K' | 'UNLIMITED';

export interface WhatsAppConfig {
  channelId: string;
  namespace: string;
  apiKeyMasked: string;
  envConfigured: boolean;
  metaTier: WhatsAppMetaTier;
  tierLimit: number;
  marketingRatePerMessage: number;
  connectionStatus: 'active' | 'error' | 'unconfigured';
  lastError?: { code?: string; message?: string; at?: string } | null;
  lastCheckedAt?: string | null;
  sentInWindow: number;
  updatedByName?: string | null;
  updatedAt?: string;
}

export interface WhatsAppMessageLogEntry {
  _id: string;
  messageId: string;
  templateName: string;
  recipientPhone: string;
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'suppressed';
  metaErrorCode?: string;
  metaErrorMessage?: string;
  createdAt: string;
}

export type ResendTicketCode =
  | 'OK'
  | 'INVALID_ID'
  | 'NOT_FOUND'
  | 'NOT_AUTHORIZED'
  | 'NOT_CONFIRMED'
  | 'EVENT_ENDED'
  | 'RATE_LIMITED'
  | 'NUMBER_MISSING'
  | 'SEND_FAILED';

export interface ResendTicketWhatsAppInfo {
  messageCount?: number;
  sentCount?: number;
  failedCount?: number;
  attendees?: Array<{ attendeeName: string; phone: string; ok: boolean; error?: string }>;
}

export type ResendTicketResult = ApiResponse<{
  message: string;
  code?: ResendTicketCode;
  retryAfter?: number;
  whatsapp?: ResendTicketWhatsAppInfo;
}>;



export interface User {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  countryCode: string;
  isPhoneVerified: boolean;
  role: 'member';
  first_name?: string;
  last_name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state_province?: string;
  zip_code?: string;
  country?: string;
  preferredCurrency?: string | null;

  club?: Club;
  membershipPlan?: string;
  membershipExpiry?: string;
  isActive?: boolean;
  volunteering?: VolunteerProfile;
  notificationPreferences?: {
    events: boolean;
    membershipRenewals: boolean;
    membershipExpiry: boolean;
    newMerchandise: boolean;
    pollResults: boolean;
    newsUpdates: boolean;
    orders?: boolean;
    refunds?: boolean;
    ticketStatus?: boolean;
  };
  memberships?: Array<{
    _id: string;
    club_id?: {
      _id: string;
      name: string;
      description?: string;
      logo?: string;
      status: string;
    };
    membership_level_id: {
      _id: string;
      name: string;
      description: string;
      price: number;
      currency: string;
      features: any;
    };
    status: 'active' | 'pending' | 'expired' | 'cancelled';
    start_date: string;
    end_date?: string;
  }>;
  profilePicture?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminClubContext {
  clubId: string;
  role: string;
  adminTier: string;
  permissionsMatrix?: Record<string, { view: boolean; edit: boolean }>;
  permissions?: {
    _matrix?: Record<string, { view: boolean; edit: boolean }>;
    [key: string]: any;
  };
}

export interface Admin {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  countryCode: string;
  isPhoneVerified: boolean;
  role: 'admin' | 'super_admin' | 'vendor';
  adminTitle?: string;
  isVendor?: boolean;
  last_active_device_id?: string;
  club?: Club;
  clubs?: Club[];
  superAdminClubIds?: string[];
  clubAdminContexts?: AdminClubContext[];
  isActive?: boolean;
  volunteering?: VolunteerProfile;
  notificationPreferences?: {
    events: boolean;
    membershipRenewals: boolean;
    membershipExpiry: boolean;
    newMerchandise: boolean;
    pollResults: boolean;
    newsUpdates: boolean;
    orders?: boolean;
    refunds?: boolean;
    ticketStatus?: boolean;
  };
  profilePicture?: string;
  memberships?: Array<{
    _id: string;
    club_id: {
      _id: string;
      name: string;
      description?: string;
      logo?: string;
      status: string;
    };
    membership_level_id: {
      _id: string;
      name: string;
      description: string;
      price: number;
      currency: string;
      features: any;
    };
    status: 'active' | 'pending' | 'expired' | 'cancelled';
    start_date: string;
    end_date?: string;
  }>;
  preferredCurrency?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SystemOwner {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  countryCode: string;
  isPhoneVerified: boolean;
  role: 'system_owner';
  isActive?: boolean;
  profilePicture?: string;
  preferredCurrency?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TriggerMapChannelEntry {
  channel: 'email' | 'in_app';
  isCustomized: boolean;
  suppressionEnabled: boolean;
  priority: number;
  delayAfterEventEndHours: number | null;
  featureFlagKey: string | null;
  templateId: string | null;
}

export interface TriggerMapEntry {
  eventKey: string;
  triggerType: string;
  triggerLabel: string;
  journeyStage: string;
  channels: TriggerMapChannelEntry[];
}

export interface NotificationCTA {
  label: string;
  url: string;
}

export interface InAppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  cta?: NotificationCTA;
  metadata?: any;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}



export interface News {
  _id: string;
  title: string;
  content: string;
  summary?: string;
  author: string;
  authorId: string;
  authorModel: 'Admin' | 'User';
  club: Club;
  tags: string[];
  category: 'general' | 'event' | 'announcement' | 'update' | 'achievement';
  priority: 'low' | 'medium' | 'high';
  isPublished: boolean;
  publishedAt?: string;
  images: string[];
  featuredImage?: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AlbumMediaItem {
  _id: string;
  url: string;
  key: string;
  type: 'image' | 'video';
  mimeType: string;
  size: number;
  name: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface Album {
  _id: string;
  clubId: string;
  name: string;
  description?: string;
  folderPath?: string;
  coverImage?: string;
  coverImageKey?: string;
  coverImageSetManually: boolean;
  mediaItems: AlbumMediaItem[];
  totalSize: number;
  createdBy: string;
  isDeleted: boolean;
  lastNotificationSentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type StorageAlertLevel = 'warning' | 'danger' | 'critical' | 'exceeded';

export interface StorageAlertStatus {
  usagePercent: number;
  usedGb: number;
  totalGb: number;
  alertLevel: StorageAlertLevel | null;
  hasCancelledSubscription: boolean;
  overageGb: number;
  showUpgradeModal: boolean;
}

export interface GalleryStorageSummary {
  clubId: string;
  albumsCount: number;
  usage: {
    usedBytes: number;
    totalBytes: number;
    availableBytes: number;
    usedGb: number;
    totalGb: number;
    availableGb: number;
  };
  upgrades: Array<{
    _id: string;
    plan: 'monthly' | 'annual' | 'quarterly';
    storageGb: number;
    additionalBytes: number;
    amount: number;
    currency: string;
    startDate: string;
    endDate: string;
    autoRenew: boolean;
    isActive: boolean;
  }>;
  pricing: {
    monthly: { amountInr: number; additionalGb: number };
    annual: { amountInr: number; additionalGb: number; discountLabel: string };
    quarterly?: { amountInr: number; additionalGb: number };
  };
}

export interface Chant {
  _id: string;
  title: string;
  description?: string;
  content?: string;
  fileType: 'text' | 'image' | 'audio' | 'iframe';
  fileName?: string;
  fileUrl?: string;
  iframeUrl?: string;
  iframeWidth?: string;
  iframeHeight?: string;
  fileKey?: string;
  fileSize?: number;
  mimeType?: string;
  club: Club;
  /** Null when the creating user/admin was deleted (populate returns null). */
  createdBy: User | null;
  isActive: boolean;
  tags?: string[];
  fileTypeDisplay?: string;
  formattedFileSize?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VenueClubAllocation {
  clubName: string;
  allocation: number;
  sold: number;
}

export interface VenueTier {
  _id: string;
  name: string;
  price: number;
  allocation: number;
  sold: number;
  clubAllocations?: VenueClubAllocation[];
}

export interface EventVenue {
  _id: string;
  name: string;
  tiers: VenueTier[];
  /** Set when an admin cancelled just this venue. */
  cancelledAt?: string;
}

export interface VenueTierCartItem {
  venueId: string;
  tierId: string;
  quantity: number;
}

export interface LogisticsOrderRow {
  _id: string;
  orderNumber: string;
  memberName: string;
  memberEmail: string;
  pincode: string;
  city: string;
  status: string;
  paymentStatus: string;
  deliveryStatus?: string;
  courierName?: string;
  awbCode?: string;
  createdAt: string;
  estimatedDeliveryDate?: string;
  actualDeliveryAt?: string;
  daysToDeliver: number | null;
  onTime: boolean | null;
  isRTO: boolean;
  rtoReason?: string;
  estimatedWeight?: number;
  shiprocketChargedWeight?: number;
  weightDiscrepancy: boolean;
  shippingCost?: number;
  shiprocketFreightCharge?: number;
  rtoCharge?: number;
}

export interface LogisticsZoneRow {
  pincode: string;
  city: string;
  orderCount: number;
  avgDeliveryDays: number | null;
}

export interface LogisticsCourierRow {
  courierName: string;
  totalOrders: number;
  deliveredCount: number;
  onTimeCount: number;
  onTimeRate: number | null;
  rtoCount: number;
  rtoRate: number;
  avgDeliveryDays: number | null;
}

export interface LogisticsReportSummary {
  month: string;
  totalOrders: number;
  avgDeliveryDays: number | null;
  rtoCount: number;
  rtoRate: number;
  weightDiscrepancyCount: number;
  totalShippingFeeCollected?: number;
  totalShiprocketFreightCharged?: number;
  totalRtoCharges?: number;
  logisticsProfitLoss?: number;
  shippingCostsRestricted: boolean;
}

export interface LogisticsReportResult {
  summary: LogisticsReportSummary;
  orders: LogisticsOrderRow[];
  rtoAnalysis: LogisticsOrderRow[];
  zonePerformance: LogisticsZoneRow[];
  courierStats: LogisticsCourierRow[];
}

export type ListingType = 'event' | 'activity' | 'donation';
export type PublishStatus = 'draft' | 'published' | 'closed';

export interface ActivityDetails {
  mode: 'online' | 'offline';
  onlineUrl?: string;
  inclusions?: string[];
  addOns?: { name: string; price: number }[];
}

export interface DonationDetails {
  amountMode?: 'preset' | 'custom';
  presetAmounts?: number[];
  minAmount?: number;
  waiverCode?: string;
  waiverPercent?: number;
  items?: { name: string; targetCount?: number }[];
  dropOff?: {
    atLocation: boolean;
    locationAddress?: string;
    atNextEvent: boolean;
    clubPickup: boolean;
    pickupArrangedBy?: 'club' | 'wingman';
    pickupAddressId?: string;
  };
  deliverySlots?: { day: number; enabled: boolean; time?: string }[];
  raisedAmount?: number;
  donationCount?: number;
}

export interface DonationRecord {
  _id: string;
  eventId?: { _id: string; title: string } | null;
  kind: 'monetary' | 'items';
  donor: { name: string; email?: string; phone?: string };
  isGuest: boolean;
  amount?: number;
  currency?: string;
  items?: { name: string; quantity: number }[];
  dropOffMethod?: 'location' | 'next_event' | 'pickup';
  pickupAddress?: string;
  preferredSlot?: { day: number; time?: string };
  status: 'paid' | 'pledged';
  createdAt: string;
}

export interface PlatformFeeWaiver {
  _id: string;
  code: string;
  percentOff: number;
  clubId?: { _id: string; name: string } | null;
  maxUses?: number;
  uses: number;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
}

export interface NewsSourceInput { name: string; url: string; type: 'rss' | 'json'; everyMinutes: number; sports: string[] }
export interface NewsSource extends NewsSourceInput {
  id: string;
  active: boolean;
  status: 'waiting' | 'healthy' | 'malformed' | 'offline';
  /** Why the last fetch failed. */
  problem?: string;
  lastFetchAt?: string;
  offlineSince?: string;
  /** Added in the last 24 hours. */
  stories: number;
}
export interface NewsOverview {
  sources: NewsSource[];
  stats: { added: number; yesterday: number; merging: boolean; merged: number; failed: number };
  attention: number;
  sports: { value: string; label: string }[];
}
export type NewsTest = { ok: true; total: number; titles: string[] } | { ok: false; message: string }
export type NewsSignal = 'url' | 'entities' | 'time' | 'title'
export interface NewsSettings {
  club: number;
  league: number;
  general: number;
  merge: boolean;
  signals: NewsSignal[];
  guestChips: boolean;
  guestPrompt: boolean;
  pageSize: number;
  cacheSeconds: number;
}
export interface NewsFollow { teamId?: string; teamName: string; sport?: string; leagueName?: string }
export interface NewsOverride extends Required<NewsFollow> { leagueId: string; changedAt: string }
export interface NewsClub { id: string; name: string; active: boolean; assigned: NewsFollow | null; override: NewsOverride | null }
export type NewsViewer = 'member' | 'guest' | 'no-team'
export interface NewsPreviewInput { settings: NewsSettings; viewer: NewsViewer; clubId?: string; teamIds?: string[] }
export interface NewsPreview {
  note?: string;
  stories: { id: string; title: string; url: string; publishedAt: string; score: number; tag: string; sources: string[]; merged: number }[];
}
/** Outside sports news as one club's members see it. */
export interface ClubNewsFeed {
  /** The team the club's feed follows. */
  teamName?: string;
  pages: number;
  stories: (NewsPreview['stories'][number] & { summary?: string; imageUrl?: string })[];
}

export type OtoStatus = 'pending' | 'approved' | 'flagged' | 'rejected' | 'closed' | 'suspended' | 'cancel_requested' | 'cancelled';
export type OtoOrganizerStatus = 'pending' | 'approved' | 'flagged' | 'rejected' | 'closed' | 'suspended';
export type OtoFlag = 'report' | 'bank' | 'edit';
export type OtoIdentityDocument = 'government_id' | 'passport';

export interface OtoHistoryEntry { action: string; at: string; attempt: number; byName?: string; reason?: string; note?: string; check?: string }
export interface OtoReport { reason: string; details?: string; at: string; eventTitle?: string }

/** A one-time organizer's event, as listed under Event approvals. */
export interface OtoEventRow {
  _id: string;
  /** Sent back with a decision, so a change made mid-review is never decided unseen. */
  version: string;
  status: OtoStatus;
  attempt: number;
  maxAttempts: number;
  waitingSince: string;
  flags: OtoFlag[];
  reportCount: number;
  scheduleNote?: string;
  rejections: number;
  organizer: {
    _id: string;
    name: string;
    city?: string;
    country: string;
    status: OtoOrganizerStatus;
    trusted: boolean;
    feePercent?: number;
    detailsUnverified: boolean;
  };
  event: {
    title: string;
    category: string;
    listingType: ListingType;
    startTime: string;
    endTime?: string;
    ticketPrice: number;
    currency: string;
    ticketsSold: number;
    salesPaused: boolean;
    refunded: boolean;
  };
}
export interface OtoEventList { events: OtoEventRow[]; averageReviewMs: number | null }

export interface OtoPayoutSummary {
  country: string;
  accountHolder: string;
  bankName?: string;
  accountLast4: string;
  routingLabel: string;
  routingCode: string;
  verified: boolean;
  changed: boolean;
}

export interface OtoEventDetail extends Omit<OtoEventRow, 'organizer' | 'event'> {
  submittedAt: string;
  cancelReason?: string;
  changes: { field: string; approved: string; now: string }[];
  reports: OtoReport[];
  history: OtoHistoryEntry[];
  platformFeePercent: number | null;
  sales: {
    buyers: number;
    collected: number;
    platformFee: number;
    refunded: { tickets: number; amount: number };
    refunding: { tickets: number; amount: number };
  };
  event: OtoEventRow['event'] & {
    description: string;
    venue: string;
    maxAttendees?: number;
    image?: string;
    feeHandlingType: 'pass_to_buyer' | 'absorb';
    isRefundAllowed: boolean;
    refundCutoffHours: number;
  };
  organizer: OtoEventRow['organizer'] & {
    clubOrTeam?: string;
    approvedAt?: string;
    identityDocument: OtoIdentityDocument;
    payout: OtoPayoutSummary;
    eventsPublished: number;
    reports: number;
  };
}

/** A one-time organizer, as listed under Profiles. */
export interface OtoOrganizerRow {
  _id: string;
  version: string;
  status: OtoOrganizerStatus;
  trusted: boolean;
  attempt: number;
  maxAttempts: number;
  waitingSince: string;
  updatedAt: string;
  approvedAt?: string;
  reportCount: number;
  name: string;
  city?: string;
  country: string;
  clubOrTeam?: string;
  wantsToRun: string[];
  feePercent: number | null;
}
export interface OtoOrganizerDetail extends OtoOrganizerRow {
  email?: string;
  phone?: string;
  firstEventIdea?: string;
  links: string[];
  identityDocument: OtoIdentityDocument;
  identityVerified: boolean;
  payout: OtoPayoutSummary;
  decidedAt?: string;
  reports: OtoReport[];
  history: OtoHistoryEntry[];
  events: {
    _id: string;
    status: OtoStatus;
    title: string;
    startTime: string;
    endTime?: string;
    ticketsSold: number;
    salesPaused: boolean;
    refunded: boolean;
  }[];
  totals: { events: number; ticketsSold: number };
}

export type OtoEventDecision = 'approve' | 'reject' | 'unpublish' | 'confirm-cancellation' | 'keep-live' | 'resume-sales' | 'refund';
export type OtoOrganizerDecision =
  | 'approve' | 'dismiss-reports' | 'reject' | 'suspend' | 'reinstate' | 'trust' | 'fee' | 'move-to-pending';
export interface OtoRefundResult { processed: number; failed: number | null; error?: string }
/** `emailSent` is null when no email belongs to the decision. */
export interface OtoDecisionResult extends Partial<OtoRefundResult> {
  emailSent?: boolean | null;
  closed?: boolean;
  refunds?: OtoRefundResult;
  /** Titles of live events that could not be taken down. */
  failedEvents?: string[];
}

/** The signed-in organizer's own profile. The full account number never leaves the API. */
export interface OtoOrganizer {
  status: OtoOrganizerStatus;
  attempt: number;
  maxAttempts: number;
  waitingSince: string;
  feePercent?: number;
  city?: string;
  country: string;
  clubOrTeam?: string;
  wantsToRun: string[];
  firstEventIdea?: string;
  links: string[];
  identityDocument: OtoIdentityDocument;
  identityVerifiedAt?: string;
  payoutVerifiedAt?: string;
  trustStatus: 'new' | 'trusted' | 'revoked';
  payout: Omit<OtoPayoutSummary, 'verified' | 'changed'>;
  history: Omit<OtoHistoryEntry, 'byName' | 'check'>[];
}

export interface OtoOrganizerInput {
  city: string;
  country: string;
  clubOrTeam: string;
  wantsToRun: string[];
  firstEventIdea: string;
  links: string[];
  identityDocument: OtoIdentityDocument;
  payout: Pick<OtoPayoutSummary, 'country' | 'accountHolder' | 'bankName' | 'routingLabel' | 'routingCode'> & { accountNumber: string };
}

export interface OtoMyApplication {
  _id: string;
  status: OtoStatus;
  attempt: number;
  maxAttempts: number;
  waitingSince: string;
  flags: OtoFlag[];
  scheduleNote?: string;
  history: Omit<OtoHistoryEntry, 'byName' | 'check'>[];
  event: {
    title: string;
    category: string;
    listingType: ListingType;
    description: string;
    venue: string;
    startTime: string;
    endTime?: string;
    maxAttendees?: number;
    ticketPrice: number;
    currency: string;
    feeHandlingType: 'pass_to_buyer' | 'absorb';
    eventImage?: string;
    currentAttendees?: number;
    salesPausedAt?: string;
  };
}
export interface OtoMine { organizer: OtoOrganizer | null; applications: OtoMyApplication[] }
export interface OtoReceipt { _id: string; eventId: string; status: OtoStatus; attempt: number; maxAttempts: number }

export interface OtoApplicationInput {
  scheduleNote: string;
  event: {
    listingType: string;
    category: string;
    title: string;
    description: string;
    venue: string;
    startTime: string;
    endTime?: string;
    maxAttendees: number;
    ticketPrice: number;
    currency: string;
    feeHandlingType: 'pass_to_buyer' | 'absorb';
    /** From uploadOtoImage. Leave out to keep the current cover, null to remove it. */
    eventImageKey?: string | null;
  };
}

export interface Event {
  eventDate: string;
  eventTime: string;
  isPublished: any;
  _id: string;
  title: string;
  category: string;
  /** Missing on legacy documents = 'event'. */
  listingType?: ListingType;
  /** Missing on legacy documents = 'published'. */
  publishStatus?: PublishStatus;
  closedAt?: string;
  activity?: ActivityDetails;
  donation?: DonationDetails;
  startTime: string;
  endTime?: string;
  venue: string;
  description: string;
  bookingStartTime: string;
  bookingEndTime: string;
  maxAttendees?: number;
  ticketPrice: number;
  requiresTicket: boolean;
  memberOnly: boolean;
  feeHandlingType?: 'pass_to_buyer' | 'absorb';
  /** Full-res hero URL (legacy / fallback). Prefer presigned variant URLs via getEventImageUrls. */
  eventImage?: string;
  /** Bumped whenever the hero image changes — used as the client image-cache key. */
  imageVersion?: number;
  eventImageVariants?: {
    list400?: { url: string; key: string };
    full1080?: { url: string; key: string };
  };
  clubId?: string;
  platformFeePercent?: number;
  awayDayEvent: boolean;
  isActive: boolean;
  registrations?: Array<{
    userId: string;
    userName: string;
    userEmail: string;
    registrationDate: string;
    status: 'confirmed' | 'pending' | 'cancelled';
    notes?: string;
    venueItems?: Array<{
      venueId: string;
      venueName: string;
      tierId: string;
      tierName: string;
      quantity: number;
      price: number;
    }>;
  }>;
  currentAttendees: number;
  earlyBirdDiscount?: {
    enabled: boolean
    type: 'percentage' | 'fixed'
    value: number
    startTime: string,
    endTime: string,
    membersOnly?: boolean,
  }
  attendancePoints?: number;
  waitlist?: {
    enabled: boolean;
    percentage: number;
    purchaseWindowHours: number;
  }
  jointScreening?: {
    enabled: boolean;
    homeTeam?: string;
    awayTeam?: string;
    partnerClubNames?: string[];
  };
  venues?: EventVenue[];
  currency?: string;
  isRefundAllowed?: boolean;
  is_refund_allowed?: boolean;
  refundCutoffHours?: number;
  refund_cutoff_hours?: number;
  refundTiers?: { daysBefore: number; hoursBefore?: number; unit?: 'days' | 'hours'; refundPercentage: number }[];
  refundPolicyLastUpdated?: string;
  /** Present once an admin has cancelled the venue/event. Irreversible. */
  cancellation?: {
    status: 'cancelled' | 'refunded';
    cancelledAt: string;
    reason?: string;
    refundSummary?: { processed: number; failed: number; lastRunAt: string };
  };
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerSignupUser {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
  phoneNumber: string;
  countryCode: string;
}

export interface VolunteerSlotSignup {
  // Populated by the backend where possible; falls back to a bare id string
  // if the user lookup failed (e.g. deleted user).
  user: VolunteerSignupUser | string;
  status: 'pending' | 'accepted' | 'rejected';
  source: 'self_signup' | 'admin_assigned';
  respondedBy?: string;
  respondedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface VolunteerOpportunity {
  _id: string;
  title: string;
  description: string;
  club: string;
  event?: string;
  date: string;
  requiredSkills: string[];
  timeSlots: {
    _id: string;
    startTime: string;
    endTime: string;
    volunteersNeeded: number;
    volunteersAssigned: VolunteerSlotSignup[];
  }[];
  status: 'draft' | 'open' | 'filled' | 'completed' | 'cancelled';
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Volunteer {
  _id: string;
  user: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    phoneNumber: string;
    countryCode: string;
    profilePicture?: string;
  };
  club: {
    _id: string;
    name: string;
  };
  isActive: boolean;
  skills: string[];
  interests: string[];
  availability: {
    weekdays: boolean;
    weekends: boolean;
    evenings: boolean;
    flexible: boolean;
  };
  experience: {
    level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    yearsOfExperience: number;
    previousRoles: string[];
  };
  preferences: {
    preferredEventTypes: string[];
    maxHoursPerWeek: number;
    preferredTimeSlots: string[];
    locationPreference: 'on-site' | 'remote' | 'both';
  };
  status: 'available' | 'busy' | 'unavailable' | 'on-assignment';
  notes: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
  };
  certifications: {
    name: string;
    issuingOrganization: string;
    issueDate: string;
    expiryDate?: string;
    certificateNumber?: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerProfile {
  isVolunteer: boolean;
  interests: string[];
  availability: {
    weekdays: boolean;
    weekends: boolean;
    evenings: boolean;
    flexible: boolean;
  };
  skills: string[];
  notes: string;
}

export interface Club {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  website?: string;
  contactEmail: string;
  contactPhone: string;
  is_deleted?: boolean;
  deletedAt?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  settings: {
    allowPublicRegistration: boolean;
    requireApproval: boolean;
    maxMembers: number;
    membershipPlans: string[];
  };
  status: 'active' | 'inactive' | 'suspended';
  sports?: {
    teamId?: string;
    teamName?: string;
    teamBadge?: string;
    teamLogo?: string;
    leagueId?: string;
  };
  /** An id when unpopulated; the backend populates these on most club reads. */
  createdBy?: string | { _id: string; name: string; email: string };
  superAdmin?: string | Admin;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipCard {
  _id: string;
  cardNumber: string;
  cardStyle: 'default' | 'premium' | 'vintage' | 'modern' | 'elite' | 'emerald';
  status: 'active' | 'expired' | 'transferred';
  issueDate: string;
  expiryDate: string;
  accessLevel: 'basic' | 'premium' | 'vip';
  features: {
    maxEvents: number;
    maxNews: number;
    maxMembers: number;
    customBranding: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    apiAccess: boolean;
    customIntegrations: boolean;
  };
  qrCode?: string;
  barcode?: string;
  isDigitalCard: boolean;
  isPhysicalCard: boolean;
  membershipId?: string | null;
  customization?: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
    logoSize: 'small' | 'medium' | 'large';
    showLogo: boolean;
    showUserProfile: boolean;
    customLogo?: string;
    idPrefix?: string;
  } & MembershipCardImageCustomization;
}

/**
 * Image-background card settings. `backgroundMode: 'image'` swaps the gradient
 * layout for a photo with admin-positioned fields (see lib/membershipCardFields.ts).
 */
export interface MembershipCardImageCustomization {
  backgroundMode?: BackgroundMode;
  backgroundImage?: string;
  /** Screen-reader description of the background image; empty = decorative. */
  backgroundAlt?: string;
  fontColor?: string;
  showClubName?: boolean;
  showStatus?: boolean;
  showEndDate?: boolean;
  showMembershipId?: boolean;
  fieldPositions?: FieldPositions;
}

export interface PublicClubInfo {
  _id: string;
  name: string;
  logo?: string;
  location?: string;
  description?: string;
  website?: string;
}

export interface PublicMembershipPlanInfo {
  _id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration: number;
  features: {
    maxEvents: number;
    maxNews: number;
    maxMembers: number;
    customBranding: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    apiAccess: boolean;
    customIntegrations: boolean;
  };
}

export interface PublicMembershipCardDisplay {
  card: MembershipCard;
  club: PublicClubInfo;
  membershipPlan: PublicMembershipPlanInfo;
}

export interface CreateMembershipCardRequest {
  membershipPlanId: string;
  clubId: string;
  cardStyle?: 'default' | 'premium' | 'vintage' | 'modern' | 'elite' | 'emerald';
  expiryDate?: string;
  accessLevel?: 'basic' | 'premium' | 'vip';
  customization?: {
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
    logoSize?: 'small' | 'medium' | 'large';
    showLogo?: boolean;
    showUserProfile?: boolean;
    customLogo?: string;
    idPrefix?: string;
  } & MembershipCardImageCustomization;
}

export interface UpdateMembershipCardRequest {
  cardStyle?: 'default' | 'premium' | 'vintage' | 'modern' | 'elite' | 'emerald';
  status?: 'active' | 'expired' | 'transferred';
  expiryDate?: string;
  accessLevel?: 'basic' | 'premium' | 'vip';
  features?: Partial<{
    maxEvents: number;
    maxNews: number;
    maxMembers: number;
    customBranding: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    apiAccess: boolean;
    customIntegrations: boolean;
  }>;
  customization?: {
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
    logoSize?: 'small' | 'medium' | 'large';
    showLogo?: boolean;
    showUserProfile?: boolean;
    customLogo?: string;
    idPrefix?: string;
  } & MembershipCardImageCustomization;
}

export interface RenewMembershipCardRequest {
  newExpiryDate: string;
}

export interface MembershipPlan {
  _id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration?: number;
  planStartDate?: string;
  planEndDate?: string;
  bookingStartDate?: string;
  bookingEndDate?: string;
  features: {
    maxEvents: number;
    maxNews: number;
    maxMembers: number;
    customBranding: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    apiAccess: boolean;
    customIntegrations: boolean;
  };
  referralReward?: {
    enabled: boolean;
    points: number;
  };
  planFeatures?: Record<string, boolean>;
  customFeatures?: string[];
  brochure?: Array<{ url: string; name: string; size: number }>;
  attributes?: PlanAttributes;
  memberDiscount?: PlanMemberDiscount;
  isActive: boolean;
  club: string;
  createdAt: string;
  updatedAt: string;
}

export interface PollOption {
  _id: string;
  text: string;
  votes: number;
  voters: string[];
}

export interface Poll {
  _id: string;
  question: string;
  description?: string;
  options: PollOption[];
  club: Club;
  createdBy: string;
  createdByModel: 'Admin' | 'User';
  createdByName: string;
  status: 'draft' | 'active' | 'closed' | 'archived';
  allowMultipleVotes: boolean;
  allowAnonymousVotes: boolean;
  startDate?: string;
  endDate?: string;
  totalVotes: number;
  totalVoters: number;
  isPublic: boolean;
  tags: string[];
  category: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
  userVotes?: string[];
}

export interface ExternalTicketRequest {
  _id: string;
  club_id: Club;
  user_id?: User;
  user_name: string;
  phone: string;
  countryCode?: string;
  tickets: number;
  preferred_date: string;
  comments?: string;
  adminComment?: string;
  status: 'fulfilled' | 'rejected' | 'on_hold' | 'pending' | 'cancelled_by_member' | 'unfulfilled';
  fixture_id?: Event | string;
  competition?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalTicketFixture {
  _id: string;
  title: string;
  startTime: string;
  competition: string;
  isVisibleForMembers: boolean;
  visibilityEndsAt?: string | null;
  homeTeam?: string | null;
  awayTeam?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  homeTeamBadge?: string | null;
  awayTeamBadge?: string | null;
  externalEventId?: string | null;
}

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`.replace(/([^:]\/)\/+/g, "$1");
    const token = this.getToken();
    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (typeof window !== 'undefined') {
      const deviceId = sessionStorage.getItem('vendorDeviceId');
      if (deviceId) {
        headers['X-Device-Id'] = deviceId;
      }
      const sessionToken = sessionStorage.getItem('vendorScanSessionToken');
      if (sessionToken) {
        headers['X-Vendor-Session-Token'] = sessionToken;
      }
    }

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    const config: RequestInit = {
      credentials: 'include',
      cache: 'no-store',
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);

      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { message: text || `HTTP ${response.status} error` };
      }

      if (!response.ok) {
        const errorMessage = data.message || data.error || `HTTP error! status: ${response.status}`;
        const errorDetails = {
          status: response.status,
          statusText: response.statusText,
          endpoint,
          url: response.url,
          ...(data.details && { details: data.details })
        };

        if (
          typeof window !== 'undefined' &&
          data?.code === 'FEATURE_DISABLED_BY_SYSTEM' &&
          data?.feature
        ) {
          window.dispatchEvent(
            new CustomEvent(CLUB_FEATURE_DISABLED_EVENT, {
              detail: {
                feature: data.feature as ClubFeatureKey,
                message: data.message || errorMessage,
              },
            })
          );
        }

        const isRoleAccessError =
          data?.message === 'Admin access required' ||
          data?.message === 'System Owner access required' ||
          data?.message === 'Admin account is inactive' ||
          (typeof data?.message === 'string' && data.message.includes('access required'))

        if (
          typeof window !== 'undefined' &&
          response.status === 401 &&
          token &&
          !isRoleAccessError &&
          !SESSION_EXPIRY_EXEMPT_ENDPOINTS.some((exempt) => endpoint.startsWith(exempt))
        ) {
          window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        }

        return {
          success: false,
          error: errorMessage,
          message: data.message,
          data,
          errorDetails,
          status: response.status
        };
      }

      const patchedData = patchEventResponseData(endpoint, data) as T;

      return {
        success: true,
        data: patchedData,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
        errorDetails: {
          endpoint,
          url,
          type: 'network_error'
        }
      };
    }
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      return token;
    }
    return null;
  }

  // Stable per-browser id for voting on public polls while logged out.
  // Shaped like a Mongo ObjectId so the backend can store it directly as a voter id.
  private getOrCreateGuestId(): string {
    if (typeof window === 'undefined') return '';
    const KEY = 'rallyup_guest_id';
    const existing = localStorage.getItem(KEY);
    if (existing && /^[a-f0-9]{24}$/i.test(existing)) return existing;
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(KEY, id);
    return id;
  }

  async get<T = any>(endpoint: string, options?: { params?: Record<string, any> }): Promise<ApiResponse<T>> {
    let url = endpoint;
    if (options?.params) {
      const queryParams = new URLSearchParams();
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
      const queryString = queryParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }
    return this.request<T>(url);
  }

  async post<T = any>(endpoint: string, data?: any, options?: { headers?: Record<string, string> }): Promise<ApiResponse<T>> {
    const requestOptions: RequestInit = {
      method: 'POST',
    };

    if (data instanceof FormData) {
      requestOptions.body = data;
    } else if (data) {
      requestOptions.body = JSON.stringify(data);
    }

    if (options?.headers) {
      requestOptions.headers = options.headers;
    }

    return this.request<T>(endpoint, requestOptions);
  }

  async put<T = any>(endpoint: string, data?: any, options?: { headers?: Record<string, string> }): Promise<ApiResponse<T>> {
    const requestOptions: RequestInit = {
      method: 'PUT',
    };

    if (data instanceof FormData) {
      requestOptions.body = data;
    } else if (data) {
      requestOptions.body = JSON.stringify(data);
    }

    if (options?.headers) {
      requestOptions.headers = options.headers;
    }

    return this.request<T>(endpoint, requestOptions);
  }

  async patch<T = any>(endpoint: string, data?: any, options?: { headers?: Record<string, string> }): Promise<ApiResponse<T>> {
    const requestOptions: RequestInit = {
      method: 'PATCH',
    };

    if (data instanceof FormData) {
      requestOptions.body = data;
    } else if (data) {
      requestOptions.body = JSON.stringify(data);
    }

    if (options?.headers) {
      requestOptions.headers = options.headers;
    }

    return this.request<T>(endpoint, requestOptions);
  }

  async delete<T = any>(endpoint: string, options?: { headers?: Record<string, string> }): Promise<ApiResponse<T>> {
    const requestOptions: RequestInit = {
      method: 'DELETE',
    };

    if (options?.headers) {
      requestOptions.headers = options.headers;
    }

    return this.request<T>(endpoint, requestOptions);
  }

  async adminLogin(data: {
    email?: string;
    phoneNumber?: string;
    username?: string;
  }): Promise<ApiResponse<{ token: string; admin: Admin }>> {
    return this.request('/admin/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async ssoExchange(ssoTicket: string): Promise<ApiResponse<{ token: string; user: any }>> {
    return this.post('/users/sso-exchange', { ssoTicket });
  }

  async createSsoTicket(): Promise<ApiResponse<{ ssoTicket: string }>> {
    return this.post('/users/sso-ticket', {});
  }

  async adminProfile(): Promise<ApiResponse<Admin>> {
    return this.request('/admin/profile');
  }

  async adminLogAttendance(data: {
    registrationId?: string | null;
    attendeeId?: string | null;
    clubId?: string;
    assignmentId?: string;
    gateZone?: string;
    scanMode?: 'check_in' | 'check_out';
  }): Promise<ApiResponse<any> & { code?: string; originalCheckInAt?: string; redirectGate?: string }> {
    const res = await this.request<any>('/events/admin/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.success && res.data) {
      const payload = res.data as any;
      return {
        ...res,
        code: payload.code,
        originalCheckInAt: payload.originalCheckInAt,
        redirectGate: payload.redirectGate,
        message: payload.message ?? res.message,
      };
    }
    return res;
  }

  async getVendorScanPreview(
    registrationId: string,
    attendeeId: string,
    clubId?: string,
    gateVenueId?: string
  ): Promise<ApiResponse<{
    attendeeName: string;
    attendeePhoto?: string;
    attended: boolean;
    assignedVenueName?: string;
    assignedVenueId?: string;
    assignedTierName?: string;
    eventTitle: string;
    eventId: string;
    registrationId: string;
    attendeeId: string;
    venueItems?: Array<{ tierName: string; venueName: string }>;
  }> & { code?: string; redirectGate?: string }> {
    const params = new URLSearchParams({ registrationId, attendeeId });
    if (clubId) params.set('clubId', clubId);
    if (gateVenueId) params.set('gateVenueId', gateVenueId);
    const res = await this.request<any>(`/events/scan-preview?${params.toString()}`);
    if (!res.success) {
      const payload = res.data as any;
      return {
        ...res,
        code: payload?.code,
        message: payload?.message ?? res.message,
        redirectGate: payload?.redirectGate,
      };
    }
    return { success: true, data: res.data?.data ?? res.data };
  }

  async getScanPreview(registrationId: string, attendeeId: string, clubId?: string): Promise<ApiResponse<{
    attendeeName: string;
    attendeePhone: string;
    attended: boolean;
    assignedVenueName?: string;
    assignedTierName?: string;
    eventTitle: string;
    eventVenue: string;
    eventId: string;
    registrationId: string;
    attendeeId: string;
    venueItems: Array<{ venueId: string; venueName: string; tierId: string; tierName: string; quantity: number; price: number }>;
  }>> {
    const params = new URLSearchParams({ registrationId, attendeeId });
    if (clubId) params.set('clubId', clubId);
    const res = await this.request<any>(`/events/scan-preview?${params.toString()}`);
    if (!res.success) return res;
    return { success: true, data: res.data?.data ?? res.data };
  }

  async userRegister(data: {
    name: string;
    email: string;
    phoneNumber: string;
    countryCode: string;
    clubId?: string;
    membershipPlanId?: string;
  }): Promise<ApiResponse<{ token: string; user: User }>> {
    return this.request('/users/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async userLogin(data: {
    email?: string;
    phoneNumber?: string;
    username?: string;
  }): Promise<ApiResponse<{ token: string; user: User }>> {
    return this.request('/users/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAvailableRoles(): Promise<ApiResponse<{
    accounts: Array<{
      accountType: 'user' | 'admin' | 'system_owner';
      accountId: string;
      role: string;
      name: string;
      clubIds?: string[];
    }>;
  }>> {
    return this.request('/role-switch/available');
  }

  async switchAccountRole(data: {
    accountType: 'user' | 'admin' | 'system_owner';
    accountId: string;
  }): Promise<ApiResponse<{ token: string; accountType: 'user' | 'admin' | 'system_owner' } & Record<string, any>>> {
    return this.request('/role-switch/switch', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /** Sign-up without a club: email code, then the account. */
  async sendSignupCode(data: { email: string; phoneNumber: string; countryCode: string }): Promise<ApiResponse<unknown>> {
    return this.request('/otp/pre-register/send-email', { method: 'POST', body: JSON.stringify(data) });
  }

  async verifySignupCode(data: { email: string; otp: string }): Promise<ApiResponse<{ guestToken: string }>> {
    return this.request('/otp/pre-register/verify-email', { method: 'POST', body: JSON.stringify(data) });
  }

  async registerGuest(data: {
    fullName: string; email: string; phoneNumber: string; countryCode: string; date_of_birth: string; verificationToken: string;
  }): Promise<ApiResponse<{ token: string; role: string }>> {
    return this.request('/users/register-guest', { method: 'POST', body: JSON.stringify(data) });
  }

  async sendOtp(data: {
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    role?: 'user' | 'admin' | 'system_owner';
    username?: string;
    recaptchaToken?: string;
  }): Promise<ApiResponse<{ userData?: any; sessionInfo?: string; deliveryChannel?: string; whatsAppUsed?: boolean }>> {
    return this.request('/otp/send', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async verifyEmailOTP(params: { email: string; otp: string; role?: 'user' | 'admin' | 'system_owner' }): Promise<ApiResponse<{ token: string; otpProof?: string } & (User | Admin | SystemOwner)>> {
    const res = await this.request<{ token: string; otpProof?: string } & (User | Admin | SystemOwner)>('/otp/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.rememberOtpProof(res);
    return res;
  }

  /** The backend's /login endpoints refuse to mint a session without this proof. */
  private rememberOtpProof(res: ApiResponse<{ otpProof?: string }>): void {
    if (res.success && res.data?.otpProof && typeof window !== 'undefined') {
      window.otpProof = res.data.otpProof;
    }
  }

  async verifyOTP(params: { 
    phoneNumber?: string; 
    countryCode?: string; 
    email?: string; 
    otp: string; 
    role?: 'user' | 'admin' | 'system_owner';
    sessionInfo?: string;
  }): Promise<ApiResponse<{
    verified: boolean;
    token?: string;
    otpProof?: string;
    channel?: string;
    idToken?: string;
    /** Present only when the backend issued a token; `userData.role` is the caller's real role. */
    userData?: { _id: string; name?: string; email?: string; phoneNumber?: string; countryCode?: string; role?: string };
  }>> {
    const res = await this.request<{
      verified: boolean;
      token?: string;
      otpProof?: string;
      channel?: string;
      idToken?: string;
      userData?: { _id: string; name?: string; email?: string; phoneNumber?: string; countryCode?: string; role?: string };
    }>('/otp/verify', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.rememberOtpProof(res);
    return res;
  }

  async resendOTP(data: {
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    role?: 'user' | 'admin' | 'system_owner';
    username?: string;
    recaptchaToken?: string;
    channel?: 'whatsapp' | 'sms';
  }): Promise<ApiResponse<{ userData?: any; sessionInfo?: string; deliveryChannel?: string; whatsAppUsed?: boolean }>> {
    return this.request('/otp/resend', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
  
  async sendGuestPhoneVerificationOTP(data: {
    phoneNumber: string;
    countryCode: string;
  }): Promise<ApiResponse<{ sessionInfo?: string; deliveryChannel?: string }>> {
    return this.request('/otp/verify-phone/send', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async verifyGuestPhoneVerificationOTP(data: {
    phoneNumber: string;
    countryCode: string;
    otp: string;
    sessionInfo: string;
  }): Promise<ApiResponse<{ verified: boolean; channel?: string; guestToken?: string }>> {
    const response = await this.request<{ verified: boolean; channel?: string; guestToken?: string }>('/otp/verify-phone/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (response.success && response.data?.guestToken && typeof window !== 'undefined') {
      sessionStorage.setItem('rallyup_guest_verification_token', response.data.guestToken);
      sessionStorage.setItem('rallyup_guest_verified_phone', data.phoneNumber.replace(/\D/g, ''));
      sessionStorage.setItem('rallyup_guest_verified_country_code', data.countryCode);
    }
    return response;
  }

  async resendGuestPhoneVerificationOTP(data: {
    phoneNumber: string;
    countryCode: string;
  }): Promise<ApiResponse<{ sessionInfo?: string; deliveryChannel?: string }>> {
    return this.request('/otp/verify-phone/resend', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async checkGuestTicketExists(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
  }): Promise<ApiResponse<{ exists: boolean }>> {
    const res = await this.request<any>('/refunds/guest/exists', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async listGuestRefundTickets(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
  }): Promise<ApiResponse<{
    club: { id: string; name: string };
    tickets: Array<{
      eventId: string;
      eventTitle: string;
      eventStartTime?: string;
      venue?: string;
      attendeeId: string;
      attendeeName: string;
      price?: number;
    }>;
  }>> {
    const res = await this.request<any>('/refunds/guest/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async requestGuestRefund(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
    items: Array<{ eventId: string; attendeeId: string }>;
  }): Promise<ApiResponse<{ cancelledCount: number }>> {
    const res = await this.request<any>('/refunds/guest/cancel', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async listGuestVenueSwitchOptions(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
    eventId: string;
    attendeeId: string;
  }): Promise<ApiResponse<{
    eventTitle: string;
    currentVenueName: string;
    currentTierName?: string;
    targets: Array<{
      venueId: string;
      venueName: string;
      tierId: string;
      tierName: string;
      price: number;
      seatsLeft: number;
    }>;
  }>> {
    const res = await this.request<any>('/refunds/guest/switch-options', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async requestGuestVenueSwitch(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
    eventId: string;
    attendeeId: string;
    targetVenueId: string;
    targetTierId: string;
  }): Promise<ApiResponse<{
    venueName: string;
    tierName: string;
    eventTitle: string;
    attendeeName: string;
  }>> {
    const res = await this.request<any>('/refunds/guest/switch', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async listGuestEventSwitchOptions(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
    eventId: string;
    attendeeId: string;
  }): Promise<ApiResponse<{
    eventTitle: string;
    currentVenueName: string;
    targets: Array<{
      eventId: string;
      eventTitle: string;
      venueName: string;
      venueId?: string;
      tierId?: string;
      tierName?: string;
      price: number;
      seatsLeft: number;
    }>;
  }>> {
    const res = await this.request<any>('/refunds/guest/event-switch-options', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async requestGuestEventSwitch(data: {
    clubSlug: string;
    phoneNumber: string;
    countryCode: string;
    guestToken: string;
    eventId: string;
    attendeeId: string;
    targetEventId: string;
    targetVenueId?: string;
    targetTierId?: string;
  }): Promise<ApiResponse<{
    eventTitle: string;
    venueName?: string;
    tierName?: string;
    attendeeName: string;
  }>> {
    const res = await this.request<any>('/refunds/guest/event-switch', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async userProfile(): Promise<ApiResponse<User>> {
    return this.request('/users/profile');
  }



  async updateUserProfile(data: {
    name?: string;
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    profilePicture?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state_province?: string;
    zip_code?: string;
    country?: string;
    preferredCurrency?: string | null;
    club_member_id?: string;
    clubId?: string;
    emailChangeToken?: string;
    phoneChangeToken?: string;
    notificationPreferences?: {
      events?: boolean;
      membershipRenewals?: boolean;
      membershipExpiry?: boolean;
      newMerchandise?: boolean;
      pollResults?: boolean;
      newsUpdates?: boolean;
      orders?: boolean;
      refunds?: boolean;
      ticketStatus?: boolean;
    };
  }): Promise<ApiResponse<User>> {
    const userStr = localStorage.getItem('user');
    let storedRole: string | undefined;
    try {
      storedRole = userStr ? JSON.parse(userStr)?.role : undefined;
    } catch {
      localStorage.removeItem('user');
    }
    const userRole = storedRole || localStorage.getItem('userType');
    let endpoint = '/users/profile';

    if (userRole) {
      try {
        if (userRole === 'system_owner') {
          endpoint = '/system-owner/profile';
        } else if (userRole === 'admin' || userRole === 'super_admin' || userRole === 'vendor') {
          endpoint = '/admin/profile';
        }
      } catch (e) {
        console.warn('Failed to resolve profile endpoint:', e);
      }
    }

    const backendData: any = {};

    if (endpoint === '/users/profile') {
      if (data.name) {
        const nameParts = data.name.trim().split(' ');
        backendData.first_name = nameParts[0] || '';
        backendData.last_name = nameParts.slice(1).join(' ') || nameParts[0] || '';
      }

      if (data.phoneNumber !== undefined) {
        backendData.phoneNumber = data.phoneNumber;
      }

      if (data.countryCode !== undefined) {
        backendData.countryCode = data.countryCode;
      }
    } else {
      if (data.name !== undefined) {
        backendData.name = data.name;
      }

      if (data.phoneNumber !== undefined) {
        backendData.phoneNumber = data.phoneNumber;
      }

      if (data.countryCode !== undefined) {
        backendData.countryCode = data.countryCode;
      }
    }

    if (data.email !== undefined) {
      backendData.email = data.email;
    }

    if (data.profilePicture !== undefined) {
      backendData.profilePicture = data.profilePicture;
    }

    if (data.address_line1 !== undefined) backendData.address_line1 = data.address_line1;
    if (data.address_line2 !== undefined) backendData.address_line2 = data.address_line2;
    if (data.city !== undefined) backendData.city = data.city;
    if (data.state_province !== undefined) backendData.state_province = data.state_province;
    if (data.zip_code !== undefined) backendData.zip_code = data.zip_code;
    if (data.country !== undefined) backendData.country = data.country;
    if (data.preferredCurrency !== undefined) backendData.preferredCurrency = data.preferredCurrency;

    if (data.notificationPreferences !== undefined) {
      backendData.notificationPreferences = data.notificationPreferences;
    }

    if (data.club_member_id !== undefined) {
      backendData.club_member_id = data.club_member_id;
    }

    if (data.clubId !== undefined) {
      backendData.clubId = data.clubId;
    }

    if (data.emailChangeToken) backendData.emailChangeToken = data.emailChangeToken;
    if (data.phoneChangeToken) backendData.phoneChangeToken = data.phoneChangeToken;

    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async requestProfileContactOtp(data: {
    channel: "email" | "phone";
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    delivery?: "whatsapp" | "sms";
  }): Promise<ApiResponse<{ sessionInfo?: string; deliveryChannel?: string }>> {
    return this.request("/users/profile/contact-otp", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async verifyProfileContactOtp(data: {
    channel: "email" | "phone";
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    otp: string;
    sessionInfo?: string;
  }): Promise<ApiResponse<{ contactChangeToken: string }>> {
    return this.request("/users/profile/contact-otp/verify", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async uploadProfilePicture(file: File): Promise<ApiResponse<{ url: string; filename: string; width?: number; height?: number }>> {
    const formData = new FormData();
    formData.append('image', file);
    return this.request('/upload/profile-picture', {
      method: 'POST',
      body: formData,
    });
  }

  async getCurrencySession(params?: {
    timezone?: string;
    locale?: string;
    preferred?: string;
  }): Promise<import('./display-currency').DisplayCurrencySession> {
    const { DEFAULT_DISPLAY_SESSION } = await import('./display-currency');
    const res = await this.get<{
      success?: boolean;
      data?: {
        currency: string;
        locale: string;
        source: import('./display-currency').CurrencySource;
        country: string | null;
        locked?: boolean;
        rates: Record<string, number>;
        ratesAsOf: string;
        ratesSource: 'live' | 'fallback';
        supported: import('./display-currency').SupportedCurrencyOption[];
        collectableCurrencies?: string[];
        chargeCurrency?: string;
        fxMarkupPercent?: number;
        fallbackNotice?: string | null;
      };
    }>('/currency/session', { params });
    const payload = (res.data as any)?.data ?? res.data;
    if (!res.success || !payload?.currency) {
      return { ...DEFAULT_DISPLAY_SESSION };
    }
    return {
      currency: payload.currency,
      locale: payload.locale,
      source: payload.source,
      country: payload.country ?? null,
      rates: payload.rates || DEFAULT_DISPLAY_SESSION.rates,
      ratesAsOf: payload.ratesAsOf,
      ratesSource: payload.ratesSource || 'fallback',
      supported: payload.supported || DEFAULT_DISPLAY_SESSION.supported,
      preferredCurrency: params?.preferred ?? null,
      locked: Boolean(payload.locked),
      collectableCurrencies: payload.collectableCurrencies || DEFAULT_DISPLAY_SESSION.collectableCurrencies,
      chargeCurrency: payload.chargeCurrency || payload.currency,
      fxMarkupPercent: payload.fxMarkupPercent ?? 1,
      fallbackNotice: payload.fallbackNotice ?? null,
    };
  }

  async setCurrencyPreference(currency: string | null): Promise<ApiResponse<{
    preferredCurrency: string | null;
    currency: string;
    locale: string;
    source: string;
  }>> {
    const res = await this.put<{ success?: boolean; data?: {
      preferredCurrency: string | null;
      currency: string;
      locale: string;
      source: string;
    } }>('/currency/preference', { currency: currency ?? 'AUTO' });
    if (res.success && (res.data as any)?.data) {
      return { ...res, data: (res.data as any).data };
    }
    return res as any;
  }

  async getUserProfile(): Promise<ApiResponse<User & {
    notificationPreferences?: {
      events: boolean;
      membershipRenewals: boolean;
      membershipExpiry: boolean;
      newMerchandise: boolean;
      pollResults: boolean;
      newsUpdates: boolean;
      orders?: boolean;
      refunds?: boolean;
      ticketStatus?: boolean;
    };
  }>> {
    return this.request('/users/profile');
  }

  async getMyNotifications(params?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
    clubId?: string;
  }): Promise<ApiResponse<{
    notifications: InAppNotification[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>> {
    return this.get('/notifications', { params });
  }

  async getUnreadNotificationsCount(clubId?: string): Promise<ApiResponse<{ unreadCount: number }>> {
    return this.get('/notifications/unread-count', { params: clubId ? { clubId } : undefined });
  }

  async markInAppNotificationRead(notificationId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.post(`/notifications/${notificationId}/read`);
  }

  async markAllInAppNotificationsRead(): Promise<ApiResponse<{ success: boolean; modifiedCount: number }>> {
    return this.post('/notifications/read-all');
  }

  async getMembers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'active' | 'inactive';
  }): Promise<ApiResponse<{
    members: User[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);

    const endpoint = `/admin/members${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getMemberById(id: string): Promise<ApiResponse<User>> {
    return this.request(`/admin/members/${id}`);
  }

  async getMemberPoints(id: string, clubId?: string): Promise<ApiResponse<{ points: number; entries?: any[] }>> {
    const endpoint = `/users/members/${id}/points${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`;
    return this.request(endpoint);
  }

  async updateMember(id: string, data: {
    name?: string;
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
    isPhoneVerified?: boolean;
    isActive?: boolean;
    role?: string;
    newPassword?: string;
    club_member_id?: string;
    clubId?: string;
  }): Promise<ApiResponse<User>> {
    return this.request(`/admin/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteMember(id: string, clubId?: string | null): Promise<ApiResponse<{ message: string }>> {
    const query = clubId ? `?clubId=${encodeURIComponent(clubId)}` : '';
    return this.request(`/admin/members/${id}${query}`, {
      method: 'DELETE',
    });
  }

  async deleteMembersBulk(memberIds: string[], clubId?: string | null): Promise<ApiResponse<{ message: string; deletedCount: number }>> {
    return this.request('/admin/members/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ memberIds, clubId: clubId ?? undefined }),
    });
  }

  async deleteAllClubMembers(clubId?: string | null): Promise<ApiResponse<{ message: string; deletedCount: number }>> {
    return this.request('/admin/members/delete-all', {
      method: 'POST',
      body: clubId ? JSON.stringify({ clubId }) : undefined,
    });
  }

  async getMemberStats(): Promise<ApiResponse<{
    totalMembers: number;
    activeMembers: number;
    verifiedMembers: number;
    newMembersThisMonth: number;
    inactiveMembers: number;
    unverifiedMembers: number;
  }>> {
    return this.request('/admin/members/stats');
  }

  async getNews(params?: {
    clubId?: string;
    category?: string;
    priority?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{
    news: News[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    return this.get('/news', { params });
  }

  async getPublicNews(clubId?: string): Promise<ApiResponse<News[]>> {
    const endpoint = clubId ? `/news/public?clubId=${clubId}` : '/news/public';
    return this.request(endpoint);
  }

  async getNewsByMyClub(): Promise<ApiResponse<News[]>> {
    return this.request('/news/my-club');
  }

  async getAllClubs(params?: { page?: number; limit?: number; search?: string; status?: string }) {
    const query: Record<string, any> = {};
    if (params?.page) query.page = params.page;
    if (params?.limit) query.limit = params.limit;
    if (params?.search) query.search = params.search;
    if (params?.status) query.status = params.status;
    const qs = Object.keys(query).length ? `?${new URLSearchParams(query as any).toString()}` : '';
    return this.request(`/clubs${qs}`);
  }

  async getNewsByUserClub(clubId?: string): Promise<ApiResponse<any>> {
    const endpoint = clubId ? `/news/my-club?clubId=${encodeURIComponent(clubId)}` : '/news/my-club';
    return this.request(endpoint);
  }

  async getClubNewsFeed(clubId: string, page = 1): Promise<ApiResponse<ClubNewsFeed>> {
    return this.oto(this.get('/news/feed', { params: { clubId, page } }))
  }

  async getNewsById(id: string): Promise<ApiResponse<News>> {
    return this.request(`/news/${id}`);
  }

  async getPublicNewsById(id: string): Promise<ApiResponse<News>> {
    return this.request(`/news/public/${id}`);
  }

  async createNews(data: FormData): Promise<ApiResponse<{ message: string; news: News }>> {
    return this.request('/news', {
      method: 'POST',
      body: data,
    });
  }

  async updateNews(id: string, data: FormData): Promise<ApiResponse<{ message: string; news: News }>> {
    return this.request(`/news/${id}`, {
      method: 'PUT',
      body: data,
    });
  }

  async deleteNews(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/news/${id}`, {
      method: 'DELETE',
    });
  }

  async toggleNewsPublish(id: string, isPublished: boolean): Promise<ApiResponse<{ message: string; news: News }>> {
    return this.request(`/news/${id}/toggle-publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    });
  }

  async getNewsStats(clubId?: string): Promise<ApiResponse<{
    stats: {
      total: number;
      published: number;
      drafts: number;
      totalViews: number;
    };
    categoryStats: { _id: string; count: number }[];
    priorityStats: { _id: string; count: number }[];
  }>> {
    const endpoint = clubId ? `/news/stats?clubId=${clubId}` : '/news/stats';
    return this.request(endpoint);
  }

  async getEvents(): Promise<ApiResponse<Event[]>> {
    return this.request('/events');
  }

  /** `status` filters and sorts on the server (admin list tabs); omit it for every event. */
  async getEventsByClub(clubId?: string, status?: 'upcoming' | 'active' | 'past' | 'cancelled'): Promise<ApiResponse<Event[]>> {
    const query = new URLSearchParams();
    if (clubId) query.set('clubId', clubId);
    if (status) query.set('status', status);
    const qs = query.toString();
    return this.request(qs ? `/events/club?${qs}` : '/events/club');
  }

  async getClubEventRegistrations(
    params: {
      clubId?: string;
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      earlyBird?: string;
      coupon?: string;
      paymentDate?: string;
      amountFilter?: string;
      amountMin?: string;
      amountMax?: string;
    } = {}
  ): Promise<ApiResponse<{ registrations: any[]; pagination: { page: number; limit: number; total: number; totalPages: number }; stats: any }>> {
    const query = new URLSearchParams();
    if (params.clubId) query.set('clubId', params.clubId);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.earlyBird && params.earlyBird !== 'all') query.set('earlyBird', params.earlyBird);
    if (params.coupon && params.coupon !== 'all') query.set('coupon', params.coupon);
    if (params.paymentDate) query.set('paymentDate', params.paymentDate);
    if (params.amountFilter && params.amountFilter !== 'all') query.set('amountFilter', params.amountFilter);
    if (params.amountMin) query.set('amountMin', params.amountMin);
    if (params.amountMax) query.set('amountMax', params.amountMax);
    const qs = query.toString();
    const endpoint = `/events/club/registrations${qs ? `?${qs}` : ''}`;
    const res = await this.request<{ data?: { registrations?: any[]; pagination?: any; stats?: any }; success?: boolean }>(endpoint);
    if (!res.success || res.data == null) return res as unknown as ApiResponse<any>;
    const body: any = (res.data as any).data ?? res.data;
    return {
      ...res,
      data: {
        registrations: Array.isArray(body?.registrations) ? body.registrations : [],
        pagination: body?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 1 },
        stats: body?.stats ?? null,
      },
    };
  }

  private _normalizeResendResult(res: ApiResponse<any>): ResendTicketResult {
    const body: any = res.data || {};
    const message: string =
      body.message ||
      res.error ||
      (body.whatsapp?.sentCount
        ? `WhatsApp ticket sent (${body.whatsapp.sentCount} message${body.whatsapp.sentCount === 1 ? '' : 's'})`
        : 'Could not resend ticket');
    return {
      success: body.success === true,
      message,
      error: res.error,
      data: {
        message,
        code: body.code as ResendTicketCode | undefined,
        retryAfter: typeof body.retryAfter === 'number' ? body.retryAfter : undefined,
        whatsapp: body.whatsapp,
      },
    };
  }

  /** Admin: resend a confirmed registration's QR ticket via WhatsApp. */
  async resendEventTicketWhatsApp(registrationId: string): Promise<ResendTicketResult> {
    const res = await this.request<any>(
      `/events/club/registrations/${encodeURIComponent(registrationId)}/resend-ticket`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    return this._normalizeResendResult(res);
  }

  /** Member: resend the QR ticket for one's own confirmed registration via WhatsApp. */
  async resendMyEventTicketWhatsApp(registrationId: string): Promise<ResendTicketResult> {
    const res = await this.request<any>(
      `/events/my/registrations/${encodeURIComponent(registrationId)}/resend-ticket`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    return this._normalizeResendResult(res);
  }

  async cancelClubEventRegistration(
    registrationId: string,
    reason?: string,
    attendeeId?: string,
    clubId?: string
  ): Promise<ApiResponse<{
    message: string;
    requiresAttendeeSelection?: boolean;
    data?: {
      eventTitle?: string;
      seatsReleased?: number;
      status?: string;
      attendeeId?: string;
    };
  }>> {
    const body: Record<string, string> = {};
    if (reason) body.reason = reason;
    if (attendeeId) body.attendeeId = attendeeId;
    if (clubId) body.clubId = clubId;
    const params = clubId ? `?clubId=${encodeURIComponent(clubId)}` : '';
    return this.request(`/events/club/registrations/${encodeURIComponent(registrationId)}/cancel${params}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async getPublicEvents(
    clubId?: string,
    options?: { includeHistory?: boolean }
  ): Promise<ApiResponse<Event[]>> {
    const params = new URLSearchParams();
    if (clubId) params.set('clubId', clubId);
    if (options?.includeHistory) params.set('includeHistory', 'true');
    const query = params.toString();
    const endpoint = query ? `/events/public?${query}` : '/events/public';
    return this.request(endpoint);
  }

  async getPublicEventById(id: string): Promise<ApiResponse<Event>> {
    return this.request(`/events/public/${id}`);
  }

  /**
   * Fetch short-lived presigned URLs for an event's hero-image variants
   * (400px list / 1080px detail). The URLs act as a temporary CDN token — they
   * expire, so external sites can't hotlink. Cache the result keyed on
   * `imageVersion` for `expiresIn` seconds (see lib/eventImageCache.ts).
   */
  async getEventImageUrls(id: string): Promise<ApiResponse<{
    imageVersion: number;
    expiresIn: number;
    urls: { list400: string | null; full1080: string | null } | null;
  }>> {
    return this.request(`/events/public/${id}/image-urls`);
  }

  /**
   * Upload (or replace) an event's hero/poster images. Provide a `list400` (400px)
   * and/or `full1080` (1080px) file; the backend re-encodes each to WebP, bumps
   * `imageVersion`, and broadcasts `event:image-updated`. If only one is given it's
   * used for both variants. Requires the event to already exist (admin only).
   */
  async uploadEventImage(
    eventId: string,
    files: { list400?: File | null; full1080?: File | null }
  ): Promise<ApiResponse<{
    message: string;
    eventImage?: string;
    imageVersion: number;
    event: Event;
  }>> {
    const formData = new FormData();
    if (files.list400) formData.append('image400', files.list400);
    if (files.full1080) formData.append('image1080', files.full1080);
    return this.request(`/events/${eventId}/image`, {
      method: 'POST',
      body: formData,
    });
  }

  async checkEventRegistration(eventId: string): Promise<ApiResponse<{
    isRegistered: boolean;
    registrationStatus?: string;
    isMember: boolean;
    canRegisterMultiple: boolean;
    registrationId?: string;
  }>> {
    return this.request(`/events/public/${eventId}/check-registration`);
  }

  async checkEventRegistrationByPhone(eventId: string, phone: string, countryCode = '+91'): Promise<ApiResponse<{
    data?: { alreadyBooked: boolean; isMember: boolean; memberName?: string };
    alreadyBooked?: boolean;
    isMember?: boolean;
    memberName?: string;
  }>> {
    const query = new URLSearchParams({ phone, countryCode }).toString();
    return this.request(`/events/public/${eventId}/check-registration-by-phone?${query}`);
  }

  async getEventById(id: string): Promise<ApiResponse<Event>> {
    return this.request(`/events/${id}`);
  }

  async createExternalTicketRequest(data: {
    clubId: string;
    userName: string;
    phone: string;
    countryCode?: string;
    tickets?: number;
    preferredDate: string;
    comments?: string;
    fixtureId?: string;
    competition?: string;
  }): Promise<ApiResponse<ExternalTicketRequest>> {
    return this.request('/external-tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async listAvailableExternalTicketFixtures(clubId: string, params?: { competition?: string }): Promise<ApiResponse<ExternalTicketFixture[]>> {
    const query: Record<string, any> = {};
    if (params?.competition) query.competition = params.competition;
    return this.request<ExternalTicketFixture[]>(
      `/external-tickets/club/${clubId}/fixtures` +
      (Object.keys(query).length ? `?${new URLSearchParams(query as any).toString()}` : '')
    );
  }

  async proxyInternalNextMatches(params: { team?: string; teamId?: string; clubId?: string; leagueId?: string } = {}): Promise<ApiResponse<any>> {
    const query: Record<string, string> = {};
    if (params.team) query.team = params.team;
    if (params.teamId) query.teamId = params.teamId;
    if (params.leagueId) query.leagueId = params.leagueId;
    // clubId was accepted but never forwarded, so the server could not fall back
    // to the club's stored teamId when the caller had no teamId to hand.
    if (params.clubId) query.clubId = params.clubId;
    const qs = Object.keys(query).length ? `?${new URLSearchParams(query).toString()}` : '';
    return this.request<any>(`/sports/next-matches${qs}`);
  }

  async listExternalTicketFixturesForAdmin(clubId: string, params?: { competition?: string }) {
    const query: Record<string, any> = {};
    if (params?.competition) query.competition = params.competition;
    return this.request<ExternalTicketFixture[]>(
      `/external-tickets/club/${clubId}/fixtures/admin` +
      (Object.keys(query).length ? `?${new URLSearchParams(query as any).toString()}` : '')
    );
  }

  async bulkUpdateExternalTicketFixtureVisibility(
    clubId: string,
    payload: { fixtureIds: string[]; enabled: boolean; visibilityEndsAt?: string | null }
  ) {
    return this.request<{ matchedCount: number; modifiedCount: number }>(
      `/external-tickets/club/${clubId}/fixtures/visibility`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
  }

  async getExternalTicketRequest(id: string): Promise<ApiResponse<ExternalTicketRequest>> {
    return this.request(`/external-tickets/${id}`);
  }

  async listExternalTicketRequestsForClub(clubId: string, params?: {
    status?: string;
    fixtureId?: string;
    competition?: string;
    page?: number;
    limit?: number
  }) {
    const query: Record<string, any> = {};
    if (params?.status) query.status = params.status;
    if (params?.fixtureId) query.fixtureId = params.fixtureId;
    if (params?.competition) query.competition = params.competition;
    if (params?.page) query.page = params.page;
    if (params?.limit) query.limit = params.limit;
    return this.request(`/external-tickets/club/${clubId}` + (Object.keys(query).length ? `?${new URLSearchParams(query as any).toString()}` : ''));
  }

  async updateExternalTicketRequestStatus(
    id: string,
    status: 'fulfilled' | 'rejected' | 'on_hold' | 'pending' | 'cancelled_by_member' | 'unfulfilled',
    adminComment?: string
  ) {
    return this.request(`/external-tickets/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminComment }),
    });
  }

  async bulkUpdateExternalTicketRequestStatus(ids: string[], status: 'fulfilled' | 'rejected' | 'on_hold' | 'pending' | 'cancelled_by_member' | 'unfulfilled') {
    return this.request('/external-tickets/bulk/status', {
      method: 'PUT',
      body: JSON.stringify({ ids, status }),
    });
  }

  async exportExternalTicketRequests(clubId: string, params?: {
    status?: string;
    fixtureId?: string;
    competition?: string;
    format?: 'csv' | 'xlsx'
  }) {
    const query: Record<string, any> = {};
    if (params?.status) query.status = params.status;
    if (params?.fixtureId) query.fixtureId = params.fixtureId;
    if (params?.competition) query.competition = params.competition;
    if (params?.format) query.format = params.format;
    return this.downloadFile(`/external-tickets/club/${clubId}/export` + (Object.keys(query).length ? `?${new URLSearchParams(query as any).toString()}` : ''));
  }

  async listMyExternalTicketRequests() {
    return this.request<ExternalTicketRequest[]>('/external-tickets/my-requests');
  }

  async respondToRescheduledExternalTicketRequest(
    id: string,
    payload: { action: 'accept' | 'reject'; comment?: string }
  ) {
    return this.request<ExternalTicketRequest>(`/external-tickets/${id}/reschedule-response`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async createEvent(data: {
    title: string;
    category: string;
    startTime: string;
    endTime?: string;
    venue: string;
    description: string;
    maxAttendees?: number;
    ticketPrice: number;
    currency?: string;
    requiresTicket: boolean;
    memberOnly: boolean;
    feeHandlingType?: 'pass_to_buyer' | 'absorb';
    clubId?: string;
    awayDayEvent?: boolean;
    bookingStartTime?: string;
    bookingEndTime?: string;
    attendancePoints?: number;
    earlyBirdDiscount?: any;
    memberDiscount?: any;
    groupDiscount?: any;
    waitlist?: { enabled: boolean; percentage?: number; purchaseWindowHours?: number };
    venues?: Array<{ name: string; tiers: Array<{ name: string; price: number; allocation: number; clubAllocations?: Array<{ clubName: string; allocation: number }> }> }>;
    jointScreening?: { enabled: boolean; homeTeam?: string; awayTeam?: string; partnerClubNames?: string[] };
    isRefundAllowed?: boolean;
    is_refund_allowed?: boolean;
    refundCutoffHours?: number;
    refund_cutoff_hours?: number;
  }): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEvent(id: string, data: {
    title?: string;
    category?: string;
    startTime?: string;
    endTime?: string;
    venue?: string;
    description?: string;
    maxAttendees?: number;
    ticketPrice?: number;
    currency?: string;
    requiresTicket?: boolean;
    memberOnly?: boolean;
    feeHandlingType?: 'pass_to_buyer' | 'absorb';
    clubId?: string;
    awayDayEvent?: boolean;
    bookingStartTime?: string;
    bookingEndTime?: string;
    attendancePoints?: number;
    waitlist?: { enabled?: boolean; percentage?: number; purchaseWindowHours?: number };
    venues?: Array<{ _id?: string; name: string; tiers: Array<{ _id?: string; name: string; price: number; allocation: number; clubAllocations?: Array<{ clubName: string; allocation: number }> }> }>;
    jointScreening?: { enabled: boolean; homeTeam?: string; awayTeam?: string; partnerClubNames?: string[] };
    isRefundAllowed?: boolean;
    is_refund_allowed?: boolean;
    refundCutoffHours?: number;
    refund_cutoff_hours?: number;
    refund_policy_change_reason?: string;
    reason?: string;
    acknowledgeLivePolicyImpact?: boolean;
  }): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getRedemptionSettings(): Promise<ApiResponse<{ settings: any; onePointValue: number }>> {
    return this.request('/redemption/admin');
  }

  async updateRedemptionSettings(data: any): Promise<ApiResponse<{ settings: any; onePointValue: number }>> {
    return this.request('/redemption/admin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMemberRedemption(memberId: string): Promise<ApiResponse<{ settings: any; onePointValue: number; batches: any[] }>> {
    return this.request(`/redemption/members/${memberId}`);
  }

  async deleteEvent(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/events/${id}`, {
      method: 'DELETE',
    });
  }

  async patchEventRefundPolicy(eventId: string, data: {
    isRefundAllowed?: boolean;
    refundCutoffHours?: number;
    reason?: string;
    acknowledgeLivePolicyImpact?: boolean;
  }): Promise<ApiResponse<{ message: string; event: Event; policyChangeTimestamp?: string; liveEventImpact?: boolean }>> {
    return this.request(`/events/${eventId}/refund-policy`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getEventRefundPolicyHistory(eventId: string, limit = 20): Promise<ApiResponse<{
    eventId: string;
    refundPolicy: { is_refund_allowed: boolean; refundCutoffHours: number };
    history: Array<{
      id: string;
      adminUid: string;
      previousIsRefundAllowed: boolean;
      newIsRefundAllowed: boolean;
      previousRefundCutoffHours: number;
      newRefundCutoffHours: number;
      reason: string | null;
      createdAt: string;
    }>;
  }>> {
    return this.request(`/events/${eventId}/refund-policy/history?limit=${limit}`);
  }

  async cancelEvent(id: string, mode: 'cancel' | 'cancel_refund', reason?: string, venueIds?: string[], refundBasis: 'policy' | 'full' = 'policy'): Promise<ApiResponse<{
    message: string;
    data: { ticketsCancelled: number; pendingCancelled: number; urgent: boolean; venueIds: string[] | null; refunds: { processed: number; failed: number } | null; cancellation: Event['cancellation'] };
  }>> {
    return this.request(`/events/${id}/cancel`, { method: 'POST', body: JSON.stringify({ mode, reason, venueIds, refundBasis }) });
  }

  async refundAllEventTickets(id: string, refundBasis: 'policy' | 'full' = 'policy'): Promise<ApiResponse<{ message: string; data: { processed: number; failed: number; skipped: number; status: 'cancelled' | 'refunded' } }>> {
    return this.request(`/events/${id}/refund-all`, { method: 'POST', body: JSON.stringify({ refundBasis }) });
  }

  async publishEvent(id: string): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.patch(`/events/${id}/publish`)
  }

  async closeEvent(id: string): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.patch(`/events/${id}/close`)
  }

  // ---- Donations ----

  async getDonationConfig(clubId: string, eventId?: string): Promise<ApiResponse<{
    clubName: string; kind: 'monetary' | 'items'; currency: string; minAmount: number; presetAmounts: number[]
    feeHandlingType?: 'pass_to_buyer' | 'absorb'; platformFeePercent?: number
  }>> {
    return this.get(`/donations/public/${clubId}/config`, { params: eventId ? { eventId } : undefined })
  }

  async createDonationOrder(payload: {
    clubId: string; eventId?: string; amount: number; donor: { name?: string; email?: string; phone?: string }
  }): Promise<ApiResponse<{ donationId: string; razorpayOrderId: string; keyId: string; amount: number; currency: string; clubName: string }>> {
    return this.post('/donations/order', payload)
  }

  async verifyDonation(payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }): Promise<ApiResponse<{ success: boolean; donationId: string; amount: number; currency: string }>> {
    return this.post('/donations/verify', payload)
  }

  async getDonationStatus(donationId: string): Promise<ApiResponse<{ status: 'pending' | 'paid' | 'pledged' | 'cancelled'; amount?: number; currency?: string }>> {
    return this.get(`/donations/status/${donationId}`)
  }

  async createItemPledge(payload: {
    clubId: string; eventId: string; items: { name: string; quantity: number }[];
    dropOffMethod: 'location' | 'next_event' | 'pickup'; pickupAddress?: string;
    preferredSlot?: { day: number }; donor: { name?: string; email?: string; phone?: string }
  }): Promise<ApiResponse<{ success: boolean; pledgeId: string }>> {
    return this.post('/donations/pledge', payload)
  }

  async getClubDonations(clubId: string, eventId?: string): Promise<ApiResponse<{ donations: DonationRecord[]; totalRaised: number; count: number }>> {
    return this.get('/donations/club', { params: { clubId, ...(eventId ? { eventId } : {}) } })
  }

  async validateFeeWaiver(code: string, clubId?: string): Promise<ApiResponse<{ code: string; percentOff: number }>> {
    return this.get('/donations/waivers/validate', { params: { code, ...(clubId ? { clubId } : {}) } })
  }

  async getFeeWaivers(): Promise<ApiResponse<PlatformFeeWaiver[]>> {
    return this.get('/donations/waivers')
  }

  async createFeeWaiver(payload: { code: string; percentOff: number; clubId?: string; maxUses?: number; expiresAt?: string }): Promise<ApiResponse<PlatformFeeWaiver>> {
    return this.post('/donations/waivers', payload)
  }

  async setFeeWaiverActive(id: string, isActive: boolean): Promise<ApiResponse<PlatformFeeWaiver>> {
    return this.patch(`/donations/waivers/${id}`, { isActive })
  }

  // One-time organizers: approvals (System Owner), then the organizer's own side. The API wraps its payload in { success, data }.
  private async oto<T>(call: Promise<ApiResponse<{ data: T }>>): Promise<ApiResponse<T>> {
    const res = await call
    return { ...res, data: res.success ? res.data?.data : undefined }
  }

  async getOtoEvents(): Promise<ApiResponse<OtoEventList>> {
    return this.oto(this.get('/system-owner/oto-applications'))
  }

  async getOtoEvent(id: string): Promise<ApiResponse<OtoEventDetail>> {
    return this.oto(this.get(`/system-owner/oto-applications/${id}`))
  }

  async decideOtoEvent(id: string, decision: OtoEventDecision, payload: object = {}): Promise<ApiResponse<OtoDecisionResult>> {
    return this.oto(this.post(`/system-owner/oto-applications/${id}/${decision}`, payload))
  }

  /** What waits for a decision, for the sidebar. */
  async getOtoWaiting(): Promise<ApiResponse<{ events: number; organizers: number }>> {
    return this.oto(this.get('/system-owner/oto-applications/waiting'))
  }

  // Outside sports news (System Owner).
  async getNewsFeed(): Promise<ApiResponse<NewsOverview>> {
    return this.oto(this.get('/system-owner/news-feed'))
  }

  async testNewsSource(payload: Pick<NewsSourceInput, 'type' | 'url'>): Promise<ApiResponse<NewsTest>> {
    return this.oto(this.post('/system-owner/news-feed/sources/test', payload))
  }

  /** Adds a source, or changes the one with this id. */
  async saveNewsSource(payload: NewsSourceInput, id?: string): Promise<ApiResponse<unknown>> {
    return id ? this.put(`/system-owner/news-feed/sources/${id}`, payload) : this.post('/system-owner/news-feed/sources', payload)
  }

  async switchNewsSource(id: string, active: boolean): Promise<ApiResponse<unknown>> {
    return this.post(`/system-owner/news-feed/sources/${id}/switch`, { active })
  }

  async fetchNewsSource(id: string): Promise<ApiResponse<{ added: number; merged: number }>> {
    return this.oto(this.post(`/system-owner/news-feed/sources/${id}/fetch`))
  }

  async removeNewsSource(id: string, reason: string): Promise<ApiResponse<unknown>> {
    return this.post(`/system-owner/news-feed/sources/${id}/remove`, { reason })
  }

  async getNewsSettings(): Promise<ApiResponse<NewsSettings>> {
    return this.oto(this.get('/system-owner/news-feed/settings'))
  }

  async saveNewsSettings(settings: NewsSettings): Promise<ApiResponse<unknown>> {
    return this.put('/system-owner/news-feed/settings', settings)
  }

  async previewNews(payload: NewsPreviewInput): Promise<ApiResponse<NewsPreview>> {
    return this.oto(this.post('/system-owner/news-feed/preview', payload))
  }

  async getNewsClubs(): Promise<ApiResponse<NewsClub[]>> {
    return this.oto(this.get('/system-owner/news-feed/clubs'))
  }

  async getNewsLeagues(sport: string): Promise<ApiResponse<{ id: string; name: string }[]>> {
    return this.oto(this.get('/system-owner/news-feed/leagues', { params: { sport } }))
  }

  async getNewsTeams(leagueId: string): Promise<ApiResponse<{ id: string; name: string }[]>> {
    return this.oto(this.get('/system-owner/news-feed/teams', { params: { leagueId } }))
  }

  async saveNewsOverride(clubId: string, payload: { leagueId: string; teamId: string }): Promise<ApiResponse<unknown>> {
    return this.put(`/system-owner/news-feed/overrides/${clubId}`, payload)
  }

  async removeNewsOverride(clubId: string): Promise<ApiResponse<unknown>> {
    return this.delete(`/system-owner/news-feed/overrides/${clubId}`)
  }

  async getOtoOrganizers(): Promise<ApiResponse<OtoOrganizerRow[]>> {
    return this.oto(this.get('/system-owner/oto-organizers'))
  }

  async getOtoOrganizer(id: string): Promise<ApiResponse<OtoOrganizerDetail>> {
    return this.oto(this.get(`/system-owner/oto-organizers/${id}`))
  }

  async decideOtoOrganizer(id: string, decision: OtoOrganizerDecision, payload: object): Promise<ApiResponse<OtoDecisionResult>> {
    return this.oto(this.post(`/system-owner/oto-organizers/${id}/${decision}`, payload))
  }

  /** Asks to become an organizer, asks again after a rejection, or changes the saved details. */
  async saveOtoOrganizer(payload: OtoOrganizerInput): Promise<ApiResponse<unknown>> {
    return this.oto(this.put('/oto/organizer', payload))
  }

  async requestOtoCancellation(id: string, reason: string): Promise<ApiResponse<OtoReceipt>> {
    return this.oto(this.post(`/oto/applications/${id}/cancel`, { reason }))
  }

  async getMyOtoApplications(): Promise<ApiResponse<OtoMine>> {
    return this.oto(this.get('/oto/applications'))
  }

  async submitOtoApplication(payload: OtoApplicationInput): Promise<ApiResponse<OtoReceipt>> {
    return this.oto(this.post('/oto/applications', payload))
  }

  /** Resubmits a rejected event, or edits a live one (which pauses its sales). */
  async updateOtoApplication(id: string, payload: OtoApplicationInput): Promise<ApiResponse<OtoReceipt>> {
    return this.oto(this.put(`/oto/applications/${id}`, payload))
  }

  async uploadOtoImage(file: File): Promise<ApiResponse<{ key: string; url: string }>> {
    const formData = new FormData()
    formData.append('image', file)
    return this.oto(this.request('/oto/images', { method: 'POST', body: formData }))
  }

  async toggleEventStatus(id: string, isActive: boolean): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/${id}/toggle-status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  }

  async registerForEvent(eventId: string, notes?: string, attendees?: Array<{ name: string; phone: string }>, couponCode?: string | null, orderID?: string, paymentID?: string, signature?: string, waitlistToken?: string, reservationToken?: string, amountPaid?: number, couponDiscount?: number, earlyBirdDiscountAmt?: number, pointsDiscount?: number, attributed_club?: string, skipAutoDiscount?: boolean): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/${eventId}/register`, {
      method: 'POST',
      body: JSON.stringify({ notes, attendees, couponCode, orderID, paymentID, signature, waitlistToken, reservationToken, amountPaid, couponDiscount, earlyBirdDiscountAmt, pointsDiscount, attributed_club, skipAutoDiscount }),
    });
  }

  async registerForPublicEvent(eventId: string, data: {
    registrantName: string;
    registrantEmail?: string;
    registrantPhone?: string;
    notes?: string;
    attendees?: Array<{ name: string; phone: string }>;
    couponCode?: string | null;
    orderID?: string;
    paymentID?: string;
    signature?: string;
    reservationToken?: string;
    amountPaid?: number;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/public/${eventId}/register`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createPendingRegistration(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    attendees?: Array<{ name: string; phone: string }>;
    couponCode?: string | null;
    razorpayOrderId: string;
    amountPaid: number;
    waitlistToken?: string;
    reservationToken?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ registrationId?: string }>> {
    return this.request(`/events/${eventId}/register/pending`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createPendingPublicRegistration(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    registrantName: string;
    registrantEmail?: string;
    registrantPhone?: string;
    attendees?: Array<{ name: string; phone: string }>;
    couponCode?: string | null;
    razorpayOrderId: string;
    amountPaid: number;
    reservationToken?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ registrationId?: string }>> {
    return this.request(`/events/public/${eventId}/register/pending`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async checkRazorpayOrder(
    razorpayOrderId: string,
    context?: {
      orderId?: string;
      eventId?: string;
      registrationId?: string;
      clubId?: string;
      intent?: 'gallery_storage';
    },
  ): Promise<ApiResponse<{
    success?: boolean;
    razorpay_payment_id?: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
    status?: string;
    paymentStatus?: string;
    error?: string;
  }>> {
    return this.request('/razorpay/check-order', {
      method: 'POST',
      body: JSON.stringify({
        razorpay_order_id: razorpayOrderId,
        ...(context?.orderId ? { orderId: context.orderId } : {}),
        ...(context?.eventId ? { eventId: context.eventId } : {}),
        ...(context?.registrationId ? { registrationId: context.registrationId } : {}),
        ...(context?.clubId ? { clubId: context.clubId } : {}),
        ...(context?.intent ? { intent: context.intent } : {}),
      }),
    });
  }

  async cancelPendingRegistration(
    eventId: string,
    razorpayOrderId: string,
    registrationId?: string,
    isPublic = false,
  ): Promise<ApiResponse<{ status: 'cancelled' | 'already_finalized' }>> {
    const path = isPublic
      ? `/events/public/${eventId}/register/pending/cancel`
      : `/events/${eventId}/register/pending/cancel`;
    return this.request(path, {
      method: 'POST',
      body: JSON.stringify({ razorpayOrderId, registrationId }),
    });
  }

  async getRevenueReconciliation(clubId?: string, attributed_club?: string): Promise<ApiResponse<any[]>> {
    const params = new URLSearchParams();
    if (clubId) params.set('clubId', clubId);
    if (attributed_club) params.set('attributed_club', attributed_club);
    const qs = params.toString();
    return this.request(`/events/revenue-reconciliation${qs ? `?${qs}` : ''}`);
  }

  async getEventRefundLog(params: {
    clubId: string;
    eventId?: string;
    policyFilter?: 'all' | 'refundable' | 'non_refundable';
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{
    rows: Array<Record<string, unknown>>;
    pagination: { page: number; limit: number; totalItems: number; totalPages: number };
    summary: {
      totalTickets: number;
      totalRevenue: number;
      totalSavings: number;
      blockedAttemptCount: number;
      manualOverrideCount: number;
    };
  }>> {
    const qs = new URLSearchParams();
    qs.set('clubId', params.clubId);
    if (params.eventId) qs.set('eventId', params.eventId);
    if (params.policyFilter && params.policyFilter !== 'all') qs.set('policyFilter', params.policyFilter);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return this.request(`/refunds/admin/event-refund-log?${qs.toString()}`);
  }

  async downloadEventRefundLogCsv(params: {
    clubId: string;
    eventId?: string;
    policyFilter?: 'all' | 'refundable' | 'non_refundable';
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const qs = new URLSearchParams();
      qs.set('clubId', params.clubId);
      if (params.eventId) qs.set('eventId', params.eventId);
      if (params.policyFilter && params.policyFilter !== 'all') qs.set('policyFilter', params.policyFilter);
      const result = await this.downloadFile(`/refunds/admin/event-refund-log/export?${qs.toString()}`);
      if (!result.success || !result.blob) {
        return { success: false, error: result.error ?? 'Export failed' };
      }
      triggerBlobDownload(result.blob, result.filename ?? 'event-refund-log.csv');
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message ?? 'Export failed' };
    }
  }

  async bookVenueTierMatrix(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    items: VenueTierCartItem[];
    attendees?: Array<{ name: string; phone: string }>;
    razorpayOrderId?: string;
    paymentId?: string;
    amountPaid?: number;
    reservationToken?: string;
    couponCode?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
    waitlistToken?: string;
  }): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/${eventId}/book-matrix`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async bookPublicVenueTierMatrix(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    guestEmail: string;
    items: VenueTierCartItem[];
    attendees?: Array<{ name: string; phone: string }>;
    razorpayOrderId?: string;
    paymentId?: string;
    amountPaid?: number;
    reservationToken?: string;
    couponCode?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/public/${eventId}/book-matrix`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createPendingVenueTierBooking(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    items: VenueTierCartItem[];
    attendees?: Array<{ name: string; phone: string }>;
    razorpayOrderId: string;
    amountPaid: number;
    reservationToken?: string;
    couponCode?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ registrationId: string }>> {
    return this.request(`/events/${eventId}/book-matrix/pending`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createPendingPublicVenueTierBooking(eventId: string, data: {
    addOns?: Array<{ name: string; quantity: number }>;
    guestEmail: string;
    guestName?: string;
    items: VenueTierCartItem[];
    attendees?: Array<{ name: string; phone: string }>;
    razorpayOrderId: string;
    amountPaid: number;
    reservationToken?: string;
    couponCode?: string;
    couponDiscount?: number;
    earlyBirdDiscountAmt?: number;
    pointsDiscount?: number;
    attributed_club?: string;
    skipAutoDiscount?: boolean;
  }): Promise<ApiResponse<{ registrationId: string }>> {
    return this.request(`/events/public/${eventId}/book-matrix/pending`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createReservation(points: number, clubId: string, _orderTotal?: number): Promise<ApiResponse<{ reservationToken: string; discountAmount?: number }>> {
    // Purchase totals are server-authoritative. The legacy third argument is
    // retained for call-site compatibility but is deliberately not transmitted.
    const body = { points, clubId };
    return this.request('/points/reservations/create', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  async confirmReservation(reservationToken: string, orderId?: string): Promise<ApiResponse> {
    return this.request('/points/reservations/confirm', {
      method: 'POST',
      body: JSON.stringify({ reservationToken, orderId }),
    })
  }

  async cancelReservation(reservationToken: string): Promise<ApiResponse> {
    return this.request('/points/reservations/cancel', {
      method: 'POST',
      body: JSON.stringify({ reservationToken }),
    })
  }

  async cancelEventRegistration(eventId: string, attendeeId?: string): Promise<ApiResponse<{ message: string; event: Event }>> {
    return this.request(`/events/${eventId}/register`, {
      method: 'DELETE',
      body: attendeeId ? JSON.stringify({ attendeeId }) : undefined,
    });
  }

  async joinWaitlist(eventId: string): Promise<ApiResponse<{ message: string; position: number; eventId: string }>> {
    return this.request(`/events/${eventId}/waitlist`, {
      method: 'POST',
    });
  }

  async declineWaitlistOffer(eventId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/events/${eventId}/waitlist/decline`, {
      method: 'POST',
    });
  }

  async getMyWaitlistStatus(): Promise<ApiResponse<Array<{
    eventId: string;
    eventTitle: string;
    eventStartTime: string;
    eventVenue: string;
    position: number;
    status: 'pending' | 'notified';
    purchaseLinkExpiresAt?: string;
  }>>> {
    return this.request('/events/waitlist/my-status');
  }

  async validateWaitlistToken(eventId: string, token: string): Promise<ApiResponse<{ valid: boolean; event?: Event }>> {
    return this.request(`/events/waitlist/validate-token?eventId=${encodeURIComponent(eventId)}&token=${encodeURIComponent(token)}`);
  }

  async getEventRegistrations(eventId: string): Promise<ApiResponse<{
    registrations: Array<{
      userId: string;
      userName: string;
      userEmail: string;
      registrationDate: string;
      status: 'confirmed' | 'pending' | 'cancelled';
      notes?: string;
    }>;
    currentAttendees: number;
    maxAttendees?: number;
  }>> {
    return this.request(`/events/${eventId}/registrations`);
  }

  async getRegistrationById(registrationId: string): Promise<ApiResponse<{ registration: any }>> {
    const res = await this.request<{ registration?: any; success?: boolean }>(
      `/events/registration/${registrationId}`
    );
    if (!res.success || !res.data) return res as ApiResponse<{ registration: any }>;
    const registration = res.data.registration ?? (res.data as any).registration;
    return { ...res, data: { registration } };
  }

  async getAdminRegistrationById(registrationId: string, clubId?: string): Promise<ApiResponse<{ registration: any }>> {
    const params = clubId ? `?clubId=${encodeURIComponent(clubId)}` : '';
    const res = await this.request<{ registration?: any; success?: boolean }>(
      `/events/admin/registration/${registrationId}${params}`
    );
    if (!res.success || !res.data) return res as ApiResponse<{ registration: any }>;
    const registration = res.data.registration ?? (res.data as any).registration;
    return { ...res, data: { registration } };
  }

  async getUserEventRegistrations(clubId?: string): Promise<ApiResponse<Array<{
    eventId: string;
    eventTitle: string;
    eventStartTime: string;
    eventVenue: string;
    eventCategory: string;
    registration: {
      userId: string;
      userName: string;
      userEmail: string;
      registrationDate: string;
      status: 'confirmed' | 'pending' | 'cancelled';
      notes?: string;
    };
  }>>> {
    return this.request(`/events/my-registrations${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`);
  }

  async getLeaderboard(clubId?: string): Promise<ApiResponse<{
    leaderboard: Array<{
      userId: string;
      username?: string;
      name?: string;
      email?: string;
      avatar?: string;
      club?: string;
      eventCount: number;
      points: number;
    }>;
  }>> {
    const params = clubId ? new URLSearchParams({ clubId }) : undefined;
    const url = params ? `/leaderboard?${params.toString()}` : '/leaderboard';
    return this.request(url);
  }

  async updateLeaderboardPoints(userId: string, points: number, clubId?: string, expectedPoints?: number): Promise<ApiResponse<any>> {
    return this.request(`/leaderboard/${encodeURIComponent(userId)}/points`, {
      method: 'PATCH',
      body: JSON.stringify({ points, ...(clubId ? { clubId } : {}), ...(expectedPoints !== undefined ? { expectedPoints } : {}) }),
    });
  }

  async getVolunteers(params?: {
    club?: string;
    skills?: string[];
    availability?: string[];
    status?: 'available' | 'busy' | 'unavailable' | 'on-assignment';
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<Volunteer[]>> {
    const queryParams = new URLSearchParams();
    if (params?.club) queryParams.append('club', params.club);
    if (params?.skills) params.skills.forEach(skill => queryParams.append('skills', skill));
    if (params?.availability) params.availability.forEach(avail => queryParams.append('availability', avail));
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const endpoint = `/volunteer/volunteers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getVolunteerOpportunities(params?: {
    club?: string;
    category?: string;
    status?: 'active' | 'inactive' | 'completed';
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<VolunteerOpportunity[]>> {
    const queryParams = new URLSearchParams();
    if (params?.club) queryParams.append('club', params.club);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const endpoint = `/volunteer/opportunities${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async createVolunteerOpportunity(opportunity: any): Promise<ApiResponse<VolunteerOpportunity>> {
    return this.request('/volunteer/opportunities', {
      method: 'POST',
      body: JSON.stringify(opportunity)
    });
  }

  async updateVolunteerOpportunity(id: string, opportunity: any): Promise<ApiResponse<VolunteerOpportunity>> {
    return this.request(`/volunteer/opportunities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(opportunity)
    });
  }

  async deleteVolunteerOpportunity(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/volunteer/opportunities/${id}`, {
      method: 'DELETE'
    });
  }



  async registerForVolunteerOpportunity(opportunityId: string, timeSlotId: string, volunteerData?: {
    notes?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }): Promise<ApiResponse<{ message: string; opportunity: VolunteerOpportunity }>> {
    return this.request(`/volunteer/opportunities/${opportunityId}/signup`, {
      method: 'POST',
      body: JSON.stringify({ timeSlotId, ...volunteerData }),
    });
  }

  async signUpForVolunteerOpportunity(opportunityId: string, timeSlotId: string, volunteerData?: {
    notes?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }): Promise<ApiResponse<{ message: string; opportunity: VolunteerOpportunity }>> {
    return this.registerForVolunteerOpportunity(opportunityId, timeSlotId, volunteerData);
  }

  async withdrawFromVolunteerOpportunity(opportunityId: string, timeSlotId: string): Promise<ApiResponse<{ message: string; opportunity: VolunteerOpportunity }>> {
    return this.request(`/volunteer/opportunities/${opportunityId}/withdraw`, {
      method: 'POST',
      body: JSON.stringify({ timeSlotId }),
    });
  }

  async getVolunteerSignupsForOpportunity(opportunityId: string): Promise<ApiResponse<{
    opportunityId: string;
    opportunityTitle: string;
    timeSlotId: string;
    startTime: string;
    endTime: string;
    date: string;
    volunteer: Volunteer;
    status: 'pending' | 'accepted' | 'rejected';
    source: 'self_signup' | 'admin_assigned';
  }[]>> {
    return this.request(`/volunteer/opportunities/${opportunityId}/signups`);
  }

  async assignVolunteerToOpportunity(data: {
    opportunityId: string;
    timeSlotId: string;
    volunteerId: string;
    notes?: string;
  }): Promise<ApiResponse<{ message: string; opportunity: VolunteerOpportunity }>> {
    return this.request('/volunteer/opportunities/assign', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async unassignVolunteerFromOpportunity(data: {
    opportunityId: string;
    timeSlotId: string;
    volunteerId: string;
  }): Promise<ApiResponse<{ message: string; opportunity: VolunteerOpportunity }>> {
    return this.request('/volunteer/opportunities/unassign', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAvailableVolunteersForOpportunity(params: {
    opportunityId: string;
    timeSlotId: string;
  }): Promise<ApiResponse<{
    availableVolunteers: Volunteer[];
    total: number;
    requiredSkills: string[];
  }>> {
    const queryParams = new URLSearchParams();
    queryParams.append('opportunityId', params.opportunityId);
    queryParams.append('timeSlotId', params.timeSlotId);

    return this.request(`/volunteer/opportunities/available-volunteers?${queryParams.toString()}`);
  }

  async updateVolunteerSignupStatus(opportunityId: string, signupId: string, status: 'confirmed' | 'pending' | 'cancelled'): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/volunteer/opportunities/${opportunityId}/signups/${signupId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async getVolunteerHistory(params?: {
    page?: number;
    limit?: number;
    status?: 'completed' | 'cancelled' | 'all';
  }): Promise<ApiResponse<{
    history: {
      _id: string;
      opportunity: VolunteerOpportunity;
      timeSlot: {
        startTime: string;
        endTime: string;
        date?: string;
      };
      status: 'completed' | 'cancelled';
      hours: number;
      date: string;
    }[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);

    const endpoint = `/volunteer/history${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getAvailableSkills(): Promise<ApiResponse<string[]>> {
    return this.request('/volunteer/skills');
  }

  async getVolunteerTrainingMaterials(clubId?: string): Promise<ApiResponse<{
    materials: {
      _id: string;
      title: string;
      description: string;
      type: 'document' | 'video' | 'link';
      url: string;
      requiredSkills: string[];
      estimatedTime: number;
      createdAt: string;
    }[];
  }>> {
    const endpoint = clubId ? `/volunteer/training?clubId=${clubId}` : '/volunteer/training';
    return this.request(endpoint);
  }

  async getVolunteerProfile(): Promise<ApiResponse<VolunteerProfile>> {
    return this.request('/volunteer/volunteer-profile');
  }

  async createVolunteerProfile(data: {
    interests: string[];
    availability: {
      weekdays: boolean;
      weekends: boolean;
      evenings: boolean;
      flexible: boolean;
    };
    skills: string[];
    notes?: string;
    // clubId is required so the backend feature gate can resolve the club context.
    clubId?: string;
  }): Promise<ApiResponse<VolunteerProfile>> {
    return this.request('/volunteer/volunteer-profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateVolunteerProfile(data: {
    interests?: string[];
    availability?: {
      weekdays?: boolean;
      weekends?: boolean;
      evenings?: boolean;
      flexible?: boolean;
    };
    skills?: string[];
    notes?: string;
    // clubId is required so the backend feature gate can resolve the club context.
    clubId?: string;
  }): Promise<ApiResponse<VolunteerProfile>> {
    return this.request('/volunteer/volunteer-profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async markTrainingCompleted(trainingId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/volunteer/training/${trainingId}/complete`, {
      method: 'POST',
    });
  }

  async sendVolunteerNotification(volunteerIds: string[], message: string, priority: 'low' | 'medium' | 'high' = 'medium'): Promise<ApiResponse<{ message: string; sentCount: number }>> {
    return this.request('/volunteer/notifications/send', {
      method: 'POST',
      body: JSON.stringify({ volunteerIds, message, priority }),
    });
  }

  async getVolunteerNotifications(params?: {
    page?: number;
    limit?: number;
    read?: boolean;
  }): Promise<ApiResponse<{
    notifications: {
      _id: string;
      message: string;
      priority: 'low' | 'medium' | 'high';
      read: boolean;
      createdAt: string;
    }[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.read !== undefined) queryParams.append('read', params.read.toString());

    const endpoint = `/volunteer/notifications${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/volunteer/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  }

  async getVolunteerReport(params: {
    startDate: string;
    endDate: string;
    clubId?: string;
    reportType: 'hours' | 'opportunities' | 'skills' | 'demographics';
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    queryParams.append('startDate', params.startDate);
    queryParams.append('endDate', params.endDate);
    if (params.clubId) queryParams.append('clubId', params.clubId);
    queryParams.append('reportType', params.reportType);

    const endpoint = `/volunteer/reports?${queryParams.toString()}`;
    return this.request(endpoint);
  }

  async exportVolunteerData(params: {
    startDate: string;
    endDate: string;
    clubId?: string;
    format: 'csv' | 'excel' | 'pdf';
  }): Promise<ApiResponse<{ downloadUrl: string; expiresAt: string }>> {
    const queryParams = new URLSearchParams();
    queryParams.append('startDate', params.startDate);
    queryParams.append('endDate', params.endDate);
    if (params.clubId) queryParams.append('clubId', params.clubId);
    queryParams.append('format', params.format);

    const endpoint = `/volunteer/export?${queryParams.toString()}`;
    return this.request(endpoint);
  }

  async downloadFile(endpoint: string, options?: { params?: Record<string, any> }): Promise<{ success: boolean; blob?: Blob; filename?: string; error?: string }> {
    try {
      let url = endpoint;
      if (options?.params) {
        const queryParams = new URLSearchParams();
        Object.entries(options.params).forEach(([k, v]) => {
          if (v !== undefined && v !== null) queryParams.append(k, v.toString());
        });
        const qs = queryParams.toString();
        if (qs) url += `?${qs}`;
      }

      const fullUrl = `${this.baseURL}${url}`;
      const token = this.getToken();

      const headers: Record<string, string> = {
        Accept: '*/*',
      };

      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(fullUrl, {
        method: 'GET',
        headers,
        credentials: 'include'
      });

      if (!response.ok) {
        if (response.status === 401 && token && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        }
        const text = await response.text();
        return { success: false, error: `HTTP ${response.status}: ${text}` };
      }

      const contentDisposition = response.headers.get('content-disposition') || '';
      let filename = '';
      const match = contentDisposition.match(/filename\*=UTF-8''(.+)|filename="?([^";]+)"?/);
      if (match) {
        filename = decodeURIComponent((match[1] || match[2] || '').replace(/\"/g, ''));
      }

      const blob = await response.blob();
      return { success: true, blob, filename: filename || undefined };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Download failed' };
    }
  }

  async downloadOrdersReport(params?: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.downloadFile('/orders/admin/report', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `orders_report_${Date.now()}.xlsx`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download orders report' };
    }
  }

  async downloadEventRegistrationsReport(params?: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.downloadFile('/events/club/registrations/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `event_registrations_report_${Date.now()}.csv`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download event registrations report' };
    }
  }

  async downloadLogisticsReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.downloadFile('/orders/admin/logistics-report/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `logistics_report_${Date.now()}.xlsx`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download logistics report' };
    }
  }

  async downloadMyOrdersReport(params?: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.downloadFile('/orders/my-orders/report', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `my_orders_report_${Date.now()}.xlsx`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download my orders report' };
    }
  }

  async getMemberDirectoryReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/lifecycle/member-directory', { params });
  }

  async downloadMemberDirectoryReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/lifecycle/member-directory/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `member_directory_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Member Directory report' };
    }
  }

  async getMembershipGrowthReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/lifecycle/growth', { params });
  }

  async downloadMembershipGrowthReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/lifecycle/growth/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `membership_growth_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Membership Growth report' };
    }
  }

  async getMembershipPurchaseReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/lifecycle/purchases', { params });
  }

  async downloadMembershipPurchaseReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/lifecycle/purchases/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `membership_purchases_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Membership Purchase report' };
    }
  }

  async getMembershipRenewalReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/lifecycle/renewals', { params });
  }

  async downloadMembershipRenewalReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/lifecycle/renewals/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `membership_renewals_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Membership Renewal report' };
    }
  }

  async getEventTicketRefundsReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/event-ticket-refunds', { params });
  }

  async downloadEventTicketRefundsReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/event-ticket-refunds/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `event_ticket_refunds_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Event Ticket Refunds report' };
    }
  }

  async getExternalTicketReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/external-tickets', { params });
  }

  async downloadExternalTicketReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/external-tickets/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `external_tickets_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download External Ticket report' };
    }
  }

  async getPickupDeliveryReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/logistics/pickup-delivery', { params });
  }

  async downloadPickupDeliveryReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/logistics/pickup-delivery/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `pickup_delivery_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Pickup & Delivery report' };
    }
  }

  async getFeatureSelectorReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/governance/feature-selector', { params });
  }

  async downloadFeatureSelectorReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/governance/feature-selector/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `feature_selector_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Feature Selector report' };
    }
  }

  async getElevateDemoteLogReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/governance/elevate-demote', { params });
  }

  async downloadElevateDemoteLogReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/governance/elevate-demote/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `elevate_demote_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Elevate/Demote report' };
    }
  }

  async getSubscriptionBillingReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/billing/subscription', { params });
  }

  async downloadSubscriptionBillingReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/billing/subscription/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `subscription_billing_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Subscription Billing report' };
    }
  }

  async getWhatsAppBillingReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/billing/whatsapp', { params });
  }

  async downloadWhatsAppBillingReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/billing/whatsapp/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `whatsapp_billing_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download WhatsApp Billing report' };
    }
  }

  async getEventTicketSalesReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/event-ticket-sales', { params });
  }

  async downloadEventTicketSalesReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/event-ticket-sales/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `event_ticket_sales_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Event Ticket Sales report' };
    }
  }

  async getEventPassesScannedReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/events/passes-scanned', { params });
  }

  async downloadEventPassesScannedReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/events/passes-scanned/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `event_passes_scanned_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Event Passes Scanned report' };
    }
  }

  async getMerchandiseRefundsReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/merchandise-refunds', { params });
  }

  async downloadMerchandiseRefundsReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/merchandise-refunds/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `merchandise_refunds_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Merchandise Refunds report' };
    }
  }

  async getBestSellerReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/best-seller', { params });
  }

  async downloadBestSellerReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/best-seller/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `best_seller_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Best Seller report' };
    }
  }

  async getInventoryReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/inventory', { params });
  }

  async downloadInventoryReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/inventory/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `inventory_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Inventory report' };
    }
  }

  async getAdminAuditLogReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/governance/admin-audit-log', { params });
  }

  async downloadAdminAuditLogReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/governance/admin-audit-log/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `admin_audit_log_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Admin Audit Log report' };
    }
  }

  async getTotalOrderSummaryReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/total-order-summary', { params });
  }

  async downloadTotalOrderSummaryReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/total-order-summary/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `total_order_summary_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Total Order Summary report' };
    }
  }

  async getRefundLogReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/revenue/refund-log', { params });
  }

  async downloadRefundLogReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/revenue/refund-log/export', { params });
      if (!result.success) {
        return { success: false, error: result.error };
      }
      const blob = result.blob as Blob;
      const filename = result.filename || `refund_log_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Refund Log report' };
    }
  }

  async updatePendingOrderPayment(orderId: string, data: {
    couponCode?: string;
    clearCoupon?: boolean;
    reservationToken?: string | null;
    redeemedPoints?: number;
    redeemedDiscount?: number;
    finalAmount?: number;
    platformFee?: number;
    platformFeeGst?: number;
    razorpayFee?: number;
    razorpayFeeGst?: number;
  }): Promise<ApiResponse<any>> {
    return this.request(`/orders/my-orders/${orderId}/update-payment`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async createClub(data: {
    name: string;
    description?: string;
    logo?: string;
    website?: string;
    contactEmail: string;
    contactPhone: string;
    address?: any;
    settings?: any;
    superAdminEmail: string;
    superAdminPhone: string;
    superAdminCountryCode: string;
    platformFeePercent?: number;
  }): Promise<ApiResponse<{ message: string; club: Club }>> {
    return this.request('/clubs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getClubs(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<ApiResponse<{
    clubs: Club[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);

    const endpoint = `/clubs${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getPublicClubs(): Promise<ApiResponse<{
    clubs: Club[];
  }>> {
    return this.request('/clubs/public');
  }

  async getClubById(id: string, isPublic: boolean = false): Promise<ApiResponse<Club>> {
    const endpoint = isPublic ? `/clubs/${id}/public` : `/clubs/${id}`;

    if (isPublic) {
      try {
        const url = `${this.baseURL}${endpoint}`;
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          return {
            success: false,
            error: 'Failed to fetch club data'
          };
        }

        const data = await response.json();
        return {
          success: true,
          data: data
        };
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Failed to fetch club data'
        };
      }
    }

    return this.request(endpoint);
  }

  async generateClubDeletionOTP(params: {
    clubId: string;
    action: 'delete' | 'restore';
  }): Promise<ApiResponse<{
    success: boolean;
    message: string;
    expiresIn: number;
    otpToken: string;
    otp?: string;
  }>> {
    return this.post('/auth/otp-generate', params);
  }

  async deleteClubWithOTP(params: {
    clubId: string;
    otpToken: string;
    otp?: string;
  }): Promise<ApiResponse<{
    success: boolean;
    message: string;
  }>> {
    return this.post('/clubs/delete', params);
  }

  async restoreClubWithOTP(params: {
    clubId: string;
    otpToken: string;
    otp?: string;
  }): Promise<ApiResponse<{
    success: boolean;
    message: string;
    club?: Club;
  }>> {
    return this.post('/clubs/restore', params);
  }

  async updateClub(id: string, data: any): Promise<ApiResponse<{ message: string; club: Club }>> {
    return this.request(`/clubs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateClubBasicInfo(id: string, data: {
    name?: string;
    description?: string;
    contactInfo?: string;
    slug?: string;
  }): Promise<ApiResponse<{ message: string; club: Club }>> {
    return this.patch(`/clubs/${id}/basic-info`, data);
  }

  async deleteClub(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/clubs/${id}`, {
      method: 'DELETE',
    });
  }

  async assignSuperAdmin(
    clubId: string,
    adminId: string
  ): Promise<ApiResponse<{
    message: string;
    club: { _id: string; name: string };
    admin: { _id: string; name: string; email: string; role: string };
  }>> {
    return this.request(`/clubs/${clubId}/assign-super-admin`, {
      method: 'PATCH',
      body: JSON.stringify({ adminId }),
    });
  }

  async uploadBrochure(file: File): Promise<ApiResponse<{ url: string; name: string; size: number }>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.request('/upload/brochure', {
      method: 'POST',
      body: formData,
    });
  }

  async createMembershipPlan(data: {
    name: string;
    description: string;
    price: number;
    currency: string;
    planStartDate?: string;
    planEndDate?: string;
    bookingStartDate?: string;
    bookingEndDate?: string;
    duration?: number;
    features?: any;
    referralReward?: {
      enabled: boolean;
      points: number;
    };
    planFeatures?: Record<string, boolean>;
    customFeatures?: string[];
    brochure?: Array<{ url: string; name: string; size: number }>;
    attributes?: PlanAttributes;
    memberDiscount?: PlanMemberDiscount;
  }): Promise<ApiResponse<{ message: string; membershipPlan: MembershipPlan }>> {
    return this.request('/membership-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMembershipPlans(clubId?: string): Promise<ApiResponse<MembershipPlan[]>> {
    const endpoint = clubId ? `/membership-plans?clubId=${clubId}` : '/membership-plans';
    return this.request(endpoint);
  }

  async getMembershipPlanById(id: string): Promise<ApiResponse<MembershipPlan>> {
    return this.request(`/membership-plans/${id}`);
  }

  async updateMembershipPlan(id: string, data: any): Promise<ApiResponse<{ message: string; membershipPlan: MembershipPlan }>> {
    return this.request(`/membership-plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteMembershipPlan(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/membership-plans/${id}`, {
      method: 'DELETE',
    });
  }

  async hardDeleteMembershipPlan(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/membership-plans/${id}/permanent`, {
      method: 'DELETE',
    });
  }

  async assignMembershipPlan(planId: string, userId: string): Promise<ApiResponse<{ message: string; user: User }>> {
    return this.request(`/membership-plans/${planId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  async getActiveMembersPerPlan(clubId: string): Promise<ApiResponse<Record<string, number>>> {
    const res = await this.request<Record<string, number> | { data?: Record<string, number> }>(
      `/user-memberships/active-per-plan?clubId=${encodeURIComponent(clubId)}`
    );
    if (!res.success || !res.data) return res as ApiResponse<Record<string, number>>;
    const body = res.data as { data?: Record<string, number> } & Record<string, number>;
    const counts = body.data && typeof body.data === 'object' && !Array.isArray(body.data)
      ? body.data
      : body;
    const normalized: Record<string, number> = {};
    for (const [planId, count] of Object.entries(counts)) {
      if (planId === 'success' || planId === 'message') continue;
      const n = Number(count);
      if (Number.isFinite(n)) normalized[planId] = n;
    }
    return { success: true, data: normalized };
  }

  async checkReferralPhone(
    phone: string,
    options?: { clubId?: string; refereePhone?: string }
  ): Promise<ApiResponse<{
    exists: boolean;
    isSelf?: boolean;
    isMember?: boolean;
    name?: string;
  }>> {
    const params = new URLSearchParams({ phone });
    if (options?.clubId) params.set('clubId', options.clubId);
    if (options?.refereePhone) params.set('refereePhone', options.refereePhone);
    const res = await this.request<{
      exists: boolean;
      isSelf?: boolean;
      isMember?: boolean;
      name?: string;
    }>(`/membership-plans/referral-check?${params.toString()}`);
    return res;
  }

  async subscribeMembershipPlan(
    planId: string,
    payment?: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string },
    referralPhone?: string,
    merch?: { tshirtSize?: string; tshirtColor?: string },
    couponCode?: string,
    club_member_id?: string,
    customFieldValues?: Record<string, string>,
    fieldValues?: Record<string, string>
  ): Promise<ApiResponse<{
    message: string;
    data: {
      userMembership: any;
      isUpgrade: boolean;
    }
  }>> {
    const body: any = {};
    if (payment) body.payment = payment;
    if (referralPhone) body.referralPhone = referralPhone;
    if (merch?.tshirtSize) body.tshirtSize = merch.tshirtSize;
    if (merch?.tshirtColor) body.tshirtColor = merch.tshirtColor;
    if (couponCode) body.couponCode = couponCode;
    if (club_member_id) body.club_member_id = club_member_id;
    if (customFieldValues && Object.keys(customFieldValues).length) body.customFieldValues = customFieldValues;
    if (fieldValues && Object.keys(fieldValues).length) {
      body.fieldValues = fieldValues;
      if (fieldValues.id_proof_type) body.id_proof_type = fieldValues.id_proof_type;
      if (fieldValues.id_proof_number) body.id_proof_number = fieldValues.id_proof_number;
    }
    const res = await this.request<{
      message: string;
      data: { userMembership: any; isUpgrade: boolean };
    }>(`/membership-plans/${planId}/subscribe`, {
      method: 'POST',
      body: Object.keys(body).length > 0 ? JSON.stringify(body) : undefined,
    });
    // Every purchase/upgrade path funnels through here, so this is the one
    // place that has to tell member-scoped feature consumers to re-resolve.
    if (res.success && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MEMBER_ENTITLEMENTS_CHANGED_EVENT));
    }
    return res;
  }

  async createPendingMembershipPurchase(
    planId: string,
    razorpayOrderId: string,
    referralPhone?: string,
    merchOrCoupon?: { tshirtSize?: string; tshirtColor?: string } | string,
    couponCode?: string,
    club_member_id?: string,
    customFieldValues?: Record<string, string>,
    fieldValues?: Record<string, string>
  ): Promise<ApiResponse<{ userMembership: any; status: 'pending' | 'active' }>> {
    const body: any = { razorpayOrderId }
    if (referralPhone) body.referralPhone = referralPhone
    if (club_member_id) body.club_member_id = club_member_id
    if (customFieldValues && Object.keys(customFieldValues).length) body.customFieldValues = customFieldValues
    if (fieldValues && Object.keys(fieldValues).length) {
      body.fieldValues = fieldValues
      if (fieldValues.id_proof_type) body.id_proof_type = fieldValues.id_proof_type
      if (fieldValues.id_proof_number) body.id_proof_number = fieldValues.id_proof_number
    }
    if (typeof merchOrCoupon === 'object' && merchOrCoupon !== null) {
      if (merchOrCoupon.tshirtSize) body.tshirtSize = merchOrCoupon.tshirtSize
      if (merchOrCoupon.tshirtColor) body.tshirtColor = merchOrCoupon.tshirtColor
      if (couponCode) body.couponCode = couponCode
    } else if (typeof merchOrCoupon === 'string') {
      body.couponCode = merchOrCoupon
    } else if (couponCode) {
      body.couponCode = couponCode
    }
    return this.request(`/membership-plans/${planId}/pending-purchase`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  async cancelPendingMembershipPurchase(planId: string, razorpayOrderId: string): Promise<ApiResponse<{ cancelled: boolean }>> {
    return this.request(`/membership-plans/${planId}/cancel-purchase`, {
      method: 'POST',
      body: JSON.stringify({ razorpayOrderId }),
    });
  }

  async getMemberElevationContext(clubId: string): Promise<ApiResponse<{
    club: { _id: string; name: string };
    isPrimaryOwner: boolean;
    startingRoles: Array<{ value: string; label: string }>;
    quota: { current: number; max: number | null; atLimit: boolean };
  }>> {
    return this.request(`/member-elevation/${encodeURIComponent(clubId)}/context`);
  }

  async searchMembersForElevation(
    clubId: string,
    q: string,
    limit = 20
  ): Promise<ApiResponse<{
    members: Array<{
      _id: string;
      name: string;
      email?: string;
      phoneNumber?: string;
      countryCode?: string;
      profilePicture?: string;
      membershipStatus: string;
      isActive: boolean;
      isAlreadyAdmin: boolean;
      existingRoleType: "owner" | "admin" | "vendor" | null;
      existingRoleLabel: string | null;
      existingTierKey: string | null;
      canElevate: boolean;
      elevateDisabledReason: string | null;
    }>;
  }>> {
    const params = new URLSearchParams({ q, limit: String(limit) });
    return this.request(`/member-elevation/${encodeURIComponent(clubId)}/search?${params}`);
  }

  async elevateMemberToAdmin(
    clubId: string,
    data: { userId: string; startingRole: string; acknowledged: boolean }
  ): Promise<ApiResponse<{
    message: string;
    admin: { _id: string; name: string; email: string; role: string; adminTitle?: string; startingRoleLabel?: string };
    member: {
      _id: string;
      isAlreadyAdmin: boolean;
      canElevate: boolean;
      existingRoleType?: "owner" | "admin" | "vendor";
      existingRoleLabel?: string;
      existingTierKey?: string;
    };
  }>> {
    return this.request(`/member-elevation/${encodeURIComponent(clubId)}/elevate`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getClubAdminRoster(clubId: string): Promise<ApiResponse<{
    club: { _id: string; name: string };
    admins: Array<{
      adminId: string;
      name: string;
      email: string;
      role: "admin" | "super_admin" | "vendor";
      roleType: "owner" | "admin" | "vendor";
      tierKey: string;
      adminTier: string;
      roleLabel: string;
      isOwner: boolean;
      canRevoke: boolean;
      profilePicture?: string;
      invitationEmail?: {
        status: string;
        sentAt?: string;
        label: string;
      } | null;
    }>;
    bouncedInvitations?: Array<{
      adminId: string;
      email: string;
      bouncedAt?: string;
    }>;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/admins`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async checkDemoteAdmin(
    clubId: string,
    adminId: string
  ): Promise<ApiResponse<{
    requiresReplacement: boolean;
    isLastClubAdmin: boolean;
    blockingVenues: Array<{
      eventId: string;
      eventTitle: string;
      venueId: string;
      venueName: string;
    }>;
    eligibleReplacements: Array<{
      adminId: string;
      name: string;
      email: string;
      adminTier: string;
    }>;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/demote-check?adminId=${encodeURIComponent(adminId)}`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async demoteAdminFromClub(
    clubId: string,
    data: {
      adminId: string;
      reason: string;
      replacementAdminId?: string;
    }
  ): Promise<ApiResponse<{
    message: string;
    accessTokenInvalidated: boolean;
    sessionsTerminated: number;
    globalLogout: boolean;
  }>> {
    return this.request(`/member-elevation/${encodeURIComponent(clubId)}/demote`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async validateAdminInvitation(token: string): Promise<ApiResponse<{
    clubId: string;
    adminId: string;
    email: string;
    roleLabel: string;
    moduleSummary: string[];
    needsEmailVerification: boolean;
    status: string;
  }>> {
    const res = await this.request<any>('/admin-invitations/validate', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async acceptAdminInvitation(token: string): Promise<ApiResponse<{
    clubId: string;
    redirectUrl: string;
    needsEmailVerification: boolean;
    email: string;
  }>> {
    const res = await this.request<any>('/admin-invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async resendAdminInvitationEmail(
    clubId: string,
    adminId: string
  ): Promise<ApiResponse<{ message: string }>> {
    return this.request(
      `/member-elevation/${encodeURIComponent(clubId)}/admins/${encodeURIComponent(adminId)}/resend-invitation`,
      { method: 'POST' }
    );
  }

  async getPermissionMatrix(clubId: string): Promise<ApiResponse<{
    club: { _id: string; name: string };
    modules: Array<{ id: string; label: string; category: string; navHref?: string }>;
    categories: string[];
    admins: Array<{
      adminId: string;
      name: string;
      email: string;
      adminTier: string;
      isOwner: boolean;
      isLocked: boolean;
      permissionsMatrix: Record<string, { view: boolean; edit: boolean }>;
    }>;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/permission-matrix`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async patchPermissionMatrix(
    clubId: string,
    data: {
      adminId: string;
      moduleId?: string;
      accessType?: 'view' | 'edit';
      value?: boolean;
      confirmFinanceReporting?: boolean;
    }
  ): Promise<ApiResponse<{
    saved: boolean;
    permissionsMatrix: Record<string, { view: boolean; edit: boolean }>;
    sessionsTerminated?: number;
    code?: string;
    requiresConfirmation?: boolean;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/permission-matrix`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    );
    return res;
  }

  async patchPermissionMatrixCategory(
    clubId: string,
    data: {
      adminId: string;
      category: string;
      accessType: 'view' | 'edit';
      value: boolean;
      confirmFinanceReporting?: boolean;
    }
  ): Promise<ApiResponse<{
    saved: boolean;
    permissionsMatrix: Record<string, { view: boolean; edit: boolean }>;
    code?: string;
    requiresConfirmation?: boolean;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/permission-matrix/category`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    );
    if (!res.success && res.data) {
      return { ...res, data: res.data };
    }
    return res;
  }

  async getPermissionMatrixPreview(
    clubId: string,
    adminId: string
  ): Promise<ApiResponse<{
    admin: { _id: string; name: string; email: string };
    permissionsMatrix: Record<string, { view: boolean; edit: boolean }>;
    visibleModules: Array<{
      moduleId: string;
      label: string;
      href?: string;
      canEdit: boolean;
      category: string;
    }>;
    hiddenCount: number;
  }>> {
    const res = await this.request<any>(
      `/member-elevation/${encodeURIComponent(clubId)}/permission-matrix/${encodeURIComponent(adminId)}/preview`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getVendorRolePreview(): Promise<ApiResponse<{
    role: string;
    roleLabel: string;
    permissionsMatrix: Record<string, { view: boolean; edit: boolean }>;
    activeFeatures: Array<{
      moduleId: string;
      label: string;
      href?: string;
      canEdit?: boolean;
      category: string;
      active: boolean;
    }>;
    inactiveFeatures: Array<{
      moduleId: string;
      label: string;
      category: string;
      active: boolean;
    }>;
  }>> {
    const res = await this.request<any>('/vendor-reports/role-preview');
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getVendorAttendanceDashboard(params?: {
    eventId?: string;
    assignmentId?: string;
    gateZone?: string;
    clubId?: string;
  }): Promise<ApiResponse<{
    myTotalScans: number;
    ownScans?: number;
    scope?: 'event' | 'own';
    memberCheckIns: number;
    guestWalkIns: number;
    zoneTurnout: number;
    maxCapacity: number | null;
    turnoutPercent: number | null;
    eventTitle?: string;
    eventVenue?: string;
    gateZone?: string;
    recentScans: Array<{
      attendanceId: string;
      attendeeName: string;
      attendeeCategory: 'member' | 'guest';
      scannedAt: string;
      gateZone?: string;
      deviceId?: string;
      vendorId?: string;
      eventId: string;
    }>;
    syncedAt: string;
  }>> {
    const query = new URLSearchParams();
    if (params?.eventId) query.set('eventId', params.eventId);
    if (params?.assignmentId) query.set('assignmentId', params.assignmentId);
    if (params?.gateZone) query.set('gateZone', params.gateZone);
    if (params?.clubId) query.set('clubId', params.clubId);
    const qs = query.toString();
    const res = await this.request<any>(`/vendor-reports/attendance-dashboard${qs ? `?${qs}` : ''}`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getAdminLiveScreening(clubId: string, eventId?: string): Promise<ApiResponse<{
    events: Array<{
      eventId: string;
      title: string;
      venue?: string;
      startTime?: string;
      maxCapacity: number | null;
      totalCheckIns: number;
      memberCheckIns: number;
      guestWalkIns: number;
      turnoutPercent: number | null;
      gates: Array<{ gateZone: string; count: number }>;
      vendors: Array<{
        vendorId: string;
        name?: string;
        role?: 'admin' | 'vendor' | 'unknown';
        gateZone?: string;
        count: number;
      }>;
    }>;
    syncedAt: string;
  }>> {
    const query = new URLSearchParams({ clubId });
    if (eventId) query.set('eventId', eventId);
    const res = await this.request<any>(`/vendor-reports/admin/live-screening?${query.toString()}`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getVendorReports(clubId?: string): Promise<ApiResponse<{
    totalScans: number;
    events: Array<{
      _id: string;
      title: string;
      startDate?: string;
      scans: number;
      currentAttendees?: number;
      maxAttendees?: number;
    }>;
    vendorDeviceId?: string | null;
    generatedAt?: string;
  }>> {
    const params = clubId ? `?clubId=${encodeURIComponent(clubId)}` : '';
    const res = await this.request<any>(`/vendor-reports/reports${params}`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async listClubVendors(clubId: string): Promise<ApiResponse<Array<{
    _id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    countryCode?: string;
    clubs?: string[];
    isActive?: boolean;
    last_active_device_id?: string;
  }>>> {
    const res = await this.request<any>(`/vendor-reports/clubs/${encodeURIComponent(clubId)}/vendors`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  // Edit a vendor's profile / active state. Email (the login identity) is immutable.
  async updateVendor(
    clubId: string,
    vendorId: string,
    payload: {
      name?: string;
      phoneNumber?: string;
      countryCode?: string;
      isActive?: boolean;
      clubIds?: string[];
    }
  ): Promise<ApiResponse<{ message: string; vendor?: Record<string, unknown> }>> {
    return this.request(
      `/vendor-reports/clubs/${encodeURIComponent(clubId)}/vendors/${encodeURIComponent(vendorId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
  }

  async downgradeAdminToVendor(clubId: string, adminId: string): Promise<ApiResponse<{
    sessionsTerminated?: number;
    accessTokenInvalidated?: boolean;
  }>> {
    return this.request(`/vendor-reports/clubs/${encodeURIComponent(clubId)}/vendors/downgrade-admin`, {
      method: 'POST',
      body: JSON.stringify({ adminId }),
    });
  }

  // Create a vendor directly from name/email/phone (no existing membership required).
  // Pass `userId` instead to elevate an existing member.
  async createVendor(
    clubId: string,
    payload: {
      name: string;
      email: string;
      phoneNumber: string;
      countryCode: string;
    }
  ): Promise<ApiResponse<{
    message: string;
    vendor: { _id: string; name: string; email: string; role: string };
  }>> {
    return this.request(`/vendor-reports/clubs/${encodeURIComponent(clubId)}/vendors`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async checkVendorPhone(data: {
    phoneNumber: string;
    countryCode: string;
  }): Promise<ApiResponse<{ userData?: Record<string, unknown> }>> {
    return this.request('/vendor-auth/check-phone', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async sendVendorOtp(data: {
    phoneNumber: string;
    countryCode: string;
    channel?: 'whatsapp' | 'sms';
    recaptchaToken?: string;
  }): Promise<ApiResponse<{
    userData?: Record<string, unknown>;
    sessionInfo?: string;
    deliveryChannel?: string;
    whatsAppUsed?: boolean;
  }>> {
    return this.request('/vendor-auth/send-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async resendVendorOtp(data: {
    phoneNumber: string;
    countryCode: string;
    channel?: 'whatsapp' | 'sms';
    recaptchaToken?: string;
  }): Promise<ApiResponse<{
    userData?: Record<string, unknown>;
    sessionInfo?: string;
    deliveryChannel?: string;
    whatsAppUsed?: boolean;
  }>> {
    return this.request('/vendor-auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async verifyVendorOtpAndLogin(data: {
    phoneNumber: string;
    countryCode: string;
    otp: string;
    sessionInfo: string;
  }): Promise<ApiResponse<Admin & { token: string; isVendor?: boolean }>> {
    const res = await this.request<any>('/vendor-auth/verify-and-login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async sendVendorEmailOtp(data: { email: string }): Promise<ApiResponse<{
    userData?: Record<string, unknown>;
    deliveryChannel?: string;
  }>> {
    return this.request('/vendor-auth/send-email-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async verifyVendorEmailOtpAndLogin(data: {
    email: string;
    otp: string;
  }): Promise<ApiResponse<Admin & { token: string; isVendor?: boolean }>> {
    const res = await this.request<any>('/vendor-auth/verify-email-and-login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getVendorOfflineGuestList(eventId: string): Promise<ApiResponse<{
    eventId: string;
    count: number;
    passes: Array<Record<string, unknown>>;
    syncedAt: string;
  }>> {
    const res = await this.request<any>(`/vendor-auth/offline-guest-list/${encodeURIComponent(eventId)}`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getMyVendorAssignments(): Promise<ApiResponse<Array<{
    assignmentId: string;
    clubId: string;
    gateZone: string;
    gateType?: 'general' | 'vip' | 'all';
    venueId?: string;
    venueName?: string;
    venueLatitude?: number;
    venueLongitude?: number;
    events: Array<{
      eventId: string;
      eventTitle?: string;
      venue?: string;
      eventStartTime: string;
      eventEndTime?: string;
      activatesAt: string;
      expiresAt: string;
      isActive: boolean;
      needsTimingUpdate?: boolean;
    }>;
  }>>> {
    const res = await this.request<any>('/vendor-assignments/my');
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async listVendorAssignments(clubId: string): Promise<ApiResponse<any[]>> {
    const res = await this.request<any>(`/vendor-assignments/clubs/${encodeURIComponent(clubId)}`);
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async startVendorScanSession(
    assignmentId: string,
    eventId: string
  ): Promise<ApiResponse<{
    sessionToken: string;
    expiresAt: string;
    matchDayKey: string;
    venueId?: string;
    venueName?: string;
    gateZone: string;
    gateType?: 'general' | 'vip' | 'all';
    venueLatitude?: number;
    venueLongitude?: number;
  }>> {
    const res = await this.request<any>('/vendor-assignments/session/start', {
      method: 'POST',
      body: JSON.stringify({ assignmentId, eventId }),
    });
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async activateVendorSessionOverride(payload: {
    sessionToken: string;
    overrideCode: string;
    clubId: string;
    eventId: string;
  }): Promise<ApiResponse<{ message?: string }>> {
    return this.request('/vendor-assignments/session/override', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async generateVendorOverrideCode(
    clubId: string,
    eventId: string,
    ttlMinutes?: number
  ): Promise<ApiResponse<{ code: string; expiresAt: string }>> {
    const res = await this.request<any>(
      `/vendor-assignments/clubs/${encodeURIComponent(clubId)}/override-code`,
      {
        method: 'POST',
        body: JSON.stringify({ eventId, ttlMinutes }),
      }
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async createVendorAssignment(
    clubId: string,
    payload: {
      vendorId: string;
      eventIds: string[];
      // One or more venue + gate/zone (ticket tier) selections.
      // A single `{ allAccess: true }` gate grants unrestricted scanning.
      gates: Array<{
        venueId?: string;
        tierId?: string;
        label?: string;
        gateType?: 'general' | 'vip' | 'all';
        allAccess?: boolean;
      }>;
    }
  ): Promise<ApiResponse<any>> {
    return this.request(`/vendor-assignments/clubs/${encodeURIComponent(clubId)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getVendorAssignmentGateOptions(
    clubId: string,
    eventIds: string[]
  ): Promise<ApiResponse<Array<{
    eventId: string;
    eventTitle: string;
    fallbackVenue?: string;
    hasStructuredVenues: boolean;
    venues: Array<{
      venueId: string;
      venueName: string;
      tiers: Array<{ tierId: string; tierName: string; price: number }>;
    }>;
  }>>> {
    const params = new URLSearchParams({ eventIds: eventIds.join(',') });
    const res = await this.request<any>(
      `/vendor-assignments/clubs/${encodeURIComponent(clubId)}/event-gates?${params}`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async revokeVendorAssignment(clubId: string, assignmentId: string): Promise<ApiResponse<any>> {
    return this.request(
      `/vendor-assignments/clubs/${encodeURIComponent(clubId)}/${encodeURIComponent(assignmentId)}/revoke`,
      { method: 'POST' }
    );
  }

  async syncVendorAssignmentTimings(clubId: string, assignmentId: string): Promise<ApiResponse<any>> {
    return this.request(
      `/vendor-assignments/clubs/${encodeURIComponent(clubId)}/${encodeURIComponent(assignmentId)}/sync-timings`,
      { method: 'POST' }
    );
  }

  async getVendorAssignmentReschedulePrompts(clubId: string): Promise<ApiResponse<Array<{
    assignmentId: string;
    vendorId: string;
    gateZone: string;
    events: Array<{
      eventId: string;
      eventTitle?: string;
      eventStartTime: string;
      activatesAt: string;
      expiresAt: string;
    }>;
  }>>> {
    const res = await this.request<any>(
      `/vendor-assignments/clubs/${encodeURIComponent(clubId)}/reschedule-prompts`
    );
    if (res.success && res.data) {
      return { ...res, data: res.data.data ?? res.data };
    }
    return res;
  }

  async getClubAdminActivityLog(
    clubId: string,
    params?: { page?: number; limit?: number; action?: string }
  ): Promise<ApiResponse<{
    entries: Array<{
      _id: string;
      actorId: string;
      actorName?: string;
      actorType: string;
      targetId?: string;
      targetType?: string;
      action: string;
      oldState: string;
      newState: string;
      summary?: string;
      riskLevel: 'low' | 'medium' | 'high';
      permissionSnapshotAtAction?: Record<string, unknown>;
      relatedEntityId?: string;
      relatedEntityType?: string;
      ipAddress: string;
      deviceInfo?: { userAgent?: string; deviceType?: string };
      metadata?: Record<string, unknown>;
      timestamp: string;
    }>;
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }>> {
    const search = new URLSearchParams();
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));
    if (params?.action) search.set('action', params.action);
    const qs = search.toString();
    return this.request(
      `/member-elevation/${encodeURIComponent(clubId)}/activity-log${qs ? `?${qs}` : ''}`
    );
  }

  async verifyPhoneNumber(data: { otpProof?: string }): Promise<ApiResponse<any>> {
    return this.request('/phone/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPhoneVerificationStatus(userId: string, role: string): Promise<ApiResponse<{
    isPhoneVerified: boolean;
    phoneNumber: string;
  }>> {
    return this.request(`/phone/status/${userId}?role=${role}`);
  }

  async getStaffByClub(clubId: string, params?: {
    role?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{
    /** Sourced from the Admin collection server-side, not User. */
    staff: Admin[];
    club: {
      _id: string;
      name: string;
    };
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.role) queryParams.append('role', params.role);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const endpoint = `/staff/club/${clubId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async createStaffForClub(clubId: string, data: {
    name: string;
    email: string;
    phoneNumber: string;
    countryCode: string;
    role: 'admin' | 'volunteer';
  }): Promise<ApiResponse<{ message: string; staffMember: User }>> {
    return this.request(`/staff/club/${clubId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateStaffForClub(clubId: string, staffId: string, data: any): Promise<ApiResponse<{ message: string; staffMember: User }>> {
    return this.request(`/staff/club/${clubId}/${staffId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteStaffForClub(clubId: string, staffId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/staff/club/${clubId}/${staffId}`, {
      method: 'DELETE',
    });
  }

  async systemOwnerRegister(data: {
    name: string;
    email: string;
    phoneNumber: string;
    countryCode: string;
    accessKey: string;
  }): Promise<ApiResponse<{ token: string; systemOwner: SystemOwner }>> {
    return this.request('/system-owner/create', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async systemOwnerLogin(data: {
    email?: string;
    phoneNumber?: string;
    username?: string;
  }): Promise<ApiResponse<{ token: string; systemOwner: SystemOwner }>> {
    return this.request('/system-owner/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async systemOwnerProfile(): Promise<ApiResponse<SystemOwner>> {
    return this.request('/system-owner/profile');
  }

  async getClubFeatureMatrix(search?: string): Promise<ApiResponse<{
    featureKeys: string[];
    labels: Record<string, string>;
    tooltips: Record<string, string>;
    clubs: Array<{
      clubId: string;
      name: string;
      slug: string;
      status: string;
      billing_tier: string;
      billing_status: string;
      flags: Array<{ key: string; enabled: boolean; state: string; label: string }>;
      estimated_monthly_usd: number;
      feature_constraints: Record<string, number>;
      features_schema_version: number;
      experimental_flags: Record<string, { enabled: boolean; state: string }>;
      platformFeePercent: number;
      maxMembers: number;
    }>;
  }>> {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/club-features/matrix${q}`);
  }

  async patchClubFeatures(
    clubId: string,
    body: {
      updates?: Record<string, { enabled: boolean; state?: string }>;
      /** Atomic updates to experimental_flags — key may be a new flag not yet in the document */
      experimental_updates?: Record<string, { enabled: boolean; state?: string }>;
      billing_tier?: string;
      billing_status?: string;
      feature_constraints?: Record<string, number>;
      platformFeePercent?: number;
      maxMembers?: number;
      reasonCode?: string;
    }
  ): Promise<ApiResponse<unknown>> {
    return this.request(`/club-features/club/${clubId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  async bulkApplyClubBillingTier(
    clubIds: string[],
    tier: string,
    reasonCode?: string
  ): Promise<ApiResponse<{ updated: number; tier: string }>> {
    return this.request('/club-features/bulk-tier', {
      method: 'POST',
      body: JSON.stringify({ clubIds, tier, reasonCode }),
    });
  }

  async getClubFeatureAuditLog(params?: {
    clubId?: string;
    actorId?: string;
    search?: string;
    featureKey?: string;
    reasonCode?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<any>> {
    const sp = new URLSearchParams();
    if (params?.clubId)      sp.set('clubId',      params.clubId);
    if (params?.actorId)     sp.set('actorId',     params.actorId);
    if (params?.search)      sp.set('search',      params.search);
    if (params?.featureKey)  sp.set('featureKey',  params.featureKey);
    if (params?.reasonCode)  sp.set('reasonCode',  params.reasonCode);
    if (params?.startDate)   sp.set('startDate',   params.startDate);
    if (params?.endDate)     sp.set('endDate',     params.endDate);
    if (params?.page)        sp.set('page',        String(params.page));
    if (params?.limit)       sp.set('limit',       String(params.limit));
    const q = sp.toString() ? `?${sp}` : '';
    const res = await this.request(`/club-features/audit${q}`);
    if (res.success && (res as any).data) return res;
    return res;
  }

  async getAdminActionsAuditLog(params?: {
    clubId?: string;
    actorId?: string;
    action?: string;
    riskLevel?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<any>> {
    const sp = new URLSearchParams();
    if (params?.clubId)     sp.set('clubId',     params.clubId);
    if (params?.actorId)    sp.set('actorId',    params.actorId);
    if (params?.action)     sp.set('action',     params.action);
    if (params?.riskLevel)  sp.set('riskLevel',  params.riskLevel);
    if (params?.search)     sp.set('search',     params.search);
    if (params?.startDate)  sp.set('startDate',  params.startDate);
    if (params?.endDate)    sp.set('endDate',    params.endDate);
    if (params?.page)       sp.set('page',       String(params.page));
    if (params?.limit)      sp.set('limit',      String(params.limit));
    const q = sp.toString() ? `?${sp}` : '';
    return this.request(`/club-features/audit/admin-actions${q}`);
  }

  async fetchAuditReportHtml(params?: {
    clubId?: string;
    search?: string;
    featureKey?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<string | null> {
    const sp = new URLSearchParams();
    if (params?.clubId)     sp.set('clubId',     params.clubId);
    if (params?.search)     sp.set('search',     params.search);
    if (params?.featureKey) sp.set('featureKey', params.featureKey);
    if (params?.startDate)  sp.set('startDate',  params.startDate);
    if (params?.endDate)    sp.set('endDate',    params.endDate);
    const q = sp.toString() ? `?${sp}` : '';
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    try {
      const response = await fetch(`${API_BASE_URL}/club-features/audit/report.html${q}`, { headers });
      if (!response.ok) return null;
      return await response.text();
    } catch {
      return null;
    }
  }

  async getMyClubFeatures(clubId: string): Promise<ApiResponse<import('./clubFeatures').ResolvedClubFeatures>> {
    const res = await this.request<any>(`/club-features/my-club?clubId=${encodeURIComponent(clubId)}`);
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  /** Member-accessible variant of getMyClubFeatures (auth, not adminAuth). */
  async getMyClubFeaturesAsMember(clubId: string): Promise<ApiResponse<import('./clubFeatures').ResolvedClubFeatures>> {
    const res = await this.request<any>(`/club-features/my-club/member?clubId=${encodeURIComponent(clubId)}`);
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  /** Every club this member belongs to, with features already judged available or not. */
  async getMyMemberFeatureAvailability(): Promise<ApiResponse<{ clubs: { clubId: string; features: Record<string, boolean> }[] }>> {
    const res = await this.request<any>('/club-features/my-clubs/member');
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  async submitFeatureUpgradeInquiry(body: {
    clubId: string;
    featureKey: string;
    message?: string;
  }): Promise<ApiResponse<{ message: string }>> {
    return this.request('/club-features/upgrade-inquiry', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // ── FCM device token registration ──────────────────────────────────────────

  async registerAdminFcmToken(token: string): Promise<ApiResponse<void>> {
    return this.request('/admin/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  async unregisterAdminFcmToken(): Promise<ApiResponse<void>> {
    return this.request('/admin/fcm-token', { method: 'DELETE' });
  }

  async registerUserFcmToken(token: string): Promise<ApiResponse<void>> {
    return this.request('/users/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  async unregisterUserFcmToken(): Promise<ApiResponse<void>> {
    return this.request('/users/fcm-token', { method: 'DELETE' });
  }

  async getUserClub(): Promise<ApiResponse<{
    club: Club;
    membershipPlan?: string;
    membershipExpiry?: string;
  }>> {
    return this.request('/users/club');
  }

  async getAdminClub(): Promise<ApiResponse<{
    club: Club;
  }>> {
    return this.request('/admin/club');
  }

  async searchUsers(query: string): Promise<ApiResponse<User[]>> {
    const endpoint = `/users/search?q=${encodeURIComponent(query)}`;
    const response = await this.request<any>(endpoint);
    const payload = response.data?.data ?? response.data;
    const users = response.success ? (Array.isArray(payload) ? payload : []) : [];

    return {
      success: response.success,
      data: users,
      error: response.error
    };
  }

  async searchAdmins(query: string): Promise<ApiResponse<Admin[]>> {
    const endpoint = `/admin/search?q=${encodeURIComponent(query)}`;
    const response = await this.request<any>(endpoint);
    const responseData = response.data || response;
    const admins = responseData.success ? (Array.isArray(responseData.data) ? responseData.data : []) : [];

    return {
      success: responseData.success,
      data: admins,
      error: responseData.error
    };
  }

  async adminAddMember(data: {
    email: string;
    name: string;
    phoneNumber: string;
    countryCode?: string;
    club_id: string;
    membership_plan_id?: string;
    user_membership_id?: string;
    club_member_id?: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    date_of_birth?: string;
    gender?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state_province?: string;
    zip_code?: string;
    country?: string;
    id_proof_type?: string;
    id_proof_number?: string;
  }): Promise<ApiResponse<{ message: string; userMembership: unknown; existingUser?: boolean; alreadyMember?: boolean }>> {
    return this.request('/user-memberships/admin-add', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async addMemberWithDefaultPlan(data: { user_id: string; club_id: string }): Promise<ApiResponse<{ message: string; userMembership: unknown }>> {
    return this.request('/user-memberships/add-with-default', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async migrateMemberPlan(data: { userId: string; clubId: string; newPlanId: string }): Promise<ApiResponse<{ message: string; membership: unknown; previousMembershipId?: string }>> {
    return this.request('/user-memberships/migrate', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async bulkMigrateMemberPlan(data: { clubId: string; newPlanId: string; userIds: string[] }): Promise<ApiResponse<{ message: string; migrated: number; total: number; failed: number; errors?: string[] }>> {
    return this.request('/user-memberships/migrate-bulk', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async findUserByEmailOrPhone(data: {
    email?: string;
    phoneNumber?: string;
    countryCode?: string;
  }): Promise<ApiResponse<{ user: { _id: string; email: string; phoneNumber: string; first_name: string; last_name: string; name: string } }>> {
    return this.request('/users/find-by-credentials', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async joinClub(data: {
    clubId: string;
    membershipPlanId?: string;
  }): Promise<ApiResponse<{ message: string; user: User }>> {
    return this.request('/users/join-club-request', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async leaveClub(clubId?: string, membershipId?: string): Promise<ApiResponse<{ message: string; user: User }>> {
    return this.request('/users/leave-club', {
      method: 'POST',
      body: JSON.stringify({ clubId, membershipId }),
    });
  }

  async getMemberDirectory(params?: {
    search?: string;
    page?: number;
    limit?: number;
    status?: 'all' | 'active' | 'inactive';
  }): Promise<ApiResponse<{
    members: User[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);

    const endpoint = `/users/directory${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getClubMemberDirectory(params: {
    search?: string;
    page?: number;
    limit?: number;
    status?: string;
    verification?: 'verified' | 'unverified';
    membershipPlanId?: string;
    clubId: string;
    export?: boolean;
  }): Promise<ApiResponse<{
    members: User[];
    metadata: {
      total: number;
      active: number;
      verified: number;
      thisMonth: number;
    };
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.verification) queryParams.append('verification', params.verification);
    if (params?.membershipPlanId && params.membershipPlanId !== 'all') {
      queryParams.append('membershipPlanId', params.membershipPlanId);
    }
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.clubId) queryParams.append('clubId', params.clubId);
    if (params?.export) queryParams.append('export', 'true');

    const endpoint = `/users/club-directory${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getUserMembershipId(userId: string, clubId: string): Promise<ApiResponse<{
    membershipId: string;
    status: string;
    startDate: string;
    endDate?: string;
    membershipLevel: string;
  }>> {
    return this.request(`/users/membership-id/${userId}/${clubId}`);
  }

  async getUserMemberships(): Promise<ApiResponse<Array<{
    _id: string;
    club_id: {
      _id: string;
      name: string;
      description: string;
      status: string;
    };
    membership_level_id: {
      _id: string;
      name: string;
      description: string;
      price: number;
      currency: string;
    };
    level_name: string;
    status: string;
    start_date: string;
    end_date?: string;
    user_membership_id: string;
  }>>> {
    return this.request('/users/memberships');
  }

  async debugVolunteers(): Promise<ApiResponse<any>> {
    return this.request('/volunteer/debug-volunteers');
  }

  async getMyMembershipCards(): Promise<ApiResponse<PublicMembershipCardDisplay[]>> {
    return this.request('/membership-cards/my-cards');
  }

  async getMyClubMembershipCards(): Promise<ApiResponse<PublicMembershipCardDisplay[]>> {
    return this.request('/membership-cards/my-club-cards');
  }

  async createMyMembershipCard(clubId?: string): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request('/membership-cards/create-my-card', {
      method: 'POST',
      body: clubId ? JSON.stringify({ clubId }) : undefined
    });
  }

  async fixMyMembershipCard(): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request('/membership-cards/fix-my-card', {
      method: 'POST',
    });
  }

  async getMembershipCard(cardId: string): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request(`/membership-cards/${cardId}`);
  }

  async createMembershipCard(data: CreateMembershipCardRequest): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request('/membership-cards', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getClubMembershipCards(clubId: string, params?: {
    status?: string;
    cardStyle?: string;
    accessLevel?: string;
    isExpired?: boolean;
    isActive?: boolean;
    isTemplate?: boolean;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse<{
    data: PublicMembershipCardDisplay[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.cardStyle) queryParams.append('cardStyle', params.cardStyle);
    if (params?.accessLevel) queryParams.append('accessLevel', params.accessLevel);
    if (params?.isExpired !== undefined) queryParams.append('isExpired', params.isExpired.toString());
    if (params?.isActive !== undefined) queryParams.append('isActive', params.isActive.toString());
    if (params?.isTemplate !== undefined) queryParams.append('isTemplate', params.isTemplate.toString());
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const endpoint = `/membership-cards/club/${clubId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async updateMembershipCard(cardId: string, data: UpdateMembershipCardRequest): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request(`/membership-cards/${cardId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateTemplateCardCustomization(membershipPlanId: string, customization: any, clubId?: string | null): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    const body: { membershipPlanId: string; customization: any; clubId?: string } = { membershipPlanId, customization };
    if (clubId) body.clubId = clubId;
    return this.request(`/membership-cards/template/customize`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  async getPlanTemplateCard(planId: string): Promise<ApiResponse<PublicMembershipCardDisplay | null>> {
    return this.request(`/membership-cards/template/${planId}`);
  }

  async renewMembershipCard(cardId: string, data: RenewMembershipCardRequest): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request(`/membership-cards/${cardId}/renew`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deactivateMembershipCard(cardId: string): Promise<ApiResponse<PublicMembershipCardDisplay>> {
    return this.request(`/membership-cards/${cardId}/deactivate`, {
      method: 'PATCH',
    });
  }

  async deleteMembershipCard(cardId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/membership-cards/${cardId}`, {
      method: 'DELETE',
    });
  }

  async regenerateQRCode(cardId: string): Promise<ApiResponse<{ qrCode: string }>> {
    return this.request(`/membership-cards/${cardId}/regenerate-qr`, {
      method: 'POST',
    });
  }

  async regenerateMyQRCode(): Promise<ApiResponse<{ qrCode: string }>> {
    return this.request(`/membership-cards/my-card/regenerate-qr`, {
      method: 'POST',
    });
  }

  async regenerateBarcode(cardId: string): Promise<ApiResponse<{ barcode: string }>> {
    return this.request(`/membership-cards/${cardId}/regenerate-barcode`, {
      method: 'POST',
    });
  }

  async getClubMembers(clubId: string): Promise<ApiResponse<any[]>> {
    return this.request(`/clubs/${clubId}/members`);
  }

  async getPublicPolls(params?: {
    clubId?: string;
    page?: number;
    limit?: number;
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    search?: string;
  }): Promise<ApiResponse<{
    polls: Poll[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const guestId = this.getToken() ? undefined : this.getOrCreateGuestId();
    return this.get('/polls/public', { params: { ...params, guestId } });
  }

  async getPolls(params?: {
    clubId?: string;
    page?: number;
    limit?: number;
    status?: 'draft' | 'active' | 'closed' | 'archived';
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    search?: string;
  }): Promise<ApiResponse<{
    polls: Poll[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.clubId) queryParams.append('clubId', params.clubId);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.search) queryParams.append('search', params.search);

    const endpoint = `/polls${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getActivePolls(params?: {
    clubId?: string;
    page?: number;
    limit?: number;
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    search?: string;
  }): Promise<ApiResponse<{
    polls: Poll[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.clubId) queryParams.append('clubId', params.clubId);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.category) queryParams.append('category', params.category);
    if (params?.search) queryParams.append('search', params.search);

    const endpoint = `/polls/active${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getActivePollsByMyClub(params?: {
    page?: number;
    limit?: number;
    status?: 'draft' | 'active' | 'closed' | 'archived';
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    search?: string;
  }): Promise<ApiResponse<{
    polls: Poll[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.status) queryParams.append('status', params.status.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.category) queryParams.append('category', params.category);
    if (params?.search) queryParams.append('search', params.search);

    const endpoint = `/polls/club${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getPollById(id: string): Promise<ApiResponse<Poll>> {
    return this.request(`/polls/${id}`);
  }

  async createPoll(data: {
    clubId?: string;
    question: string;
    description?: string;
    options: string[];
    allowMultipleVotes?: boolean;
    allowAnonymousVotes?: boolean;
    startDate?: string;
    endDate?: string;
    isPublic?: boolean;
    tags?: string;
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    priority?: 'low' | 'medium' | 'high';
  }): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    return this.request('/polls', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePoll(id: string, data: {
    question?: string;
    description?: string;
    options?: string[];
    allowMultipleVotes?: boolean;
    allowAnonymousVotes?: boolean;
    startDate?: string;
    endDate?: string;
    isPublic?: boolean;
    tags?: string;
    category?: 'general' | 'event' | 'feedback' | 'decision' | 'survey';
    priority?: 'low' | 'medium' | 'high';
  }): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    return this.request(`/polls/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePoll(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/polls/${id}`, {
      method: 'DELETE',
    });
  }

  async voteOnPoll(pollId: string, optionId: string): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    const guestId = this.getToken() ? undefined : this.getOrCreateGuestId();
    return this.request(`/polls/${pollId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionId, guestId }),
    });
  }

  async removeVoteFromPoll(pollId: string, optionId: string): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    const guestId = this.getToken() ? undefined : this.getOrCreateGuestId();
    return this.request(`/polls/${pollId}/vote`, {
      method: 'DELETE',
      body: JSON.stringify({ optionId, guestId }),
    });
  }

  async changeVoteInPoll(pollId: string, oldOptionId: string, newOptionId: string): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    const guestId = this.getToken() ? undefined : this.getOrCreateGuestId();
    return this.request(`/polls/${pollId}/vote`, {
      method: 'PUT',
      body: JSON.stringify({ oldOptionId, newOptionId, guestId }),
    });
  }

  async updatePollStatus(id: string, status: 'draft' | 'active' | 'closed' | 'archived'): Promise<ApiResponse<{ message: string; poll: Poll }>> {
    return this.request(`/polls/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async getPollResults(id: string): Promise<ApiResponse<{
    poll: {
      _id: string;
      question: string;
      description?: string;
      status: string;
      totalVotes: number;
      totalVoters: number;
      allowMultipleVotes: boolean;
      allowAnonymousVotes: boolean;
      startDate?: string;
      endDate?: string;
      createdAt: string;
    };
    results: Array<{
      _id: string;
      text: string;
      votes: number;
      percentage: number;
      voters: Array<{
        _id: string;
        name: string;
        email: string;
        profile_picture?: string;
      }>;
    }>;
  }>> {
    return this.request(`/polls/${id}/results`);
  }

  async getPollStats(clubId?: string): Promise<ApiResponse<{
    stats: {
      total: number;
      active: number;
      closed: number;
      draft: number;
      archived: number;
      totalVotes: number;
      totalVoters: number;
    };
    categoryStats: { _id: string; count: number }[];
    priorityStats: { _id: string; count: number }[];
  }>> {
    const endpoint = clubId ? `/polls/stats?clubId=${clubId}` : '/polls/stats';
    return this.request(endpoint);
  }

  async getPublicChants(params: {
    clubId: string;
    fileType?: 'text' | 'image' | 'audio' | 'iframe';
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<{
    chants: Chant[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  }>> {
    return this.get('/chants/public', { params });
  }

  async getAllUserChants(params?: {
    fileType?: 'text' | 'image' | 'audio';
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<{
    chants: Chant[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.fileType) queryParams.append('fileType', params.fileType);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const query = queryParams.toString();
    return this.request(`/chants/user/all${query ? `?${query}` : ''}`);
  }

  async getChants(clubId: string, params?: {
    fileType?: 'text' | 'image' | 'audio' | 'iframe';
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<{
    chants: Chant[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  }>> {
    const queryParams = new URLSearchParams();
    if (params?.fileType) queryParams.append('fileType', params.fileType);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const query = queryParams.toString();
    return this.request(`/chants/club/${clubId}${query ? `?${query}` : ''}`);
  }

  // ---- Community forum (member) ----
  getForumOverview(clubId: string, sort: string) { return this.request<MemberOverview>(`/forum/member/club/${clubId}/overview?sort=${sort}`); }
  getMemberForumThread(clubId: string, id: string) { return this.request<{ thread: Thread; comments: ForumComment[] }>(`/forum/member/club/${clubId}/threads/${id}`); }
  createMemberForumThread(clubId: string, data: { title: string; body: string; files: File[] }) {
    const fd = new FormData();
    fd.append('title', data.title); fd.append('body', data.body);
    data.files.forEach((f) => fd.append('files', f));
    return this.post<Thread>(`/forum/member/club/${clubId}/threads`, fd);
  }
  addMemberForumComment(clubId: string, threadId: string, data: { body: string; parentId?: string | null }) { return this.post(`/forum/member/club/${clubId}/threads/${threadId}/comments`, data); }
  editMemberForumComment(clubId: string, id: string, body: string) { return this.put(`/forum/member/club/${clubId}/comments/${id}`, { body }); }
  deleteMemberForumComment(clubId: string, id: string) { return this.delete(`/forum/member/club/${clubId}/comments/${id}`); }
  reactForum(clubId: string, targetType: 'thread' | 'comment', targetId: string, type: ReactionType) { return this.post(`/forum/member/club/${clubId}/react`, { targetType, targetId, type }); }
  getForumReactions(clubId: string, targetId: string) { return this.request<{ reactions: ReactionRow[] }>(`/forum/member/club/${clubId}/reactions/${targetId}`); }
  toggleForumFavorite(clubId: string, threadId: string) { return this.post(`/forum/member/club/${clubId}/threads/${threadId}/favorite`); }
  reportForumComment(clubId: string, commentId: string, reason: string) { return this.post(`/forum/club/${clubId}/comments/${commentId}/report`, { reason }); }

  // ---- Community forum (admin) ----
  getForumSettings(clubId: string) { return this.request<ForumSettings>(`/forum/club/${clubId}/settings`); }
  saveForumSettings(clubId: string, data: Partial<ForumSettings>) { return this.put<ForumSettings>(`/forum/club/${clubId}/settings`, data); }
  getForumSubTopics(clubId: string) { return this.request<{ subTopics: SubTopic[] }>(`/forum/club/${clubId}/sub-topics`); }
  createForumSubTopic(clubId: string, data: { name: string; description?: string; archived?: boolean }) { return this.post(`/forum/club/${clubId}/sub-topics`, data); }
  updateForumSubTopic(clubId: string, id: string, data: { name?: string; description?: string; archived?: boolean }) { return this.put(`/forum/club/${clubId}/sub-topics/${id}`, data); }
  getForumThreads(clubId: string) { return this.request<{ threads: Thread[] }>(`/forum/club/${clubId}/threads`); }
  createForumThread(clubId: string, data: { title: string; body: string; subTopicId: string; pinned: boolean }) { return this.post<Thread>(`/forum/club/${clubId}/threads`, data); }
  getForumThread(clubId: string, id: string) { return this.request<{ thread: Thread; comments: ForumComment[] }>(`/forum/club/${clubId}/threads/${id}`); }
  updateForumThread(clubId: string, id: string, data: ThreadPatch) { return this.patch<Thread>(`/forum/club/${clubId}/threads/${id}`, data); }
  deleteForumThread(clubId: string, id: string) { return this.delete(`/forum/club/${clubId}/threads/${id}`); }
  addForumComment(clubId: string, threadId: string, data: { body: string; parentId?: string | null }) { return this.post<ForumComment>(`/forum/club/${clubId}/threads/${threadId}/comments`, data); }
  removeForumComment(clubId: string, commentId: string) { return this.delete(`/forum/club/${clubId}/comments/${commentId}`); }
  getForumReports(clubId: string) { return this.request<{ reports: Report[] }>(`/forum/club/${clubId}/reports`); }
  resolveForumReport(clubId: string, commentId: string, data: { action: 'keep' | 'remove'; note?: string }) { return this.post(`/forum/club/${clubId}/reports/${commentId}/resolve`, data); }

  async getChantById(id: string): Promise<ApiResponse<Chant>> {
    return this.request(`/chants/${id}`);
  }

  async createChant(clubId: string, data: {
    title: string;
    description?: string;
    content?: string;
    fileType: 'text' | 'image' | 'audio' | 'iframe';
    tags?: string[];
    file?: File;
    iframeUrl?: string;
    iframeWidth?: string;
    iframeHeight?: string;
  }): Promise<ApiResponse<Chant>> {
    const formData = new FormData();
    formData.append('title', data.title);
    if (data.description) formData.append('description', data.description);
    if (data.content) formData.append('content', data.content);
    formData.append('fileType', data.fileType);
    if (data.tags) formData.append('tags', data.tags.join(','));
    if (data.file) formData.append('file', data.file);
    if (data.iframeUrl) formData.append('iframeUrl', data.iframeUrl);
    if (data.iframeWidth) formData.append('iframeWidth', data.iframeWidth);
    if (data.iframeHeight) formData.append('iframeHeight', data.iframeHeight);

    return this.request(`/chants/club/${clubId}`, {
      method: 'POST',
      body: formData,
    });
  }

  async updateChant(id: string, data: {
    title?: string;
    description?: string;
    content?: string;
    tags?: string[];
    file?: File;
    iframeUrl?: string;
    iframeWidth?: string;
    iframeHeight?: string;
  }): Promise<ApiResponse<Chant>> {
    const formData = new FormData();
    if (data.title) formData.append('title', data.title);
    if (data.description !== undefined) formData.append('description', data.description);
    if (data.content !== undefined) formData.append('content', data.content);
    if (data.tags) formData.append('tags', data.tags.join(','));
    if (data.file) formData.append('file', data.file);
    if (data.iframeUrl !== undefined) formData.append('iframeUrl', data.iframeUrl);
    if (data.iframeWidth !== undefined) formData.append('iframeWidth', data.iframeWidth);
    if (data.iframeHeight !== undefined) formData.append('iframeHeight', data.iframeHeight);

    return this.request(`/chants/${id}`, {
      method: 'PUT',
      body: formData,
    });
  }

  async deleteChant(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(`/chants/${id}`, {
      method: 'DELETE',
    });
  }

  async getChantStats(clubId: string): Promise<ApiResponse<{
    totalChants: number;
    totalSize: number;
    byType: {
      [key: string]: {
        count: number;
        totalSize: number;
      };
    };
  }>> {
    return this.request(`/chants/club/${clubId}/stats`);
  }

  async getMerchandise(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    isAvailable?: boolean;
    clubId?: string;
  }): Promise<ApiResponse<{
    merchandise: any[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    return this.get('/merchandise/admin', { params });
  }

  async getMerchandiseById(id: string, clubId?: string): Promise<ApiResponse<any>> {
    return this.get(`/merchandise/admin/${id}`, { params: clubId ? { clubId } : undefined });
  }

  async createMerchandise(data: FormData, clubId?: string): Promise<ApiResponse<{ message: string; data: any }>> {
    // clubId must travel in the query string: the global feature gate runs before
    // multipart parsing, so it cannot read clubId from the FormData body.
    return this.post(`/merchandise/admin${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`, data);
  }

  async updateMerchandise(id: string, data: FormData, clubId?: string): Promise<ApiResponse<{ message: string; data: any }>> {
    return this.put(`/merchandise/admin/${id}${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`, data);
  }

  async deleteMerchandise(id: string, clubId?: string): Promise<ApiResponse<{ message: string }>> {
    return this.delete(`/merchandise/admin/${id}${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`);
  }

  async toggleMerchandiseAvailability(id: string, clubId?: string): Promise<ApiResponse<{ message: string; data: any }>> {
    return this.patch(`/merchandise/admin/${id}/toggle-availability${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`);
  }

  async getMerchandiseStats(params?: { clubId?: string }): Promise<ApiResponse<{
    totalMerchandise: number;
    availableMerchandise: number;
    featuredMerchandise: number;
    lowStockMerchandise: number;
    outOfStockMerchandise: number;
    categoryStats: Array<{
      _id: string;
      count: number;
    }>;
  }>> {
    return this.get('/merchandise/admin/stats', { params });
  }

  async getMerchandiseSettings(clubId?: string): Promise<ApiResponse<{
    clubId: string;
    clubName: string;
    settings: {
      shippingCost: number;
      freeShippingThreshold: number;
      taxRate: number;
      enableTax: boolean;
      enableShipping: boolean;
    };
  }>> {
    return this.get('/merchandise/admin/settings', { params: clubId ? { clubId } : undefined });
  }

  async updateMerchandiseSettings(settings: {
    shippingCost?: number;
    freeShippingThreshold?: number;
    taxRate?: number;
    enableTax?: boolean;
    enableShipping?: boolean;
  }, clubId?: string): Promise<ApiResponse<{
    clubId: string;
    clubName: string;
    settings: {
      shippingCost: number;
      freeShippingThreshold: number;
      taxRate: number;
      enableTax: boolean;
      enableShipping: boolean;
    };
  }>> {
    const result = await this.request<{
      clubId: string;
      clubName: string;
      settings: {
        shippingCost: number;
        freeShippingThreshold: number;
        taxRate: number;
        enableTax: boolean;
        enableShipping: boolean;
      };
    }>('/merchandise/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(clubId ? { ...settings, clubId } : settings),
    });
    return result;
  }

  async getPublicMerchandise(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    clubId?: string;
    featured?: boolean;
    sort?: 'newest' | 'price-low' | 'price-high' | 'name';
  }): Promise<ApiResponse<{
    merchandise: any[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> {
    return this.get('/merchandise/public', { params });
  }

  async getPublicMerchandiseById(id: string): Promise<ApiResponse<any>> {
    return this.get(`/merchandise/public/${id}`);
  }

  async getPublicMerchandiseSettings(clubId: string): Promise<ApiResponse<{
    clubId: string;
    clubName: string;
    settings: {
      shippingCost: number;
      freeShippingThreshold: number;
      taxRate: number;
      enableTax: boolean;
      enableShipping: boolean;
    };
  }>> {
    return this.get(`/merchandise/public/settings/${clubId}`);
  }

  async getShiprocketShippingRate(params: {
    pickupPostcode: number;
    deliveryPostcode: number;
    weight: number;
    declaredValue: number;
  }): Promise<ApiResponse<{ data?: unknown }>> {
    return this.request<{ data?: unknown }>('/merchandise/shipping-rate', {
      method: 'POST',
      body: JSON.stringify({
        pickupPostcode: params.pickupPostcode,
        deliveryPostcode: params.deliveryPostcode,
        weight: params.weight,
        declaredValue: params.declaredValue,
        cod: false,
      }),
    });
  }

  async checkMerchandiseServiceability(payload: {
    clubId: string;
    deliveryPincode: string;
    items: Array<{ productId: string; quantity: number }>;
  }): Promise<ApiResponse<{
    serviceable: boolean;
    estimatedDays: { min: number; max: number } | null;
    cheapest: { courierId: number; courierName: string; rate: number; estimatedDays: { min: number; max: number } | null } | null;
    fastest: { courierId: number; courierName: string; rate: number; estimatedDays: { min: number; max: number } | null } | null;
    fallback: boolean;
    message: string;
    chargeableWeight: number;
    actualWeight: number;
    volumetricWeight: number;
    pickupPostcode: number;
  }>> {
    return this.request('/merchandise/check-serviceability', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getClubSettings(clubId: string, isPublic: boolean = false): Promise<ApiResponse<any>> {
    const endpoint = isPublic ? `/club-settings/${clubId}/public` : `/club-settings/${clubId}`;

    if (isPublic) {
      try {
        const url = `${this.baseURL}${endpoint}`;
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          return {
            success: false,
            error: 'Failed to fetch club settings'
          };
        }

        const data = await response.json();
        return {
          success: true,
          data: data
        };
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Failed to fetch club settings'
        };
      }
    }

    return this.get(endpoint);
  }

  async updateWebsiteSetup(clubId: string, data: {
    title: string;
    description: string;
    contactEmail: string;
    contactPhone: string;
    isPublished?: boolean;
    sections?: {
      [key: string]: boolean;
    };
  }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/website-setup`, data);
  }

  async updateMemberSectionVisibility(clubId: string, data: {
    sections: { [key: string]: boolean };
  }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/member-section-visibility`, data);
  }

  async updateGroupListings(clubId: string, listings: Array<{
    name: string;
    description: string;
    contactInfo: string;
    members?: string[];
    memberCount?: number;
    isVisible: boolean;
  }>): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/group-listings`, { listings });
  }

  async updateDesignSettings(clubId: string, data: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
    logo: string | null;
    heroImage?: string | null;
    motto: string;
    socialMedia: {
      facebook: string;
      twitter: string;
      instagram: string;
      youtube: string;
    };
  }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/design-settings`, data);
  }

  async updateAppSettings(clubId: string, data: {
    notifications: {
      events: boolean;
      membershipRenewals: boolean;
      membershipExpiry: boolean;
      newMerchandise: boolean;
      pollResults: boolean;
      newsUpdates: boolean;
    };
    appRules: string;
    maintenanceMode: boolean;
    openRegistration: boolean;
    publicEvents: boolean;
  }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/app-settings`, data);
  }

  async updateHelpSection(clubId: string, data: {
    faqs: Array<{
      question: string;
      answer: string;
      order: number;
    }>;
    contactInfo: {
      email: string;
      phone: string;
      supportHours: string;
    };
  }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/help-section`, data);
  }

  async createSupportTicket(data: {
    clubId: string;
    subject: string;
    priority: 'Low' | 'Medium' | 'High';
    message: string;
  }): Promise<ApiResponse<{ success: boolean; message?: string; ticket?: any }>> {
    return this.post('/support-tickets', data);
  }

  async createContactInquiry(data: {
    name: string;
    email: string;
    topic: string;
    message: string;
  }): Promise<ApiResponse<{ id: string }>> {
    return this.post('/contact-inquiries', data);
  }

  async searchSportsTeams(clubId: string, q: string): Promise<ApiResponse<any[]>> {
    return this.get(`/club-settings/${clubId}/sports/search`, { params: { q } });
  }

  async updateClubSportsSettings(clubId: string, data: { teamName?: string; teamId?: string; teamBadge?: string; teamLogo?: string }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/sports`, data);
  }

  async refreshLeagueTables(clubId?: string): Promise<ApiResponse<any>> {
    return this.post(`/sports/refresh-league-tables`, clubId ? { clubId } : {});
  }

  async getLeagueTable(leagueId: string): Promise<ApiResponse<any>> {
    return this.get(`/sports/league-table`, { params: { leagueId } });
  }

  async getSportsLeagues(sport?: string): Promise<ApiResponse<{ idLeague: string; strLeague: string; strSport: string }[]>> {
    return this.get(`/sports/leagues`, { params: sport ? { sport } : undefined });
  }

  async getSportsTeamsByLeague(leagueId: string): Promise<ApiResponse<{ idTeam: string; strTeam: string; strTeamBadge?: string }[]>> {
    return this.get(`/sports/teams-by-league`, { params: { leagueId } });
  }

  async getClubAddress(clubId: string): Promise<ApiResponse<{ street?: string; city?: string; state?: string; country?: string; zipCode?: string }>> {
    return this.get(`/club-settings/${clubId}/address`);
  }

  async updateClubAddress(clubId: string, address: { street?: string; city?: string; state?: string; country?: string; zipCode?: string }): Promise<ApiResponse<any>> {
    return this.put(`/club-settings/${clubId}/address`, address);
  }

  async getClubPickupAddresses(clubId: string): Promise<ApiResponse<{
    pickupAddresses: ClubPickupAddress[];
    defaultAddress?: { street?: string; city?: string; state?: string; country?: string; zipCode?: string };
    contactDefaults?: { name?: string; email?: string; phone?: string };
  }>> {
    return this.get(`/club-settings/${clubId}/pickup-addresses`);
  }

  async addClubPickupAddress(clubId: string, address: {
    label: string;
    name: string;
    email: string;
    phone: string;
    houseNo: string;
    street: string;
    address2?: string;
    city: string;
    state: string;
    country?: string;
    zipCode: string;
  }): Promise<ApiResponse<ClubPickupAddress>> {
    return this.post(`/club-settings/${clubId}/pickup-addresses`, address);
  }

  async deleteClubPickupAddress(clubId: string, addressId: string): Promise<ApiResponse<{ pickupAddresses: ClubPickupAddress[] }>> {
    return this.delete(`/club-settings/${clubId}/pickup-addresses/${addressId}`);
  }

  async setDefaultClubPickupAddress(clubId: string, addressId: string): Promise<ApiResponse<{ pickupAddresses: ClubPickupAddress[] }>> {
    return this.patch(`/club-settings/${clubId}/pickup-addresses/${addressId}/default`, {});
  }

  async updateClubRefundPolicy(clubId: string, data: { grandfatherPurchasedRefunds: boolean }): Promise<ApiResponse<{ grandfatherPurchasedRefunds: boolean }>> {
    return this.put(`/club-settings/${clubId}/refund-policy`, data);
  }

  async getCoupons(clubId: string): Promise<ApiResponse<{ coupons: any[] }>> {
    return this.get('/coupons', { params: { clubId } });
  }

  async getActiveCoupons(): Promise<ApiResponse<{ coupons: any[] }>> {
    return this.request('/coupons/active');
  }

  async createCoupon(data: { clubId: string;[key: string]: any }): Promise<ApiResponse<{ message: string; coupon: any }>> {
    return this.request('/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  private couponUrl(id: string, clubId?: string): string {
    const base = `/coupons/${id}`;
    return clubId ? `${base}?clubId=${encodeURIComponent(clubId)}` : base;
  }

  async updateCoupon(id: string, data: any, clubId?: string): Promise<ApiResponse<{ message: string; coupon: any }>> {
    return this.request(this.couponUrl(id, clubId), {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCoupon(id: string, clubId?: string): Promise<ApiResponse<{ message: string }>> {
    return this.request(this.couponUrl(id, clubId), {
      method: 'DELETE',
    });
  }

  async toggleCouponStatus(id: string, isActive: boolean, clubId?: string): Promise<ApiResponse<{ message: string; coupon: any }>> {
    const path = `/coupons/${id}/toggle` + (clubId ? `?clubId=${encodeURIComponent(clubId)}` : '');
    return this.request(path, {
      method: 'PUT',
      body: JSON.stringify({ isActive }),
    });
  }

  async validateCoupon(
    code: string,
    optsOrEventId?: string | { eventId?: string; ticketPrice?: number; clubId?: string; purchaseType?: 'membership'; email?: string; phone?: string },
    ticketPrice?: number,
    clubId?: string,
    purchaseType?: 'membership'
  ): Promise<ApiResponse<{ coupon: { code: string; name: string; discountType: 'flat' | 'percentage'; discountValue: number; discount: number; originalPrice: number; finalPrice: number } }>> {
    const payload = typeof optsOrEventId === 'object' && optsOrEventId !== null
      ? { code, ...optsOrEventId }
      : { code, eventId: optsOrEventId, ticketPrice, clubId, purchaseType };
    const proof = 'phone' in payload && payload.phone ? this.guestPhoneProof(payload.phone) : {};
    return this.request('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ ...payload, ...proof }),
    });
  }

  async applyCoupon(code: string, eventId?: string, ticketPrice?: number, clubId?: string): Promise<ApiResponse<{ message: string; discount: number; finalPrice: number }>> {
    return this.request('/coupons/apply', {
      method: 'POST',
      body: JSON.stringify({ code, eventId, ticketPrice, clubId }),
    });
  }

  async getHighestEligibleAutoCoupon(data: {
    clubId: string;
    phone?: string;
    email?: string;
    cartSubtotal?: number;
    eventId?: string;
    purchaseType?: 'membership';
    countryCode?: string;
  }): Promise<ApiResponse<{
    coupon: {
      /** Absent for plan-based discounts — there is no code to type in. */
      code?: string;
      name: string;
      discountType: 'flat' | 'percentage';
      discountValue: number;
      discount: number;
      /** 'plan' = the member's membership benefit, 'coupon' = club auto-apply code. */
      source?: 'plan' | 'coupon';
      planId?: string;
    } | null;
  }>> {
    return this.request('/coupons/highest-eligible', {
      method: 'POST',
      body: JSON.stringify({ ...data, ...this.guestPhoneProof(data.phone, data.countryCode) }),
    });
  }

  /** OTP-signed guest token for `phone`, only when it is the phone this browser verified. */
  private guestPhoneProof(phone?: string, countryCode?: string): { countryCode?: string; guestVerificationToken: string | null } {
    if (typeof window === 'undefined') return { countryCode, guestVerificationToken: null };
    const verifiedPhone = sessionStorage.getItem('rallyup_guest_verified_phone');
    const suppliedPhone = phone?.replace(/\D/g, '');
    return {
      countryCode: sessionStorage.getItem('rallyup_guest_verified_country_code') || countryCode,
      guestVerificationToken: verifiedPhone && suppliedPhone === verifiedPhone
        ? sessionStorage.getItem('rallyup_guest_verification_token')
        : null,
    };
  }

  async getCouponStats(id: string, clubId?: string): Promise<ApiResponse<any>> {
    return this.get(`/coupons/${id}/stats`, { params: clubId ? { clubId } : undefined });
  }

  async getSystemStatus(): Promise<ApiResponse<{
    success: boolean;
    status: 'operational' | 'degraded' | 'down';
    timestamp: string;
    services: Array<{
      name: string;
      status: 'operational' | 'degraded' | 'down' | 'checking';
      message?: string;
      responseTime?: number;
    }>;
  }>> {
    return this.get('/system-status');
  }

  async validateMemberStatus(data: {
    clubId: string;
    email?: string;
    mobileNumber?: string;
    countryCode?: string;
  }): Promise<ApiResponse<{
    isMember: boolean;
    userId?: string;
    membershipStatus?: 'active' | 'expired' | 'cancelled' | 'pending';
    membershipEndDate?: string;
    message?: string;
  }>> {
    return this.request('/member-validation/validate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async adjustMemberPoints(memberId: string, data: { points: number; reason?: string; mode?: 'add' | 'subtract'; clubId?: string }): Promise<ApiResponse<{ member: any; leaderboardEntry: any }>> {
    return this.request(`/users/members/${memberId}/points`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async estimateRefund(data: {
    sourceType: 'event_ticket' | 'store_order';
    eventId?: string;
    orderId?: string;
    attendeeId?: string;
  }): Promise<ApiResponse<{
    ok: boolean;
    eligible: boolean;
    requiresAttendeeSelection?: boolean;
    cutoff: string | null;
    estimatedRefund: number;
    currency: string;
    breakdown: {
      grossPaid: number;
      taxesExcluded: number;
      platformFeesExcluded: number;
      paymentGatewayFeesExcluded: number;
    };
    meta?: {
      attendeeId?: string;
      attendeeName?: string;
      cancellableAttendees?: Array<{
        attendeeId: string;
        name: string;
        phone?: string;
        venueName?: string;
        tierName?: string;
      }>;
    };
  }>> {
    return this.request('/refunds/estimate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async requestRefund(data: {
    sourceType: 'event_ticket' | 'store_order';
    eventId?: string;
    orderId?: string;
    attendeeId?: string;
  }): Promise<ApiResponse<any>> {
    return this.request('/refunds/request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async listRefundsAdmin(params?: {
    page?: number;
    limit?: number;
    status?: string;
    clubId?: string;
    eventId?: string;
    q?: string;
  }): Promise<ApiResponse<{
    refunds: any[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }>> {
    const res = await this.get<any>('/refunds/admin', { params });
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  async getRefundRecalculate(refundId: string, clubId?: string): Promise<ApiResponse<{
    recalculatedRefund: number;
    percentage: number;
    breakdown: any;
    originalRefund: number;
    differs: boolean;
  }>> {
    const qs = clubId ? `?clubId=${encodeURIComponent(clubId)}` : '';
    const res = await this.get<any>(`/refunds/admin/${refundId}/recalculate${qs}`);
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  async markRefundProcessed(refundId: string, adminNotes?: string, clubId?: string): Promise<ApiResponse<any>> {
    return this.request(`/refunds/admin/${refundId}/processed`, {
      method: 'PATCH',
      body: JSON.stringify({ adminNotes, ...(clubId ? { clubId } : {}) }),
    });
  }

  async getRefundPolicyText(clubId: string): Promise<ApiResponse<{
    customCancellationText?: string;
    grandfatherPurchasedRefunds?: boolean;
  }>> {
    const res = await this.get<any>('/refunds/admin/policy-text', { params: { clubId } });
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  async updateRefundPolicyText(clubId: string, customCancellationText: string): Promise<ApiResponse<any>> {
    return this.put('/refunds/admin/policy-text', { clubId, customCancellationText });
  }

  async updateRefundGrandfathering(clubId: string, grandfatherPurchasedRefunds: boolean): Promise<ApiResponse<any>> {
    return this.put('/refunds/admin/refund-grandfathering', { clubId, grandfatherPurchasedRefunds });
  }

  async getEventRefundPolicy(eventId: string): Promise<ApiResponse<{
    eventId: string;
    clubId: string;
    clubName: string;
    eventTitle: string;
    eventStartTime?: string;
    refundable: boolean;
    is_refund_allowed: boolean;
    grandfathered_purchase?: boolean;
    refund_window_closed?: boolean;
    event_cancelled?: boolean;
    policySummaryLine?: string;
    currentRefundPercentage: number;
    hoursRemainingToCancel: number | null;
    cancelCutoffAt: string | null;
    policyText: string;
    usesStandardTemplate: boolean;
    rules: Array<{ daysBefore: number; hoursBefore?: number; unit?: 'days' | 'hours'; refundPercentage: number }>;
    platformTermsUrl: string;
  }>> {
    const res = await this.request<any>(`/refunds/policy/event/${encodeURIComponent(eventId)}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async trackRefundPolicyModalOpen(data: {
    eventId?: string;
    clubId: string;
    source?: 'badge' | 'checkout' | 'event_detail' | 'other';
    context?: 'checkout' | 'browse';
  }): Promise<ApiResponse<void>> {
    return this.request('/refunds/policy/track-open', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getRefundPolicyModalAnalytics(params: {
    clubId: string;
    days?: number;
  }): Promise<ApiResponse<{
    periodDays: number;
    totalOpens: number;
    topEvents: Array<{ eventId: string; count: number; eventTitle?: string }>;
    bySource: Array<{ source: string; count: number }>;
    dailyOpens: Array<{ date: string; count: number }>;
  }>> {
    const res = await this.get<any>('/refunds/admin/policy-analytics', { params });
    if (res.success && res.data) return { ...res, data: res.data.data ?? res.data };
    return res;
  }

  async getClubStats(clubId: string): Promise<ApiResponse<{
    totalMembers: number;
    totalAdmins: number;
    activeMembers: number;
    verifiedMembers: number;
    inactiveMembers: number;
    unverifiedMembers: number;
    maxMembers: number;
    membershipPlans: number;
  }>> {
    return this.request(`/clubs/${clubId}/stats`);
  }

  async getOrderStats(clubId?: string): Promise<ApiResponse<{
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
  }>> {
    return this.request(clubId ? `/orders/admin/stats?clubId=${encodeURIComponent(clubId)}` : '/orders/admin/stats');
  }

  async getPublicGalleryAlbums(clubId: string): Promise<ApiResponse<{ albums: Album[] }>> {
    return this.request(`/gallery/public?clubId=${encodeURIComponent(clubId)}`);
  }

  async getMemberAlbums(clubId?: string): Promise<ApiResponse<{ albums: Album[] }>> {
    const endpoint = clubId ? `/gallery/member/albums?clubId=${encodeURIComponent(clubId)}` : '/gallery/member/albums';
    return this.request(endpoint);
  }

  async getMemberAlbumById(albumId: string): Promise<ApiResponse<{ album: Album }>> {
    return this.request(`/gallery/member/albums/${albumId}`);
  }

  async getAdminAlbums(clubId?: string): Promise<ApiResponse<{ albums: Album[] }>> {
    const endpoint = clubId ? `/gallery/albums?clubId=${encodeURIComponent(clubId)}` : '/gallery/albums';
    return this.request(endpoint);
  }

  async createAlbum(data: { name: string; description?: string; folderName?: string; clubId?: string }): Promise<ApiResponse<{ album: Album }>> {
    return this.request('/gallery/albums', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async publishAlbumToMembers(albumId: string): Promise<
    ApiResponse<{
      message: string
      lastNotificationSentAt?: string
      cooldownSeconds?: number
      nextAvailableAt?: string
      retryAfterSeconds?: number
    }>
  > {
    return this.request(`/gallery/albums/${albumId}/publish`, {
      method: 'POST',
    })
  }

  async deleteAlbum(albumId: string): Promise<ApiResponse<{ message: string; deleteErrors: string[] }>> {
    return this.request(`/gallery/albums/${albumId}`, { method: 'DELETE' });
  }

  async deleteMediaItem(albumId: string, mediaItemId: string): Promise<ApiResponse<{ album: Album }>> {
    return this.request(`/gallery/albums/${albumId}/media/${mediaItemId}`, { method: 'DELETE' });
  }

  async setAlbumCoverImage(albumId: string, mediaItemId?: string): Promise<ApiResponse<{ album: Album }>> {
    return this.request(`/gallery/albums/${albumId}/cover`, {
      method: 'PATCH',
      body: JSON.stringify({ mediaItemId }),
    });
  }

  async getGalleryStorageSummary(clubId?: string): Promise<ApiResponse<GalleryStorageSummary>> {
    const endpoint = clubId ? `/gallery/storage/summary?clubId=${encodeURIComponent(clubId)}` : '/gallery/storage/summary';
    return this.request(endpoint);
  }

  async getStorageAlertStatus(clubId?: string): Promise<ApiResponse<StorageAlertStatus>> {
    const endpoint = clubId ? `/gallery/storage/alert-status?clubId=${encodeURIComponent(clubId)}` : '/gallery/storage/alert-status';
    return this.request(endpoint);
  }

  async upgradeGalleryStorage(data: {
    plan: 'monthly' | 'annual' | 'quarterly';
    storageGb: number;
    autoRenew?: boolean;
    clubId?: string;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
    razorpaySubscriptionId?: string;
    razorpaySignature?: string;
  }): Promise<ApiResponse<any>> {
    return this.request('/gallery/storage/upgrade', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
  
  async getGTSPreferences(clubId: string): Promise<ApiResponse<{
    hasAcceptedConsent: boolean;
    isInClubLeague: boolean;
    isInGlobalLeague: boolean;
    hasOptedOutGlobalLeagueSeason: boolean;
    season: string;
    scoring?: { exact: number; close: number; correctOutcome: number; wrong: number };
  }>> {
    return this.request(`/gts/preferences?clubId=${encodeURIComponent(clubId)}`);
  }

  async acceptGTSConsent(data: { clubId: string; joinClubLeague: boolean; joinGlobalLeague: boolean }): Promise<ApiResponse<any>> {
    return this.post('/gts/consent', data);
  }

  async searchGTSLeagues(q: string, clubId: string): Promise<ApiResponse<{
    popular: GTSLeagueOption[];
    results: GTSLeagueOption[];
  }>> {
    const qs = new URLSearchParams({ q, clubId });
    return this.request(`/gts/leagues/search?${qs.toString()}`);
  }

  async getMyGTSLeagues(clubId: string): Promise<ApiResponse<{ leagues: GTSJoinedLeague[] }>> {
    return this.request(`/gts/leagues/mine?clubId=${encodeURIComponent(clubId)}`);
  }

  async joinGTSLeague(idLeague: string, clubId: string): Promise<ApiResponse<{ league: GTSJoinedLeague }>> {
    return this.post(`/gts/leagues/${encodeURIComponent(idLeague)}/join`, { clubId });
  }

  async leaveGTSLeague(competitionId: string, clubId: string): Promise<ApiResponse<{ league: GTSJoinedLeague }>> {
    return this.post(`/gts/leagues/${encodeURIComponent(competitionId)}/leave`, { clubId });
  }

  async getGTSLeagueFixtures(competitionId: string, clubId: string): Promise<ApiResponse<{
    league: GTSJoinedLeague;
    fixtures: GTSLeagueFixture[];
    predictions: GTSLeaguePrediction[];
    currentMatchdayKey: string | null;
  }>> {
    return this.request(`/gts/leagues/${encodeURIComponent(competitionId)}/fixtures?clubId=${encodeURIComponent(clubId)}`);
  }

  async submitGTSLeaguePrediction(data: {
    fixtureId: string;
    homeScore: number;
    awayScore: number;
    clubId: string;
  }): Promise<ApiResponse<{ _id: string; fixtureId: string; homeScore: number; awayScore: number; lockedAt: string }>> {
    return this.post('/gts/leagues/predictions', data);
  }

  /** competitionId "all" = overall board across every joined league. */
  async getGTSLeagueLeaderboard(params: {
    competitionId: string;
    scope: 'global' | 'club';
    clubId: string;
  }): Promise<ApiResponse<{
    season: string;
    scope: 'global' | 'club';
    total: number;
    leaderboard: GTSBoardEntry[];
    me: GTSBoardEntry | null;
    updatedAt: string | null;
  }>> {
    const qs = new URLSearchParams(params);
    return this.request(`/gts/leagues/leaderboard?${qs.toString()}`);
  }

  async listNotificationTemplates(clubId: string): Promise<
    ApiResponse<{
      templates: any[];
      mappingOverview: Record<string, any[]>;
      variables: Array<{ key: string; placeholder: string; sample: string }>;
      charLimits: Record<string, { subject?: number; body: number }>;
      triggerLabels: Record<string, string>;
    }>
  > {
    const res = await this.get(`/clubs/${clubId}/notification-templates`);
    if (res.success && res.data) {
      return { ...res, data: (res.data as any).data ?? res.data };
    }
    return res;
  }

  async getNotificationTemplate(clubId: string, templateId: string): Promise<ApiResponse<any>> {
    const res = await this.get(`/clubs/${clubId}/notification-templates/${templateId}`);
    if (res.success && res.data) {
      return { ...res, data: (res.data as any).data ?? res.data };
    }
    return res;
  }

  async updateNotificationTemplate(
    clubId: string,
    templateId: string,
    data: { subject?: string; body: string; suppressionEnabled?: boolean }
  ): Promise<ApiResponse<any> & { undoSnapshot?: any; validation?: any }> {
    const res = await this.put(`/clubs/${clubId}/notification-templates/${templateId}`, data);
    if (res.success && res.data) {
      const body = res.data as any;
      return {
        ...res,
        data: body.data ?? body,
        undoSnapshot: body.undoSnapshot,
        validation: body.validation,
      };
    }
    return res;
  }

  async resetNotificationTemplate(
    clubId: string,
    templateId: string
  ): Promise<ApiResponse<any> & { undoSnapshot?: any }> {
    const res = await this.post(`/clubs/${clubId}/notification-templates/${templateId}/reset`, {});
    if (res.success && res.data) {
      const body = res.data as any;
      return {
        ...res,
        data: body.data ?? body,
        undoSnapshot: body.undoSnapshot,
      };
    }
    return res;
  }

  async undoResetNotificationTemplate(
    clubId: string,
    templateId: string,
    undoSnapshot: Record<string, unknown>
  ): Promise<ApiResponse<any>> {
    const res = await this.post(`/clubs/${clubId}/notification-templates/${templateId}/undo-reset`, { undoSnapshot });
    if (res.success && res.data) {
      return { ...res, data: (res.data as any).data ?? res.data };
    }
    return res;
  }

  async globalResetNotificationTemplates(
    clubId: string
  ): Promise<ApiResponse<{ resetCount: number; templates: any[] }>> {
    const res = await this.post(`/clubs/${clubId}/notification-templates/global-reset`, {});
    if (res.success && res.data) {
      return { ...res, data: (res.data as any).data ?? res.data };
    }
    return res;
  }

  async getNotificationTriggerMap(clubId: string): Promise<ApiResponse<TriggerMapEntry[]>> {
    const res = await this.get(`/clubs/${clubId}/notification-templates/trigger-map`);
    if (res.success && res.data) {
      return { ...res, data: (res.data as any).data ?? res.data };
    }
    return res;
  }

  // ---------------------------------------------------------------------------
  // Feature Limit Requests — view limits, submit requests
  // ---------------------------------------------------------------------------

  async getClubTierLimits(clubId: string): Promise<ApiResponse<any>> {
    const res = await this.get(`/feature-limit-requests/club/${clubId}/limits`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getLimitRequests(clubId: string, status?: string): Promise<ApiResponse<any[]>> {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    const query = qs.toString() ? `?${qs}` : '';
    const res = await this.get(`/feature-limit-requests/club/${clubId}${query}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async requestLimitIncrease(clubId: string, payload: {
    featureKey: string;
    requestedLimit: number;
    justification: string;
  }): Promise<ApiResponse<any>> {
    const res = await this.post(`/feature-limit-requests/club/${clubId}/request`, payload);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getAllLimitRequests(status?: string): Promise<ApiResponse<any[]>> {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    const query = qs.toString() ? `?${qs}` : '';
    const res = await this.get(`/feature-limit-requests/all${query}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getPendingLimitRequests(): Promise<ApiResponse<{ pendingCount: number; requests: any[] }>> {
    const res = await this.get('/feature-limit-requests/pending/list');
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async approveLimitRequest(requestId: string, payload: {
    reviewNotes?: string;
    newLimit?: number;
  }): Promise<ApiResponse<any>> {
    const res = await this.patch(`/feature-limit-requests/${requestId}/approve`, payload);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async rejectLimitRequest(requestId: string, payload: {
    reviewNotes?: string;
  }): Promise<ApiResponse<any>> {
    const res = await this.patch(`/feature-limit-requests/${requestId}/reject`, payload);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  // ---------------------------------------------------------------------------
  // Billing — invoice preview, invoices, auditor alerts
  // ---------------------------------------------------------------------------

  async getBillingInvoicePreview(clubId: string): Promise<ApiResponse<any>> {
    const res = await this.get(`/billing/invoice-preview/${clubId}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getClubInvoices(clubId: string, params?: { status?: string; limit?: number }): Promise<ApiResponse<any[]>> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs}` : '';
    const res = await this.get(`/billing/invoices/${clubId}${query}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getBillingAlerts(params?: {
    clubId?: string;
    alert_type?: string;
    severity?: string;
    resolved?: boolean;
    limit?: number;
  }): Promise<ApiResponse<any[]>> {
    const qs = new URLSearchParams();
    if (params?.clubId)     qs.set('clubId',     params.clubId);
    if (params?.alert_type) qs.set('alert_type', params.alert_type);
    if (params?.severity)   qs.set('severity',   params.severity);
    if (params?.resolved !== undefined) qs.set('resolved', String(params.resolved));
    if (params?.limit)      qs.set('limit',      String(params.limit));
    const query = qs.toString() ? `?${qs}` : '';
    const res = await this.get(`/billing/alerts${query}`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getBillingAlertCount(clubId?: string): Promise<ApiResponse<{ count: number }>> {
    const res = await this.get('/billing/alerts/count', { params: clubId ? { clubId } : undefined });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async resolveBillingAlert(alertId: string): Promise<ApiResponse<any>> {
    const res = await this.post(`/billing/alerts/${alertId}/resolve`, {});
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getBillingSettings(): Promise<ApiResponse<{
    tier_prices:                  Record<string, number>;
    tier_presets:                 Record<string, Record<string, boolean>>;
    tier_constraints:             Record<string, Record<string, number>>;
    addon_pricing:                Record<string, number>;
    trial_period_days:            number;
    delinquent_auto_toggle_hours: number;
    updated_at?:                  string;
    updated_by?:                  string;
  }>> {
    const res = await this.get('/billing/settings');
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async updateBillingSettings(payload: {
    tier_prices?:                  Record<string, number>;
    tier_presets?:                 Record<string, Record<string, boolean>>;
    tier_constraints?:             Record<string, Record<string, number>>;
    addon_pricing?:                Record<string, number>;
    trial_period_days?:            number;
    delinquent_auto_toggle_hours?: number;
  }): Promise<ApiResponse<any>> {
    const res = await this.patch('/billing/settings', payload);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  // ──────────────────────────────────────────────────────────────────────────────
  // Feature Selector APIs
  // ──────────────────────────────────────────────────────────────────────────────

  async getAvailableBillingTiers(): Promise<ApiResponse<any[]>> {
    const res = await this.get('/feature-selector/tiers');
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getAvailableAddOns(): Promise<ApiResponse<any[]>> {
    const res = await this.get('/feature-selector/addons');
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getClubFeaturesForSelector(clubId: string): Promise<ApiResponse<any>> {
    const res = await this.get(`/feature-selector/clubs/${clubId}/features`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async selectBillingTier(clubId: string, tier: string): Promise<ApiResponse<any>> {
    const res = await this.post(`/feature-selector/clubs/${clubId}/tier`, { tier });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async enableFeatureAddOn(clubId: string, feature_key: string, start_trial: boolean = false): Promise<ApiResponse<any>> {
    const res = await this.post(`/feature-selector/clubs/${clubId}/addon/enable`, { feature_key, start_trial });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async disableFeatureAddOn(clubId: string, feature_key: string): Promise<ApiResponse<any>> {
    const res = await this.post(`/feature-selector/clubs/${clubId}/addon/disable`, { feature_key });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async getEstimatedMonthlyBill(clubId: string): Promise<ApiResponse<any>> {
    const res = await this.get(`/feature-selector/clubs/${clubId}/bill`);
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async syncFeaturesToTier(clubId: string, tier: string): Promise<ApiResponse<any>> {
    const res = await this.post(`/feature-selector/clubs/${clubId}/sync-tier`, { tier });
    if (res.success && res.data) return { ...res, data: (res.data as any).data ?? res.data };
    return res;
  }

  async pushOrderToShiprocket(orderId: string): Promise<ApiResponse<any>> {
    return this.post(`/orders/admin/${orderId}/push-to-shiprocket`, {});
  }

  async getFulfillmentPickupLocations(clubId?: string): Promise<ApiResponse<any[]>> {
    const res = await this.get('/fulfillment/pickup-locations', { params: clubId ? { clubId } : undefined });
    if (!res.success) return { ...res, data: [] };
    const payload = (res.data as any)?.data ?? res.data;
    return { ...res, data: Array.isArray(payload) ? payload : [] };
  }

  async getFulfillmentCouriers(orderId: string, params?: { pickupPin?: string; weight?: number; sort?: 'cost' | 'speed' }, clubId?: string): Promise<ApiResponse<any[]> & { pickupLocation?: any }> {
    const qs = new URLSearchParams();
    if (params?.pickupPin) qs.set('pickupPin', params.pickupPin);
    if (params?.weight) qs.set('weight', String(params.weight));
    if (params?.sort) qs.set('sort', params.sort);
    if (clubId) qs.set('clubId', clubId);
    const q = qs.toString();
    const res = await this.get(`/fulfillment/${orderId}/couriers${q ? `?${q}` : ''}`);
    if (!res.success) return { ...res, data: [] };
    // Backend body is { success, data: Courier[], pickupLocation }; request() hands back the whole body.
    const body = res.data as any;
    const payload = body?.data ?? body;
    return { ...res, data: Array.isArray(payload) ? payload : [], pickupLocation: body?.pickupLocation ?? null };
  }

  async triggerReadyToShip(orderId: string, payload: { courierId: number; pickupDate: string; pickupLocationName?: string }, clubId?: string): Promise<ApiResponse<any>> {
    return this.post(`/fulfillment/${orderId}/ready-to-ship${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`, payload as any);
  }

  async cancelOrderShipment(orderId: string, clubId?: string): Promise<ApiResponse<any>> {
    return this.post(`/fulfillment/${orderId}/cancel-shipment${clubId ? `?clubId=${encodeURIComponent(clubId)}` : ''}`, {});
  }

  async getLogisticsHealth(): Promise<ApiResponse<{ status: string; reason: string | null }>> {
    return this.get('/order-tracking/health');
  }

  async testShiprocketConnectivity(): Promise<ApiResponse<{ ok: boolean; latencyMs: number; message: string }>> {
    return this.post('/order-tracking/test-connectivity', {});
  }

  async getShiprocketCouriers(refresh = false): Promise<ApiResponse<{ couriers: Array<{ id: number; name: string; etd?: string; rating?: number }> }>> {
    return this.get(`/order-tracking/couriers${refresh ? '?refresh=true' : ''}`);
  }

  async getLogisticsTraces(page = 1, limit = 20): Promise<ApiResponse<{ traces: any[]; total: number; page: number; pages: number }>> {
    return this.get(`/order-tracking/traces?page=${page}&limit=${limit}`);
  }

  async getOrderTimeline(orderId: string): Promise<ApiResponse<{
    orderNumber: string;
    deliveryStatus: string | null;
    estimatedDeliveryDate: string | null;
    actualDeliveryAt: string | null;
    isRTO: boolean;
    isDamaged: boolean;
    isLost: boolean;
    lastTrackingSync: string | null;
    events: Array<{ timestamp: string; status: string; activity: string; location: string; srStatusCode?: string }>;
  }>> {
    return this.get(`/orders/admin/${orderId}/timeline`);
  }

  async getLogisticsReport(params: {
    clubId: string;
    deliveryStatus?: string;
    courierName?: string;
    month?: string;
  }): Promise<ApiResponse<LogisticsReportResult>> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
    });
    return this.get(`/orders/admin/logistics-report?${query.toString()}`);
  }

  async updateOrderLogistics(orderId: string, data: {
    shiprocketChargedWeight?: number;
    shiprocketFreightCharge?: number;
    rtoCharge?: number;
  }): Promise<ApiResponse<any>> {
    return this.patch(`/orders/admin/${orderId}/logistics`, data);
  }

  async confirmOrderReceipt(orderId: string): Promise<ApiResponse<any>> {
    return this.post(`/orders/my-orders/${orderId}/confirm-receipt`, {});
  }

  async rateOrder(orderId: string, rating: number, feedback?: string): Promise<ApiResponse<any>> {
    return this.post(`/orders/my-orders/${orderId}/rate`, { rating, feedback });
  }

  // ── WhatsApp / AiSensy configuration (System Owner only) ──────────────────
  async getWhatsAppConfig(): Promise<ApiResponse<{ config: WhatsAppConfig }>> {
    return this.get('/system-owner/whatsapp-config');
  }

  async updateWhatsAppConfig(
    data: { metaTier?: WhatsAppConfig['metaTier']; marketingRatePerMessage?: number }
  ): Promise<ApiResponse<{ config: WhatsAppConfig }>> {
    return this.put('/system-owner/whatsapp-config', data);
  }

  async testWhatsAppConnection(): Promise<
    ApiResponse<{ connectionStatus: string; metaErrorCode?: string; error?: string }>
  > {
    return this.post('/system-owner/whatsapp-config/test', {});
  }

  async listWhatsAppMessages(params?: { status?: string; limit?: number }): Promise<
    ApiResponse<{ messages: WhatsAppMessageLogEntry[] }>
  > {
    return this.get('/system-owner/whatsapp-config/messages', { params });
  }

  // ── WhatsApp Marketing T&C / toggle (Admin) ──────────────────────────────
  async getWhatsAppMarketingStatus(clubId: string): Promise<
    ApiResponse<{ status: WhatsAppMarketingStatus; terms: WhatsAppMarketingTerms }>
  > {
    return this.get(`/clubs/${clubId}/whatsapp-marketing/status`);
  }

  async acceptWhatsAppMarketingTerms(
    clubId: string
  ): Promise<ApiResponse<{ status: WhatsAppMarketingStatus }>> {
    return this.post(`/clubs/${clubId}/whatsapp-marketing/accept`, {}, {
      headers: { 'X-Client-Source': 'web_dashboard' },
    });
  }

  async getWhatsAppStatusCard(
    clubId: string
  ): Promise<ApiResponse<{ card: WhatsAppStatusCard }>> {
    return this.get(`/clubs/${clubId}/whatsapp-marketing/status-card`);
  }

  async listBulkMarketingTemplates(
    clubId: string
  ): Promise<ApiResponse<{ templates: WhatsAppMarketingTemplate[] }>> {
    return this.get(`/clubs/${clubId}/whatsapp-marketing/bulk/templates`);
  }

  async previewBulkMarketing(
    clubId: string,
    data: {
      templateName: string
      variables: Record<string, string>
      headerImageUrl?: string
      buttonUrls?: Record<string, string>
      audience?: any
    }
  ): Promise<ApiResponse<{ preview: WhatsAppBulkPreview }>> {
    return this.post(`/clubs/${clubId}/whatsapp-marketing/bulk/preview`, data);
  }

  async sendBulkMarketing(
    clubId: string,
    data: {
      templateName: string
      variables: Record<string, string>
      headerImageUrl?: string
      buttonUrls?: Record<string, string>
      audience?: any
    },
    idempotencyKey?: string
  ): Promise<ApiResponse<{ result: WhatsAppBulkSendResult }>> {
    return this.post(`/clubs/${clubId}/whatsapp-marketing/bulk/send`, data,
      idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined);
  }

  /** Uploads a membership-card asset (background image or custom logo) and returns its URL. */
  async uploadMembershipCardImage(file: File): Promise<ApiResponse<{ url: string; filename: string }>> {
    const formData = new FormData()
    formData.append("image", file)
    return this.request('/upload/logo', { method: 'POST', body: formData })
  }

  /** Server re-encodes to a 1012×638 sRGB JPEG (EXIF applied + stripped). */
  async uploadMembershipCardBackground(file: File): Promise<ApiResponse<{ url: string; filename: string }>> {
    const formData = new FormData()
    formData.append("image", file)
    return this.request('/upload/card-background', { method: 'POST', body: formData })
  }

  /** Club logo / hero image → storage URL (audit L7: never store these as data: URLs). */
  async uploadClubDesignImage(file: Blob, kind: 'logo' | 'hero-image'): Promise<ApiResponse<{ url: string; filename: string }>> {
    const formData = new FormData()
    formData.append("image", file, file instanceof File ? file.name : `${kind}.jpg`)
    return this.request(`/upload/${kind}`, { method: 'POST', body: formData })
  }

  async uploadWhatsAppHeaderImage(
    clubId: string,
    file: File
  ): Promise<ApiResponse<{ url: string; filename: string }>> {
    const formData = new FormData()
    formData.append("image", file)
    return this.request(`/clubs/${clubId}/whatsapp-marketing/bulk/header-image`, {
      method: "POST",
      body: formData,
    })
  }

  // System Owner safety
  async listWhatsAppSafetyLogs(params?: {
    clubId?: string;
    limit?: number;
  }): Promise<ApiResponse<{ logs: WhatsAppSafetyLogEntry[] }>> {
    return this.get('/system-owner/whatsapp-safety/logs', { params });
  }

  async getWhatsAppTrustedStatus(
    clubId: string
  ): Promise<ApiResponse<{ trustedStatus: boolean }>> {
    return this.get(`/system-owner/whatsapp-safety/${clubId}/trusted-status`);
  }

  async setWhatsAppTrustedStatus(
    clubId: string,
    trusted: boolean
  ): Promise<ApiResponse<{ trustedStatus: boolean }>> {
    return this.post(`/system-owner/whatsapp-safety/${clubId}/trusted-status`, { trusted });
  }

  async setWhatsAppMarketingEnabled(
    clubId: string,
    enabled: boolean
  ): Promise<ApiResponse<{ status: WhatsAppMarketingStatus }>> {
    return this.put(`/clubs/${clubId}/whatsapp-marketing/toggle`, { enabled }, {
      headers: { 'X-Client-Source': 'web_dashboard' },
    });
  }

  /** Public URL of the downloadable T&C PDF (no auth required). */
  getWhatsAppMarketingTermsPdfUrl(clubId: string): string {
    return `${this.baseURL}/clubs/${clubId}/whatsapp-marketing/terms.pdf`.replace(
      /([^:]\/)\/+/g,
      '$1'
    );
  }

  // ── WhatsApp Marketing opt-in logs (System Owner) ────────────────────────
  async listMarketingOptInLogs(params?: {
    clubId?: string;
    action?: string;
    search?: string;
    limit?: number;
    skip?: number;
  }): Promise<ApiResponse<{ logs: WhatsAppOptInLogEntry[]; total: number }>> {
    return this.get('/system-owner/whatsapp-marketing-logs', { params });
  }

  async getMarketingOptInStatus(
    clubId: string
  ): Promise<ApiResponse<{ status: WhatsAppOptInCurrentStatus }>> {
    return this.get(`/system-owner/whatsapp-marketing-logs/status/${clubId}`);
  }

  async listMarketingServiceEmails(params?: {
    clubId?: string;
    limit?: number;
  }): Promise<ApiResponse<{ emails: WhatsAppServiceEmailEntry[] }>> {
    return this.get('/system-owner/whatsapp-marketing-logs/emails', { params });
  }

  async systemOverrideDisableMarketing(
    clubId: string,
    note: string
  ): Promise<ApiResponse<any>> {
    return this.post(`/system-owner/whatsapp-marketing-logs/${clubId}/override-disable`, { note });
  }

  // ── WhatsApp monthly billing (System Owner) ──────────────────────────────
  async runWhatsAppBilling(periodLabel?: string): Promise<ApiResponse<any>> {
    return this.post('/system-owner/whatsapp-billing/run', { periodLabel });
  }

  async getWhatsAppBillingRunStatus(
    period?: string
  ): Promise<ApiResponse<{ status: WhatsAppBillingRunStatus | null }>> {
    return this.get('/system-owner/whatsapp-billing/run-status', {
      params: period ? { period } : undefined,
    });
  }

  async listWhatsAppBillingInvoices(params?: {
    period?: string;
    clubId?: string;
  }): Promise<ApiResponse<{ invoices: WhatsAppBillingInvoice[] }>> {
    return this.get('/system-owner/whatsapp-billing/invoices', { params });
  }

  async getWhatsAppInvoiceNotes(invoiceId: string): Promise<
    ApiResponse<{ invoice: WhatsAppBillingInvoice; notes: WhatsAppCreditDebitNote[]; adjustedTotal: number }>
  > {
    return this.get(`/system-owner/whatsapp-billing/invoices/${invoiceId}/notes`);
  }

  async createWhatsAppInvoiceNote(
    invoiceId: string,
    data: { type: 'credit' | 'debit'; amount: number; reason: string }
  ): Promise<ApiResponse<{ note: WhatsAppCreditDebitNote }>> {
    return this.post(`/system-owner/whatsapp-billing/invoices/${invoiceId}/notes`, data);
  }

  marketingOptInLogCsvUrl(params?: { clubId?: string; search?: string }): string {
    const qs = new URLSearchParams();
    if (params?.clubId) qs.set('clubId', params.clubId);
    if (params?.search) qs.set('search', params.search);
    const q = qs.toString();
    return `${this.baseURL}/system-owner/whatsapp-marketing-logs/export.csv${q ? `?${q}` : ''}`.replace(
      /([^:]\/)\/+/g,
      '$1'
    );
  }

  // ─── Platform Analytics Reports ───────────────────────────────────────────────

  async getRewardPointsGrantedReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/platform/reward-points-granted', { params });
  }

  async downloadRewardPointsGrantedReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/platform/reward-points-granted/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `reward_points_granted_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Reward Points Granted report' };
    }
  }

  async getRewardPointsRedemptionReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/platform/reward-points-redemption', { params });
  }

  async downloadRewardPointsRedemptionReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/platform/reward-points-redemption/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `reward_points_redemption_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Reward Points Redemption report' };
    }
  }

  async getRTOReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/platform/rto', { params });
  }

  async downloadRTOReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/platform/rto/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `rto_report_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download RTO report' };
    }
  }

  async getSuperAdminAuditLogReport(params: Record<string, any>): Promise<ApiResponse> {
    return this.get('/reports/governance/super-admin-audit-log', { params });
  }

  async downloadSuperAdminAuditLogReport(params: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    try {
      const format = params?.format === 'csv' ? 'csv' : 'xlsx';
      const result = await this.downloadFile('/reports/governance/super-admin-audit-log/export', { params });
      if (!result.success) return { success: false, error: result.error };
      const blob = result.blob as Blob;
      const filename = result.filename || `super_admin_audit_log_${Date.now()}.${format}`;
      triggerBlobDownload(blob, filename);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Failed to download Super Admin Audit Log report' };
    }
  }

  // Sessions Management
  async getAllSessions(params?: any): Promise<ApiResponse> {
    return this.get('/sessions', { params });
  }

  async getSessionStats(): Promise<ApiResponse> {
    return this.get('/sessions/stats');
  }

  async getSuspiciousSessions(): Promise<ApiResponse> {
    return this.get('/sessions/suspicious');
  }

  async forceLogoutSession(sessionId: string): Promise<ApiResponse> {
    return this.request(`/sessions/${sessionId}/force-logout`, { method: 'POST' });
  }

  async forceLogoutUser(userId: string, reason?: string): Promise<ApiResponse> {
    return this.request(`/sessions/user/${userId}/force-logout`, { method: 'POST', body: JSON.stringify({ reason }) });
  }

  async cleanupExpiredSessions(): Promise<ApiResponse> {
    return this.request('/sessions/cleanup', { method: 'POST' });
  }

  // Comments
  async getComments(newsId: string, page = 1, limit = 20): Promise<ApiResponse<CommentResponse>> {
    return this.get(`/comments/news/${newsId}`, { params: { page, limit } });
  }

  async createComment(data: { newsId?: string; content: string; parentCommentId?: string; [key: string]: any }): Promise<ApiResponse> {
    return this.request('/comments', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateComment(commentId: string, content: string): Promise<ApiResponse> {
    return this.request(`/comments/${commentId}`, { method: 'PUT', body: JSON.stringify({ content }) });
  }

  async deleteComment(commentId: string): Promise<ApiResponse> {
    return this.request(`/comments/${commentId}`, { method: 'DELETE' });
  }

  async toggleCommentLike(commentId: string): Promise<ApiResponse> {
    return this.request(`/comments/${commentId}/like`, { method: 'POST' });
  }

  // News Likes
  async checkNewsLike(newsId: string): Promise<ApiResponse<{ liked: boolean; isLiked: boolean; likesCount: number; likeCount: number }>> {
    return this.get(`/news/${newsId}/like-status`);
  }

  async toggleNewsLike(newsId: string): Promise<ApiResponse<{ liked: boolean; isLiked: boolean; likesCount: number; likeCount: number }>> {
    return this.request(`/news/${newsId}/like`, { method: 'POST' });
  }

  // Leaderboard
  async getLeaderboardStats(params?: any): Promise<ApiResponse> {
    return this.get('/leaderboard/stats', { params: typeof params === 'object' ? params : { clubId: params } });
  }

  async syncLeaderboard(params?: any): Promise<ApiResponse> {
    return this.request('/leaderboard/sync', { method: 'POST', body: JSON.stringify(typeof params === 'object' ? params : { clubId: params }) });
  }

  async createOrUpdateLeaderboard(data: any): Promise<ApiResponse> {
    return this.request('/leaderboard', { method: 'POST', body: JSON.stringify(data) });
  }

  async getClubChatMembers(clubId: string): Promise<ApiResponse<{ memberships: any[] }>> {
    return this.request(`/clubs/${clubId}/members`);
  }

  async getMemberConnectionRequests(clubId: string): Promise<ApiResponse<{ requests: any[]; counts?: { total: number; sent: number; received: number } }>> {
    return this.request(`/member-connections/requests?clubId=${encodeURIComponent(clubId)}`);
  }

  async getMyMemberConnections(clubId: string): Promise<ApiResponse<{ connections: any[] }>> {
    return this.request(`/member-connections/my-connections?clubId=${encodeURIComponent(clubId)}`);
  }

  async sendMemberConnectionRequest(recipientId: string, clubId: string): Promise<ApiResponse<any>> {
    return this.request('/member-connections/send-request', {
      method: 'POST',
      body: JSON.stringify({ recipientId, clubId }),
    });
  }

  async respondToMemberConnectionRequest(requestId: string, action: 'accept' | 'decline'): Promise<ApiResponse<any>> {
    return this.request('/member-connections/respond-request', {
      method: 'POST',
      body: JSON.stringify({ requestId, action }),
    });
  }

  async sendMemberMessage(connectionId: string, content: string): Promise<ApiResponse<{ message: string; messageData: any }>> {
    return this.request('/member-connections/send-message', {
      method: 'POST',
      body: JSON.stringify({ connectionId, content }),
    });
  }

  async getMemberConversation(connectionId: string): Promise<ApiResponse<{ messages: any[] }>> {
    return this.request(`/member-connections/conversation/${connectionId}`);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
