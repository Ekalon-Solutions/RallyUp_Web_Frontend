"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Icon } from "@/components/nav-icon"
import { displaySemi } from "@/components/oto/oto-ui"
import { Spinner } from "@/components/owner/parts"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/contexts/auth-context"
import { apiClient } from "@/lib/api"
import { cn } from "@/lib/utils"

const TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"]

export function ProfilePhoto({ name, src }: { name: string; src?: string }) {
  const { updateProfile } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "SO"

  const upload = async (file?: File) => {
    if (!file) return
    if (!TYPES.includes(file.type)) return void toast.error("Choose a JPEG, PNG, GIF or WebP image")
    if (file.size > 2 * 1024 * 1024) return void toast.error("The image must be smaller than 2 MB")
    setBusy(true)
    const uploaded = await apiClient.uploadProfilePicture(file)
    const saved = uploaded.success && uploaded.data?.url ? await updateProfile({ profilePicture: uploaded.data.url }) : { success: false, error: uploaded.error }
    setBusy(false)
    if (saved.success) toast.success("Photo saved")
    else toast.error(saved.error || "The photo could not be saved")
  }

  return (
    <button type="button" aria-label="Change photo" disabled={busy} onClick={() => input.current?.click()} className="group relative size-[88px] shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2">
      <Avatar className="size-full">
        <AvatarImage src={src} alt="" className="object-cover" />
        <AvatarFallback className={cn(displaySemi, "bg-muted text-[34px] text-foreground")}>{initials}</AvatarFallback>
      </Avatar>
      <span className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border bg-background">{busy ? <Spinner /> : <Icon name="edit" className="size-4" />}</span>
      <input ref={input} type="file" accept={TYPES.join(",")} className="hidden" onClick={(e) => e.stopPropagation()} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = "" }} />
    </button>
  )
}
