import React from "react"
import Image from "next/image"
import Link from "next/link"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

export default function NotFound(): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="relative flex w-full flex-1 flex-col items-center overflow-hidden bg-black">
        {/* Background photo (replace with your asset path) */}
        <Image
          src="/new-wingman/images/404-page-2.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-bottom"
        />

        {/* Dark overlay: heavier at the top so the text stays readable */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/20" />

        <section className="relative z-10 flex w-full max-w-[60rem] flex-col items-center px-5 pb-28 pt-14 text-center md:px-8 md:pb-36 md:pt-16 lg:pb-44 lg:pt-20">
          <h1 className="font-display text-[7.5rem] font-bold uppercase leading-[1.05] tracking-[0.01em] text-on-image md:text-[11rem] lg:text-[13rem]">
            404
          </h1>

          <h2 className="mt-6 max-w-[20rem] font-display text-[2.125rem] font-bold uppercase leading-[1.1] tracking-[0.01em] text-on-image md:mt-16 md:max-w-[42rem] md:text-[2.625rem] lg:mt-10 lg:max-w-[36rem]">
            Offside! You&apos;ve drifted off the pitch.
          </h2>

          <p className="mt-5 max-w-[21rem] font-body text-base font-normal leading-normal tracking-normal text-on-image md:mt-6 md:max-w-none">
            The page you&apos;re looking for was tackled out of bounds. Let&apos;s get you back in
            the game.
          </p>

          <Link
            href="/discovery"
            className="mt-8 inline-flex min-h-12 items-center justify-center border-[3px] border-lime bg-lime px-8 font-display text-[1.3125rem] font-bold uppercase leading-none tracking-[0.01em] text-on-lime transition-opacity hover:opacity-90 md:mt-10"
          >
            Back to Discovery
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}