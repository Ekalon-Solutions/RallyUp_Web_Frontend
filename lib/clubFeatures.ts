export const CLUB_FEATURE_KEYS = [
  'events',
  'merchandise',
  'news',
  'gallery',
  'polls',
  'chants',
  'forum',
  'external_ticketing',
  'volunteer',
  'leaderboard',
  'coupons',
  'refunds',
  'membership',
  'website',
  'reporting',
  'wa_marketing',
  'ads',
  'predictions',
] as const;

export type ClubFeatureKey = (typeof CLUB_FEATURE_KEYS)[number];

export type ClubFeatureState = 'active' | 'inactive' | 'trial' | 'limited';

export type ResolvedFeatureFlag = {
  key: ClubFeatureKey;
  enabled: boolean;
  state: ClubFeatureState;
  label: string;
};

export type ResolvedClubFeatures = {
  clubId: string;
  features_schema_version: number;
  billing_tier: string;
  billing_status: string;
  billing_trial_ends_at?: string;
  feature_constraints: Record<string, number>;
  flags: ResolvedFeatureFlag[];
  experimental_flags: Record<string, { enabled: boolean; state: string }>;
  platformFeePercent: number;
  estimated_monthly_usd: number;
  synced_at: string;
};

export type FeatureMatrixClubRow = ResolvedClubFeatures & {
  name: string;
  slug: string;
  status: string;
};

export function featureKeyForPath(pathname: string | null | undefined): ClubFeatureKey | null {
  if (!pathname) return null
  if (pathname in ADMIN_NAV_FEATURE_MAP) return ADMIN_NAV_FEATURE_MAP[pathname] ?? null
  const match = Object.keys(ADMIN_NAV_FEATURE_MAP)
    .filter((href) => href !== '/dashboard' && pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0]
  return match ? (ADMIN_NAV_FEATURE_MAP[match] ?? null) : null
}

export const ADMIN_NAV_FEATURE_MAP: Record<string, ClubFeatureKey | null> = {
  '/dashboard': null,
  '/dashboard/members': null,
  '/dashboard/events': 'events',
  '/dashboard/gallery': 'gallery',
  '/dashboard/content': 'news',
  '/dashboard/merchandise': 'merchandise',
  '/dashboard/external-ticketing': 'external_ticketing',
  '/dashboard/chants': 'chants',
  '/dashboard/forum': 'forum',
  '/dashboard/polls': 'polls',
  '/dashboard/orders': 'merchandise',
  '/dashboard/leaderboard': 'leaderboard',
  '/dashboard/reports': 'reporting',
  '/dashboard/coupons': 'coupons',
  '/dashboard/website': 'website',
  '/dashboard/admin/refunds': 'refunds',
  '/dashboard/volunteer-management': 'volunteer',
  '/dashboard/membership-plans': 'membership',
  '/dashboard/membership-cards': 'membership',
  '/dashboard/help': null,
  '/dashboard/admin-settings': null,
};

export function clubFeatureFlags(
  config: ResolvedClubFeatures | null | undefined
): ResolvedFeatureFlag[] {
  return config?.flags ?? [];
}

/** Ensures `flags` is always an array (stale cache / partial API payloads). */
export function normalizeResolvedClubFeatures(
  raw: Partial<ResolvedClubFeatures> | null | undefined
): ResolvedClubFeatures | null {
  const wrapped = raw as { data?: Partial<ResolvedClubFeatures>; clubId?: string } | null | undefined
  const payload = wrapped?.data && !wrapped.clubId ? wrapped.data : raw
  if (!payload || !payload.clubId) return null;
  const target = payload;
  return {
    clubId: String(target.clubId),
    features_schema_version: target.features_schema_version ?? 0,
    billing_tier: target.billing_tier ?? 'free',
    billing_status: target.billing_status ?? 'active',
    billing_trial_ends_at: target.billing_trial_ends_at,
    feature_constraints: target.feature_constraints ?? {},
    flags: Array.isArray(target.flags) ? target.flags : [],
    experimental_flags: target.experimental_flags ?? {},
    platformFeePercent: target.platformFeePercent ?? 5,
    estimated_monthly_usd: target.estimated_monthly_usd ?? 0,
    synced_at: target.synced_at ?? new Date().toISOString(),
  };
}

export function isFeatureEnabled(
  config: ResolvedClubFeatures | null | undefined,
  key: ClubFeatureKey
): boolean {
  if (!config) return true;
  const flag = clubFeatureFlags(config).find((f) => f.key === key);
  // Null-safe: a flag absent from a loaded config is treated as disabled.
  return flag?.enabled ?? false;
}

export const CLUB_FEATURE_DISABLED_EVENT = 'rallyup:club-feature-disabled';

/**
 * Fired when the signed-in member's own entitlements change (plan purchase,
 * upgrade, downgrade). Club-level config is unchanged, so the socket
 * `club:config-sync` push never fires for this — member-scoped consumers of
 * useClubFeatures listen for this instead and re-resolve.
 */
export const MEMBER_ENTITLEMENTS_CHANGED_EVENT = 'rallyup:member-entitlements-changed';

export function featureState(
  config: ResolvedClubFeatures | null | undefined,
  key: ClubFeatureKey
): ClubFeatureState {
  if (!config) return 'active';
  return clubFeatureFlags(config).find((f) => f.key === key)?.state ?? 'inactive';
}

/**
 * Returns the numeric constraint limit for a feature, or null when the
 * constraint is not set (meaning unlimited / no cap enforced).
 */
export function getFeatureConstraint(
  config: ResolvedClubFeatures | null | undefined,
  constraintKey: string
): number | null {
  if (!config) return null;
  const val = (config.feature_constraints ?? {})[constraintKey];
  return typeof val === 'number' ? val : null;
}

export const FEATURE_DEPENDENCIES: Partial<Record<ClubFeatureKey, ClubFeatureKey[]>> = {
  events: ['merchandise'],
};

/** Returns whether an experimental flag is enabled (defaults to false). */
export function isExperimentalFlagEnabled(
  config: ResolvedClubFeatures | null | undefined,
  key: string
): boolean {
  return config?.experimental_flags?.[key]?.enabled ?? false;
}

export const FEATURE_DESCRIPTIONS: Record<ClubFeatureKey, string> = {
  events: 'Create and manage events, sell tickets, and track attendance.',
  merchandise: 'Run a branded merch store with orders, inventory, and shipping.',
  news: 'Publish news articles and updates directly to your members.',
  gallery: 'Create and share photo and video albums for your club community.',
  polls: 'Run polls and surveys to gather member opinions instantly.',
  chants: 'Share and manage club chants, anthems, and crowd songs.',
  forum: 'Community forum with threads, comments, reactions and moderation tools.',
  external_ticketing: 'Sell tickets to external fixtures and partner events.',
  volunteer: 'Recruit, manage, and schedule club volunteers efficiently.',
  leaderboard: 'Reward top members and fans with a live points leaderboard.',
  coupons: 'Create discount codes for events and merchandise purchases.',
  refunds: 'Process and manage refund requests from members smoothly.',
  membership: 'Sell tiered membership plans and issue branded digital cards.',
  website: "Build and customise your club's fully branded public website.",
  reporting: 'Export data, run reports, and access advanced analytics.',
  wa_marketing: 'Send targeted WhatsApp broadcast campaigns to your members.',
  ads: "Run in-app ad campaigns targeted to your club's audience.",
  predictions: 'Let members predict match scores and compete for points.',
};

export const FEATURE_UNLOCK_TIER: Record<ClubFeatureKey, string> = {
  events: 'Free',
  news: 'Free',
  membership: 'Free',
  website: 'Free',
  refunds: 'Free',
  gallery: 'Starter',
  polls: 'Starter',
  merchandise: 'Pro',
  chants: 'Pro',
  forum: 'Pro',
  external_ticketing: 'Pro',
  volunteer: 'Pro',
  leaderboard: 'Pro',
  coupons: 'Pro',
  reporting: 'Pro',
  wa_marketing: 'Enterprise',
  ads: 'Enterprise',
  predictions: 'Enterprise',
};

/** Maps a feature to the constraint key that caps its usage (if any). */
export const FEATURE_CONSTRAINT_KEY: Partial<Record<ClubFeatureKey, string>> = {
  merchandise: 'max_merch_items',
  gallery: 'max_gallery_albums',
  leaderboard: 'max_leaderboard_entries',
  coupons: 'max_coupons',
  volunteer: 'max_volunteers',
  news: 'max_news_posts',
  wa_marketing: 'max_wa_messages',
};

export const FEATURE_LABELS: Record<ClubFeatureKey, string> = {
  events:             'Events & Tickets',
  merchandise:        'Merchandise Store',
  news:               'News & Updates',
  gallery:            'Gallery',
  polls:              'Polls',
  chants:             'Club Chants',
  forum:              'Community Forum',
  external_ticketing: 'External Ticketing',
  volunteer:          'Volunteer',
  leaderboard:        'Leaderboard',
  coupons:            'Coupons',
  refunds:            'Refunds',
  membership:         'Membership',
  website:            'Group Website',
  reporting:          'Reporting',
  wa_marketing:       'WhatsApp Marketing',
  ads:                'Ad Engine',
  predictions:        'Wingman Predictor',
};
