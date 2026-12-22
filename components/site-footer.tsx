import Image from "next/image"
import Link from "next/link"
import { Facebook, Instagram, Youtube } from "lucide-react"
import SvgIcon from "./svg-icon"


// Check the logo path, routes and social links against your project
const LOGO_SRC = "/wingman-final-design/website/logo.svg"

const COLUMNS = [
  {
    title: "Navigation",
    links: [
      ["Discovery", "/discovery"],
      ["About Wingman", "/about"],
      ["Affiliations", "/affiliations"],
      ["Who we are?", "/who-we-are"],
    ],
  },
  {
    title: "Support",
    links: [
      ["FAQs", "/faqs"],
      ["Contact Us", "/contact"],
      ["Data Deletion Form", "/data-deletion"],
      ["Partner Agreement", "/partner-agreement"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy Policy", "/privacy"],
      ["Refund Policy", "/refund-policy"],
      ["Data Retention Policy", "/data-retention"],
      ["Child Safety & CSAE", "/child-safety"],
      ["Terms of Service", "/terms"],
    ],
  },
]

const SOCIALS = [
  {
    label: "Instagram",
    href: "#",
    src: "/wingman-final-design/website/icon-social-instagram.svg",
  },
  {
    label: "YouTube",
    href: "#",
    src: "/wingman-final-design/website/icon-social-youtube.svg",
  },
  {
    label: "Facebook",
    href: "#",
    src: "/wingman-final-design/website/icon-social-facebook.svg",
  },
  {
    label: "X",
    href: "#",
    src: "/wingman-final-design/website/icon-social-x.svg",
  },
]
export function SiteFooter() {
  return (
    <footer className="w-full border-t-2 border-line bg-surface font-body">
      <div className="mx-auto w-full max-w-[88rem] px-5 py-8 md:px-12 md:py-10 lg:px-16">
        <div className="flex flex-wrap justify-between gap-x-12 gap-y-6 md:gap-y-10">
          <div className="max-w-sm flex-[1_1_18rem]">
            <Link href="/" className="flex items-center gap-3">
              <span className="relative h-12 w-12 shrink-0 -translate-y-1">
                <Image
                  src={LOGO_SRC}
                  alt="Wingman Pro logo"
                  fill
                  className="object-contain"
                />
              </span>
              <span className="font-display text-3xl font-bold uppercase leading-none text-paper">
                Wingman Pro
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-muted-text md:mt-5">
              The world&apos;s first AI-enhanced platform built for Supporter Groups and Sports
              Clubs. Powered by RallyUp Solutions.
            </p>
            <p className="mt-3 text-sm font-semibold text-paper md:mt-4">
              Wingman Pro©. Precision and Performance.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2 md:mt-5">
              {SOCIALS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    aria-label={social.label}
                    className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg"
                  >
                    <Image
                      src={social.src}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 object-contain"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid flex-[2_1_32rem] grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-x-4 gap-y-6 md:gap-x-6 md:gap-y-8">
            {COLUMNS.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h2 className="font-display text-[1.75rem] font-bold leading-none text-paper">
                  {column.title}
                </h2>
                <ul className="mt-3 space-y-2.5 md:mt-4 md:space-y-4">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} className="text-sm text-paper hover:underline">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <p className="mt-8 border-t border-line pt-6 text-xs text-muted-text md:mt-10 md:pt-8">
          © 2026 RallyUp Solutions Private Limited. All rights reserved.
        </p>
      </div>
    </footer>
  )
}