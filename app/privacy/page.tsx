"use client"

import React, { useState } from "react"
import { SiteNavbar } from "@/components/site-navbar" // check path
import { SiteFooter } from "@/components/site-footer" // check path

// Mobile (390px) is the base, tablet uses md:, desktop (1024px and up) uses lg:.
// Light and dark come from the CSS variables, so no dark: classes are needed.

type Rich = string | [lead: string, text: string]
type Block =
  | { type: "p"; text: Rich }
  | { type: "sub"; text: string }
  | { type: "list"; items: Rich[] }
  | { type: "todo"; text: string }

type Section = { id: string; title: string; blocks: Block[] }

const TABS = ["Club Level", "One-Time Organizers"] as const

const CLUB_SECTIONS: Section[] = [
  {
    id: "scope",
    title: "1. Scope and Application",
    blocks: [
      { type: "p", text: "This Policy applies to all members, administrators, and users (\"Users\") of Wingman Pro. Given the international nature of supporter groups, we detail specific privacy rights based on location in Section 6." },
      { type: "p", text: "This Policy covers the main Wingman Pro website and Club pages and the ClutchLab game pages, which are hosted on subdomains of wingman-pro.com. Wingman Pro and ClutchLab are intended for adults aged 18 and over." },
      { type: "p", text: ["Our role.", "For member data held by a Club, such as membership records, registration details, event and order records and Club community content, the Club is the data fiduciary (controller) and owns that data. RallyUp Solutions acts as the Club's data processor and handles that data only on the Club's instructions. RallyUp Solutions is the data fiduciary (controller) for data it handles for its own purposes: sign-in and account security, this website and its forms (including enquiries, the waiting list and Report a Violation), ClutchLab, the Global League, safety reports, and legal compliance."] },
      { type: "p", text: ["Your requests.", "For Club-held data you can make requests (access, correction, erasure or withdrawing consent) to us or to your Club. We pass them to the Club where needed and help it respond. Deleting your account removes your data from your Club's records too, except what the law requires us to keep (see Section 4.2)."] },
    ],
  },
  {
    id: "data-collected",
    title: "2. Data Collected",
    blocks: [
      { type: "p", text: "We collect information required for account authentication and service operation." },
      {
        type: "list", items: [
          ["Identity and Contact Data:", "Name, email address, phone number and WhatsApp number, collected when you register or sign in and used to deliver one-time passwords (OTPs) and service messages."],
          ["Authentication Data:", "OTP (sent by email or WhatsApp, with SMS as a fallback), Encrypted Password, User Session IDs, Access Logs."],
          ["Profile and Registration Data:", "Details your Club asks you to provide when you join, such as date of birth, address, membership type and other Club-specific fields as required/requested by them. In case a club asks for any information as mandatory that you wish not to provide, we request you to get in touch with the club directly."],
          ["Content You Share:", "Comments on gallery, event and news items, Community Board posts, links you share in Creator Space, polls, reactions, photos and videos, including link previews generated from the title, description and image of a linked page, the public username shown next to your content, and reports you submit."],
          ["Delivery Data:", "If you buy merchandise, your delivery name, address and phone number, which we share with Shiprocket and its courier partners to deliver your order."],
          ["Messaging and Consent Records:", "Your WhatsApp opt-in and opt-out choices, the time and source of your consent, and the delivery status of messages sent through AiSensy."],
          ["ClutchLab Data:", "If you play ClutchLab games, your display name, scores and leaderboard position, sign-in details if you sign in with an OTP, and device and advertising identifiers (only if you accept advertising cookies)."],
          ["Guest and Discovery Data:", "If you browse the Discovery page without an account, your location if you allow it (used to sort events by distance), your search terms, and the team you follow, which is kept on your device. Guest location is stored only for that session and is no longer available once you logout. For Members, the location is tagged as per the club's registered location and members are not requested for location permissions as geo-tagging for them is based on Club registered address only."],
          ["Global League Data:", "If you opt in, your full name, username, club, points and rank, and a record of your consent."],
          ["Enquiry, Waiting List and Report Data:", "What you submit in our contact, waiting list, data deletion and Report a Violation forms, such as name, email address, phone number, topic, message and the details of a report."],
          ["Engagement Data (Non-Sensitive):", "Leaderboard performance, Purchase Reports, Event Attendance records, Poll responses, memberships held, and community activity such as reactions and reports."],
          ["Technical Data:", "IP Address, Device type, Operating System, Browser type, and usage data (collected via Google Analytics for non-identifiable, aggregated reporting to improve functionality, set only after you accept analytics cookies)."],
          ["Financial Data:", "Transaction records for tickets, merchandise, memberships and donations, Payment reference numbers, and non-sensitive masked payment details (e.g., last four digits of the card). (Note: We do not store full payment card details; these are handled by our Payment Partner — RazorPay — payment gateway and processed securely as per their Privacy and Compliance guidelines.)"],
          ["Location Data:", "Approximate location (to show nearby clubs) and precise location (only when you check-in to a matchday venue or event)."],
          ["App Activity:", "Crash logs and performance metrics (via Firebase/Google Analytics) to improve the Service."],
        ]
      },
    ],
  },
  {
    id: "purpose",
    title: "3. Purpose and Legal Basis for Processing",
    blocks: [
      { type: "p", text: "We process data only for defined, legitimate purposes." },
      {
        type: "list", items: [
          ["Provide the Service:", "Create and secure your account, send OTPs, and manage memberships, events, tickets, store orders and payments."],
          ["Community and safety:", "Show your content to members of your Club, moderate content, detect and prevent abuse, spam and child-safety violations, and respond to reports."],
          ["Communications:", "Send service messages, and send Club updates or marketing only where you have opted in, including on WhatsApp."],
          ["Improve and secure the Service:", "Analytics, crash reports, and fraud and security monitoring."],
          ["Legal compliance:", "Meet legal obligations, respond to lawful requests, and preserve evidence of serious violations."],
          ["Advertising (ClutchLab only):", "Show ads on ClutchLab game pages if you accept advertising cookies."],
          ["Global League:", "Rank opted-in members and display the Top 10 as described in Section 3.2."],
          ["Respond to you:", "Answer enquiries, waiting-list sign-ups, deletion requests and reports."],
        ]
      },
      { type: "p", text: "Where the law requires a legal basis for processing (for example under the GDPR), we rely on contract, consent, legitimate interests or legal obligation, as described in Section 6." },
      { type: "sub", text: "How We Share Your Data" },
      { type: "p", text: "We do not sell your data. We share it only with trusted service providers essential to our operations:" },
      {
        type: "list", items: [
          ["Authentication:", "Email addresses are shared with Twilio SendGrid, and phone numbers with AiSensy (WhatsApp) and our SMS provider (Firebase), to deliver secure one-time passwords and service messages."],
          ["Payments:", "Transaction details are shared with Razorpay to process payments for tickets, merchandise, memberships and donations, including payments in other currencies. The Club you pay is the seller. We do not store your full card details."],
          ["Club Admins:", "Your name, membership status, registration details, event and order information, and your community content and reports are shared with the specific sports club you join on the platform. The Club owns this data and is responsible for how it uses it."],
          ["Delivery:", "Your delivery name, address and phone number are shared with Shiprocket and its courier partners to ship merchandise orders."],
          ["WhatsApp Messaging:", "Your WhatsApp number and message content are shared with AiSensy, our WhatsApp Business messaging provider, to send OTPs and messages you have opted in to."],
          ["Advertising (ClutchLab only):", "If you accept advertising cookies on ClutchLab pages, Google Ad Manager and its partners may collect device and advertising identifiers to serve and measure ads. No ads or advertising cookies are used on the main Wingman Pro site."],
          ["Safety and Legal:", "We may disclose content and account information to law enforcement and regulators, including child-safety authorities such as NCMEC, where the law requires it. See our Child Safety policy."],
          ["Global League (opt-in only):", "If you join the Global League and reach the Top 10, your full name, username, club and points are visible to all Wingman Pro users (see Section 3.2)."],
          ["Spam Protection:", "The Report a Violation form uses Google reCAPTCHA v3, which sends browser and device information to Google to tell people from bots. Google's privacy policy applies."],
          ["Cross-Border Transfers:", "Data may be transferred outside your country of residence (e.g., for cloud hosting). We ensure that any country receiving the data maintains a comparable standard of protection or that appropriate safeguards (e.g., standard contractual clauses) are in place, as required by applicable law. Our primary infrastructure is hosted on Amazon Web Services (AWS) in India. Some service providers, such as those for email, messaging, analytics and advertising, may process data outside India."],
        ]
      },
      { type: "sub", text: "3.1 Cookies, ClutchLab and Advertising" },
      { type: "p", text: "We show a cookie banner on every page of Wingman Pro and ClutchLab. ClutchLab game pages are hosted on a subdomain of wingman-pro.com. This section applies in addition to the rest of this Policy." },
      {
        type: "list", items: [
          ["Cookies:", "Strictly necessary cookies run the site. Analytics cookies (Google Analytics) and advertising cookies are optional and are set only after you accept them in the cookie banner. You can change or withdraw your choice at any time through the cookie settings."],
          ["Advertising:", "Ads appear only on ClutchLab game pages, are optional and are served through Google Ad Manager. If you do not accept advertising cookies, we do not use advertising identifiers. Non-personalized ads still appear when consent is declined."],
          ["Game Data:", "We store your display name, scores and leaderboard position, and your sign-in details if you choose to sign in."],
          ["No ads for children:", "ClutchLab is for adults aged 18 and over, and we do not knowingly show targeted ads to children. Since this is a free-for-all page and does not require registration to capture and separate adults and minors, patrons are requested to track their minor/children usage of the website. None of our games involve any monetary benefits or purchases."],
        ]
      },
      { type: "sub", text: "3.2 Global League" },
      { type: "p", text: "The Global League is an optional ranking across all Clubs. You take part only if you select \"Join Global League\" and then confirm on a second consent screen. The \"Wingman Predictor\" Global League terms (last updated April 2, 2026) apply in addition to this Policy. Participation is limited to adults aged 18 and over." },
      {
        type: "list", items: [
          ["What others can see:", "If you reach the Top 10, your full name, username, club name and game performance (accumulated points, rank and score history) are visible to all Wingman Pro users."],
          ["What stays private:", "Your phone number, email address, profile picture or avatar, home address, payment history, government ID and direct links to your private profile are never shown or made searchable in the Global League."],
          ["Your control:", "You can leave the Global League at any time in Game Settings > Privacy > Leave Global League. Your name is removed from the global leaderboard within 24 to 48 hours. Leaving does not affect your points in your Club's own league. A Club can also switch the Global League off for its members."],
          ["Why we use it:", "To maintain a transparent and competitive Wingman Predictor ranking, to verify that participants are real and prevent bot activity, and to foster community engagement across supporters' groups. RallyUp Solutions is the data fiduciary for this processing."],
        ]
      },
    ],
  },
  {
    id: "security",
    title: "4. Data Security",
    blocks: [
      { type: "sub", text: "4.1 Data Security & Encryption" },
      { type: "p", text: "We implement industry-standard security measures to protect your data. All data transmitted between the Wingman Pro app and our servers is encrypted in transit using Secure Socket Layer (SSL/HTTPS) technology." },
      {
        type: "list", items: [
          ["Security:", "We implement technical safeguards, including encryption, access controls, and vulnerability assessments, to protect against unauthorized access or loss."],
          ["Retention:", "We retain personal data only for as long as is necessary to serve the purpose for which it was collected, or as required by law. Data is securely deleted or anonymized when no longer required."],
          ["Moderation Records:", "Reports, moderation decisions and related evidence are kept for 30 days and longer where needed for legal proceedings or law enforcement."],
        ]
      },
      { type: "sub", text: "4.2 Your Rights & Account Deletion" },
      { type: "p", text: "You have the right to access, correct, or delete your data at any time." },
      {
        type: "list", items: [
          ["In-App Deletion:", "You can delete your account by navigating to Settings > Account > Delete Account."],
          ["Web Request:", "If you cannot access the app, you may request account and data deletion via our Data Deletion Request Form or by emailing support@wingman-pro.com."],
          ["Retention:", "After you delete your account (in the app or through the Data Deletion Request Form), your personal identifiers are removed from our active systems and from your Club's records within 30 days, and from backups within 30 days. Content you posted is deleted or anonymised. We may keep limited data where the law requires it or for financial auditing (for example, payment records), and evidence of confirmed child-safety violations, which is preserved for law enforcement."],
          ["Club Deletion:", "A Club owns its data and can ask us at any time to delete all of it. After a request verified by OTP, we offer an export first and then delete the Club's data, including its members' records held by us, within 30 days, subject to the same legal exceptions."],
        ]
      },
    ],
  },
  {
    id: "children",
    title: "5. Children's Privacy",
    blocks: [
      { type: "p", text: "Wingman Pro and ClutchLab are intended for adults aged 18 and over, and you must be at least 18 to create an account or join the Global League. We do not knowingly collect personal data from anyone under 18 through account registration. If we learn that an account belongs to someone under 18, we will close it and delete the data. Members may share photos or videos that show children only where the child's parent or guardian has consented and the Club administrator has verified that consent. Clubs are responsible for obtaining and keeping that consent, and we will remove such content on request from a parent or guardian. We do not use children's personal data for advertising or behavioural tracking. For our child-safety standards, see our Child Safety & CSAE Policy." },
    ],
  },
  {
    id: "country-rights",
    title: "6. Country-Specific Privacy Rights",
    blocks: [
      { type: "p", text: "This section outlines additional rights and legal requirements applicable to Users residing in the following jurisdictions, overriding any conflicting terms in Sections 1–5." },
      { type: "sub", text: "6.1. India (Digital Personal Data Protection Act, 2023 - DPDPA)" },
      { type: "p", text: "You are a \"Data Principal\" under the DPDPA." },
      {
        type: "list", items: [
          ["Consent and Notice:", "Consent must be free, specific, informed, unconditional, and unambiguous with a clear affirmative action. When collecting data, you will be informed of the purpose, how to exercise your rights, and the complaint mechanism."],
          ["Right to Nominate:", "You have the right to nominate another individual to exercise your rights in the event of your death or incapacity."],
          ["Right to Erasure:", "You may request the deletion of your data when the purpose for which it was collected is no longer being served, and you may withdraw consent at any time."],
          ["Complaint:", "You may first raise a grievance with our Grievance Officer (see Section 8). If it is not resolved, you may file a complaint with the Data Protection Board of India."],
        ]
      },
      { type: "sub", text: "6.2. United Kingdom (UK GDPR) & Germany (GDPR)" },
      { type: "p", text: "As residents of the UK and an EU member state (Germany), you are \"Data Subjects.\"" },
      {
        type: "list", items: [
          ["Legal Basis:", "We must identify one of six lawful bases for processing your data (e.g., Consent, Contractual Necessity, Legitimate Interests)."],
          ["Core Rights:", "You have the Right of Access (to confirm if data is processed and obtain a copy), the Right to Rectification, the Right to Erasure (\"Right to be Forgotten\"), the Right to Restriction of Processing, and the Right to Data Portability."],
          ["Right to Object:", "You have the right to object to processing based on legitimate interests or for direct marketing purposes."],
          ["Complaint:", "You have the right to lodge a complaint with a supervisory authority (e.g., the Information Commissioner's Office (ICO) in the UK or the relevant State supervisory authority in Germany)."],
        ]
      },
      { type: "sub", text: "6.3. Singapore (Personal Data Protection Act 2012 - PDPA)" },
      { type: "p", text: "Your rights are governed by the PDPA." },
      {
        type: "list", items: [
          ["Consent Obligation:", "We must obtain your consent before collecting, using, or disclosing your personal data, unless legally exempted or where consent is deemed. Consent can be withdrawn at any time."],
          ["Access and Correction:", "You have the right to request access to your personal data and information on its use/disclosure in the prior year. You also have the right to request correction of errors or omissions."],
          ["Protection and Retention:", "We must make reasonable efforts to ensure data accuracy and protect data with reasonable security arrangements. Data must be retained only as long as necessary for business or legal purposes."],
          ["Transfer Limitation:", "We must ensure a comparable standard of protection is maintained for any data transferred outside Singapore."],
        ]
      },
      { type: "sub", text: "6.4. USA (California Consumer Privacy Act/CPRA)" },
      { type: "p", text: "If you are a California resident, the CCPA/CPRA grants you specific rights (assuming RallyUp Solutions meets the required revenue/data thresholds)." },
      {
        type: "list", items: [
          ["Right to Know/Access:", "You have the right to know what personal information is being collected about you, for what purpose, and whether it is sold or shared."],
          ["Right to Delete:", "You can request the deletion of your personal information, subject to exceptions."],
          ["Right to Opt-Out:", "You have the right to opt out of the sale or sharing of your personal information."],
          ["Sensitive Personal Information:", "You have the right to limit the use and disclosure of sensitive personal information."],
          ["Advertising Choices:", "Ads appear only on ClutchLab pages and only if you consent through the cookie banner. You can withdraw consent or opt out of sharing for advertising at any time in the cookie settings."],
        ]
      },
      { type: "sub", text: "6.5. Malaysia (Personal Data Protection Act 2010 - PDPA) & Indonesia (PDP Law 2022)" },
      { type: "p", text: "Both countries rely heavily on consent and have laws mirroring GDPR principles." },
      {
        type: "list", items: [
          ["Indonesia PDP Law:", "Grants rights to access, rectify, terminate processing (including deletion), and data portability."],
          ["Malaysia PDPA:", "Requires consent for processing (especially sensitive data) and has recently introduced mandatory breach reporting and rules regarding Data Protection Officers (DPOs). You have rights to access and correction."],
        ]
      },
      { type: "sub", text: "6.6. Thailand (PDPA) & Vietnam (PDPL - pending)" },
      { type: "p", text: "These jurisdictions rely on consent and have detailed obligations." },
      {
        type: "list", items: [
          ["Thailand PDPA:", "Your consent is required for processing. You have the Right to be Informed, Right to Access, Right to Correction, and Right to Data Portability."],
          ["Vietnam (pending):", "Consent remains the primary basis for processing. The framework is currently transitioning towards incorporating clearer legal bases for processing other than consent."],
        ]
      },
      { type: "sub", text: "6.7. Australia (Privacy Act 1988 - APPs)" },
      { type: "p", text: "Your data is governed by the Australian Privacy Principles (APPs). We must give you Notice regarding collection, use, and disclosure. You have rights to Access and Correction." },
      { type: "sub", text: "6.8. Sri Lanka (PDPA) & Pakistan (PDPB - Draft)" },
      {
        type: "list", items: [
          ["Sri Lanka PDPA:", "You have rights to Access, Rectification, and the right to respond to your request within 3 months. The law applies to both controllers and processors."],
          ["Pakistan (Draft PDPB):", "Grants rights including Access, Correction, Data Portability, and the Right to Erasure. Data can only be transferred outside Pakistan with equivalent protection or explicit consent."],
        ]
      },
      { type: "sub", text: "6.9. Nepal (Individual Privacy Act & Data Act)" },
      { type: "p", text: "Nepal's framework is based on the constitutional right to privacy. We must obtain consent before collecting your personal information." },
      { type: "sub", text: "6.10. UAE (Federal PDPL) & Mexico (LFPD)" },
      {
        type: "list", items: [
          ["UAE Federal PDPL:", "Your rights include Access, Rectification, Erasure (Right to be Forgotten), and Data Portability. Consent is the default legal basis and must be clear, specific, and unambiguous."],
          ["Mexico (LFPD):", "Grants ARCO rights (Access, Rectification, Cancellation, and Opposition) to the processing of personal data."],
        ]
      },
      { type: "sub", text: "6.11. Bangladesh" },
      { type: "p", text: "Bangladesh has a draft Data Protection Act, but the framework is still emerging. We operate based on the general principles of Notice and Consent." },
    ],
  },
  {
    id: "changes",
    title: "7. Changes to This Policy",
    blocks: [
      { type: "p", text: "We may update this Policy from time to time to reflect changes to the Service or the law. We will publish the updated Policy with a new version number and effective date and, for material changes, notify you by email, in-app notice or WhatsApp (if you have opted in). Version 1.0 took effect on March 15, 2026." },
    ],
  },
  {
    id: "contact",
    title: "8. Contact Us",
    blocks: [
      { type: "p", text: "For questions or concerns regarding this Privacy Policy, to raise a grievance or to exercise your privacy rights, please contact our Data Protection Officer/Grievance Officer:" },
      { type: "p", text: "Grievance Officer/Data Protection Officer (DPO):" },
      { type: "p", text: "Dr. Sunil Acharya" },
      { type: "p", text: "RallyUp Solutions Private Limited" },
      { type: "p", text: ["Email:", "sunil.acharya@wingman-pro.com"] },
      { type: "p", text: ["Phone:", "+91 9819 889 882"] },
      { type: "p", text: ["Address:", "DLH Orchid, Apna, Ghar Unit No. 13 CHS L, Andheri, Mumbai, Maharashtra, India, 400053"] },
    ],
  },
]

const ORGANIZER_SECTIONS: Section[] = [
  {
    id: "org-1",
    title: "1. Scope and Application",
    blocks: [
      { type: "p", text: "This Privacy Policy explains how RallyUp Solutions Private Limited (\"RallyUp Solutions,\" \"we,\" \"us,\" or \"our\") collects, uses, protects, and discloses personal data when you host an event on Wingman Pro as a one-time organizer (an \"Organizer\"). It is separate from the Club-level Privacy Policy, which applies to supporters' clubs and fan clubs." },
      { type: "p", text: "Wingman Pro is intended for adults aged 18 and over. You must be at least 18 to register as an Organizer." },
      { type: "p", text: ["Our role.", "For attendee data held for your event, such as registrations, ticket and order records and event communications, you as the Organizer are the data fiduciary (controller) and own that data. RallyUp Solutions acts as your data processor and handles that data only on your instructions. RallyUp Solutions is the data fiduciary (controller) for data it handles for its own purposes, such as sign-in and security, payouts, and safety."] },
      { type: "p", text: ["Your requests.", "You can make requests (access, correction, erasure or withdrawing consent) to us. We pass attendee requests to you where needed and help you respond."] },
    ],
  },
  {
    id: "org-2",
    title: "2. Data Collected",
    blocks: [
      { type: "p", text: "We collect information needed to verify you, run your event and pay you." },
      { type: "p", text: ["Identity and Contact Data:", "Name, email address and phone number, collected when you register and used to deliver one-time passwords (OTPs) and service messages."] },
      { type: "p", text: ["Authentication Data:", "OTP (sent by email or WhatsApp, with SMS as a fallback), encrypted password, session IDs and access logs."] },
      { type: "p", text: ["Organizer Profile Data:", "Your supporters club or team name and, if you choose to give it, your address. Address fields depend on the country you select."] },
      { type: "p", text: ["Payout Data:", "The bank details we need to pay you, which depend on your country, such as account holder name, account number and a bank or routing code. We store them only to send payouts."] },
      { type: "p", text: ["Event Data:", "Event name, type, date, venue, capacity, ticket price and description, and content you upload for your event page."] },
      { type: "p", text: ["Attendee and Order Data:", "Names, contact details, ticket purchases and attendance records for your events."] },
      { type: "p", text: ["Financial Data:", "Transaction records and payment reference numbers, and masked payment details (for example the last four digits of a card). We do not store full card details; these are handled by our payment partner, Razorpay."] },
      { type: "p", text: ["Technical Data:", "IP address, device type, operating system, browser type and usage data (Google Analytics, set only after you accept analytics cookies)."] },
      { type: "p", text: ["Enquiry and Report Data:", "What you submit in our contact, data deletion and Report a Violation forms."] },
    ],
  },
  {
    id: "org-3",
    title: "3. Purpose and Basis for Processing",
    blocks: [
      { type: "p", text: "We process data only for defined, legitimate purposes: to create and secure your account and send OTPs; to review, list and run your event; to take payments and pay you; to moderate content and detect abuse, spam and child-safety violations; to send service messages, and Club or marketing messages only where you have opted in; to improve and secure the service; to meet legal obligations; and to answer your enquiries." },
      { type: "p", text: "Where the law requires a legal basis (for example under the GDPR), we rely on contract, consent, legitimate interests or legal obligation." },
    ],
  },
  {
    id: "org-4",
    title: "4. How We Share Your Data",
    blocks: [
      { type: "p", text: "We do not sell your data. We share it only with trusted providers essential to our operations." },
      { type: "p", text: ["Authentication:", "Email addresses are shared with Twilio SendGrid, and phone numbers with AiSensy (WhatsApp) and our SMS provider (Firebase), to deliver one-time passwords and service messages."] },
      { type: "p", text: ["Payments and payouts:", "Transaction details are shared with Razorpay to process payments and refunds. The Organizer is the seller of tickets."] },
      { type: "p", text: ["Attendees:", "The details of your event, and your organizer or club name, are shown to people who view or buy tickets for it."] },
      { type: "p", text: ["Safety and Legal:", "We may disclose content and account information to law enforcement and regulators, including child-safety authorities such as NCMEC, where the law requires it."] },
      { type: "p", text: ["Spam Protection:", "The Report a Violation form uses Google reCAPTCHA v3, which sends browser and device information to Google."] },
      { type: "p", text: ["Cross-Border Transfers:", "Data may be transferred outside your country of residence. We make sure the receiving country keeps a comparable standard of protection or that safeguards such as standard contractual clauses are in place. Our primary infrastructure is hosted on Amazon Web Services (AWS) in India."] },
    ],
  },
  {
    id: "org-5",
    title: "5. Data Security and Retention",
    blocks: [
      { type: "p", text: "We use technical safeguards, including encryption in transit (SSL/HTTPS), access controls and vulnerability assessments, to protect against unauthorized access or loss." },
      { type: "p", text: "We keep personal data only as long as needed for the purpose it was collected for, or as the law requires. See the Data Retention Policy for One-Time Organizers for the periods that apply." },
      { type: "p", text: "Reports, moderation decisions and related evidence are kept for 30 days, and longer where needed for legal proceedings or law enforcement." },
    ],
  },
  {
    id: "org-6",
    title: "6. Your Rights and Account Deletion",
    blocks: [
      { type: "p", text: "You can access, correct or delete your data at any time." },
      { type: "p", text: ["In-App Deletion:", "Delete your account in Settings > Account > Delete Account."] },
      { type: "p", text: ["Web Request:", "If you cannot reach the app, use our Data Deletion Request Form or email support@wingman-pro.com."] },
      { type: "p", text: ["Retention:", "After you delete your account, your personal identifiers are removed from our active systems within 30 days, and from backups within 30 days. We may keep limited data where the law requires it or for financial auditing, for example payment and payout records."] },
      { type: "p", text: ["Event Data:", "You own the attendee data for your events. On a request verified by OTP, we offer an export first and then delete it, including attendee records we hold, within 30 days, subject to the same legal exceptions."] },
    ],
  },
  {
    id: "org-7",
    title: "7. Country-Specific Privacy Rights",
    blocks: [
      { type: "p", text: "Because Organizers can register from different countries, the rights available to you depend on where you live. These rights apply in addition to Sections 1-6 and override them where they conflict." },
      { type: "p", text: ["India (DPDPA 2023):", "consent, notice, nomination, erasure and a grievance route to our Grievance Officer and then the Data Protection Board of India."] },
      { type: "p", text: ["United Kingdom and Germany (UK GDPR and GDPR):", "access, rectification, erasure, restriction, portability, objection, and the right to complain to a supervisory authority."] },
      { type: "p", text: ["Singapore (PDPA), Malaysia and Indonesia, Thailand, Vietnam, Australia, Sri Lanka, Pakistan, Nepal, UAE, Mexico and Bangladesh:", "the access, correction, consent and related rights set out for each country in Section 6 of the Club-level Privacy Policy."] },
      { type: "p", text: ["USA (CCPA/CPRA):", "the right to know, delete, opt out of sale or sharing, and limit use of sensitive personal information."] },
    ],
  },
  {
    id: "org-8",
    title: "8. Children's Privacy",
    blocks: [
      { type: "p", text: "Wingman Pro is intended for adults aged 18 and over. We do not knowingly collect personal data from anyone under 18 through registration. If we learn that an account belongs to someone under 18, we will close it and delete the data." },
    ],
  },
  {
    id: "org-9",
    title: "9. Changes to This Policy",
    blocks: [
      { type: "p", text: "We may update this Policy to reflect changes to the service or the law. We will publish the updated Policy with a new version number and effective date and, for material changes, notify you by email, in-app notice or WhatsApp (if you have opted in)." },
    ],
  },
  {
    id: "org-10",
    title: "10. Contact Us",
    blocks: [
      { type: "p", text: ["Primary Point of Contact:", "Wingman Pro Support, support@wingman-pro.com"] },
      { type: "p", text: ["Primary Point of Escalation:", "Ankit Ameria, ankit@wingman-pro.com"] },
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

export default function PrivacyPage(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Club Level")
  const isClub = activeTab === "Club Level"
  const sections = isClub ? CLUB_SECTIONS : ORGANIZER_SECTIONS

  return (
    <div className="min-h-screen bg-ink font-body text-muted-text">
      <SiteNavbar />

      <main className="px-5 pb-10 md:px-8 md:pb-14 lg:mx-auto lg:max-w-[88rem] lg:px-0 lg:pb-20">
        <header className="pt-8 text-center md:pt-12 lg:pt-16">
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none tracking-[0.01em] text-paper md:text-[3.25rem] lg:text-h1">
            Privacy Policy
          </h1>
          <span className="mt-4 inline-flex items-center justify-center border border-line bg-surface-2 px-4 pb-[3px] pt-[5px] text-center font-body text-label font-semibold uppercase leading-none tracking-[0.06em] text-lime-text">
            Legal Transparency
          </span>
          <p className="mt-5 font-body text-base font-normal leading-normal tracking-normal text-muted-text lg:mx-auto lg:max-w-2xl">
            Wingman Pro (by RallyUp Solutions) is built on a foundation of trust. We handle your
            global and local data with precision and uncompromising security.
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
            className="mt-2 lg:sticky lg:top-28 lg:w-[17.5rem] lg:shrink-0 lg:self-start"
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
            {isClub && (
              <div className="space-y-5">
                <p className="font-body text-base font-semibold leading-normal tracking-normal text-muted-text">
                  Version: 2.0 (replaces version 1.0, effective March 15, 2026)
                </p>
                <p>
                  This Privacy Policy explains how RallyUp Solutions Private Limited (&quot;RallyUp
                  Solutions,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our,&quot; the parent
                  company) collects, uses, protects, and discloses personal data related to your use
                  of our web application platform, Wingman Pro (the &quot;Service&quot; or
                  &quot;Wingman Pro&quot;), including memberships, events and ticketing, the store,
                  community features and the ClutchLab games sites. We are committed to protecting
                  your privacy and handling your data in a transparent manner, consistent with
                  applicable global and local laws.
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