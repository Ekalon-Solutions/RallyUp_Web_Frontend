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
    intro: "",
    meta: "Effective Date: 20 Oct 2026 · Version 1.1.0 · Last Updated: 18 Apr 2026",
  },
  "One-Time Organizers": {
    intro:
      "This policy explains how cancellations and refunds work for one-time events hosted on Wingman Pro, including who is responsible, what can be refunded and how long it takes.",
    meta: "Effective Date: 20 Oct 2026 · Version 1.0",
  },
} as const

const CLUBLEVEL: Section[] = [
  {
    id: "clublevel-1",
    title: "1. Introduction",
    blocks: [
      { type: "p", text: "This Refund and Cancellation Policy (the \"Policy\") governs all transactions processed through the Wingman Pro platform (the \"Platform\"), owned and operated by RallyUp Solutions Private Limited (\"Company\", \"We\", \"Us\", or \"Our\")." },
      { type: "p", text: "By purchasing memberships, event tickets, merchandise, donations, or other services on the Platform, you (the \"User\" or \"Member\") acknowledge and agree to the terms outlined below." },
    ],
  },
  {
    id: "clublevel-2",
    title: "2. Role of the Platform",
    blocks: [
      { type: "p", text: "Wingman Pro acts as a technology facilitator and intermediary between the User and the respective Supporters' Club / Fan Group (the \"Club\"). We provide the infrastructure for Clubs to manage their operations, including the collection of fees. The Club you pay is the seller of the items you buy." },
      { type: "p", text: ["Important:", "The decision to grant a refund rests primarily with the specific Club from which you purchased the service or product, subject to their individual policies and the terms agreed upon between the Company and the Club."] },
    ],
  },
  {
    id: "clublevel-3",
    title: "3. Eligibility for Refunds",
    blocks: [
      { type: "p", text: "Refunds are not automatic. Eligibility is determined based on the following criteria:" },
      { type: "p", text: ["3.1 Club Discretion:", "The availability of a refund is strictly subject to the associated Supporters' Club opting to provide such refunds for the specific event, membership, or product."] },
      { type: "p", text: ["3.2 Partial vs. Complete Refunds:", "Refunds may be full or partial, depending on the specific policy configuration chosen by the Club for that transaction."] },
      { type: "p", text: ["3.3 Time-Based Deductions:", "For event tickets or time-sensitive purchases, the quantum of a partial refund (if applicable) will depend on the date of purchase relative to the date of the refund request and the scheduled event date."] },
      { type: "p", text: ["3.4 Donations:", "Donations are voluntary. Whether a donation can be refunded is decided by the Club and stated when you donate."] },
      { type: "p", text: ["3.5 Merchandise and Delivery:", "Orders are shipped through Shiprocket and its courier partners. Cancellation before dispatch, and returns, replacements or refunds for damaged, wrong or undelivered items, follow the Club's policy shown at checkout. Merchandise return and cancellation rules, including who pays return shipping and whether shipping charges are refundable after dispatch are all controlled by Club Admins."] },
      { type: "p", text: ["3.6 Discounts:", "If a discount was applied at checkout, your refund is based on the amount you actually paid."] },
      { type: "p", text: ["3.7 Currency:", "Refunds are made in the currency you paid in, to the original payment method. Exchange-rate differences are not compensated in case you purchase in a currency different to the club's base country currency as set by the club admins."] },
    ],
  },
  {
    id: "clublevel-4",
    title: "4. Non-Refundable Components",
    blocks: [
      { type: "p", text: "Regardless of the Club's decision to approve a refund, certain processing costs incurred during the initial transaction are strictly non-refundable." },
      { type: "p", text: ["4.1 Platform Fees:", "Service charges levied by Wingman Pro for the use of the Platform."] },
      { type: "p", text: ["4.2 Payment Gateway Fees:", "Transaction fees charged by our payment partner (RazorPay)."] },
      { type: "p", text: ["4.3 Taxation:", "Any Goods and Services Tax (GST) or other applicable taxes collected on the Platform Fees and Gateway Fees."] },
      { type: "p", text: ["Calculation:", "Refund Amount = (Total Paid Amount) - (Platform Fee + Gateway Fee + GST). If a Club absorbs these fees, nothing is deducted for them, and only the fees you actually paid are deducted."] },
    ],
  },
  {
    id: "clublevel-5",
    title: "5. Processing and Timelines",
    blocks: [
      { type: "p", text: ["5.1 Payment Partner:", "All refunds are processed via our authorized payment gateway partner, RazorPay."] },
      { type: "p", text: ["5.2 Timeline:", "Once a refund is approved by the Club and initiated by RallyUp Solutions, the processing time is subject to RazorPay's banking guidelines. Typically, funds are credited back to the source account within 24 hours to 7 working days. Refunds for payments in other currencies or on international cards can take longer (up to 14 working days)."] },
      { type: "p", text: ["5.3 Delays:", "The Company shall not be liable for delays caused by the banking system or the User's card issuing bank."] },
    ],
  },
  {
    id: "clublevel-6",
    title: "6. Club-Specific Policies",
    blocks: [
      { type: "p", text: ["6.1 Variance:", "Supporters' Clubs retain the right to draft and enforce their own specific Refund & Cancellation policies which may be stricter than the general terms of this Platform."] },
      { type: "p", text: ["6.2 User Responsibility:", "Users are strictly advised to review the specific terms and conditions displayed by the Club on the checkout page before making a payment. In the event of a conflict, the Club's specific event/membership policy shall prevail regarding the eligibility of the refund, while this Policy shall prevail regarding the process and deductions."] },
    ],
  },
  {
    id: "clublevel-7",
    title: "7. Fulfilment and Disputes",
    blocks: [
      { type: "p", text: ["7.1 Processing Authority:", "RallyUp Solutions Private Limited will process refunds only as explicitly agreed upon with our Club Partners during the contractual agreement. We do not process refunds unilaterally without the Club's authorization."] },
      { type: "p", text: ["7.2 Disputes:", "Any dispute regarding the quality of the event, merchandise, or membership benefits must be taken up directly with the respective Supporters' Club. Wingman Pro is not responsible for the fulfilment of the service deliverables."] },
    ],
  },
  {
    id: "clublevel-8",
    title: "8. Amendments to Policy",
    blocks: [
      { type: "p", text: ["8.1 Right to Modify:", "We may change this Policy. We will post the revised Policy with its new effective date, and changes take effect seven (7) days after posting, the same notice period as our Terms of Service. Changes may be made by: RallyUp Solutions Pvt. Ltd. (The Platform)"] },
      { type: "p", text: "RazorPay (The Payment Gateway)" },
      { type: "p", text: "The Supporters' Club (The Merchant)" },
      { type: "p", text: ["8.2 Acceptance:", "Continued use of the Platform following any changes constitutes acceptance of those changes."] },
    ],
  },
  {
    id: "clublevel-9",
    title: "9. Contact Information",
    blocks: [
      { type: "p", text: "If you have questions regarding a specific transaction or wish to initiate a refund request (subject to eligibility), please contact:" },
      { type: "p", text: ["Primary Point of Contact:", "Wingman Pro Support"] },
      { type: "p", text: ["Platform Email:", "support@wingman-pro.com"] },
      { type: "p", text: ["Primary Point of Escalation:", "Ankit Ameria"] },
      { type: "p", text: ["Platform Escalation:", "ankit@wingman-pro.com"] },
      { type: "p", text: ["Escalation Mandate:", "Support Ticket Number is mandatory for any escalation."] },
      { type: "p", text: ["Registered Office:", "Apna Ghar Unit no. 13 CHS L, Andheri, Mumbai- 400053, Maharashtra."] },
    ],
  },
]

const ORGANIZER: Section[] = [
  {
    id: "organizer-1",
    title: "1. Introduction",
    blocks: [
      { type: "p", text: "This Refund and Cancellation Policy for One-Time Organizers (the \"Policy\") governs transactions for events you host as a one-time organizer on the Wingman Pro platform (the \"Platform\"), owned and operated by RallyUp Solutions Private Limited (\"Company\", \"We\", \"Us\", or \"Our\")." },
      { type: "p", text: "By hosting an event, and by buying tickets or making payments for it on the Platform, you (the \"Organizer\") and your attendees acknowledge and agree to the terms below." },
    ],
  },
  {
    id: "organizer-2",
    title: "2. Role of the Platform",
    blocks: [
      { type: "p", text: "Wingman Pro acts as a technology facilitator and intermediary between attendees and you, the Organizer. We provide the infrastructure to list your event and collect payments. The Organizer is the seller of the tickets and any other items attendees buy for the event." },
      { type: "p", text: ["Important:", "The decision to grant a refund rests primarily with you as the Organizer, based on the refund policy you set for each event and the terms agreed between the Company and you."] },
    ],
  },
  {
    id: "organizer-3",
    title: "3. Eligibility for Refunds",
    blocks: [
      { type: "p", text: "Refunds are not automatic. Eligibility is determined based on the following criteria:" },
      { type: "p", text: ["3.1 Organizer Discretion:", "The availability of a refund is strictly subject to the Organizer choosing to offer refunds for the specific event or ticket."] },
      { type: "p", text: ["3.2 Partial vs. Complete Refunds:", "Refunds may be full or partial, depending on the refund policy the Organizer chose for that event."] },
      { type: "p", text: ["3.3 Time-Based Deductions:", "For event tickets, the amount of a partial refund (if applicable) depends on the date of purchase relative to the date of the refund request and the scheduled event date."] },
      { type: "p", text: ["3.4 Contributions:", "Any voluntary contribution collected for an event, such as a fundraiser, is refundable only if the Organizer says so when the contribution is made."] },
      { type: "p", text: ["3.5 Discounts:", "If a discount was applied at checkout, your refund is based on the amount you actually paid."] },
      { type: "p", text: ["3.6 Currency:", "Refunds are made in the currency you paid in, to the original payment method. Exchange-rate differences are not compensated if you pay in a currency different from the event currency set by the Organizer."] },
    ],
  },
  {
    id: "organizer-4",
    title: "4. Non-Refundable Components",
    blocks: [
      { type: "p", text: "Regardless of the Organizer's decision to approve a refund, certain processing costs incurred during the initial transaction are strictly non-refundable." },
      { type: "p", text: ["4.1 Platform Fees:", "Service charges levied by Wingman Pro for the use of the Platform."] },
      { type: "p", text: ["4.2 Payment Gateway Fees:", "Transaction fees charged by our payment partner (Razorpay)."] },
      { type: "p", text: ["4.3 Taxation:", "Any Goods and Services Tax (GST) or other applicable taxes collected on the Platform Fees and Gateway Fees."] },
      { type: "p", text: ["Calculation:", "Refund Amount = (Total Paid Amount) - (Platform Fee + Gateway Fee + GST). If the Organizer absorbs these fees, nothing is deducted for them, and only the fees you actually paid are deducted."] },
    ],
  },
  {
    id: "organizer-5",
    title: "5. Processing and Timelines",
    blocks: [
      { type: "p", text: ["5.1 Payment Partner:", "All refunds are processed through our authorized payment gateway partner, Razorpay."] },
      { type: "p", text: ["5.2 Timeline:", "Once a refund is approved by the Organizer and initiated by RallyUp Solutions, processing time follows Razorpay's banking guidelines. Typically, funds are credited back to the source account within 24 hours to 7 working days. Refunds for payments in other currencies or on international cards can take longer (up to 14 working days)."] },
      { type: "p", text: ["5.3 Delays:", "The Company is not liable for delays caused by the banking system or the attendee's card issuing bank."] },
    ],
  },
  {
    id: "organizer-6",
    title: "6. Event-Specific Policies",
    blocks: [
      { type: "p", text: ["6.1 Variance:", "Organizers may draft and enforce their own refund and cancellation policy for each event, which may be stricter than the general terms of this Platform."] },
      { type: "p", text: ["6.2 Attendee Responsibility:", "Attendees are advised to review the terms shown by the Organizer on the checkout page before paying. If there is a conflict, the Organizer's event policy prevails on whether a refund is available, while this Policy prevails on the process and deductions."] },
    ],
  },
  {
    id: "organizer-7",
    title: "7. Fulfilment and Disputes",
    blocks: [
      { type: "p", text: ["7.1 Processing Authority:", "RallyUp Solutions Private Limited processes refunds only as agreed with the Organizer when the Organizer registered. We do not process refunds unilaterally without the Organizer's authorization."] },
      { type: "p", text: ["7.2 Disputes:", "Any dispute about the quality of the event or what was promised must be taken up directly with the Organizer. Wingman Pro is not responsible for delivering the event."] },
    ],
  },
  {
    id: "organizer-8",
    title: "8. Amendments to Policy",
    blocks: [
      { type: "p", text: ["8.1 Right to Modify:", "We may change this Policy. We will post the revised Policy with its new effective date, and changes take effect seven (7) days after posting, the same notice period as our Terms of Service."] },
      { type: "p", text: ["8.2 Acceptance:", "Continued use of the Platform after any changes means you accept them."] },
    ],
  },
  {
    id: "organizer-9",
    title: "9. Contact Information",
    blocks: [
      { type: "p", text: "If you have questions about a specific transaction or want to start a refund request (subject to eligibility), please contact:" },
      { type: "p", text: ["Primary Point of Contact:", "Wingman Pro Support"] },
      { type: "p", text: ["Platform Email:", "support@wingman-pro.com"] },
      { type: "p", text: ["Primary Point of Escalation:", "Ankit Ameria"] },
      { type: "p", text: ["Platform Escalation:", "ankit@wingman-pro.com"] },
      { type: "p", text: ["Escalation Mandate:", "A support ticket number is mandatory for any escalation."] },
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

export default function RefundPage(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Club Level")
  const sections = activeTab === "Club Level" ? CLUBLEVEL : ORGANIZER
  const info = POLICY_INFO[activeTab]

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Refund and Cancellation Policy
          </h1>
          <span className="mt-4 inline-flex items-center justify-center border border-line bg-surface-2 px-4 pb-[3px] pt-[5px] text-center font-body text-label font-semibold uppercase leading-none tracking-[0.06em] text-lime-text">
            Legal Transparency
          </span>
          {activeTab === "One-Time Organizers" && (
            <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
              This policy explains how cancellations and refunds work for one-time events hosted on
              Wingman Pro, including who is responsible, what can be refunded and how long it takes.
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
              className={`min-h-11 border-b-2 px-4 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] ${activeTab === tab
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