"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Mail, MessageSquare, MoreHorizontal, X } from "lucide-react"
import SvgIcon from "@/components/svg-icon"

export type ShareItem = {
  title: string
  subtitle: string
  url: string
  imageSrc?: string
}

type ShareModalProps = {
  open: boolean
  onClose: () => void
  item?: ShareItem
}

const DEFAULT_ITEM: ShareItem = {
  title: "FCB Bengaluru Matchday",
  subtitle: "Event · Wed 18 Dec, 8:00 pm",
  url: "https://wingman-pro.com/events/fcb-bengaluru-matchday",
}

export function ShareModal({ open, onClose, item = DEFAULT_ITEM }: ShareModalProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const displayUrl = item.url.replace(/^https?:\/\//, "")
  const shareText = `${item.title} — ${item.subtitle}`

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked
    }
  }

  async function handleMore() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText, url: item.url })
        return
      } catch {
        // User cancelled native share
      }
    }
    handleCopy()
  }

  const encodedUrl = encodeURIComponent(item.url)
  const encodedText = encodeURIComponent(`${shareText}\n${item.url}`)

  const CIRCLE_BTN =
    "flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface-2 text-paper transition-opacity hover:opacity-85"

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[27rem] rounded-3xl border-2 border-paper bg-surface p-6 shadow-2xl dark:border-line"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="share-modal-title"
            className="font-display text-[2.25rem] font-bold uppercase leading-none tracking-[0.01em] text-paper sm:text-[2.5rem]"
          >
            Share with friends
          </h2>
          <button
            type="button"
            aria-label="Close share dialog"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-paper transition-opacity hover:opacity-80"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Event preview card */}
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-surface-2 p-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface">
            {item.imageSrc ? (
              <Image src={item.imageSrc} alt={item.title} fill className="object-cover" />
            ) : (
              <span className="font-display text-2xl font-bold uppercase leading-none text-muted-text">
                IMG
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-display text-[1.75rem] font-bold uppercase leading-[1.05] tracking-[0.01em] text-paper sm:text-[1.9375rem]">
              {item.title}
            </p>
            <p className="mt-1.5 font-body text-sm font-normal leading-normal text-muted-text">
              {item.subtitle}
            </p>
          </div>
        </div>

        {/* Copy link bar */}
        <div className="mt-5 flex items-center gap-2 rounded-full border border-line bg-surface-2 p-1.5 pl-4">
          <span className="min-w-0 flex-1 truncate font-body text-sm font-normal text-muted-text">
            {displayUrl}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded-full border-2 border-paper bg-lime px-5 py-2 font-body text-sm font-semibold leading-none text-on-lime transition-opacity hover:opacity-90"
          >
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>

        {/* Share actions */}
        <ul className="mt-6 grid grid-cols-6 gap-1.5 text-center sm:gap-2">
          <li className="flex flex-col items-center gap-2">
            <a href={`sms:?&body=${encodedText}`} aria-label="Share via Messages" className={CIRCLE_BTN}>
              <MessageSquare aria-hidden="true" className="h-5 w-5" />
            </a>
            <span className="font-body text-xs font-medium text-paper">Messages</span>
          </li>

          <li className="flex flex-col items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className={CIRCLE_BTN}
            >
              <SvgIcon
                src="/wingman-final-design/website/icon-whatsapp.svg"
                className="h-5 w-5 bg-current"
              />
            </a>
            <span className="font-body text-xs font-medium text-paper">WhatsApp</span>
          </li>

          <li className="flex flex-col items-center gap-2">
            <a
              href={`mailto:?subject=${encodeURIComponent(item.title)}&body=${encodedText}`}
              aria-label="Share via Email"
              className={CIRCLE_BTN}
            >
              <Mail aria-hidden="true" className="h-5 w-5" />
            </a>
            <span className="font-body text-xs font-medium text-paper">Email</span>
          </li>

          <li className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy link for Instagram"
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl transition-opacity hover:opacity-85"
            >
              <Image
                src="/wingman-final-design/website/icon-social-instagram.svg"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
            </button>
            <span className="font-body text-xs font-medium text-paper">Instagram</span>
          </li>

          <li className="flex flex-col items-center gap-2">
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on X"
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-line transition-opacity hover:opacity-85"
            >
              <Image
                src="/wingman-final-design/website/icon-social-x.svg"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
            </a>
            <span className="font-body text-xs font-medium text-paper">X</span>
          </li>

          <li className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleMore}
              aria-label="More share options"
              className={CIRCLE_BTN}
            >
              <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
            </button>
            <span className="font-body text-xs font-medium text-paper">More</span>
          </li>
        </ul>
      </div>
    </div>
  )
}