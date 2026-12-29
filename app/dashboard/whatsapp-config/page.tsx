import { OwnerOnly } from "@/components/owner/whatsapp/owner-only"
import { SetupView } from "@/components/owner/whatsapp/setup-view"

export default function WhatsAppConfigPage() {
  return <OwnerOnly denied="Only the System Owner can access the WhatsApp / AiSensy configuration."><SetupView /></OwnerOnly>
}
