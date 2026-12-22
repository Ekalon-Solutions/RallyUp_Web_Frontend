"use client"

import React, { useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, Zap } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path
import SvgIcon from "@/components/svg-icon"

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

// TODO: connect this to your real contact API and routes
const SUBMIT_URL = "/api/contact"
const SALES_POC_HREF = "#"
const WAITING_LIST_HREF = "/waiting-list"

// TODO: replace with the real topics
const TOPICS = ["Sales Inquiry", "Partnership", "Support", "Other"]

type Status = "idle" | "submitting" | "success" | "error"

const CARD = "rounded-3xl border-[3px] border-paper bg-surface"
const CARD_TITLE =
  "font-display text-[1.9375rem] font-bold uppercase leading-none tracking-[0.01em] text-paper"
const LABEL = "block font-body text-sm font-normal leading-normal tracking-normal text-muted-text"
const FIELD =
  "mt-3 h-[3.25rem] w-full border border-paper bg-surface px-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"

export default function ContactPage(): React.JSX.Element {
  const [status, setStatus] = useState<Status>("idle")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form).entries())
    setStatus("submitting")
    try {
      const response = await fetch(SUBMIT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error("Request failed")
      setStatus("success")
      form.reset()
    } catch {
      setStatus("error")
    }
  }

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-[88rem] px-5 pb-10 md:px-8 md:pb-14 lg:px-12 lg:pb-20">
        <header className="mx-auto max-w-3xl pt-8 text-center md:pt-12 lg:max-w-none lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Ready to upgrade your club?
          </h1>
          <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text">
            Book a consultation or join the wait-list. Takes two minutes.
          </p>
        </header>

        <div className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[1fr_30rem] lg:items-start lg:gap-6">
          <form onSubmit={handleSubmit} className={`${CARD} p-5 md:p-8 lg:p-[3.25rem]`}>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label htmlFor="fullName" className={LABEL}>Full Name</label>
                <input id="fullName" name="fullName" type="text" required autoComplete="name" placeholder="Alex Thompson" className={FIELD} />
              </div>
              <div>
                <label htmlFor="email" className={LABEL}>Email</label>
                <input id="email" name="email" type="email" required autoComplete="email" placeholder="alex@club.com" className={FIELD} />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="topic" className={LABEL}>Topic</label>
                <div className="relative">
                  <select id="topic" name="topic" required defaultValue={TOPICS[0]} className={`${FIELD} appearance-none pr-12`}>
                    {TOPICS.map((topic) => (
                      <option key={topic} value={topic} className="bg-surface text-paper">{topic}</option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 mt-1.5 h-5 w-5 -translate-y-1/2 text-paper" />
                </div>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="message" className={LABEL}>Message</label>
              <textarea
                id="message"
                name="message"
                required
                rows={3}
                placeholder="Tell us about your club needs..."
                className="mt-3 min-h-[7.5rem] w-full resize-y rounded-2xl border-[3px] border-paper bg-surface px-5 py-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              />
            </div>

            <button
              type="submit"
              disabled={status === "submitting"}
              className="mt-8 inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime disabled:opacity-60"
            >
              {status === "submitting" ? "Sending..." : "Submit"}
            </button>

            <div role="status" aria-live="polite" className="mt-4 font-body text-sm leading-normal">
              {status === "success" && (
                <p className="text-paper">Thanks! We&apos;ve received your message and will get back to you soon.</p>
              )}
              {status === "error" && (
                <p className="text-danger">Something went wrong. Please try again or email support@wingman-pro.com.</p>
              )}
            </div>
          </form>

          <aside className="mt-12 space-y-6 lg:mt-0">
            <section className={`${CARD} flex flex-col gap-4 p-5 md:flex-row md:p-8 lg:min-h-[21.875rem] lg:items-center lg:p-10`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-surface-2 text-paper">
                <SvgIcon
                  src="/wingman-final-design/website/icon-bolt.svg"
                  className="h-5 w-5 bg-current"
                />
              </span>
              <div>
                <h2 className={CARD_TITLE}>Need urgent help?</h2>
                <p className="mt-2 font-body text-base font-normal leading-normal tracking-normal text-muted-text">
                  Contact your Sales POC directly for fastest resolution.
                </p>
                <a
                  href={SALES_POC_HREF}
                  className="mt-6 inline-block font-body text-base font-semibold leading-normal tracking-normal text-paper underline-offset-4 hover:underline"
                >
                  Contact Sales POC
                </a>
              </div>
            </section>

            <section className={`${CARD} p-5 md:p-8 lg:flex lg:min-h-[21.875rem] lg:flex-col lg:justify-center lg:p-10`}>
              <h2 className={`${CARD_TITLE} max-w-[6rem] md:max-w-none`}>Join the waiting list</h2>
              <p className="mt-3 font-body text-base font-normal leading-normal tracking-normal text-muted-text">
                We use your details only to reply to you or to add you to the waiting list. See our{" "}
                <Link href="/privacy" className="text-paper underline-offset-4 hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
              <Link
                href={WAITING_LIST_HREF}
                className="mt-8 inline-flex min-h-12 w-fit items-center justify-center gap-2 border-[3px] border-paper px-6 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper"
              >
                Join Waiting List
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </section>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}