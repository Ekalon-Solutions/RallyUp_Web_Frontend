import React from "react"
import Link from "next/link"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables, so no dark: classes are needed.

type Rich = string | [lead: string, text: string]
type Block =
  | { type: "p"; text: Rich }
  | { type: "sub"; text: string }
  | { type: "list"; items: Rich[] }

type Section = { id: string; title: string; blocks: Block[] }

const p = (text: Rich): Block => ({ type: "p", text })
const sub = (text: string): Block => ({ type: "sub", text })
const list = (...items: Rich[]): Block => ({ type: "list", items })

const SECTIONS: Section[] = [
  {
    id: "executive-summary",
    title: "1. Executive Summary",
    blocks: [
      sub("1.1 Purpose of Agreement"),
      p('This document establishes a binding commercial and operational framework between RallyUp Solutions Private Limited (hereinafter referred to as the "Technology Partner" or "Vendor") and Supporters\' Club/Fan Club (hereinafter referred to as the "Club Partner"). It governs the licensing, usage, and service levels associated with the Wingman Pro platform.'),
      sub("1.2 Scope of Partnership"),
      p("RallyUp Solutions is appointed as the Official Technology Partner to the Club. The Club is granting the mandate to digitize its operations using the Wingman Pro ecosystem, which encompasses:"),
      list(
        ["The Administrative Dashboard:", "For committee members to manage membership databases, compliance, financial reporting, and inventory."],
        ["The Member Experience:", "A unified web and mobile interface for fans to purchase memberships, buy event tickets, participate in gamification, and access club news, take part in the community (comments, Community Board and Creator Space) and, if they choose, the Global League."],
      ),
      sub("1.3 Operational Model"),
      p('The partnership operates on a "Club-First" SaaS (Software as a Service) model.'),
      list(
        ["Brand Ownership:", "The platform is white-labelled to prioritize the Club's identity. The Club retains full ownership of its brand, community IP, and member data. The Club is the data fiduciary (controller) for that data and RallyUp Solutions acts as its data processor, following the Club's instructions."],
        ["Role of Vendor:", "RallyUp Solutions manages the backend infrastructure, server security, payment gateway integrations (RazorPay), delivery (Shiprocket) and WhatsApp messaging (AiSensy) integrations, content moderation and reporting tools, and feature updates."],
        ["Role of Partner:", "The Club remains responsible for community management, event hosting, and marketing, utilizing the tools provided by the Vendor."],
        ["Content Moderation and Child Safety:", "The Club moderates the content posted in its community in line with the Wingman Pro Child Safety policy and Terms of Service, acts promptly on reports, and verifies and records guardian consent before photos or videos showing a person under 18 are published."],
        ["Member Data and Consent:", "The Club decides which registration details it collects, collects only what it needs, obtains the consents the law requires for member data it uploads or manages, and responds to member requests with our help."],
        ["Sales and Refunds:", "The Club is the seller of its tickets, merchandise, memberships and donations. It sets their prices, its refund and cancellation rules and its donation refund policy, and must follow the Wingman Pro Refund Policy."],
      ),
    ],
  },
  {
    id: "financial-settlement",
    title: "2. Financial Settlement Terms",
    blocks: [
      p("We understand that cash flow is critical for supporter clubs. The Partner may choose their preferred Payout Cycle for funds collected via the platform:"),
      list(
        ["Next Day (T+1):", "Funds settled to Club Bank Account 24 hours after transaction (Subject to banking holidays)."],
        ["Weekly:", "Funds settled every Monday."],
        ["Monthly:", "Funds settled on the 1st of every month."],
        ["Quarterly / Annually:", "Available upon request for long-term savings planning."],
      ),
      p("To change your settlement cycle, a written request to the Finance Team is required with 7 days' notice."),
      list(
        ["Fees:", "Platform fees and payment gateway fees apply to each transaction as set out in the Club's plan, unless the Club chooses to absorb them. All fees shall be deducted before settlement to club accounts."],
        ["Refunds and Chargebacks:", "Refunds approved by the Club, and any chargebacks, are deducted from the Club's next settlement."],
        ["Other Currencies:", "Payments in other currencies are settled to the Club in the currency for the country the club is registered in."],
        ["WhatsApp and Delivery Charges:", "Charges for WhatsApp marketing messages and shipping are subject to META Inc. Per message charges are displayed in-app based on the latest Meta WABA rates as applicable at the time of using the service."],
      ),
    ],
  },
  {
    id: "operational-inclusions",
    title: "3. Operational Inclusions",
    blocks: [
      sub("3.1 Onboarding & Training"),
      p("Every new Partner Club, regardless of Tier, is entitled to:"),
      list(
        ["Initial Setup:", "Configuration of the Club Profile, Payment Gateway linkage, and Domain setup (for Plus tier and above)."],
        ["Admin Training:", "A 60-minute virtual training session for the Club Committee (President, Treasurer, Admin) to master the dashboard."],
        ["Plan Features:", "Each Club chooses the features in its plan on the Dashboard, and billing follows the features selected."],
      ),
    ],
  },
  {
    id: "cancellation-termination",
    title: "4. Cancellation & Termination",
    blocks: [
      sub("4.1 Notice Period"),
      p('The Partner implies a "Vendor-Partner" relationship that can be terminated by either party.'),
      list(
        ["Cancellation Notice:", "The Club must provide a 30-Day Written Notice via email to cancel their subscription."],
        ["Data Handover:", "Upon termination, RallyUp Solutions guarantees a full export of all Club Member Data (CSV/Excel) and financial transaction logs to the Club within 7 working days."],
        ["Data Deletion:", "A Club may ask us at any time to delete all of its data, whether or not it is ending the agreement. After a request verified by OTP, we offer an export first and then delete the Club's data, including its members' records held by us, within 30 days. We keep only what the law requires us to keep."],
      ),
      sub("4.2 Refund of Subscription"),
      p("Subscription fees are non-refundable. If a cancellation request is made mid-month, the service will remain active until the end of the current billing cycle, after which no further charges will be levied."),
    ],
  },
  {
    id: "acceptance",
    title: "5. Acceptance of Terms",
    blocks: [
      p("By selecting a Plan on the Wingman Pro Dashboard, the Club agrees to the commercials and terms defined above and as agreed in the Master Service Agreement signed."),
      p("For RallyUp Solutions Pvt. Ltd."),
      p("Chief Executive Officer"),
      p("Authorized Signatory"),
      p(["Date:", "20 Oct 2026"]),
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

function renderBlock(block: Block, key: number) {
  switch (block.type) {
    case "sub":
      return (
        <h3
          key={key}
          className="font-body text-[1.1875rem] font-semibold leading-normal tracking-normal text-paper"
        >
          {block.text}
        </h3>
      )
    case "list":
      return (
        <ul key={key} className="list-disc space-y-3 pl-5">
          {block.items.map((item, i) => (
            <li key={i}>{renderRich(item)}</li>
          ))}
        </ul>
      )
    default:
      return <p key={key}>{renderRich(block.text)}</p>
  }
}

export default function PartnerAgreementPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:px-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Platform Partner Service Agreement
          </h1>
          <span className="mt-4 inline-flex items-center justify-center border border-line bg-surface-2 px-4 pb-[3px] pt-[5px] text-center font-body text-label font-semibold uppercase leading-none tracking-[0.06em] text-lime-text">
            Legal Transparency
          </span>
          <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
            Establishing the professional framework between RallyUp Solutions and our valued Club
            Partners. High-performance digitisation for modern supporter groups.
          </p>
          <p className="mt-5 font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
            Effective Date: 20 Oct 2026 · Version 1.1.0
          </p>
        </header>

        <div className="mt-12 lg:mt-20 lg:flex lg:gap-8 lg:pl-12 lg:pr-[5.5rem]">
          <aside className="lg:sticky lg:top-28 lg:w-[17.5rem] lg:shrink-0 lg:self-start">
            <nav aria-label="Table of contents">
              <ul className="space-y-3 md:space-y-4">
                {SECTIONS.map((section) => (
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

            <div className="mt-6 rounded-3xl border-[3px] border-paper p-5">
              <h2 className="font-body text-base font-semibold leading-normal tracking-normal text-paper">
                Need Clarification?
              </h2>
              <p className="mt-2 font-body text-sm font-normal leading-normal tracking-normal text-muted-text">
                Our legal and finance teams are available for virtual consultations.
              </p>
              <Link
                href="/contact" // check route
                className="mt-4 flex min-h-11 w-full items-center justify-center rounded-sm border border-paper bg-paper text-center font-body text-base font-semibold leading-normal tracking-normal text-ink"
              >
                Contact Us
              </Link>
            </div>
          </aside>

          <article className="mt-12 text-base leading-normal md:mt-16 lg:mt-0 lg:min-w-0 lg:flex-1">
            <p>
              <strong className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
                Issued By:
              </strong>{" "}
              RallyUp Solutions Private Limited (Wingman Pro)
            </p>

            {SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="mt-10 scroll-mt-28 space-y-5 md:mt-8"
              >
                <h2 className="font-display text-[2.125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[2.625rem]">
                  {section.title}
                </h2>
                {section.blocks.map(renderBlock)}
              </section>
            ))}
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}