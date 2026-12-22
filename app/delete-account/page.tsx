"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Check, ChevronDown, ShieldCheck } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

// TODO: connect this to your real deletion-request API
const SUBMIT_URL = "/api/data-deletion"

// TODO: replace with the real request types
const REQUEST_TYPES = [
  "Delete my account and personal data",
  "Delete my Club's data (Club administrator)",
  "Other privacy request",
]

type Status = "idle" | "submitting" | "success" | "error"

const LABEL = "block font-body text-sm font-normal leading-normal tracking-normal text-muted-text"
const FIELD =
  "mt-3 h-[3.25rem] w-full border border-paper bg-surface px-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"

export default function DeleteAccountPage(): React.JSX.Element {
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

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:pb-20">
        <header className="mx-auto max-w-3xl pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Data Deletion &amp; Privacy Request
          </h1>
          <span className="mt-6 inline-flex min-h-11 items-center justify-center border-[3px] border-lime bg-lime px-6 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime">
            Privacy Controls
          </span>
          <div className="mt-6 space-y-4 font-body text-base font-normal leading-normal tracking-normal text-muted-text">
            <p>
              At Wingman Pro, you are in control of your data. Use this form to request the
              permanent deletion of your account and personal information from our systems. Once
              processed, this action cannot be undone.
            </p>
            <p>
              What happens next: We check your request, then remove your personal identifiers from
              our active systems and your Club&apos;s records within 30 days, and from backups
              within 7 working days after the deletion from clubs database. We may keep limited
              data the law requires, such as payment records and evidence of child-safety
              violations. Content you posted is deleted or anonymised.
            </p>
            <p>
              Club administrators: to delete all of your Club&apos;s data, start the request from
              your Club admin dashboard under Admin Settings. We request you to export first and as
              RallyUp Solutions IT Team shall delete the data within 30 days. Once deleted, data is
              not recoverable.
            </p>
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-12 max-w-[45rem] rounded-3xl border-[3px] border-paper bg-surface p-5 md:p-8 lg:mt-14 lg:p-12"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label htmlFor="fullName" className={LABEL}>Full Name</label>
              <input id="fullName" name="fullName" type="text" required autoComplete="name" placeholder="John Doe" className={FIELD} />
            </div>
            <div>
              <label htmlFor="email" className={LABEL}>Email address</label>
              <input id="email" name="email" type="email" required autoComplete="email" placeholder="john@example.com" className={FIELD} />
            </div>
            <div>
              <label htmlFor="phone" className={LABEL}>Phone number</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 (555) 000-0000" className={FIELD} />
            </div>
            <div>
              <label htmlFor="requestType" className={LABEL}>Type of request</label>
              <div className="relative">
                <select
                  id="requestType"
                  name="requestType"
                  required
                  defaultValue=""
                  className={`${FIELD} appearance-none pr-12 invalid:text-muted-text`}
                >
                  <option value="" disabled>Select one option</option>
                  {REQUEST_TYPES.map((type) => (
                    <option key={type} value={type} className="bg-surface text-paper">{type}</option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 mt-1.5 h-5 w-5 -translate-y-1/2 text-paper" />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="reason" className={LABEL}>Reason for deletion (optional)</label>
            <textarea
              id="reason"
              name="reason"
              rows={3}
              placeholder="Please let us know why you'd like to leave..."
              className="mt-3 min-h-[7.5rem] w-full resize-y rounded-2xl border-[3px] border-paper bg-surface px-5 py-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            />
          </div>

          <label className="mt-6 flex cursor-pointer items-start gap-4 rounded-xl border-[3px] border-muted-text bg-surface-2 p-4">
            <span className="relative mt-0.5 flex h-6 w-6 shrink-0">
              <input
                type="checkbox"
                name="confirmed"
                required
                className="peer h-6 w-6 shrink-0 appearance-none rounded-md border-2 border-paper bg-transparent checked:border-lime checked:bg-lime focus-visible:ring-2 focus-visible:ring-lime"
              />
              <Check aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto hidden h-4 w-4 text-on-lime peer-checked:block" />
            </span>
            <span className="font-body text-base font-normal leading-normal tracking-normal text-paper">
              I understand that this action is permanent and my ticket history, memberships,
              profile, community posts and Global League standing cannot be recovered.
            </span>
          </label>

          <button
            type="submit"
            disabled={status === "submitting"}
            className="mt-8 inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime disabled:opacity-60"
          >
            {status === "submitting" ? "Submitting..." : "Submit Request"}
          </button>

          <div role="status" aria-live="polite" className="mt-4 font-body text-sm leading-normal">
            {status === "success" && (
              <p className="text-paper">Your request has been received. We&apos;ll email you the next steps.</p>
            )}
            {status === "error" && (
              <p className="text-danger">Something went wrong. Please try again or email support@wingman-pro.com.</p>
            )}
          </div>

          <div className="mt-10 space-y-4 text-center font-body text-sm font-normal leading-normal tracking-normal text-muted-text">
            <p>
              No phone call or postal mail is required. If you need help, you can still reach us at
              support@wingman-pro.com
            </p>
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-paper" />
              <span>We use the details you give here only to handle your request. See our</span>
              <Link href="/privacy" className="text-paper underline">Privacy Policy</Link>
            </p>
          </div>
        </form>
      </main>

      <SiteFooter />
    </div>
  )
}