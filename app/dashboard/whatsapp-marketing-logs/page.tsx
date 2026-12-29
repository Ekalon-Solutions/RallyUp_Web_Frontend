import { OwnerOnly } from "@/components/owner/whatsapp/owner-only"
import { LogView } from "@/components/owner/whatsapp/log-view"

export default function WhatsAppMarketingLogsPage() {
  return <OwnerOnly denied="Only the System Owner can view WhatsApp opt-in logs."><LogView /></OwnerOnly>
}
