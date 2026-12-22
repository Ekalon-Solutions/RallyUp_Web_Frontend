import React from "react"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables. Questions are native <details>
// elements, open by default as in the designs, so no client code is needed.

const GROUPS: { id: string; title: string; items: [string, string][] }[] = [
  {
    id: "general-technical",
    title: "General & Technical",
    items: [
      ["What is Wingman Pro?", "It is an all-encompassing sports club management platform developed by RallyUp Solutions Pvt. Ltd. It centralizes member management, communications, events, and payments into one cohesive system, eliminating the need for fragmented tools."],
      ["Who is Wingman Pro designed for?", "It is designed for sports club administrators, managers, and volunteer staff who need to streamline operations, reduce paperwork, improve member engagement, and grow their organization efficiently."],
      ["What technology does Wingman Pro use?", "The core platform utilizes a robust, scalable technology stack designed for growth and reliability. We are the reliable partner that keeps your operations seamless and secure."],
      ["Does Wingman Pro replace our existing website?", "Wingman Pro acts as your central operating system, replacing fragmented administrative tools. You can either use its dedicated interface as your primary web portal or easily integrate its key functions (like registration and store links) into your existing club website."],
    ],
  },
  {
    id: "onboarding-usage",
    title: "Onboarding & Usage",
    items: [
      ["How do users log into the app?", "User access is secured via a mandatory OTP (One-Time Password) login, delivered instantly by email or WhatsApp, with SMS as a fallback."],
      ["How do we get our current member data onto Wingman Pro?", "Our support team handles the secure data migration. You provide your existing member data in a standard format (like CSV or Excel), and we manage the mapping and secure transfer to your new Wingman Pro dashboard. We work with you to verify all data accuracy before going live."],
      ["What kind of training is provided for our volunteers and administrators?", "We provide comprehensive, personalized training sessions tailored to your team's roles, including one-on-one sessions, dedicated after-sales support through our communication channels and easy-to-use self-help documentation."],
      ["Can we track attendance for events and training sessions?", "Yes. The Event Management module includes Attendance Tracking functionality. You can quickly track check-ins for events, training, or meetings, providing valuable data for resource allocation and member engagement analysis."],
      ["Can members update their own profile information?", "Yes. Members have direct, secure access to their profile and can update their personal contact details and preferences at any time. This ensures the data accuracy remains current, reducing the administrative burden on club staff."],
    ],
  },
  {
    id: "financial-commerce",
    title: "Financial & Commerce Management",
    items: [
      ["Can Wingman Pro handle our merchandise sales and ticketing?", "Yes. Wingman Pro includes fully integrated Store and Ticketing modules. You can list merchandise, manage inventory, sell event tickets (including recurring events), and consolidate all sales directly into centralized financial reports. Store orders are shipped through Shiprocket with tracking, members can pay in their own currency, and you can accept donations and apply discounts."],
      ["Is there an extra fee for payment processing?", "We integrate with Razorpay, a secure and reputable payment gateway that also supports multi-currency and international payments. The standard transaction processing fee charged by the payment gateway itself will apply to each transaction. All fees are transparently outlined in your pricing package taken during the contract agreement. Clubs can choose to absorb these fees so members do not pay them."],
      ["How does the system handle membership renewals?", "The platform gives you the option to automate this process. You can set up automated renewal reminders via in-app notification, email and SMS. The system automatically tracks member status (Active, Pending, Expired) and allows administrators to easily generate reports, minimizing manual administrative effort."],
    ],
  },
  {
    id: "security-compliance",
    title: "Security & Compliance",
    items: [
      ["How is my club's data protected?", "We implement comprehensive technical and organizational safeguards, including data encryption, access controls, and regular security assessments. We are committed to global data protection principles."],
      ["Is the platform compliant with international data laws?", "Yes. We adhere to the stringent DPDPA (India) and general principles of global frameworks like GDPR/UK GDPR by maintaining secure data practices and implementing robust data subject rights mechanisms."],
      ["What role does RallyUp Solutions play in managing my members' data?", "The Club owns its member data and is the data fiduciary (controller). We act as the Club's data processor, providing the secure technology and following the Club's instructions. We are the data fiduciary only for data we handle for our own purposes, such as sign-in, our website, forms, ClutchLab and the Global League. The Club remains responsible for the accuracy and integrity of its members' data."],
    ],
  },
  {
    id: "engagement-data-security",
    title: "Engagement & Data Security",
    items: [
      ["How does Wingman Pro help us engage with our members more effectively?", "The platform centralizes communication tools, allowing you to send targeted WhatsApp (opt-in), SMS and Email notifications for urgent updates, events, or announcements. Furthermore, features like the Leaderboard, Polls, and specialized Content sections (News/Events, Gallery), the Community Board, comments and the Global League encourage active participation, helping to strengthen community loyalty and engagement."],
      ["What happens if a member withdraws their consent for data usage?", "As required by global data privacy laws (like the DPDPA and GDPR), Wingman Pro provides tools to manage consent withdrawal. If a member revokes their consent, our system enables administrators to instantly halt all processing of that user's non-essential personal data and securely erase it upon request (subject to necessary legal retention requirements). Members can also stop WhatsApp messages at any time and leave the Global League in their Game Settings."],
    ],
  },
  {
    id: "community-safety",
    title: "Community & Safety",
    items: [
      ["Can members post and comment?", "Yes. Members can comment on gallery, event and news items, post on the Community Board and share links in Creator Space. Clubs can hide or remove content and remove members, and our safety team reviews flagged content."],
      ["How do I report inappropriate content?", "Use the Report option on any content, or the Report a Violation page on our website. Child-safety reports are Priority 1: we acknowledge them within 24 hours and act within 72 hours."],
      ["What is the minimum age?", "Wingman Pro is for adults aged 18 and over."],
      ["Can I browse without an account?", "Yes. The Discovery page lets you browse clubs and events and follow a team on your device. Joining a Club, posting and other member features need an account."],
      ["What is the Global League?", "It is an optional ranking across all clubs. You join only if you opt in. If you reach the Top 10, your full name, username, club name and game performance (points, rank and score history) are visible to all Wingman Pro users. Your contact details, profile picture and private profile links are never shown. You can leave at any time in Game Settings, and your name comes off the global leaderboard within 24 to 48 hours."],
    ],
  },
  {
    id: "customization-branding",
    title: "Customization, Branding & Data Ownership",
    items: [
      ["Can we brand the platform with our club's colours and logo?", "Absolutely. Wingman Pro supports deep visual customization. Administrators can easily upload the club's logo, set primary and secondary colours, and configure branding elements to ensure the member interface is fully consistent with the club's identity."],
      ["Who owns the data we upload to Wingman Pro?", "You retain full ownership of all User Content and member data uploaded to the platform. RallyUp Solutions acts as your data processor, providing the secure technology and hosting service. You can ask us to delete all of your Club's data at any time. We will never sell or misuse your member data, as strictly outlined in our Privacy Policy and Terms & Conditions."],
      ["Can we export our data if we decide to leave the Wingman Pro platform?", "Yes. We ensure full data portability. Clubs maintain the right to receive a copy of their core data (member details, financial reports, etc.) in a standard, machine-readable format, guaranteeing a smooth transition if your needs ever change. You can also ask us to delete all of your Club's data at any time; we export it first and delete it within 30 days."],
    ],
  },
]

const LABEL =
  "font-body text-base font-semibold uppercase leading-normal tracking-normal text-lime-text"
const BODY_TEXT =
  "font-body text-base font-normal leading-normal tracking-normal text-muted-text"
const SECTION_TITLE =
  "font-display text-[2.125rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[2.625rem]"
const BIG_TITLE =
  "font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.5rem] lg:text-[4.5625rem]"
const CARD_TITLE =
  "font-display text-[1.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[1.9375rem]"
const BUTTON =
  "inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime transition-opacity hover:opacity-90"

export default function FAQsPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-[88rem] px-5 pb-16 md:px-8 md:pb-24 lg:px-12 lg:pb-32">
        <header className="pt-8 text-center md:pt-12 lg:pt-16">
          <p className={LABEL}>Knowledge Base</p>
          <h1 className={`mx-auto mt-4 max-w-md md:max-w-xl lg:max-w-3xl ${BIG_TITLE}`}>
            Frequently Asked Questions
          </h1>
          <p className={`mx-auto mt-5 max-w-xl ${BODY_TEXT}`}>
            Find answers to common questions about Wingman Pro. Precision-engineered solutions for
            high-performance supporter groups and sports clubs.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 md:flex-row md:justify-center md:gap-4">
            <a href="#general-technical" className={BUTTON}>
              Explore Categories
            </a>
            <Link href="/contact" className={BUTTON}>
              Contact Support
            </Link>
          </div>
        </header>

        <div className="mt-12 lg:mt-20">
          {GROUPS.map((group, index) => (
            <section
              key={group.id}
              id={group.id}
              className={`scroll-mt-28 py-10 md:py-12 lg:grid lg:gap-8 lg:py-14 ${
                index === 0 ? "" : "border-t border-line"
              } ${index % 2 === 0 ? "lg:grid-cols-[1fr_2fr]" : "lg:grid-cols-[2fr_1fr]"}`}
            >
              <h2
                className={`${SECTION_TITLE} lg:self-start ${
                  index % 2 === 0 ? "" : "lg:order-2"
                }`}
              >
                {group.title}
              </h2>
              <ul className={`mt-6 space-y-4 lg:mt-0 ${index % 2 === 0 ? "" : "lg:order-1"}`}>
                {group.items.map(([question, answer]) => (
                  <li key={question}>
                    <details
                      open
                      className="group rounded-2xl border-[3px] border-paper bg-surface p-5 md:p-6"
                    >
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
                        <h3 className={CARD_TITLE}>{question}</h3>
                        <ChevronDown
                          aria-hidden="true"
                          className="mt-1 h-5 w-5 shrink-0 text-paper transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <p className={`mt-3 ${BODY_TEXT}`}>{answer}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section className="mt-6 rounded-3xl border-[3px] border-paper bg-surface px-6 py-12 text-center md:px-8 md:py-16 lg:py-20">
          <h2 className={BIG_TITLE}>Still have questions?</h2>
          <p className={`mx-auto mt-4 max-w-md ${BODY_TEXT}`}>
            We&apos;re Here To Help. Reach out to our strategy team and we&apos;ll get back to you
            right away.
          </p>
          <Link href="/contact" className={`mt-8 ${BUTTON}`}>
            Contact Us
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}