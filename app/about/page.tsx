import React from "react"
import Image from "next/image"
import Link from "next/link"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path
import SvgIcon from "@/components/svg-icon"

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

const CARD = "rounded-3xl border-[3px] border-paper bg-surface"
const CARD_TITLE =
  "font-display text-[1.9375rem] font-bold uppercase leading-none tracking-[0.01em] text-paper"
const CARD_TEXT =
  "font-body text-base font-normal leading-normal tracking-normal text-muted-text"
const SECTION_TITLE =
  "font-display text-[2.125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[2.625rem]"

const COMPANY_CARDS = [
  {
    title: "RallyUp Solutions Private Limited",
    letter: "R",
    iconSrc: "/wingman-final-design/website/icon-profile-settings.svg",
    text: "We engineer robust, scalable, and intelligent software for the global sports ecosystem — eliminating fragmentation and administrative overload that hinder growth and engagement. From grassroots groups to professional bodies, we empower organizations to operate with the efficiency and insight required in the digital age.",
  },
  {
    title: "Wingman Pro",
    letter: "W",
    iconSrc: "/wingman-final-design/website/icon-flag.svg", // check filename
    text: "The realization of our mission: a single, secure platform that brings membership management, payments, communications, and events into one seamless system. Wingman Pro replaces multiple tools with an intuitive experience, freeing managers and volunteers to focus on growing communities and delivering great matchday moments.",
  },
] as const

const NORTH_STAR = [
  {
    label: "Mission",
    iconSrc: "/wingman-final-design/website/icon-target.svg", // verify exact filename
    lines: ["Unified.", "Efficient.", "Compliant."],
    text: "To eliminate administrative fragmentation in sports organizations globally by providing a unified, intelligent platform that maximizes operational efficiency, compliance, and member engagement.",
    iconBox: "bg-surface-2",
    iconColor: "bg-paper",
  },
  {
    label: "Vision",
    iconSrc: "/wingman-final-design/website/icon-eye.svg", // verify exact filename
    lines: ["Leading.", "Global.", "Trusted."],
    text: "To become the leading global technology partner for sports clubs and supporter groups, recognized for transforming community management through innovation and unparalleled user experience.",
    iconBox: "bg-paper",
    iconColor: "bg-ink",
  },
] as const

const FEATURES = [
  ["01", "Membership Management", "Handle enrollment, maintain data integrity, manage access, and track member status from a single control center."],
  ["02", "Integrated Commerce", "Manage ticketing, merchandise with shipping tracking, donations, and payments in multiple currencies, with full reporting and compliance."],
  ["03", "Seamless Engagement", "Activate events, communications, and content—like OTP via email and WhatsApp, WhatsApp updates, the Community Board, polls, and leaderboards—with ease."],
  ["04", "Compliance & Security", "Meet stringent security standards and global data protection requirements, including DPDPA and GDPR-aligned principles."],
  ["05", "Gamification & AI", "Deliver intelligent engagement, performance leaderboards, actionable insights, automated content curation, and optimized communications using AI."],
] as const

// Replace the image paths with your real photos
const TEAM = [
  ["Dr. Sunil Acharya", "Managing Director, COO & CCO", "Over 40 years leading quality, audits, compliance, and operations. Guides RallyUp Solutions' operational rigor and global security standards as the lead Operations and Compliance Officer.", "/wingman-final-design/images/about-image-1.jpg"],
  ["Dr. Neeta Acharya", "Managing Director, CMO & CFO", "Expert in marketing, finance, branding, and strategy. Shapes club growth, brand perception, and financial health while overseeing marketing strategy and corporate growth.", "/wingman-final-design/images/about-image-2.jpg"],
  ["Mihir Chheda", "CTO, Wingman Pro & Partner", "FinTech veteran and sports club administrator. Designs the Wingman Pro architecture, aligning engineering excellence with the real-world operational needs of clubs and supporter groups globally.", "/wingman-final-design/images/about-image-3.png"],
  ["Ankit Ameria", "Partner & Chief Sales Officer, Wingman Pro", "Leads market strategy and sales initiatives. Specialises in scaling startups and SMBs, ensuring Wingman Pro delivers measurable value to organizations and their supporter communities.", "/wingman-final-design/images/about-image-4.jpg"],
  ["Nabil Mukadam", "Product Lead", "Leads Product Design, Strategy, Vision and Transformation.", "/wingman-final-design/images/about-image-4.jpg"],
] as const

export default function AboutPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-[88rem] px-5 pb-16 md:px-8 md:pb-24 lg:px-12 lg:pb-32">
        {/* Hero */}
        <header className="pt-10 text-center md:pt-14 lg:pt-20">
          <p className="font-body text-base font-semibold uppercase leading-normal tracking-normal text-lime-text">
            About RallyUp Solutions
          </p>
          <h1 className="mt-4 font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-[4rem]">
            Built for the game.
          </h1>
          <p className="mx-auto mt-6 max-w-xl font-body text-base font-normal leading-normal tracking-normal text-muted-text">
            RallyUp Solutions was founded to match the passion of sports communities with seamless,
            modern operations — and Wingman Pro is how we deliver on that promise.
          </p>
        </header>


        {/* Company cards */}
        <section className="mt-12 grid gap-6 md:grid-cols-2 lg:mt-16 lg:gap-8">
          {COMPANY_CARDS.map(({ title, letter, iconSrc, text }) => (
            <article
              key={title}
              className={`${CARD} relative overflow-hidden p-6 pb-36 md:p-8 md:pb-40`}
            >
              <div className="flex items-center gap-3">
                <SvgIcon src={iconSrc} className="h-5 w-5 shrink-0 bg-paper" />
                <h2 className={CARD_TITLE}>{title}</h2>
              </div>
              <p className={`mt-6 ${CARD_TEXT}`}>{text}</p>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-8 select-none font-display text-[9.75rem] font-bold uppercase leading-[1.05] tracking-[0.01em] text-lime-text opacity-15"
              >
                {letter}
              </span>
            </article>
          ))}
        </section>

        {/* Mission and vision */}
        <section className="mt-16 lg:mt-20">
          <div className="text-center">
            <h2 className={SECTION_TITLE}>Our North Star</h2>
            <p className="mt-4 font-body text-base font-normal leading-normal tracking-normal text-lime-text">
              Why We Exist.
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:gap-8">
            {NORTH_STAR.map(({ label, iconSrc, lines, text, iconBox, iconColor }) => (
              <article key={label} className={`${CARD} p-6 md:p-8`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-md ${iconBox}`}>
                  <SvgIcon src={iconSrc} className={`h-5 w-5 ${iconColor}`} />
                </span>
                <h3 className={`mt-4 ${CARD_TITLE}`}>{label}</h3>
                <p className="mt-4 font-display text-[2.625rem] font-bold uppercase leading-none tracking-[0.01em] text-lime-text">
                  {lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
                <p className={`mt-4 ${CARD_TEXT}`}>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="mt-16 lg:mt-20">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-body text-base font-semibold uppercase leading-normal tracking-normal text-lime-text">
                Platform Features
              </p>
              <h2 className="mt-3 font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.5rem] lg:text-[4.5625rem]">
                Five Core Features.
                <br />
                One Platform.
              </h2>
            </div>
            <p className="font-body text-base font-normal leading-normal tracking-normal text-muted-text md:mb-2">
              What We Do
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-6 lg:gap-8">
            {FEATURES.map(([number, title, text], i) => (
              <article
                key={number}
                className={`${CARD} p-6 pb-10 md:p-8 md:pb-12 ${i === 0 ? "lg:col-span-4" : "lg:col-span-2"
                  }`}
              >
                <span className="font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
                  {number}
                </span>
                <h3 className={`mt-8 ${CARD_TITLE}`}>{title}</h3>
                <p className={`mt-3 ${CARD_TEXT}`}>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Team */}
        <section className="mt-16 lg:mt-20">
          <div className="text-center">
            <h2 className={SECTION_TITLE}>The people behind it.</h2>
            <div aria-hidden="true" className="mx-auto mt-3 h-0.5 w-24 bg-paper" />
          </div>
          <ul className="mt-8 grid gap-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-6">
            {TEAM.map(([name, role, bio, photo]) => (
              <li key={name}>
                <Image
                  src={photo}
                  alt={name}
                  width={400}
                  height={480}
                  className="aspect-[5/6] w-full rounded-3xl border-[3px] border-paper object-cover"
                />
                <h3 className="mt-4 font-body text-base font-semibold leading-normal tracking-normal text-paper">
                  {name}
                </h3>
                <p className="mt-1 font-body text-sm font-normal uppercase leading-normal tracking-normal text-lime-text">
                  {role}
                </p>
                <p className="mt-3 font-body text-sm font-normal leading-normal tracking-normal text-muted-text">
                  {bio}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Call to action */}
        <section className={`${CARD} mt-16 px-6 py-12 md:px-8 md:py-16 lg:mt-20 lg:py-20`}>
          <div className="text-left md:text-center">
            <h2 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.5rem] lg:text-[4.5625rem]">
              Let&apos;s Build The Future.
            </h2>
            <p className="mx-auto mt-5 max-w-xl font-body text-base font-normal leading-normal tracking-normal text-muted-text">
              Are you a sports league, governing body, or technology provider ready to integrate
              with the future of club and membership management?
            </p>
            <div className="mt-8 flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-center md:gap-4">
              <Link
                href="/contact" // check route
                className="inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime transition-opacity hover:opacity-90"
              >
                Contact Us
              </Link>
              <Link
                href="/affiliations" // check route
                className="inline-flex min-h-12 items-center justify-center border-[3px] border-paper px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper transition-opacity hover:opacity-90"
              >
                Explore Affiliations
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}