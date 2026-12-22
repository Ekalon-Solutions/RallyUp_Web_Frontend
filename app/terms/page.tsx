"use client"

import React, { useState } from "react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables, so no dark: classes are needed.

type Rich = string | [lead: string, text: string]
type Block =
  | { type: "p"; text: Rich }
  | { type: "list"; items: Rich[] }
  | { type: "todo"; text: string }

type Section = { id: string; title: string; blocks: Block[] }

const TABS = ["Club Level", "One-Time Organizers"] as const

const CLUB_TOC = [
  "Acceptance of Terms",
  "General Terms of Use",
  "User Accounts and Authentication",
  "Relationship Agreement with Sports Clubs",
  "Payments, Fees, Memberships and Donations",
  "Intellectual Property Rights (IP)",
  "User Content, Community Features and Moderation",
  "Prohibitions and Use Restrictions",
  "ClutchLab and Games",
  "Global League",
  "Data Protection and Security",
  "Limitations of Liability",
  "Termination",
  "Governing Law and Dispute Resolution",
  "Related Policies",
  "Contact Information",
]

const todo = (n: number): Block[] => [{ type: "todo", text: `Paste Section ${n} text here.` }]

const SECTION_BLOCKS: Record<number, Block[]> = {
  1: [
    { type: "p", text: "By accessing, registering for, or using Wingman Pro, you agree that you have read, understood, and agreed to be bound by all of these Terms and Conditions. If you do not agree with all of these Terms, you are expressly prohibited from using Wingman Pro and must discontinue use immediately." },
  ],
  2: [
    {
      type: "list", items: [
        ["Service Purpose:", "Wingman Pro is a digital hub designed to streamline member management, memberships, events and ticketing, the store, community and content delivery, and fan engagement for supporter groups."],
        ["Eligibility:", "Use of Wingman Pro is limited to individuals who can form legally binding contracts under applicable law. By registering, you represent and warrant that you are at least 18 years of age and have reached the age of legal majority in your jurisdiction if that is higher than 18. Accounts for anyone under 18 are not permitted, and we may close any account we believe belongs to a person under 18."],
        ["Availability:", "We will use commercially reasonable efforts to make Wingman Pro available. However, we do not guarantee that Wingman Pro, or any content on it, will always be available or uninterrupted."],
        ["Guest Access:", "You can browse clubs and events on the Discovery page, and follow a team on your device, without creating an account. Joining a Club, posting and other member features need an account."],
        ["Changes:", "We reserve the right, in our sole discretion, to make changes or modifications to these Terms at any time. We will provide reasonable notice of any material changes, typically by posting the revised Terms on the Service and may notify you by email, in-app notice or WhatsApp (if you have opted in). The updated version of these Terms will be effective seven (7) days after posting. Your continued use of Wingman Pro after the effective date of the revised Terms constitutes your acceptance of the changes."],
      ]
    },
  ],
  3: [
    {
      type: "list", items: [
        ["Registration:", "To access Wingman Pro, you must register an account and adhere to all registration requirements. You must provide true, accurate, current, and complete information."],
        ["Authentication and OTP:", "Access to Wingman Pro is secured via an OTP (One-Time Password) mechanism. The OTP will be shared with the User via Email and WhatsApp, with SMS as a fallback. You acknowledge that you are responsible for maintaining the confidentiality of your mobile device, WhatsApp account and email access and all activities that occur under your account. You must notify us immediately of any unauthorized use of your account."],
        ["Communications Consent:", "By giving your phone number you agree to receive service messages, including OTPs, by email, WhatsApp and SMS. We send marketing or Club updates messages on WhatsApp only if you opt in, and you can opt out at any time. You can opt in or opt out of these club communications via Profile Settings > Notification Preferences."],
        ["Data Accuracy:", "You are responsible for ensuring the accuracy and completeness of any data, information, or content you provide or upload to Wingman Pro. We shall not be liable for any errors or omissions in data provided by the User."],
      ]
    },
  ],
  4: [
    { type: "p", text: "If you are a sports club or supporter group (\"Club\") contracting with RallyUp Solutions for the use of Wingman Pro, the following terms apply:" },
    {
      type: "list", items: [
        ["User Management Responsibility:", "The Club acknowledges and agrees that the full responsibility for member enrollment, management, data maintenance, and administration of access rights rests solely with the Club."],
        ["Data Accuracy and Consent Obligation:", "The Club is solely responsible for the accuracy, completeness, and legality of all member data uploaded or managed within Wingman Pro. The Club further represents and warrants that it has secured all necessary consents, permissions, and rights to upload and manage the member data within Wingman Pro and that the data transfer complies with all applicable privacy laws."],
        ["Data Ownership and Deletion:", "The Club owns its member data and is the data fiduciary (controller) for it. RallyUp Solutions acts as the Club's data processor and follows the Club's instructions. A Club can ask us at any time to delete all of its data. After a request verified by OTP, we offer an export first and then delete the data within 30 days."],
        ["Registration Fields:", "The Club decides which registration details it asks members for. It must collect only what it needs, tell members why, and handle any sensitive or health-related details lawfully."],
        ["Moderation Responsibility:", "The Club is responsible for moderating the content in its community, setting and enforcing community rules consistent with these Terms and our Child Safety policy, verifying guardian consent for any content showing a person under 18, and responding promptly to reports and requests from us."],
      ]
    },
  ],
  5: [
    { type: "p", text: "Wingman Pro lets members pay Clubs for tickets, merchandise, memberships and donations." },
    {
      type: "list", items: [
        ["Seller:", "The Club you buy from is the seller of the tickets, goods, memberships or other items. RallyUp Solutions provides the technology platform and is not a party to the sale between you and the Club, except for its own platform fees."],
        ["Payment Processing:", "Payments are processed by our payment partner, Razorpay, on Razorpay's terms. We do not store your full card details. Funds are settled to the relevant Club."],
        ["Prices and Taxes:", "Prices are set by the Club. Prices, taxes and any delivery charges are shown at checkout."],
        ["Delivery:", "Merchandise orders are shipped through Shiprocket and its courier partners. Delivery times and charges are shown at checkout, and you must give accurate delivery details."],
        ["Memberships:", "Membership fees, benefits and renewal terms are set by the Club. Memberships DO NOT auto renew and require you to complete renewal as and when an applicable plan is available for the club."],
        ["Donations:", "Donations are voluntary. Whether a donation can be refunded is decided by the Club and stated at the point of donation."],
        ["Refunds and Cancellations:", "Refunds and cancellations follow the Club's policy and our Refund Policy."],
        ["Failed or Duplicate Payments:", "If you are charged but did not receive your ticket, item or membership, contact the Club or us at the address in Section 16 and we will work with Razorpay and the Club to resolve it."],
      ]
    },
  ],
  6: [
    {
      type: "list", items: [
        ["Our IP:", "All content, features, functionality, design, code, logos, trademarks, and the underlying technology of Wingman Pro are owned by RallyUp Solutions Private Limited and are protected by copyright and intellectual property laws."],
        ["License Grant:", "We grant you a limited, non-exclusive, non-transferable, revocable license to access and use Wingman Pro solely for its intended purpose and subject to your compliance with these Terms. For Clubs, the granted license includes the right to sublicense access to its registered members, strictly in accordance with these Terms and solely for the intended purpose of Wingman Pro."],
        ["User Content:", "You retain all ownership rights to the content, data, and materials you upload to Wingman Pro (\"User Content\"). By submitting User Content, you grant RallyUp Solutions a worldwide, royalty-free license to use, reproduce, and display the User Content solely for the purpose of providing and maintaining the services to you and your supporter group. This license ends when you or your Club delete the content, your account or the Club's data, except for backup copies kept until they expire and copies we must keep by law."],
        ["Prohibition on Copying/Reproduction:", "You are strictly prohibited from copying, duplicating, or reproducing the application (Wingman Pro) or any significant portion of its design, underlying code, or functionality without the express written permission of RallyUp Solutions Private Limited."],
      ]
    },
  ],
  7: [
    { type: "p", text: "Wingman Pro includes community features where members of a Club can post and interact, such as comments on gallery, event and news items, the Community Board, links shared in Creator Space (with automatically generated link previews), polls, reactions, photos and videos." },
    {
      type: "list", items: [
        ["Your Responsibility:", "You are solely responsible for the content you post. You confirm that you own it or have the right to post it, and that it does not break the law, these Terms or our Child Safety policy."],
        ["Visibility:", "Content you post is visible to other members of your Club including your reactions and comments."],
        ["Photos and Videos of Other People:", "Do not post images or videos of other people without their permission. Content showing a person under 18 may be posted only where the child's parent or guardian has consented and the Club administrator has verified that consent."],
        ["Link Previews:", "When you share a link, we may fetch the page's title, description and image to show a preview. You must not share links to unlawful or harmful content."],
        ["Moderation:", "Clubs and RallyUp Solutions may review, hide, remove or restrict content and accounts, with or without notice, using automated filters, user reports and human review. We do not review content before it is posted and are not responsible for what users post."],
        ["Reporting:", "You can report content using the Report option on any content, or the \"Report a Violation\" page on our website, which asks for your email address and gives you a reference ID. See our Child Safety policy for how we handle child-safety reports."],
        ["Takedown Requests:", "If you believe content infringes your rights or breaks the law, contact us at the email address in Section 16 and we will review it promptly."],
      ]
    },
  ],
  8: [
    { type: "p", text: "You agree not to access or use Wingman Pro for any purpose that is unlawful or prohibited by these Terms. Specifically, you agree not to:" },
    {
      type: "list", items: [
        ["Unauthorized Service Provision:", "You are prohibited from reselling, sublicensing, or otherwise providing access to Wingman Pro or any of its services to any third party who is not directly in contract with RallyUp Solutions Private Limited as using the service as a registered member of your contracted club."],
        ["Reverse Engineering:", "Circumvent, disable, or otherwise interfere with security-related features of Wingman Pro or attempt to decipher, decompile, disassemble, or reverse-engineer any of the underlying software."],
        ["Malicious Interference:", "Introduce or upload any software routines, mechanisms, or code intended to disrupt, damage, gain unauthorized access to, or detrimentally interfere with any system, data, or personal information on Wingman Pro (including, but not limited to, viruses, worms, back doors, time bombs, or other destructive agents)."],
        ["Spam and Unsolicited Communications:", "Engage in any use of the system to send unsolicited commercial emails or use automated scripts for communication without express authorization."],
        ["Unauthorized Access:", "Engage in unauthorized framing of or linking to Wingman Pro."],
        ["Harmful Content:", "Post, upload or share content that is unlawful, hateful, harassing, threatening, defamatory or obscene, or that promotes violence or self-harm."],
        ["Child Safety Violations:", "Post or share any content that sexualises, exploits or endangers a child, or identify a child by name, contact details, school or location. We report such content to the authorities as described in our Child Safety policy."],
        ["Impersonation:", "Impersonate another person or Club, or use false accounts."],
        ["Misuse of Features:", "Use false or abusive reports, manipulate polls, leaderboards or game scores, use bots or scripts to post, react or vote, or exploit bugs to gain an advantage."],
        ["Underage Use:", "Create an account if you are under 18, or allow anyone under 18 to use your account."],
      ]
    },
  ],
  9: [
    { type: "p", text: "ClutchLab is our games experience, available on a subdomain of wingman-pro.com. These Terms apply to ClutchLab together with this section." },
    {
      type: "list", items: [
        ["Eligibility and Accounts:", "ClutchLab is for users aged 18 and over. You may be asked to sign in with an OTP to save scores or appear on leaderboards."],
        ["No Real-Money Wagering:", "Games on ClutchLab are for entertainment only. We confirm that no game involves real-money stakes, cash prizes or paid entry."],
        ["Fair Play:", "Cheating, automation, score manipulation or exploiting bugs is prohibited and may lead to removal from leaderboards or suspension."],
        ["Leaderboards and Display Names:", "Your display name and score may be shown publicly on leaderboards. Choose a name that does not break these Terms."],
        ["Advertising:", "ClutchLab may show ads. Advertising and analytics cookies are optional and used only if you accept them through the cookie banner. See our Privacy Policy."],
      ]
    },
  ],
  10: [
    { type: "p", text: "The Global League is an optional ranking that compares members across all Clubs. These terms apply if you choose to join, together with the rest of these Terms and the supplemental \"Wingman Predictor\" Global League Terms (last updated April 2, 2026) shown to you before you join. Participation is limited to adults aged 18 and over." },
    {
      type: "list", items: [
        ["Opt-In:", "You join only by selecting \"Join Global League\", accepting the Global League terms and confirming on a second consent screen. Joining is voluntary, and you can leave at any time."],
        ["Visibility:", "If you reach the Top 10, your full name, username, club name and game performance (accumulated points, rank and score history) are visible to all Wingman Pro users. You acknowledge this before you join."],
        ["What Stays Private:", "Your phone number, email address, profile picture or avatar, home address, payment history, government ID and direct links to your private profile are never shown or made searchable in the Global League."],
        ["Leaving:", "You can leave at any time in Game Settings > Privacy > Leave Global League. Your name is removed from the global leaderboard within 24 to 48 hours. Leaving does not affect your points in your Club's own league."],
        ["Club Control:", "A Club can switch the Global League off for its members."],
        ["Conduct:", "Offensive, defamatory or irrelevant infringing usernames, bots and score manipulation are not allowed. We may anonymise or remove a participant who breaks these rules."],
        ["Liability:", "Your name and club are visible to other users while you are in the Global League. We are not responsible for third-party actions that result from this visibility."],
      ]
    },
  ],
  11: [
    {
      type: "list", items: [
        ["Data Collection:", "We collect and process personal data, including data used for OTP authentication, payments, delivery, community features and messaging. By using Wingman Pro, you consent to our collection and use of this data as outlined in our Privacy Policy (a separate document)."],
        ["Security Measures:", "We commit to adhering to best practices for data security and user privacy. We will implement appropriate technical and organizational measures to protect personal data from unauthorized access, disclosure, or misuse."],
        ["User Responsibility:", "You acknowledge that you are responsible for protecting the confidentiality of your own user data and any sensitive information stored under your account."],
        ["Roles:", "As described in our Privacy Policy, the Club is the data fiduciary for its member data and RallyUp Solutions is its processor. RallyUp Solutions is the data fiduciary for the data it handles for its own purposes, such as sign-in security, this website and its forms, ClutchLab, the Global League and safety reports."],
      ]
    },
  ],
  12: [
    {
      type: "list", items: [
        ["No Warranties:", "Wingman Pro is provided on an \"as is\" and \"as available\" basis. We expressly disclaim all warranties, express or implied, including, without limitation, the implied warranties of merchantability, fitness for a particular purpose, and non-infringement."],
        ["Limitation of Damages:", "Except in cases of our gross negligence or willful misconduct, in no event will RallyUp Solutions Private Limited, its directors, employees, or agents be liable to you or any third party for any direct, indirect, consequential, exemplary, incidental, special, or punitive damages, including lost profit, lost revenue, loss of data, or other damages arising from your use of Wingman Pro, even if we have been advised of the possibility of such damages."],
        ["Maximum Liability:", "Notwithstanding anything to the contrary contained herein, our liability to you for any cause whatsoever and regardless of the form of the action, will at all times be limited to the amount paid, if any, by you to us during the six (6) month period prior to any cause of action arising."],
        ["Third-Party Services and Content:", "We are not responsible for the acts of Clubs as sellers, for content posted by users, or for third-party services such as payment gateways, couriers, messaging providers and advertisers."],
      ]
    },
  ],
  13: [
    { type: "p", text: "We may, in our sole discretion and without liability, terminate or suspend your account and deny access to all or any part of Wingman Pro for any reason, including, without limitation, breach of any representation, warranty, or covenant contained in these Terms. Upon termination, your right to use Wingman Pro will immediately cease. You may also remove content or restrict features without terminating your account. You can delete your account at any time from Settings > Account > Delete Account; see our Privacy Policy for what happens to your data. A Club can also ask us to delete all of its data at any time; we offer an export first and delete it within 30 days." },
  ],
  14: [
    { type: "p", text: "These Terms and your use of Wingman Pro are governed by and construed in accordance with the laws of India." },
    {
      type: "list", items: [
        ["Dispute Resolution:", "Prior to the initiation of any legal action, the parties agree to first attempt to resolve any dispute, claim, or controversy arising out of or relating to these Terms through good-faith negotiation. Failing resolution, any such dispute shall be settled by a mutually agreed upon mediator. Any legal action or proceeding arising under these Terms shall be brought exclusively in the courts located in Mumbai, Maharashtra, India, and you hereby consent to the personal jurisdiction and venue of such courts."],
      ]
    },
  ],
  15: [
    { type: "p", text: "These Terms should be read together with the following, which form part of your agreement with us:" },
    {
      type: "list", items: [
        ["Privacy Policy:", "How we collect, use and share personal data."],
        ["Child Safety & CSAE Policy:", "Our standards, reporting and enforcement for child safety."],
        ["Refund Policy:", "Refunds and cancellations."],
        ["Partner Agreement:", "Terms for Clubs and partners."],
        ["Global League Terms:", "The terms members accept before joining the Global League."],
        ["Data Deletion Request:", "How to ask us to delete your account and data."],
      ]
    },
  ],
  16: [
    { type: "p", text: "If you have questions or comments about these Terms, please contact us at:" },
    { type: "p", text: "Ankit Ameria — on behalf of RallyUp Solutions Private Limited" },
    { type: "p", text: ["Email:", "support@wingman-pro.com"] },
    { type: "p", text: ["Escalation:", "ankit@wingman-pro.com"] },
    { type: "p", text: ["Contact:", "+91 89551 22434"] },
  ],
}

const CLUB_SECTIONS: Section[] = CLUB_TOC.map((title, i) => ({
  id: `section-${i + 1}`,
  title: `${i + 1}. ${title}`,
  blocks: SECTION_BLOCKS[i + 1] ?? todo(i + 1),
}))

const ORG_SECTIONS: Section[] = [
  {
    id: "org-1",
    title: "1. Acceptance of Terms",
    blocks: [
      { type: "p", text: "These Terms of Service (\"Terms\") are a binding agreement between you and RallyUp Solutions Private Limited (\"RallyUp Solutions,\" \"we,\" \"us\"), the operator of Wingman Pro. They apply when you register as a one-time organizer (an \"Organizer\") and host an event on Wingman Pro. They are separate from the Club-level Terms, which apply to supporters' clubs and fan clubs." },
      { type: "p", text: "By creating an Organizer account or submitting an event, you accept these Terms, the Privacy Policy, the Refund and Cancellation Policy and the Data Retention Policy for One-Time Organizers. If you do not agree, do not use the service." },
    ],
  },
  {
    id: "org-2",
    title: "2. Who Can Host",
    blocks: [
      { type: "p", text: "You must be at least 18 years old and able to enter a binding contract in your country. If you act for a group, you confirm you have its authority to do so." },
      { type: "p", text: "You may register from any country we support. The details we ask for, such as banking and address fields, depend on the country you select. We may decline or stop service in a country where we cannot lawfully pay you or process payments." },
    ],
  },
  {
    id: "org-3",
    title: "3. Organizer Account and Verification",
    blocks: [
      { type: "p", text: "You give accurate name, email, phone, team or club name and payout details, and keep them current. We verify your email and phone by one-time password (OTP) and may ask for more information before approving an event or releasing a payout." },
      { type: "p", text: "You are responsible for activity under your account and for keeping your sign-in secure. Tell us at once if you suspect misuse." },
    ],
  },
  {
    id: "org-4",
    title: "4. Your Relationship with Wingman Pro",
    blocks: [
      { type: "p", text: "Wingman Pro provides the technology to list your event, sell tickets and collect payments. You are the organizer and seller of tickets for your event. We are not the organizer, venue, promoter or employer of any person involved in it." },
      { type: "p", text: "Nothing in these Terms creates a partnership, joint venture, agency or employment relationship." },
    ],
  },
  {
    id: "org-5",
    title: "5. Event Types",
    blocks: [
      { type: "p", text: "Group 1 (ticketed fan events): Screenings, Watch Parties and Play Meets." },
      { type: "p", text: "Group 2 (community and club events): Contests, Tournaments, CSR and Social Events, Meetings, Club Events and Offsite Trips." },
      { type: "p", text: "Each event is reviewed against its type. We may refuse, limit or remove an event that does not fit its type or these Terms. Events that need a licence, such as public screenings of broadcasts, require you to hold it." },
    ],
  },
  {
    id: "org-6",
    title: "6. Payments, Fees and Payouts",
    blocks: [
      { type: "p", text: "Ticket payments are collected through our payment partner, Razorpay. Platform fees, payment-gateway charges and applicable taxes (including GST in India) are shown before you publish an event." },
      { type: "p", text: "Payouts are made to the bank account you provide, in the currency and by the method available for your country, after the event and after any holds for refunds or disputes. You are responsible for the accuracy of your bank details and for taxes on your income." },
      { type: "p", text: "We may withhold or reverse a payout where we suspect fraud, a policy breach, a chargeback or a legal order." },
    ],
  },
  {
    id: "org-7",
    title: "7. Refunds and Cancellations",
    blocks: [
      { type: "p", text: "Refunds are governed by the Refund and Cancellation Policy for One-Time Organizers. If you cancel or materially change an event, you must refund attendees, and we may deduct refund amounts from your payout." },
    ],
  },
  {
    id: "org-8",
    title: "8. Intellectual Property",
    blocks: [
      { type: "p", text: "You keep ownership of the content you upload. You give us a non-exclusive, worldwide licence to host, display and promote it on Wingman Pro for your event. You confirm you have the rights to everything you upload, including logos, images and event names." },
      { type: "p", text: "Wingman Pro, its software and branding belong to RallyUp Solutions. Use of club, team, league or broadcaster names must be lawful and, where needed, licensed." },
    ],
  },
  {
    id: "org-9",
    title: "9. Content and Moderation",
    blocks: [
      { type: "p", text: "Your event page and communications must be accurate and lawful. We may review, edit, hide or remove content, and suspend events or accounts, to keep the platform safe. Reports are handled through our Report a Violation process, and we act on child-safety reports without delay." },
    ],
  },
  {
    id: "org-10",
    title: "10. Prohibited Use",
    blocks: [
      { type: "p", text: "You must not use Wingman Pro for unlawful, deceptive, hateful, harassing, violent or sexually explicit content or events; to sell counterfeit or unlicensed goods or tickets; to launder money or take payments for something other than your stated event; to collect attendee data for other purposes; to attack or probe our systems; or to avoid fees or verification." },
    ],
  },
  {
    id: "org-11",
    title: "11. Safety and Legal Compliance",
    blocks: [
      { type: "p", text: "You are responsible for the safe running of your event, including venue permissions, licences, insurance, crowd and age limits, accessibility, and compliance with local law. We do not inspect venues or events and do not guarantee safety. Events involving minors need extra safeguards, and you must not collect minors' personal data through Wingman Pro." },
    ],
  },
  {
    id: "org-12",
    title: "12. Data Protection",
    blocks: [
      { type: "p", text: "You are the data fiduciary (controller) for attendee data from your events, and we act as your processor. You must use that data only to run your event and must follow the law that applies to you. Our handling of data is described in the Privacy Policy for One-Time Organizers." },
    ],
  },
  {
    id: "org-13",
    title: "13. Disclaimers and Limitation of Liability",
    blocks: [
      { type: "p", text: "Wingman Pro is provided \"as is\" and \"as available\". To the extent the law allows, we are not liable for indirect or consequential loss, loss of profit, or loss arising from your event, attendee conduct, venue or third-party providers." },
      { type: "p", text: "Our total liability for any claim is limited to the fees we received from you for the event concerned in the 12 months before the claim. Nothing here limits liability that cannot be limited by law." },
    ],
  },
  {
    id: "org-14",
    title: "14. Indemnity",
    blocks: [
      { type: "p", text: "You will cover us against claims, losses and costs arising from your event, your content, your breach of these Terms or your breach of law." },
    ],
  },
  {
    id: "org-15",
    title: "15. Suspension and Termination",
    blocks: [
      { type: "p", text: "You can stop using Wingman Pro and delete your account at any time, after your open events are completed and settled. We may suspend or end your access immediately for a breach of these Terms, risk to safety or legal reasons. Sections that by nature continue, such as payments, liability and governing law, survive termination." },
    ],
  },
  {
    id: "org-16",
    title: "16. Governing Law and Disputes",
    blocks: [
      { type: "p", text: "These Terms are governed by the laws of India. Disputes will first go to good-faith mediation, and if not resolved, to the courts at Mumbai, Maharashtra. Mandatory consumer or data-protection rights in your own country are not affected." },
      { type: "p", text: "We may change these Terms. We will give at least 7 days' notice of material changes by email or in-app notice before they apply, and continued use after that date means you accept them." },
    ],
  },
  {
    id: "org-17",
    title: "17. Related Policies and Contact",
    blocks: [
      { type: "p", text: "Related policies: Privacy Policy, Refund and Cancellation Policy and Data Retention Policy for One-Time Organizers." },
      { type: "p", text: "Primary Point of Contact: Wingman Pro Support, support@wingman-pro.com" },
      { type: "p", text: "Primary Point of Escalation: Ankit Ameria, ankit@wingman-pro.com. A support ticket number is mandatory for any escalation." },
      { type: "p", text: "Registered Office: Apna Ghar Unit no. 13 CHS L, Andheri, Mumbai- 400053, Maharashtra." },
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
    case "list":
      return (
        <ul key={key} className="list-disc space-y-3 pl-5">
          {block.items.map((item, i) => (
            <li key={i}>{renderRich(item)}</li>
          ))}
        </ul>
      )
    case "todo":
      return (
        <p key={key} className="border border-dashed border-line p-3 text-warning">
          TODO: {block.text}
        </p>
      )
    default:
      return <p key={key}>{renderRich(block.text)}</p>
  }
}

export default function TermsPage(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Club Level")
  const isClub = activeTab === "Club Level"
  const sections = isClub ? CLUB_SECTIONS : ORG_SECTIONS

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Terms of Service
          </h1>
          <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
            Please read these terms carefully before using Wingman Pro. By accessing our platform,
            you agree to be bound by these legal conditions designed to protect you and our
            community.
          </p>
          <p className="mt-5 font-body text-base font-semibold leading-normal tracking-normal text-lime-text">
            Effective Date: 20 Oct 2026 · Version 2.0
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
            className="mt-2 border-l border-paper pl-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:w-[17.5rem] lg:shrink-0 lg:self-start lg:overflow-y-auto"
          >
            <p className="font-body text-base font-semibold uppercase leading-normal tracking-normal text-paper">
              {isClub ? "Navigation" : "Contents"}
            </p>
            <ul className="mt-4 space-y-3 md:space-y-4">
              {sections.map((section) => (
                <li key={section.id}>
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
            {isClub && (
              <div className="space-y-5">
                <p className="font-body text-base font-semibold uppercase leading-normal tracking-normal text-paper">
                  RallyUp Solutions Private Limited (for Wingman Pro)
                </p>
                <p className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
                  Effective Date: 20 Oct 2026
                </p>
                <p className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
                  Version: 2.0 (replaces the version effective October 31, 2025)
                </p>
                <p>
                  These Terms and Conditions of Service (&quot;Terms&quot;) constitute a legally
                  binding agreement between RallyUp Solutions Private Limited (&quot;RallyUp
                  Solutions,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), and you, the
                  client, administrator, club, supporters&apos; club, or end-user
                  (&quot;User,&quot; &quot;you,&quot; or &quot;your&quot;) concerning your access to
                  and use of our proprietary web application platform, Wingman Pro (the
                  &quot;Service&quot; or &quot;Wingman Pro&quot;), and all associated services,
                  including memberships, events and ticketing, the store, community features and
                  ClutchLab games.
                </p>
              </div>
            )}

            {sections.map((section) => (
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