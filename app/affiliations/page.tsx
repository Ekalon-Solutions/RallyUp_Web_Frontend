import React from "react"
import Image from "next/image"
import Link from "next/link"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path
import SvgIcon from "@/components/svg-icon"

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables.

const WRAP = "mx-auto w-full max-w-[88rem] px-5 py-12 md:px-8 md:py-16 lg:px-12 lg:py-20"
// Card styles: A = surface, B = ink
const CARD_A = "rounded-3xl border-[3px] border-paper bg-surface"
const CARD_B = "rounded-3xl border-[3px] border-paper bg-ink"
const CARD_TITLE =
  "font-display text-[1.9375rem] font-bold uppercase leading-none tracking-[0.01em] text-paper"
const CARD_TEXT =
  "font-body text-base font-normal leading-normal tracking-normal text-muted-text"
const LABEL_LIME =
  "font-body text-base font-semibold uppercase leading-normal tracking-normal text-lime-text"
const LABEL_MUTED =
  "font-body text-base font-semibold uppercase leading-normal tracking-normal text-muted-text"
const SECTION_TITLE =
  "font-display text-[2.125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[2.625rem]"
const BIG_TITLE =
  "font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] md:text-[3.5rem] lg:text-[4.5625rem]"
const ICON_OVERLAY = "border-[3px] border-lime-text bg-surface-2"

// Replace the image paths with your real photos
function Photo({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
    </div>
  )
}

function IconBox({ iconSrc, className = "" }: { iconSrc: string; className?: string }) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${ICON_OVERLAY} ${className}`}
    >
      <SvgIcon src={iconSrc} className="h-5 w-5 bg-paper" />
    </span>
  )
}

const BENEFITS = [
  ["01", "Club Solutions", "Dedicated platforms for professional clubs to manage membership, ticketing, and fan engagement — everything in one place."],
  ["02", "Community Building", "Features designed to strengthen connections between fans, clubs, and local communities."],
  ["03", "Supporter Group Tools", "Complete toolkit for independent fan clubs — member management, events, and merchandise built in."],
  ["04", "Custom Partnerships", "Tailored solutions and integrations for organizations with specific needs and requirements."],
] as const

const AFFILIATES = [
  [
    "/wingman-final-design/website/icon-group.svg",
    "Supporter Group Networks",
    "Collaborations with global supporter networks — sharing best practices in member management and delivering shared knowledge among Wingman Pro communities.",
  ],
  [
    "/wingman-final-design/website/icon-industry.svg",
    "Corporate Sponsors",
    "Streamlined engagement channels between sponsors and our network of engaged supporter groups — unlocking new revenue opportunities for partner clubs.",
  ],
  [
    "/wingman-final-design/website/icon-badge.svg",
    "Youth & Grassroots Programs",
    "Purpose-built tracking for attendance and engagement scoring — documenting development, supporting grant obligations, and growing local communities.",
  ],
] as const

const REGIONS = [
  ["Asia-Pacific", ["India • Singapore", "Malaysia • Indonesia", "Thailand • Australia"]],
  ["Middle East", ["UAE", "& expanding regionally"]],
  ["Americas", ["United States", "Mexico"]],
  ["Europe", ["United Kingdom", "Germany", "& growing presence"]],
] as const

export default function AffiliationsPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main>
        {/* Hero and technology partners */}
        <section className={WRAP}>
          <header className="text-center">
            <h1 className="mx-auto max-w-xl font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:max-w-none md:text-[3.25rem] lg:max-w-xl lg:text-[4rem]">
              Our Affiliation Ecosystem
            </h1>
            <span className="mt-6 inline-block border border-lime px-3 py-1 font-body text-xs font-semibold uppercase leading-[1.3] tracking-[0.06em] text-lime-text">
              Partnerships &amp; Affiliations
            </span>
            <p className={`mx-auto mt-6 max-w-xl ${CARD_TEXT}`}>
              Connecting supporter groups and sports organizations with the technology,
              infrastructure, and partnerships they need to thrive.
            </p>
          </header>

          <div className="mt-12 lg:mt-16">
            <p className={LABEL_MUTED}>Technology Partners &amp; Infrastructure</p>
            <h2 className={`mt-3 ${SECTION_TITLE}`}>Built to Scale.</h2>
            <p className={`mt-3 max-w-md ${CARD_TEXT}`}>
              These alliances keep our platform secure, scalable, and always-on for supporter
              communities across the globe.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            <article className={`${CARD_A} flex flex-col gap-6 p-6 md:p-8 lg:col-span-2 lg:flex-row`}>
              <div className="flex flex-col lg:flex-1">
                <div className="flex items-center gap-3">
                  <SvgIcon
                    src="/wingman-final-design/website/icon-cash.svg"
                    className="h-6 w-6 shrink-0 bg-paper"
                  />
                  <h3 className={CARD_TITLE}>Payment Gateways</h3>
                </div>
                <p className={`mt-6 max-w-md ${CARD_TEXT}`}>
                  Secure integration with Razorpay, supporting multi-currency and international
                  payments as well as UPI — covering membership fees, merchandise, donations, and
                  ticketing.
                </p>
                <ul className="mt-8 flex gap-3 lg:mt-auto lg:pt-8">
                  {["Razorpay", "UPI"].map((chip) => (
                    <li
                      key={chip}
                      className="border border-paper bg-paper px-6 py-2 text-center font-body text-base font-semibold leading-normal tracking-normal text-ink"
                    >
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>
              <Photo
                src="/club-crowd-fallback.jpg"
                alt="Hands tapping a bank card on a payment terminal"
                className="h-48 w-full lg:h-auto lg:min-h-[15rem] lg:w-[40%]"
              />
            </article>

            <article className={`${CARD_B} flex flex-col p-6 md:p-8`}>
              <IconBox iconSrc="/wingman-final-design/website/icon-cloud.svg" />
              <h3 className={`mt-6 ${CARD_TITLE}`}>Cloud Hosting &amp; Infrastructure</h3>
              <p className={`mt-4 ${CARD_TEXT}`}>
                Hosted on Amazon Web Services (AWS) in India guaranteeing data security, low
                latency, and resilient operations backed by international compliance standards.
              </p>
              <p className="mt-6 border-t border-paper pt-6 text-xs uppercase lg:mt-auto">
                Always on
              </p>
            </article>

            <article className={`${CARD_B} flex flex-col p-6 md:col-start-1 md:p-8`}>
              <IconBox iconSrc="/wingman-final-design/website/icon-shield-check.svg" />
              <h3 className={`mt-6 ${CARD_TITLE}`}>Authentication Services</h3>
              <p className={`mt-4 ${CARD_TEXT}`}>
                Secure email and WhatsApp one-time passwords, delivered through Twilio SendGrid and
                AiSensy, with SMS as a fallback, plus identity management for every user on the
                platform.
              </p>
              <p className="mt-6 border-t border-paper pt-6 text-xs uppercase lg:mt-auto">
                Trusted identity
              </p>
            </article>

            <article className={`${CARD_A} flex flex-col gap-6 p-6 md:row-start-3 md:p-8 lg:col-span-2 lg:row-start-auto lg:flex-row lg:items-stretch`}>
              <div className="lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                <h3 className={CARD_TITLE}>Messaging</h3>
                <p className={`mt-4 max-w-xs ${CARD_TEXT}`}>
                  WhatsApp Business messaging through AiSensy for one-time passwords and club
                  updates members have opted in to.
                </p>
              </div>
              <Photo
                src="/club-crowd-fallback.jpg"
                alt="Hand holding a phone showing WhatsApp messages"
                className="h-48 w-full lg:h-auto lg:min-h-[17rem] lg:w-[45%]"
              />
            </article>

            <article className={`${CARD_B} flex flex-col gap-6 p-6 md:row-start-3 md:p-8 lg:col-span-3 lg:row-start-auto lg:flex-row lg:items-end lg:justify-between`}>
              <div className="flex flex-col justify-end">
                <IconBox
                  iconSrc="/wingman-final-design/website/icon-shield-check.svg"
                  className="mb-10"
                />
                <h3 className={CARD_TITLE}>Shipping and Delivery</h3>
                <p className={`mt-3 ${CARD_TEXT}`}>
                  Shiprocket handles order shipping, address checks and live tracking for club
                  merchandise.
                </p>
              </div>
              <Photo
                src="/club-crowd-fallback.jpg"
                alt="Boxes of club merchandise packed for shipping"
                className="h-48 w-full lg:h-52 lg:w-[35%]"
              />
            </article>
          </div>
        </section>

        {/* What you get */}
        <section className="bg-paper">
          <div className={`${WRAP} text-center`}>
            <p className="font-body text-base font-semibold uppercase leading-normal tracking-normal text-ink">
              Partnership Benefits
            </p>
            <h2 className={`mt-3 text-ink ${BIG_TITLE}`}>What You Get.</h2>
            <ul className="mt-10 grid gap-6 text-left md:grid-cols-2 lg:grid-cols-4 lg:items-start">
              {BENEFITS.map(([number, title, text]) => (
                <li key={number} className={`${CARD_A} p-6`}>
                  <span className="font-display text-[4.5625rem] font-bold uppercase leading-none tracking-[0.01em] text-muted-text">
                    {number}
                  </span>
                  <h3 className={`mt-6 ${CARD_TITLE}`}>{title}</h3>
                  <p className={`mt-3 ${CARD_TEXT}`}>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Who we work with */}
        <section className={`${WRAP} lg:grid lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <div>
            <p className={LABEL_LIME}>League &amp; Organizational Affiliates</p>
            <h2 className={`mt-3 ${SECTION_TITLE}`}>Who We Work With.</h2>
            <p className={`mt-3 max-w-xs ${CARD_TEXT}`}>
              Wingman Pro fosters a collaborative network designed to uplift every tier of the
              sporting world.
            </p>
            <Photo
              src="/club-crowd-fallback.jpg"
              alt="Hands joined together in a circle"
              className="mt-8 hidden h-64 w-full max-w-sm lg:block"
            />
          </div>
          <ul className="mt-10 space-y-8 lg:mt-0">
            {AFFILIATES.map(([iconSrc, title, text]) => (
              <li key={title} className="flex flex-col gap-4 md:flex-row md:gap-6">
                <IconBox iconSrc={iconSrc} />
                <div>
                  <h3 className={CARD_TITLE}>{title}</h3>
                  <p className={`mt-2 ${CARD_TEXT}`}>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Global reach */}
        <section>
          <div className={`${WRAP} text-center`}>
            <p className={LABEL_LIME}>Global Reach</p>
            <h2 className={`mt-3 text-paper ${BIG_TITLE}`}>We&apos;re Everywhere.</h2>
            <ul className="mt-10 grid gap-6 text-left md:grid-cols-2 lg:grid-cols-4">
              {REGIONS.map(([region, lines]) => (
                <li key={region} className={`${CARD_A} p-6`}>
                  <h3 className="font-display text-[1.9375rem] font-bold uppercase leading-none tracking-[0.01em] text-lime-text">
                    {region}
                  </h3>
                  <ul className="mt-4 space-y-1">
                    {lines.map((line) => (
                      <li key={line} className={CARD_TEXT}>
                        {line}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Call to action */}
        <section className={WRAP}>
          <div className={`${CARD_A} px-6 py-12 text-center md:px-8 md:py-16 lg:py-20`}>
            <p className={LABEL_LIME}>Interested in partnering?</p>
            <h2 className={`mt-4 text-paper ${BIG_TITLE}`}>Let&apos;s Build Together.</h2>
            <p className={`mx-auto mt-5 max-w-xl text-center ${CARD_TEXT}`}>
              Whether you&apos;re a football club, supporter group, or football organization —
              we&apos;d love to explore how Wingman Pro can support your community.
            </p>
            <Link
              href="/contact" // check route
              className="mt-8 inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime transition-opacity hover:opacity-90"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}