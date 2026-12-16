"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Image from "next/image"
import { apiClient } from "@/lib/api"

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", topic: "Product Support", message: "" })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError("")
    try {
      const response = await apiClient.createContactInquiry(form)
      if (!response.success) throw new Error(response.error || response.message || "Submission failed")
      setSubmitted(true)
      setForm({ name: "", email: "", topic: "Product Support", message: "" })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit your message. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-4 text-center">
        <div className="w-16 h-16 rounded-full bg-secondary-purple text-primary flex items-center justify-center text-3xl">✓</div>
        <p className="text-background font-bold text-xl">Thanks! We&apos;ll be in touch shortly.</p>
        <Button
          variant="outline"
          className="border-0 bg-primary rounded-[5px] text-xs font-medium uppercase tracking-wide"
          onClick={() => setSubmitted(false)}
        >
          Submit another
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-[#D9D9D9] p-6 lg:p-8 rounded-2xl shadow-[0px_4px_24px_#00000040]">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="cf-name" className="text-[#0D0D0D] text-xs font-semibold">Full Name</label>
          <div className="relative">
            <Image 
              src="/profileicon.svg" 
              alt="Profile Icon" 
              width={16} 
              height={16} 
              className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" 
            />
            <input
              id="cf-name"
              type="text"
              placeholder="Enter your full name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              className="w-full h-12 pl-10 pr-4 border border-[#888888] rounded-[8px] text-xs placeholder-[#A09FA5] focus:outline-none focus:border-[#A5A2B5] bg-white shadow-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cf-email" className="text-[#0D0D0D] text-xs font-semibold">Email</label>
          <div className="relative">
            <Image 
              src="/emailIcon.svg" 
              alt="Email Icon" 
              width={16} 
              height={16} 
              className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" 
            />
            <input
              id="cf-email"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
              className="w-full h-12 pl-10 pr-4 border border-[#888888] rounded-[8px] text-xs placeholder-[#A09FA5] focus:outline-none focus:border-[#A5A2B5] bg-white shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="cf-topic" className="text-[#0D0D0D] text-xs font-semibold">Topic</label>
        <select
          id="cf-topic"
          value={form.topic}
          onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
          className="w-full h-12 px-4 border border-[#888888] rounded-[8px] text-xs text-[#888] focus:outline-none focus:border-[#A5A2B5] appearance-none bg-white shadow-sm"
        >
          <option>Product Support</option>
          <option>Sales Inquiry</option>
          <option>Partnership</option>
          <option>Other</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="cf-message" className="text-[#0D0D0D] text-xs font-semibold">Message</label>
        <textarea
          id="cf-message"
          placeholder="Tell us what you need..."
          value={form.message}
          onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
          rows={4}
          required
          className="w-full px-4 py-3 border border-[#888888] rounded-[8px] text-xs text-[#888] placeholder-[#A09FA5] focus:outline-none focus:border-[#A5A2B5] resize-none bg-white shadow-sm"
        />
      </div>

      <div className="flex flex-col gap-3 pt-2">
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        <Button
          type="submit"
          disabled={submitting}
          className="bg-secondary hover:bg-[#C5B0D8] shadow-[0px_8px_16px_#DFDFFFB0] text-white h-12 rounded-[6px] font-bold text-xs hover:text-sm uppercase tracking-wider w-full transition-all duration-300"
        >
          {submitting ? "Submitting…" : "Submit"}
        </Button>
        <Link href="/clubs" className="w-full">
          <Button
            type="button"
            className="bg-primary hover:bg-[#9497E3] shadow-[0px_8px_16px_#6668A17D] text-white h-12 rounded-[6px] font-bold text-xs hover:text-sm uppercase tracking-wider w-full transition-all duration-300 flex items-center justify-center gap-2"
          >
            Join Waiting List
            <span>→</span>
          </Button>
        </Link>
      </div>
    </form>
  )
}
