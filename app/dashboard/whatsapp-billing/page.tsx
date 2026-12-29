import { OwnerOnly } from "@/components/owner/whatsapp/owner-only"
import { BillingView } from "@/components/owner/whatsapp/billing-view"

export default function WhatsAppBillingPage() {
  return <OwnerOnly denied="Only the System Owner can access WhatsApp billing."><BillingView /></OwnerOnly>
}
