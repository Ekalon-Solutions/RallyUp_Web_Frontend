"use client"

import React, { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { CountryCodeSelect } from "@/components/country-code-select"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { User, Mail, Phone, Shield, Save, Building2, MapPin, Globe, Loader2, CheckCircle, XCircle } from "lucide-react"
import Link from "next/link"
import { apiClient } from "@/lib/api"
import { formatDisplayDate } from "@/lib/utils"
import { CurrencyPreferenceCard } from "@/components/currency-preference"

import type { CaughtError, LooseUser, LooseClub, LooseMembership } from '@/lib/caught-error'
export default function SettingsPage() {
  const { user, updateProfile, checkAuth, activeClubId } = useAuth()
  const [loading, setLoading] = useState(false)

  // Derive current club from activeClubId so it updates when user switches clubs
  const currentClub = useMemo(() => {
    if (!user || user.role === "system_owner") return null
    const u = user as LooseUser
    const normalizeId = (c: LooseClub | string | null | undefined) => (typeof c === "string" ? c : (c?._id?.toString?.() ?? null))
    if (activeClubId) {
      const fromClubs = Array.isArray(u.clubs) && u.clubs.find((c) => normalizeId(c) === activeClubId)
      if (fromClubs) return typeof fromClubs === "object" ? fromClubs : null
      const fromMembership = u.memberships?.find(
        (m: LooseMembership) => m?.status === "active" && (normalizeId(m.club_id) === activeClubId || normalizeId(m.club) === activeClubId)
      )
      const clubRef = fromMembership?.club_id ?? fromMembership?.club
      if (clubRef) return typeof clubRef === "object" ? clubRef : null
    }
    if (u.club) return typeof u.club === "object" ? u.club : null
    const firstMembership = u.memberships?.find((m: LooseMembership) => m?.status === "active")
    const ref = firstMembership?.club_id ?? firstMembership?.club
    if (ref) return typeof ref === "object" ? ref : null
    const firstAdminClub = Array.isArray(u.clubs) ? u.clubs[0] : null
    return firstAdminClub && typeof firstAdminClub === "object" ? firstAdminClub : null
  }, [user, activeClubId])
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    countryCode: "+91"
  })

  // OTP related states
  const [showOtpInput, setShowOtpInput] = useState(false)
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [sessionInfo, setSessionInfo] = useState<string | null>(null)
  const otpRole: "user" | "admin" | "system_owner" =
    user?.role === "system_owner" ? "system_owner" : user?.role === "admin" || user?.role === "super_admin" ? "admin" : "user"
  // OTP must target the SAVED number, never unsaved form edits
  const savedPhone = user?.phoneNumber || ""
  const savedCountry = user?.countryCode || "+91"
  const otpCountryCode = () => (savedCountry.startsWith('+') ? savedCountry : '+' + savedCountry)
  // The System Owner signs in with these, so they change in My profile, with a code sent to the new one.
  const contactLocked = user?.role === "system_owner"
  const phoneDirty = profileForm.phoneNumber !== savedPhone || profileForm.countryCode !== savedCountry

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        email: user.email || "",
        phoneNumber: user.phoneNumber || "",
        countryCode: user.countryCode || "+91"
      })
    }
  }, [user])

  const handleSendOTP = async () => {
    if (!savedPhone) {
      toast.error("Please save a phone number first")
      return
    }
    if (phoneDirty) {
      toast.error("Save your profile changes before verifying your phone number")
      return
    }

    try {
      setLoading(true)
      // Backend OTP (WhatsApp/SMS) so /otp/verify returns the otpProof that /phone/verify requires
      const res = await apiClient.sendOtp({ phoneNumber: savedPhone, countryCode: otpCountryCode(), role: otpRole })
      if (!res.success) throw new Error((res as { errorDetails?: { details?: { message?: string } } }).errorDetails?.details?.message || res.error || "Failed to send OTP")
      setSessionInfo(res.data?.sessionInfo ?? null)
      setOtpSent(true)
      setShowOtpInput(true)
      toast.success("OTP sent to your phone number")
    } catch (errorRaw: unknown) {
      const error = errorRaw as CaughtError
      console.error("Error sending OTP:", error)
      toast.error(error.message || "Failed to send OTP. Please check the phone number.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otp || otp.length < 6) {
      toast.error("Please enter a valid 6-digit OTP")
      return
    }

    try {
      setIsVerifying(true)
      if (!sessionInfo) {
        toast.error("Session expired. Please request a new OTP.")
        setShowOtpInput(false)
        return
      }

      const verifyRes = await apiClient.verifyOTP({
        phoneNumber: savedPhone,
        countryCode: otpCountryCode(),
        otp,
        sessionInfo,
        role: otpRole,
      })
      if (!verifyRes.success) throw new Error(verifyRes.error || "Invalid OTP")

      // Call backend to update verification status
      if (user) {
        const result = await apiClient.verifyPhoneNumber({ otpProof: verifyRes.data?.otpProof })

        if (result.success) {
          toast.success("Phone number verified successfully")
          setShowOtpInput(false)
          setOtpSent(false)
          setOtp("")
          // Update user state locally
          await checkAuth()
        } else {
          toast.error(result.error || "Verification failed on server")
        }
      }
    } catch (error) {
      console.error("Error verifying OTP:", error)
      toast.error("Invalid OTP. Please try again.")
    } finally {
      setIsVerifying(false)
    }
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const result = await updateProfile({
        name: profileForm.name,
        email: profileForm.email,
        phoneNumber: profileForm.phoneNumber,
        countryCode: profileForm.countryCode
      })

      if (result.success) {
        toast.success("Profile updated successfully")
      } else {
        toast.error(result.error || "Failed to update profile")
      }
    } catch (error) {
      // console.error("Error updating profile:", error)
      toast.error("Unable to update your profile. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading user profile...</p>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Manage your account settings and preferences</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Profile Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Profile Information
                </CardTitle>
                <CardDescription>
                  Update your personal information and contact details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      disabled={contactLocked}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={profileForm.phoneNumber}
                      onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                      disabled={contactLocked}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="countryCode">Country Code</Label>
                    <CountryCodeSelect
                      id="countryCode"
                      value={profileForm.countryCode}
                      onValueChange={(value) => setProfileForm({ ...profileForm, countryCode: value })}
                      disabled={contactLocked}
                    />
                  </div>
                  {contactLocked && (
                    <p className="text-sm text-muted-foreground">
                      Change your email or phone in <Link href="/dashboard/user/profile" className="underline">My profile</Link>. We send a code to the new one first.
                    </p>
                  )}
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Updating..." : "Update Profile"}
                    <Save className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </CardContent>
            </Card>

            <CurrencyPreferenceCard />

            {/* Account Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Account Information
                </CardTitle>
                <CardDescription>
                  View your account details and status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Account Type</Label>
                    <p className="text-sm text-muted-foreground capitalize">
                      {user.role}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Account Status</Label>
                    <p className="text-sm text-muted-foreground">
                      {user.isActive ? "Active" : "Inactive"}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Phone Verification</Label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        {user.isPhoneVerified ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500" />
                        )}
                        <Badge variant={user.isPhoneVerified ? "default" : "secondary"}>
                          {user.isPhoneVerified ? "Verified" : "Not Verified"}
                        </Badge>
                        {!user.isPhoneVerified && !showOtpInput && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-7 text-xs"
                            onClick={handleSendOTP}
                            disabled={loading}
                          >
                            {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                            Verify Now
                          </Button>
                        )}
                      </div>

                      {!user.isPhoneVerified && showOtpInput && (
                        <div className="flex items-center gap-2 mt-1">
                          <Input
                            placeholder="Enter OTP"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            className="h-8 w-24 text-sm"
                            maxLength={6}
                          />
                          <Button 
                            size="sm" 
                            className="h-8 text-xs"
                            onClick={handleVerifyOTP}
                            disabled={isVerifying}
                          >
                            {isVerifying ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                            Confirm
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-xs"
                            onClick={() => setShowOtpInput(false)}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Member Since</Label>
                    <p className="text-sm text-muted-foreground">
                      {user.createdAt ? formatDisplayDate(user.createdAt) : "N/A"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>


          {/* Club Information (uses current selected club so it updates on club switch) */}
          {currentClub && (user.role === 'admin' || user.role === 'super_admin' || user.role === 'system_owner') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Club Information
                </CardTitle>
                <CardDescription>
                  View your club details and management information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Club Name</Label>
                    <p className="text-sm font-medium">{currentClub.name}</p>
                  </div>
                  {currentClub.description && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Description</Label>
                      <p className="text-sm text-muted-foreground">{currentClub.description}</p>
                    </div>
                  )}
                  {currentClub.website && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Website</Label>
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        {/^https?:\/\//i.test(String(currentClub.website).trim()) ? (
                          <a 
                            href={String(currentClub.website).trim()} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline"
                          >
                            {currentClub.website}
                          </a>
                        ) : (
                          <span className="text-sm">{currentClub.website}</span>
                        )}
                      </div>
                    </div>
                  )}
                  {currentClub.address && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Address</Label>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                        <p className="text-sm text-muted-foreground">
                          {currentClub.address.street}, {currentClub.address.city}, {currentClub.address.state} {currentClub.address.zipCode}, {currentClub.address.country}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Contact Information</Label>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <a href={`mailto:${currentClub.contactEmail}`} className="text-sm text-blue-600 hover:underline">
                          {currentClub.contactEmail}
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <a href={`tel:${currentClub.contactPhone}`} className="text-sm text-blue-600 hover:underline">
                          {currentClub.contactPhone}
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Club Status</Label>
                    <p className="text-sm text-muted-foreground capitalize">
                      {currentClub.status}
                    </p>
                  </div>
                  {currentClub.settings && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Club Settings</Label>
                      <div className="grid gap-2 text-sm text-muted-foreground">
                        <div>Max Members: {currentClub.settings.maxMembers}</div>
                        <div>Public Registration: {currentClub.settings.allowPublicRegistration ? 'Enabled' : 'Disabled'}</div>
                        <div>Approval Required: {currentClub.settings.requireApproval ? 'Yes' : 'No'}</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
