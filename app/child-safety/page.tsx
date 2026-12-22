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
  | { type: "table"; rows: string[][] }

type Section = { id: string; title: string; blocks: Block[] }

const p = (text: Rich): Block => ({ type: "p", text })
const sub = (text: string): Block => ({ type: "sub", text })
const list = (...items: Rich[]): Block => ({ type: "list", items })

const SECTIONS: Section[] = [
  {
    id: "mission-scope",
    title: "1. Mission Statement & Scope",
    blocks: [
      p('RallyUp Solutions Private Limited ("The Company") is committed to providing a safe, inclusive, and secure digital environment for the global sports community. We maintain a zero-tolerance policy toward any content or behaviour that exploits, harms, or endangers minors.'),
      p("This policy applies to all users, club administrators, and content creators across the Wingman Pro platform and ClutchLab game pages globally. It specifically addresses the prevention, detection, and reporting of Child Sexual Abuse Material (CSAM) and Child Sexual Abuse and Exploitation (CSAE)."),
      p("Wingman Pro accounts are for adults aged 18 and over. Because members can post content, including comments on Gallery, Events and News items, Community Board posts, Creator Space link sharing, polls, photos, videos, usernames and chat, this policy covers all of those surfaces and how we handle content that shows or involves children."),
    ],
  },
  {
    id: "regulatory-alignment",
    title: "2. Global Regulatory Alignment",
    blocks: [
      p("Wingman Pro operates in strict accordance with international frameworks, including but not limited to:"),
      list(
        ["International:", "UN Convention on the Rights of the Child."],
        ["India:", "Protection of Children from Sexual Offences (POCSO) Act (2012) and Information Technology Rules (2021), and the Digital Personal Data Protection Act (2023)."],
        ["United States:", "18 U.S.C. Section 2258A (mandatory reporting to NCMEC)."],
        ["European Union:", "Digital Services Act (DSA) and the European Strategy for a Better Internet for Kids (BIK+)."],
        ["United Kingdom:", "Online Safety Act (2023)."],
      ),
    ],
  },
  {
    id: "prohibited-content",
    title: "3. Prohibited Content & Conduct",
    blocks: [
      p("Regardless of a user's geographic location, the following are strictly prohibited on Wingman Pro:"),
      list(
        ["CSAM:", "Any visual depiction (photographic, video, or AI-generated) of a minor engaging in sexually explicit conduct."],
        ["Grooming:", "Any behavior intended to establish an emotional connection with a minor to lower their inhibitions for the purpose of sexual exploitation."],
        ["Solicitation:", "Attempts to obtain private contact information, personal schedules, or explicit imagery from minors."],
        ["Extortion (sextortion):", "Using sensitive information or imagery to threaten or coerce a minor."],
        ["Sexualised or exploitative content involving children:", "Any content, including images, videos, text, usernames, links or link previews, that sexualises, exploits or endangers a child, or that advertises or links to such material."],
        ["Identifying children:", "Posting a child's full name, contact details, school, home address or live location, or posting photos of children without the verified consent described in Section 4.4."],
        ["Minors on the platform:", "Creating or using an account if you are under 18, or helping a child to do so."],
      ),
    ],
  },
  {
    id: "operational-procedures",
    title: "4. Operational Procedures & Enforcement",
    blocks: [
      sub("4.1 Detection & monitoring"),
      list(
        ["Automated scanning:", "We use automated keyword and profanity filtering on text, and automated image moderation, including hash-matching against known child sexual abuse material, on uploaded images and videos. We also run metadata and link-preview checks to identify and block potentially harmful content on community walls, club chat, comments, polls and prediction leagues."],
        ["Manual moderation:", "Our internal safety team reviews content flagged by users or by our automated systems and performs periodic audits of high-activity club pages and subdomains to ensure community guidelines are upheld."],
        ["Abuse and rate limiting:", "We apply rate limits and abuse controls, such as posting limits, link and spam checks and account throttling, to reduce harmful or repeated behaviour."],
        ["Club moderation controls:", "Club administrators can hide or remove content, mute or remove members and restrict posting in their Club. Clubs remain responsible for moderating their communities in line with this policy and our Terms of Service."],
      ),
      sub("4.2 In-app reporting"),
      p('Wingman Pro provides a native "Report" feature on every type of user-generated content, including posts, comments, polls, photos, videos, links and link previews, chat messages and profiles.'),
      list(
        ["Reporting flow:", 'Users can select the three-dot menu on any content or profile and select "Report Child Safety Concern."'],
        ["Website form:", 'Anyone, including people without an account, can report a concern on the "Report a Violation" page of the Wingman Pro website. The form asks for the type of violation, a description, any links and the reporter\'s email address, and is protected by Google reCAPTCHA. Each report is sent to response@wingman-pro.com, the reporter sees a reference ID, and we send a confirmation email. You can also email response@wingman-pro.com directly.'],
        ["SLA:", "Reports involving child safety are flagged as Priority 1. We acknowledge them within 24 hours and take action within 72 hours of receipt, and sooner where a child is at immediate risk."],
      ),
      sub("4.3 Enforcement actions"),
      p("Upon confirmation of a violation:"),
      list(
        ["Immediate removal:", "Content is removed from view immediately and permanently purged from our production systems, except for evidence preserved as described below."],
        ["Permanent ban:", "The associated User ID, phone number, email address and device fingerprint are blacklisted across the RallyUp ecosystem."],
        ["Data preservation:", "Evidence is encrypted and preserved for law enforcement, overriding standard data deletion requests in accordance with global legal mandates."],
        ["Club and member actions:", "Where a Club fails to act on a child-safety concern, we may remove the content ourselves, suspend the Club's community features or terminate the Club's account."],
      ),
      sub("4.4 Photos and videos of children"),
      p("Members may post photos or videos that show a person under 18 only where the child's parent or guardian has consented and the Club administrator has verified that consent. The Club must keep a record of the consent and remove the content on request. Content that shows a child in a sexual, exploitative or unsafe way is always prohibited, whatever consent exists, and is handled under this policy."),
    ],
  },
  {
    id: "mandatory-reporting",
    title: "5. Mandatory Reporting Protocols",
    blocks: [
      p("RallyUp complies with mandatory reporting requirements. Confirmed cases of CSAE/CSAM will be reported to the following authorities based on the jurisdiction of the user or the incident:"),
      {
        type: "table",
        rows: [
          ["Region", "Authority", "Reporting portal"],
          ["Global / USA", "NCMEC", "report.cybertip.org"],
          ["India", "National Cyber Crime", "cybercrime.gov.in"],
          ["European Union", "Europol / INHOPE", "inhope.org"],
          ["United Kingdom", "IWF / NCA", "iwf.org.uk"],
        ],
      },
    ],
  },
  {
    id: "contact-information",
    title: "6. Contact Information",
    blocks: [
      p("The designated point of contact for Wingman Pro's child safety compliance is:"),
      p(["Name:", "Dr. Sunil Acharya"]),
      p(["Title:", "Chief Compliance Officer"]),
      p(["Email:", "sunil.acharya@wingman-pro.com"]),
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
    case "table":
      return (
        <div key={key} className="grid grid-cols-3 gap-x-4 gap-y-3 font-body text-sm leading-normal">
          {block.rows.map((row, r) =>
            row.map((cell, c) => (
              <span
                key={`${r}-${c}`}
                className={`break-words ${r === 0 ? "font-semibold text-paper" : "text-muted-text"}`}
              >
                {cell}
              </span>
            )),
          )}
        </div>
      )
    default:
      return <p key={key}>{renderRich(block.text)}</p>
  }
}

export default function ChildSafetyPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:px-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Child Safety &amp; CSAE Compliance
          </h1>
          <span className="mt-4 inline-flex items-center justify-center border border-line bg-surface-2 px-4 pb-[3px] pt-[5px] text-center font-body text-label font-semibold uppercase leading-none tracking-[0.06em] text-lime-text">
            Legal Transparency
          </span>
          <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
            RallyUp Solutions Private Limited (&quot;The Company&quot;) is committed to providing a
            safe, inclusive, and secure digital environment for the global sports community. We
            maintain a zero-tolerance policy toward any content or behaviour that exploits, harms,
            or endangers minors.
          </p>
          <p className="mt-5 font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
            Effective Date: 20 Oct 2026 · Version 1.1.0
          </p>
          <Link
            href="/report-violation" // check route
            className="mt-6 inline-flex min-h-11 items-center justify-center border-[3px] border-lime bg-lime px-6 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime"
          >
            Report a Violation
          </Link>
        </header>

        <div className="mt-12 lg:mt-20 lg:flex lg:gap-8 lg:pl-12 lg:pr-[5.5rem]">
          <nav
            aria-label="Table of contents"
            className="lg:sticky lg:top-28 lg:w-[17.5rem] lg:shrink-0 lg:self-start"
          >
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

          <article className="mt-12 text-base leading-normal md:mt-16 lg:mt-0 lg:min-w-0 lg:flex-1">
            <p>
              <strong className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
                Policy owner:
              </strong>{" "}
              Dr. Sunil Acharya, Chief Compliance Officer
            </p>
            <ul className="mt-4 list-disc space-y-3 pl-5">
              <li>
                Version 1.1.0: Adds user-generated content and community features, club moderation
                controls, reporting for every content type, photos and videos of children, 18+
                eligibility, and updated response times.
              </li>
              <li>Version 1.0: Initial policy.</li>
            </ul>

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