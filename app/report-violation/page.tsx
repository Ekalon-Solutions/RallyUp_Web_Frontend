"use client"

import React, { useState } from "react"
import Image from "next/image"
import { ChevronDown, Globe, Lock, Zap } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path
import SvgIcon from "@/components/svg-icon"

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

// TODO: connect this to your real report API
const SUBMIT_URL = "/api/report-violation"
const MAX_FILE_SIZE = 25 * 1024 * 1024

// TODO: replace with the real violation types
const VIOLATION_TYPES = [
  "Child safety (CSAM / grooming)",
  "Harassment or abuse",
  "Hate speech or harmful content",
  "Impersonation or fraud",
  "Spam or scams",
  "Other",
]

type Status = "idle" | "submitting" | "success" | "error"

const CARD = "rounded-3xl border-[3px] border-paper bg-surface"
const LABEL = "block font-body text-sm font-normal leading-normal tracking-normal text-muted-text"
const FIELD =
  "mt-3 h-[3.25rem] w-full border border-paper bg-surface px-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"

export default function ReportViolationPage(): React.JSX.Element {
  const [status, setStatus] = useState<Status>("idle")
  const [fileNames, setFileNames] = useState<string[]>([])
  const [fileError, setFileError] = useState("")

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (files.some((file) => file.size > MAX_FILE_SIZE)) {
      setFileError("Each file must be 25MB or smaller.")
      setFileNames([])
      event.target.value = ""
      return
    }
    setFileError("")
    setFileNames(files.map((file) => file.name))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setStatus("submitting")
    try {
      const response = await fetch(SUBMIT_URL, { method: "POST", body: new FormData(form) })
      if (!response.ok) throw new Error("Request failed")
      setStatus("success")
      setFileNames([])
      form.reset()
    } catch {
      setStatus("error")
    }
  }

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-[88rem] px-5 pb-10 md:px-8 md:pb-14 lg:px-12 lg:pb-20">
        <header className="mx-auto max-w-2xl pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Report a Violation
          </h1>
          <p className="mt-6 font-body text-base font-normal leading-normal tracking-normal text-muted-text">
            Wingman Pro maintains a zero-tolerance policy for conduct that compromises the safety or
            integrity of our community. Your report is a vital step in ensuring a professional and
            secure environment for all supporters.
          </p>
        </header>

        <div className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[1fr_24rem] lg:items-start lg:gap-6">
          <form onSubmit={handleSubmit} className={`${CARD} p-5 md:p-8`}>
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <label htmlFor="violationType" className={LABEL}>Type of Violation</label>
                <div className="relative">
                  <select
                    id="violationType"
                    name="violationType"
                    required
                    defaultValue=""
                    className={`${FIELD} appearance-none pr-12 invalid:text-muted-text`}
                  >
                    <option value="" disabled>Select violation type...</option>
                    {VIOLATION_TYPES.map((type) => (
                      <option key={type} value={type} className="bg-surface text-paper">{type}</option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 mt-1.5 h-5 w-5 -translate-y-1/2 text-paper" />
                </div>
              </div>
              <div>
                <label htmlFor="incidentTime" className={LABEL}>Date/Time of Incident</label>
                <input id="incidentTime" name="incidentTime" type="datetime-local" className={FIELD} />
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="involved" className={LABEL}>User or Club Involved</label>
              <input id="involved" name="involved" type="text" placeholder="Username, Club ID, or Profile Link" className={FIELD} />
            </div>

            <div className="mt-6">
              <label htmlFor="description" className={LABEL}>Description of Violation</label>
              <textarea
                id="description"
                name="description"
                required
                rows={3}
                placeholder="Provide as much detail as possible, including context and any specific actions taken..."
                className="mt-3 min-h-[7.5rem] w-full resize-y rounded-2xl border-[3px] border-paper bg-surface px-5 py-4 font-body text-sm font-normal leading-normal tracking-normal text-paper placeholder:text-muted-text focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              />
            </div>

            <p className="mt-8 font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
              Supporting Evidence
            </p>
            <div className="relative mt-3 flex min-h-[10rem] flex-col items-center justify-center gap-1 rounded-3xl border-[3px] border-dashed border-paper p-8 text-center focus-within:ring-2 focus-within:ring-lime">
              <p className="font-display text-[1.9375rem] font-bold uppercase leading-[1.15] tracking-[0.01em] text-paper">
                Upload <span className="block md:inline">Files</span>
              </p>
              <p className="font-body text-sm font-normal leading-normal tracking-normal text-muted-text">
                Click or drag to upload screenshots, logs, or documents
                <br />
                MAX 25MB per file. Formats: PNG, JPG, PDF, TXT.
              </p>
              {fileNames.length > 0 && (
                <p className="mt-2 break-words font-body text-sm text-paper">{fileNames.join(", ")}</p>
              )}
              <input
                type="file"
                name="evidence"
                multiple
                accept=".png,.jpg,.jpeg,.pdf,.txt"
                onChange={handleFiles}
                aria-label="Upload supporting evidence"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
            {fileError && <p className="mt-2 font-body text-sm text-danger">{fileError}</p>}

            <button
              type="submit"
              disabled={status === "submitting"}
              className="mx-auto mt-8 flex min-h-12 w-full items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime disabled:opacity-60 md:w-auto"
            >
              {status === "submitting" ? "Submitting..." : "Submit Formal Report"}
            </button>

            <div role="status" aria-live="polite" className="mt-4 text-center font-body text-sm leading-normal">
              {status === "success" && (
                <p className="text-paper">Your report has been received. Thank you for helping keep the community safe.</p>
              )}
              {status === "error" && (
                <p className="text-danger">Something went wrong. Please try again or email response@wingman-pro.com.</p>
              )}
            </div>
          </form>

          <aside className="mt-16 space-y-6 lg:mt-0">
            <section className={`${CARD} p-5 md:p-6`}>
              <div className="flex items-start gap-2">
                <SvgIcon
                  src="/wingman-final-design/website/icon-bolt.svg"
                  className="mt-1 h-5 w-5 shrink-0 bg-muted-text"
                />
                <h2 className="font-display text-[1.9375rem] font-bold uppercase leading-none tracking-[0.01em] text-muted-text">
                  Priority 1 Status
                </h2>
              </div>
              <p className="mt-4 font-body text-base font-normal leading-normal tracking-normal text-paper">
                Reports concerning <strong className="font-semibold">Child Safety (CSAM/Grooming)</strong> are flagged as
                critical priority. Our specialized task force reviews these cases within 2 hours of
                submission, 24/7.
              </p>
              <p className="mt-8 rounded-3xl border-[3px] border-muted-text bg-muted-text px-5 py-4 text-center font-body text-sm font-normal uppercase leading-normal tracking-normal text-ink">
                If in immediate danger, contact local law enforcement.
              </p>
            </section>

            <section className={`${CARD} p-5 md:p-6`}>
              <div className="flex items-center gap-3">
                <SvgIcon
                  src="/wingman-final-design/website/icon-lock.svg"
                  className="h-5 w-5 shrink-0 bg-paper"
                />
                <h2 className="font-body text-base font-semibold leading-normal tracking-normal text-paper">
                  Confidentiality Shield
                </h2>
              </div>
              <p className="mt-4 font-body text-sm font-normal leading-normal tracking-normal text-muted-text">
                All submissions are encrypted and accessible only to the Wingman Pro Compliance
                Team. We operate in strict accordance with GDPR, CCPA, and global data protection
                statutes to protect the identity of reporters.
              </p>
            </section>

            <section className={`${CARD} flex items-start gap-4 p-5 md:p-6`}>
              {/* Replace with the real photo */}
              <Image
                src="/team/sunil-acharya.jpg"
                alt="Dr. Sunil Acharya"
                width={96}
                height={128}
                className="h-16 w-12 shrink-0 object-cover"
              />
              <div>
                <h2 className="font-body text-base font-semibold leading-normal tracking-normal text-paper">
                  Dr. Sunil Acharya
                </h2>
                <p className="mt-1 font-body text-label font-semibold uppercase leading-[1.3] tracking-[0.06em] text-lime-text">
                  Chief Compliance Officer
                </p>
                <p className="mt-2 font-body text-sm font-normal leading-normal tracking-normal text-paper">
                  For high-level escalations or legal inquiries, you may contact the office of the
                  CCO directly via our Secure Portal.
                </p>
              </div>
            </section>

            <div className={`${CARD} flex items-center gap-2 px-5 py-4 font-body text-sm font-normal leading-normal tracking-normal text-lime-text md:px-6`}>
              <SvgIcon
                src="/wingman-final-design/website/icon-globe.svg"
                className="h-4 w-4 shrink-0 bg-current"
              />
              Global Compliance Network Active
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}