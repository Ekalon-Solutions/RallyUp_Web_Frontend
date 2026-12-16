import { apiClient } from './api'

export interface ClubSettings {
  websiteSetup: {
    title: string
    description: string
    contactEmail: string
    contactPhone: string
    sections: {
      news: boolean
      events: boolean
      store: boolean
      polls: boolean
      chants: boolean
      members: boolean
      merchandise: boolean
    }
  }
  designSettings: {
    primaryColor: string
    secondaryColor: string
    fontFamily: string
    logo: string | null
    motto: string
  }
  appSettings: {
    notifications: unknown
    maintenanceMode: boolean
    openRegistration: boolean
    publicEvents: boolean
  }
}

const settingsCache = new Map<string, { settings: ClubSettings; time: number }>()
const CACHE_DURATION = 5 * 60 * 1000

export async function getClubSettings(clubId: string, forceRefresh = false): Promise<ClubSettings | null> {
  try {
    const hit = settingsCache.get(clubId)
    if (!forceRefresh && hit && (Date.now() - hit.time < CACHE_DURATION)) {
      return hit.settings
    }

    const response = await apiClient.getClubSettings(clubId)
    if (response.success && response.data) {
      settingsCache.set(clubId, { settings: response.data, time: Date.now() })
      return response.data
    }
    return null
  } catch (error) {
    console.error('Failed to load club settings:', error)
    return null
  }
}

export function isSectionVisible(settings: ClubSettings | null, section: string): boolean {
  if (!settings) return true
  return settings.websiteSetup?.sections?.[section as keyof typeof settings.websiteSetup.sections] !== false
}

export function clearSettingsCache() {
  settingsCache.clear()
}
