import { OwnerPage } from "@/components/oto/review/list-parts"
import { PageHead, TabStrip } from "./parts"

export const WHATSAPP_TABS = [
  { id: "setup", label: "Setup", href: "/dashboard/whatsapp-config" },
  { id: "log", label: "Opt-in log", href: "/dashboard/whatsapp-marketing-logs" },
  { id: "billing", label: "Billing", href: "/dashboard/whatsapp-billing" },
  { id: "safety", label: "Safety log", href: "/dashboard/whatsapp-safety" },
]

/** Title and tabs around each of the four WhatsApp pages. */
export function WhatsAppPage({ tab, children }: { tab: "setup" | "log" | "billing" | "safety"; children: React.ReactNode }) {
  return (
    <OwnerPage>
      <PageHead title="WhatsApp" subtitle="Club WhatsApp marketing: the connection, opt-ins, monthly billing and bulk sends." />
      <TabStrip label="WhatsApp" tabs={WHATSAPP_TABS} active={tab} />
      {children}
    </OwnerPage>
  )
}
