"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Menu, X } from "lucide-react"
import SvgIcon from "./svg-icon"

type SiteNavbarProps = {
  brandName?: string
}

// Check these routes and the logo path against your project
const LOGO_SRC = "/wingman-final-design/website/logo.svg"
const LOGIN_HREF = "/login"

// Desktop links (unchanged)
const NAV_LINKS = [
  { label: "Discovery", href: "/discovery" },
  { label: "ClutchLab Games", href: "/clutchlab" },
  { label: "About Wingman", href: "/about" },
  { label: "Affiliations", href: "/affiliations" },
]

// Sliding menu links (matches the mobile/tablet designs)
const MENU_LINKS = [
  ...NAV_LINKS,
  { label: "FAQs", href: "/faqs" },
  { label: "Contact Us", href: "/contact" },
]

const THEMES = [
  { value: "system", label: "System theme", src: "/wingman-final-design/website/icon-system.svg" },
  { value: "light", label: "Light theme", src: "/wingman-final-design/website/icon-light.svg" },
  { value: "dark", label: "Dark theme", src: "/wingman-final-design/website/icon-dark.svg" },
]

function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // The saved theme is only known in the browser
  useEffect(() => setMounted(true), [])

  return (
    <div role="group" aria-label="Theme" className="flex items-center rounded-full border-2 border-paper p-0.5">
      {THEMES.map(({ value, label, src }) => {
        const active = mounted && theme === value
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={`flex h-8 w-8 items-center justify-center rounded-full ${active ? "bg-lime text-on-lime" : "text-paper"
              }`}
          >
            <SvgIcon src={src} className="h-4 w-4 bg-current" />
          </button>
        )
      })}
    </div>
  )
}

function LoginButton({ variant = "pill", onClick }: { variant?: "pill" | "block"; onClick?: () => void }) {
  const styles =
    variant === "pill"
      ? "h-11 rounded-full border-2 border-paper px-6 text-xl"
      : "min-h-11 border-[3px] border-lime px-7 text-[1.3125rem] uppercase leading-none tracking-[0.01em] transition-opacity hover:opacity-90"

  return (
    <Link
      href={LOGIN_HREF}
      onClick={onClick}
      className={`inline-flex items-center justify-center bg-lime font-display font-bold text-on-lime ${styles}`}
    >
      Log in
    </Link>
  )
}

export function SiteNavbar({ brandName = "Wingman Pro" }: SiteNavbarProps) {
  const [open, setOpen] = useState(false)

  // Escape closes the menu, page scroll is locked while it is open,
  // and the menu closes if the screen grows to the desktop layout
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    const media = window.matchMedia("(min-width: 1024px)")
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    window.addEventListener("keydown", onKeyDown)
    media.addEventListener("change", onChange)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
      media.removeEventListener("change", onChange)
    }
  }, [open])

  return (
    <header className="relative w-full border-b-2 border-paper bg-ink">
      <nav className="mx-auto flex w-full max-w-[88rem] items-center justify-between gap-4 px-5 py-5 md:px-8 lg:px-12">
        <Link href="/" className="flex min-w-0 items-center gap-2" aria-label="Home">
          <span className="relative h-12 w-12 shrink-0 -translate-y-1 md:h-14 md:w-14">
            <Image
              src={LOGO_SRC}
              alt="Wingman Pro logo"
              fill
              className="object-contain"
              priority
            />
          </span>
          <span className="truncate font-display text-3xl font-bold uppercase leading-none text-paper md:text-4xl">
            {brandName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-4 lg:gap-8">
          <ul className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="font-body text-sm text-muted-text hover:text-paper">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-4 md:flex">
            <ThemeSwitch />
            <LoginButton />
          </div>

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper text-paper lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Sliding menu: stays mounted so it can animate in and out */}
      <div
        id="mobile-menu"
        aria-hidden={!open}
        className={`absolute left-0 right-0 top-full z-50 h-[calc(100dvh-5.5rem)] overflow-y-auto bg-ink px-5 pb-8 pt-2 transition-[transform,visibility] duration-300 ease-out md:px-8 lg:hidden ${open ? "visible translate-x-0" : "invisible translate-x-full"
          }`}
      >
        <ul>
          {MENU_LINKS.map((link) => (
            <li key={link.href} className="border-b border-line">
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className="flex items-center justify-between gap-4 py-3 font-display text-[2.25rem] font-bold leading-none tracking-normal text-paper md:py-4 md:text-[3.5625rem]"
              >
                {link.label}
                <SvgIcon
                  src="/wingman-final-design/website/icon-arrow.svg"
                  className="h-5 w-5 shrink-0 bg-muted-text"
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col items-start gap-4">
          <ThemeSwitch />
          <LoginButton variant="block" onClick={() => setOpen(false)} />
        </div>
      </div>
    </header>
  )
}