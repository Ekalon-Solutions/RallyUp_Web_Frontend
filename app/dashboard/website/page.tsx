"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/contexts/auth-context"
import { useRequiredClubId } from "@/hooks/useRequiredClubId"
import { invalidateClubSettings } from "@/hooks/useClubSettings"
import { apiClient } from "@/lib/api"
import {
  WEBSITE_SECTION_OPTIONS,
  isWebsiteOptionEnabled,
  sanitizeWebsiteSections,
  setWebsiteOptionEnabled,
} from "@/lib/websiteSections"
import { toast } from "sonner"
import { Loader2, ExternalLink, Image as ImageIcon } from "lucide-react"
import { useClubFeatures } from "@/hooks/useClubFeatures"
import { isFeatureEnabled } from "@/lib/clubFeatures"
import { LockedFeaturePage, FeatureUnavailableOverlay } from "@/components/feature-gate"
import { getClubSiteUrl } from "@/lib/config"
import { asLooseUser, type LooseClub } from "@/lib/loose-user"

export default function WebsitePage() {
  const { user } = useAuth()
  const clubId = useRequiredClubId()
  const { config: clubFeatureConfig } = useClubFeatures(clubId ?? null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)

  // Resolve the selected club from activeClubId so we only use this club's data (not user.club or another club)
  const selectedClub = useMemo(() => {
    if (!user || !clubId) return null
    const u = asLooseUser(user)
    const normalizeId = (x: LooseClub | string | undefined) => (typeof x === "string" ? x : x?._id ?? null)
    const fromClubs = Array.isArray(u.clubs) && u.clubs.find((c) => normalizeId(c) === clubId)
    if (fromClubs && typeof fromClubs === "object") return fromClubs
    const fromMembership = u.memberships?.find(
      (m) => m?.status === "active" && (normalizeId(m.club_id) === clubId || normalizeId(m.club) === clubId)
    )
    const clubRef = fromMembership?.club_id ?? fromMembership?.club
    if (clubRef && typeof clubRef === "object") return clubRef
    return null
  }, [user, clubId])

  const clubSlug = selectedClub?.slug ?? asLooseUser(user).clubs?.find((c): c is LooseClub => typeof c === "object" && c._id === clubId)?.slug

  const [websiteSettings, setWebsiteSettings] = useState({
    published: false,
    url: "",
    navigation: {} as Record<string, boolean>,
    welcomeText: "",
    socialLinks: {
      facebook: "",
      twitter: "",
      instagram: "",
    },
    matchUpdates: {
      twitter: "",
    },
  })

  const [designSettings, setDesignSettings] = useState({
    primaryColor: "#3b82f6",
    secondaryColor: "#8b5cf6",
    fontFamily: "Inter",
    logo: null as string | null,
    heroImage: null as string | null,
    motto: "",
  })

  const loadSettings = useCallback(async () => {
    if (!clubId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await apiClient.getClubSettings(clubId)

      if (response.success && response.data) {
        const actualData = response.data.data || response.data
        const websiteSetup = actualData.websiteSetup || {}
        const currentDesignSettings = actualData.designSettings || {}

        setDesignSettings({
          primaryColor: currentDesignSettings.primaryColor || "#3b82f6",
          secondaryColor: currentDesignSettings.secondaryColor || "#8b5cf6",
          fontFamily: currentDesignSettings.fontFamily || "Inter",
          logo: currentDesignSettings.logo || null,
          heroImage: currentDesignSettings.heroImage || null,
          motto: currentDesignSettings.motto || "",
        })

        setWebsiteSettings({
          published: websiteSetup.isPublished || false,
          url: clubSlug ? getClubSiteUrl(clubSlug) : "",
          navigation: sanitizeWebsiteSections(websiteSetup.sections || {}),
          welcomeText: websiteSetup.description || "",
          socialLinks: {
            facebook: currentDesignSettings.socialMedia?.facebook || "",
            twitter: currentDesignSettings.socialMedia?.twitter || "",
            instagram: currentDesignSettings.socialMedia?.instagram || "",
          },
          matchUpdates: {
            twitter: currentDesignSettings.socialMedia?.twitter || "",
          },
        })
      }
    } catch (error) {
      console.error("Error loading settings:", error)
      toast.error("Failed to load website settings")
    } finally {
      setLoading(false)
    }
  }, [clubId, clubSlug])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const handleOptionChange = (optionId: string, checked: boolean) => {
    const option = WEBSITE_SECTION_OPTIONS.find((o) => o.id === optionId)
    if (!option) return
    setWebsiteSettings((prev) => ({
      ...prev,
      navigation: setWebsiteOptionEnabled(prev.navigation, option, checked),
    }))
  }

  const handleHeroImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"]
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      toast.error("Please upload an image file (JPG, PNG)")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB")
      return
    }
    const imageUrl = URL.createObjectURL(file)
    const image = new window.Image()
    image.onload = () => {
      const targetWidth = 1600
      const targetHeight = 900
      const canvas = document.createElement("canvas")
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        URL.revokeObjectURL(imageUrl)
        toast.error("Failed to process image")
        return
      }

      const scale = Math.max(targetWidth / image.width, targetHeight / image.height)
      const drawWidth = image.width * scale
      const drawHeight = image.height * scale
      const offsetX = (targetWidth - drawWidth) / 2
      const offsetY = (targetHeight - drawHeight) / 2

      ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)
      URL.revokeObjectURL(imageUrl)
      // Audit L7: upload the resized JPEG and store only its URL.
      canvas.toBlob(async (blob) => {
        if (!blob) return toast.error("Failed to process image")
        const uploaded = await apiClient.uploadClubDesignImage(blob, "hero-image")
        if (!uploaded.success || !uploaded.data?.url) return toast.error(uploaded.message || "Hero image upload failed")
        setDesignSettings((prev) => ({ ...prev, heroImage: uploaded.data!.url }))
      }, "image/jpeg", 0.9)
    }
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl)
      toast.error("Unable to read selected image")
    }
    image.src = imageUrl
  }

  const socialLinksValid = () => {
    const ok = Object.values(websiteSettings.socialLinks).every((v) => {
      if (!v.trim()) return true
      try {
        return ["http:", "https:"].includes(new URL(v.trim()).protocol)
      } catch {
        return false
      }
    })
    if (!ok) toast.error("Social media links must be full http(s) URLs")
    return ok
  }

  // Saves website setup and design/social settings together so Save and Publish never diverge.
  const persistSettings = async (isPublished: boolean) => {
    const websiteResponse = await apiClient.updateWebsiteSetup(clubId!, {
      title: selectedClub?.name || "My Club",
      description: websiteSettings.welcomeText,
      contactEmail: selectedClub?.contactEmail || "",
      contactPhone: selectedClub?.contactPhone || "",
      isPublished,
      sections: sanitizeWebsiteSections(websiteSettings.navigation),
    })

    const designResponse = await apiClient.updateDesignSettings(clubId!, {
      ...designSettings,
      socialMedia: {
        facebook: websiteSettings.socialLinks.facebook.trim(),
        twitter: websiteSettings.socialLinks.twitter.trim(),
        instagram: websiteSettings.socialLinks.instagram.trim(),
        youtube: "",
      }
    })
    return { websiteResponse, designResponse }
  }

  const handleSave = async () => {
    if (!clubId || !socialLinksValid()) return

    try {
      setSaving(true)
      const { websiteResponse, designResponse } = await persistSettings(websiteSettings.published)

      if (websiteResponse.success && designResponse.success) {
        toast.success("Website settings saved successfully")
        invalidateClubSettings(clubId)
        loadSettings()
      } else {
        toast.error("Failed to save some settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      toast.error("Error saving website settings")
    } finally {
      setSaving(false)
    }
  }

  const handlePublish = async () => {
    if (!clubId || !socialLinksValid()) return

    try {
      setPublishing(true)
      const { websiteResponse, designResponse } = await persistSettings(true)

      if (websiteResponse.success && designResponse.success) {
        setWebsiteSettings(prev => ({ ...prev, published: true }))
        invalidateClubSettings(clubId)
        toast.success("Website published successfully!")
      } else {
        toast.error(websiteResponse.message || designResponse.message || "Failed to publish website")
      }
    } catch (error) {
      console.error("Error publishing website:", error)
      toast.error("Error publishing website")
    } finally {
      setPublishing(false)
    }
  }

  if (loading) {
    return (
      <ProtectedRoute requireAdmin>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (!isFeatureEnabled(clubFeatureConfig, 'website')) {
    return (
      <ProtectedRoute requireAdmin>
        <DashboardLayout>
          <LockedFeaturePage
            featureKey="website"
            featureLabel="Website Builder"
            clubId={clubId ?? ""}
            currentTier={clubFeatureConfig?.billing_tier}
          />
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requireAdmin>
    <DashboardLayout>
      <div className="relative max-w-6xl mx-auto space-y-10 py-8 px-4 md:px-0">
        {clubId && (
          <FeatureUnavailableOverlay featureKey="website" featureLabel="Website Builder" clubId={clubId} />
        )}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">Club Website</h1>
            <p className="text-muted-foreground text-lg">Configure your hosted website for supporters group</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Badge variant={websiteSettings.published ? "default" : "secondary"} className="px-4 py-1.5 text-sm font-bold uppercase tracking-wider">
              {websiteSettings.published ? "Live & Published" : "Draft / Unpublished"}
            </Badge>
            <Button
              onClick={handlePublish}
              disabled={publishing || websiteSettings.published}
              className="min-w-[160px] h-11 font-bold shadow-lg"
              size="lg"
            >
              {publishing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Publishing...
                </>
              ) : (
                websiteSettings.published ? "Site is Live" : "Publish Website"
              )}
            </Button>
          </div>
        </div>

        <div className="grid gap-10">
          <Card className="border-2 shadow-sm">
            <CardHeader className="pb-6 border-b bg-muted/20">
              <CardTitle className="text-2xl font-bold">Website Information</CardTitle>
              <CardDescription className="text-base leading-relaxed mt-2">
                Wingman Pro offers a hosted, single-page website for your supporters group with news, events, tickets,
                gallery, store, member registration, leader bios and more. Use of the website solution is ₹499/month
                (paid annually).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8 p-8">
              <div className="grid gap-4">
                <Label htmlFor="website-url" className="text-base font-bold">Your URL (when published)</Label>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Input id="website-url" value={websiteSettings.url} readOnly className="bg-muted flex-1 font-mono text-sm h-12 border-2" />
                  {websiteSettings.url && (
                    <Button variant="outline" size="lg" onClick={() => window.open(websiteSettings.url, '_blank')} className="shrink-0 h-12 font-bold px-6 border-2">
                      <ExternalLink className="mr-2 h-5 w-5" />
                      Visit Site
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-6 rounded-2xl border-2 bg-primary/5">
                <div className="space-y-1">
                  <Label htmlFor="published" className="text-lg font-bold">Website Visibility</Label>
                  <p className="text-base text-muted-foreground">Make your website live and accessible to visitors</p>
                </div>
                <Switch
                  id="published"
                  checked={websiteSettings.published}
                  onCheckedChange={(checked) => setWebsiteSettings((prev) => ({ ...prev, published: checked }))}
                  className="scale-125"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-sm">
            <CardHeader className="pb-6 border-b bg-muted/20">
              <CardTitle className="text-2xl font-bold">Navigation & Sections</CardTitle>
              <CardDescription className="text-base mt-2">
                Select up to 6 navigation items. Sections do not need navigation in header for content to appear in
                the site.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {WEBSITE_SECTION_OPTIONS.map((option) => (
                  <div key={option.id} className="relative flex items-start space-x-4 p-4 rounded-xl border-2 bg-card hover:bg-muted/30 transition-all hover:border-primary/30 group">
                    <div className="flex items-center h-6">
                      <Checkbox
                        id={option.id}
                        checked={isWebsiteOptionEnabled(websiteSettings.navigation, option)}
                        onCheckedChange={(checked) => handleOptionChange(option.id, checked as boolean)}
                        className="h-5 w-5"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={option.id} className="text-base font-bold leading-none cursor-pointer group-hover:text-primary transition-colors">
                        {option.label}
                      </Label>
                      <p className="text-sm text-muted-foreground leading-snug">{option.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-sm">
            <CardHeader className="pb-6 border-b bg-muted/20">
              <CardTitle className="text-2xl font-bold">Header, Intro & Section Breaks</CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-8 space-y-6">
              <div className="grid gap-4">
                <Label htmlFor="welcome-text" className="text-base font-bold">Welcome Message</Label>
                <Textarea
                  id="welcome-text"
                  placeholder="Enter a compelling welcome message for your website visitors..."
                  value={websiteSettings.welcomeText}
                  onChange={(e) => setWebsiteSettings((prev) => ({ ...prev, welcomeText: e.target.value }))}
                  rows={8}
                  className="resize-none text-lg border-2 p-4"
                />
              </div>

              <div className="grid gap-4">
                <Label className="text-base font-bold flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Hero Image
                </Label>
                {designSettings.heroImage && (
                  <div className="relative w-full max-w-lg h-40 rounded-xl overflow-hidden border-2">
                    <img src={designSettings.heroImage} alt="Hero" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex items-center gap-4">
                  <Input
                    id="heroImage"
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleHeroImageUpload}
                    className="cursor-pointer h-12 border-2 flex-1"
                  />
                  {designSettings.heroImage && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDesignSettings((prev) => ({ ...prev, heroImage: null }))}
                      className="h-12 border-2 font-bold shrink-0"
                    >
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">PNG or JPG (max 5MB). Recommended aspect ratio 16:9.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-sm">
            <CardHeader className="pb-6 border-b bg-muted/20">
              <CardTitle className="text-2xl font-bold">Social Media Integration</CardTitle>
              <CardDescription className="text-base mt-2">Connect your club's social presence</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-8 p-8 md:grid-cols-3">
              <div className="grid gap-3">
                <Label htmlFor="facebook" className="text-base font-bold">Facebook</Label>
                <Input
                  id="facebook"
                  placeholder="facebook.com/yourpage"
                  value={websiteSettings.socialLinks.facebook}
                  className="h-12 border-2"
                  onChange={(e) =>
                    setWebsiteSettings((prev) => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, facebook: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="grid gap-3">
                <Label htmlFor="twitter" className="text-base font-bold">Twitter / X</Label>
                <Input
                  id="twitter"
                  placeholder="twitter.com/yourhandle"
                  value={websiteSettings.socialLinks.twitter}
                  className="h-12 border-2"
                  onChange={(e) =>
                    setWebsiteSettings((prev) => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, twitter: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="grid gap-3">
                <Label htmlFor="instagram" className="text-base font-bold">Instagram</Label>
                <Input
                  id="instagram"
                  placeholder="instagram.com/yourhandle"
                  value={websiteSettings.socialLinks.instagram}
                  className="h-12 border-2"
                  onChange={(e) =>
                    setWebsiteSettings((prev) => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, instagram: e.target.value },
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-sm hidden">
            <CardHeader className="pb-6 border-b bg-muted/20">
              <CardTitle className="text-2xl font-bold">Live Match Updates</CardTitle>
              <CardDescription className="text-base mt-2">Integrate live match day updates via Twitter/X feed</CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid gap-4 max-w-xl">
                <Label htmlFor="twitter-updates" className="text-base font-bold">Twitter Handle for Updates</Label>
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-3 text-muted-foreground font-bold">@</span>
                    <Input
                      id="twitter-updates"
                      placeholder="yourhandle"
                      className="pl-10 h-12 border-2 text-lg"
                      value={websiteSettings.matchUpdates.twitter.replace('https://twitter.com/', '').replace('https://x.com/', '')}
                      onChange={(e) =>
                        setWebsiteSettings((prev) => ({
                          ...prev,
                          matchUpdates: { ...prev.matchUpdates, twitter: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-t pt-10 mt-6 pb-12">
          <p className="text-base text-muted-foreground font-medium italic">Changes are only visible on your site after saving.</p>
          <Button
            size="lg"
            onClick={handleSave}
            disabled={saving}
            className="w-full md:w-auto min-w-[240px] h-14 text-xl font-black shadow-xl"
          >
            {saving ? (
              <>
                <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Website Settings"
            )}
          </Button>
        </div>
      </div>
    </DashboardLayout>
    </ProtectedRoute>
  )
}
