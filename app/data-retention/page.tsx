"use client"

import React, { useState } from "react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables, so no dark: classes are needed.

type Rich = string | [lead: string, text: string]
type Block = { type: "p"; text: Rich }
type Section = { id: string; title: string; blocks: Block[] }

const TABS = ["Club Level", "One-Time Organizers"] as const

const POLICY_INFO = {
  "Club Level": {
    intro:
      "This policy explains how long Wingman Pro keeps personal data for supporters' clubs and fan clubs, and how that data is deleted.",
    meta: "Effective Date: 20 Oct 2026 · Version 1.0",
  },
  "One-Time Organizers": {
    intro:
      "This policy explains how long Wingman Pro keeps personal data for one-time events and their organizers, and how that data is deleted.",
    meta: "Effective Date: 20 Oct 2026 · Version 1.0",
  },
} as const

const CLUBLEVEL: Section[] = [
  {
    id: "clublevel-1",
    title: "1. Purpose and Scope",
    blocks: [
      { type: "p", text: "This Policy explains how long RallyUp Solutions Private Limited (\"RallyUp Solutions,\" \"we,\" \"us\") keeps personal data on Wingman Pro for supporters' clubs and fan clubs, and how it is deleted. It supports the Club-level Privacy Policy. Organizers who host one-time events should read the One-Time Organizers tab." },
    ],
  },
  {
    id: "clublevel-2",
    title: "2. Retention Principles",
    blocks: [
      { type: "p", text: "We keep personal data only for as long as it is needed for the purpose it was collected for, or as the law requires. When the purpose ends, we delete the data or remove what identifies a person. We do not keep data \"just in case\"." },
      { type: "p", text: "Where a club owns member data, the club decides how long to keep it, within the limits of this Policy and the law. Clubs can export or delete member records at any time." },
    ],
  },
  {
    id: "clublevel-3",
    title: "3. Retention Periods",
    blocks: [
      { type: "p", text: ["Account and profile data:", "kept while your account is active. After you delete your account, identifiers are removed from active systems within 30 days."] },
      { type: "p", text: ["Backups:", "deleted data is removed from backups within 30 days of deletion from active systems."] },
      { type: "p", text: ["Sign-in data (OTPs, sessions, access logs):", "kept only for as long as needed for security and sign-in, then deleted."] },
      { type: "p", text: ["Membership, ticket and order records:", "kept while the membership or event is active, and afterwards only as needed for support, disputes and the legal periods below."] },
      { type: "p", text: ["Payment and tax records:", "transaction and payment reference records are kept for the period that financial and tax law require. We do not hold full card details."] },
      { type: "p", text: ["Reports and moderation records:", "reports, decisions and related evidence are kept for 30 days, and longer where needed for legal proceedings or law enforcement."] },
      { type: "p", text: ["Support and enquiry records:", "kept for as long as needed to resolve the request and any follow-up."] },
      { type: "p", text: ["Analytics data (Google Analytics):", "collected only after you accept analytics cookies and kept for the period set in our analytics settings."] },
    ],
  },
  {
    id: "clublevel-4",
    title: "4. Deletion Requests",
    blocks: [
      { type: "p", text: ["In-App:", "Settings > Account > Delete Account."] },
      { type: "p", text: ["Web Request:", "Use our Data Deletion Request Form or email support@wingman-pro.com."] },
      { type: "p", text: "We confirm the request by OTP. We then remove personal identifiers within 30 days, subject to the legal exceptions in Section 5." },
    ],
  },
  {
    id: "clublevel-5",
    title: "5. Legal and Audit Exceptions",
    blocks: [
      { type: "p", text: "We may keep limited data after a deletion request where the law requires it, or for financial auditing, fraud prevention, safety or the defence of legal claims. This data is kept only for the period needed and is not used for any other purpose." },
    ],
  },
  {
    id: "clublevel-6",
    title: "6. Club Responsibilities",
    blocks: [
      { type: "p", text: "Clubs are responsible for setting retention for member data they control, deleting data they no longer need, and passing member requests to us where we hold the data. When a club leaves Wingman Pro, we offer an export and then delete club data within 30 days, subject to Section 5." },
    ],
  },
  {
    id: "clublevel-7",
    title: "7. Review and Changes",
    blocks: [
      { type: "p", text: "We review this Policy regularly. We will publish updates with a new version number and effective date and, for material changes, notify you by email or in-app notice." },
    ],
  },
  {
    id: "clublevel-8",
    title: "8. Contact Us",
    blocks: [
      { type: "p", text: ["Primary Point of Contact:", "Wingman Pro Support, support@wingman-pro.com"] },
      { type: "p", text: ["Primary Point of Escalation:", "Ankit Ameria, ankit@wingman-pro.com. A support ticket number is mandatory for any escalation."] },
      { type: "p", text: ["Registered Office:", "Apna Ghar Unit no. 13 CHS L, Andheri, Mumbai- 400053, Maharashtra."] },
    ],
  },
]

const ORGANIZER: Section[] = [
  {
    id: "organizer-1",
    title: "1. Purpose and Scope",
    blocks: [
      { type: "p", text: "This Policy explains how long RallyUp Solutions Private Limited (\"RallyUp Solutions,\" \"we,\" \"us\") keeps personal data for one-time organizers (each an \"Organizer\") who host events on Wingman Pro, and how it is deleted. It supports the Privacy Policy for One-Time Organizers." },
    ],
  },
  {
    id: "organizer-2",
    title: "2. Retention Principles",
    blocks: [
      { type: "p", text: "We keep personal data only as long as needed for the purpose it was collected for, or as the law requires. Because Organizers can register from different countries, we apply the stricter of this Policy and the law of your country where they differ." },
      { type: "p", text: "You own the attendee data for your events. We hold it as your processor and delete it on your instruction, subject to the legal exceptions below." },
    ],
  },
  {
    id: "organizer-3",
    title: "3. Retention Periods",
    blocks: [
      { type: "p", text: "Organizer account data (name, email, phone, team or club name, address): kept while your account is active. After you delete your account, identifiers are removed from active systems within 30 days." },
      { type: "p", text: ["Backups:", "deleted data is removed from backups within 30 days of deletion from active systems."] },
      { type: "p", text: ["Sign-in data (OTPs, sessions, access logs):", "kept only as long as needed for security and sign-in."] },
      { type: "p", text: ["Event and attendee records:", "kept while the event is open and for a short period afterwards so we can handle refunds, disputes and support. After that they are deleted or anonymised unless you ask us to keep them or the law requires us to."] },
      { type: "p", text: ["Payout and bank details:", "kept only to pay you and for the period needed to resolve payout queries. Where the law requires us to keep payout records for audit or tax, we keep only those records, for the period required."] },
      { type: "p", text: ["Payment and tax records:", "kept for the period that financial and tax law require in India and in the country where the payment was made."] },
      { type: "p", text: ["Reports and moderation records:", "kept for 30 days, and longer where needed for legal proceedings or law enforcement."] },
      { type: "p", text: ["Verification information:", "kept only while it is needed to verify you and to prevent fraud."] },
    ],
  },
  {
    id: "organizer-4",
    title: "4. Deletion Requests and Data Export",
    blocks: [
      { type: "p", text: ["In-App:", "Settings > Account > Delete Account, once your events are completed and settled."] },
      { type: "p", text: ["Web Request:", "Use our Data Deletion Request Form or email support@wingman-pro.com."] },
      { type: "p", text: "We confirm the request by OTP. We offer you an export of your event and attendee data first, then delete personal identifiers, including attendee records we hold, within 30 days." },
    ],
  },
  {
    id: "organizer-5",
    title: "5. Legal and Audit Exceptions",
    blocks: [
      { type: "p", text: "We may keep limited data after a deletion request where the law requires it, or for financial auditing, fraud prevention, safety or the defence of legal claims, for example payment and payout records. This data is kept only for the period needed and is not used for any other purpose." },
    ],
  },
  {
    id: "organizer-6",
    title: "6. Country-Specific Requirements",
    blocks: [
      { type: "p", text: "Where the law of your country sets a retention period or a right to deletion, such as under the DPDPA (India), GDPR and UK GDPR, PDPA (Singapore) or CCPA/CPRA (USA), that rule applies in addition to this Policy. See the Privacy Policy for One-Time Organizers for the rights available in your country." },
    ],
  },
  {
    id: "organizer-7",
    title: "7. Review and Changes",
    blocks: [
      { type: "p", text: "We review this Policy regularly. We will publish updates with a new version number and effective date and, for material changes, notify you by email or in-app notice." },
    ],
  },
  {
    id: "organizer-8",
    title: "8. Contact Us",
    blocks: [
      { type: "p", text: ["Primary Point of Contact:", "Wingman Pro Support, support@wingman-pro.com"] },
      { type: "p", text: ["Primary Point of Escalation:", "Ankit Ameria, ankit@wingman-pro.com. A support ticket number is mandatory for any escalation."] },
      { type: "p", text: ["Registered Office:", "Apna Ghar Unit no. 13 CHS L, Andheri, Mumbai- 400053, Maharashtra."] },
    ],
  },
]

function renderRich(value: Rich) {
  if (typeof value === "string") return value
  return (
    <>
      <strong className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
        {value[0]}
      </strong>{" "}
      {value[1]}
    </>
  )
}

export default function DataRetentionPage(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Club Level")
  const sections = activeTab === "Club Level" ? CLUBLEVEL : ORGANIZER
  const info = POLICY_INFO[activeTab]

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Data Retention Policy
          </h1>
          <span className="mt-4 inline-flex items-center justify-center border border-line bg-surface-2 px-4 pb-[3px] pt-[5px] text-center font-body text-label font-semibold uppercase leading-none tracking-[0.06em] text-lime-text">
            Legal Transparency
          </span>
          {info.intro && (
            <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
              {info.intro}
            </p>
          )}
          <p className="mt-5 font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
            {info.meta}
          </p>
        </header>

        <div className="mt-12 flex justify-between gap-4 md:justify-start lg:mt-20 lg:px-12">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-11 border-b-2 px-4 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] ${
                activeTab === tab
                  ? "border-[var(--club-brand,hsla(358,99%,47%,1))] text-paper"
                  : "border-transparent text-muted-text"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="lg:flex lg:gap-8 lg:pl-12 lg:pr-[5.5rem]">
          <nav
            aria-label="Table of contents"
            className="mt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:w-[17.5rem] lg:shrink-0 lg:self-start lg:overflow-y-auto"
          >
            <ul className="space-y-3 md:space-y-4">
              {sections.map((section) => (
                <li key={section.id} className="border-l-2 border-lime-text pl-3">
                  <a
                    href={`#${section.id}`}
                    className="block font-body text-base font-semibold uppercase leading-normal tracking-normal text-muted-text"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="mt-12 text-base leading-normal md:mt-16 lg:mt-2 lg:min-w-0 lg:flex-1">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className={`scroll-mt-28 space-y-5 ${index === 0 ? "" : "mt-10 md:mt-8"}`}
              >
                <h2 className="font-display text-[2.125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[2.625rem]">
                  {section.title}
                </h2>
                {section.blocks.map((block, i) => (
                  <p key={i}>{renderRich(block.text)}</p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}